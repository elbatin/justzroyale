import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { computeCasinoPayoutFactor } from "./rtpHelper";

// ─── Constants ────────────────────────────────────────────────────────────────

const MULTIPLIERS = [
  0,       // lane 0  (start)
  0.85,    // lane 1  — small loss even if you survive; discourages easy farming
  1.30,    // lane 2  — slight profit but requires luck (48% cumulative dead)
  1.90,    // lane 3  — real profit, only 37% of players ever cash here
  2.80,    // lane 4  — 27% survive this far
  4.20,    // lane 5  — 20% — starting to feel exciting
  6.50,    // lane 6  — 15%
  10.50,   // lane 7  — 11%
  17.00,   // lane 8  —  8%
  28.00,   // lane 9  —  5%
  46.00,   // lane 10 — 3.5% — rare big win
  75.00,   // lane 11 — 2%
  125.00,  // lane 12 — 1%
  200.00,  // lane 13 — 0.4%
  320.00,  // lane 14 — 0.1% — jackpot territory
  500.00,  // lane 15 — display only, everyone dies here
];

const MIN_BET = 25;
const MAX_BET = 50000;
const MAX_LANE = 15;
// fatalLane = 16 means the game has no fatal lane (player can safely reach lane 15)
const NO_FATAL_LANE = 16;

// ─── Provably Fair (Web Crypto — Convex mutations; avoid crypto-js default import issues) ─

function generateServerSeed(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashSeed(seed: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(seed));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** CryptoJS.HmacSHA256(message, key) — message = serverSeed, key = salt */
async function hmacSha256Hex(message: string, key: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Calculates which lane is fatal for this server seed.
 *
 * Uses HMAC-SHA256(serverSeed, "coinrush-chicken").
 * Real casino feel: house wins the vast majority of the time,
 * but rare deep runs create genuine excitement.
 *
 * Distribution (sums to 100%):
 *   28% → lane 1   (die on first move — 1 in ~3.5)
 *   20% → lane 2    cumulative 48% dead
 *   15% → lane 3    cumulative 63%   ← 3x zone starts; only 37% ever reach it
 *   10% → lane 4    cumulative 73%
 *    7% → lane 5    cumulative 80%
 *    5% → lane 6    cumulative 85%
 *    4% → lane 7    cumulative 89%
 *    3% → lane 8    cumulative 92%
 *  2.5% → lane 9    cumulative 94.5%
 *    2% → lane 10   cumulative 96.5%
 *  1.5% → lane 11   cumulative 98%
 *    1% → lane 12   cumulative 99%
 *  0.6% → lane 13   cumulative 99.6%
 *  0.3% → lane 14   cumulative 99.9%
 *  0.1% → lane 15   cumulative 100%
 *
 * House edge: ~39% (lane 1 strategy), ~30% (lane 2), ~25% (lane 4), ~15% (lane 8+)
 * House always wins in aggregate; deep runners are the jackpot exception.
 */
async function calculateFatalLane(serverSeed: string): Promise<number> {
  const hash = await hmacSha256Hex(serverSeed, "coinrush-chicken");
  const h = parseInt(hash.slice(0, 8), 16);
  const v = h / 0xffffffff; // 0..1

  if (v < 0.28)  return 1;   // 28%
  if (v < 0.48)  return 2;   // 20%
  if (v < 0.63)  return 3;   // 15%
  if (v < 0.73)  return 4;   // 10%
  if (v < 0.80)  return 5;   //  7%
  if (v < 0.85)  return 6;   //  5%
  if (v < 0.89)  return 7;   //  4%
  if (v < 0.92)  return 8;   //  3%
  if (v < 0.945) return 9;   //  2.5%
  if (v < 0.965) return 10;  //  2%
  if (v < 0.980) return 11;  //  1.5%
  if (v < 0.990) return 12;  //  1%
  if (v < 0.996) return 13;  //  0.6%
  if (v < 0.999) return 14;  //  0.3%
  return MAX_LANE;            //  0.1% → die at lane 15
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMultiplierForLane(lane: number): number {
  if (lane < 0 || lane >= MULTIPLIERS.length) return 0;
  return MULTIPLIERS[lane];
}

async function awardBadgeIfNotOwned(
  ctx: any,
  userId: Id<"users">,
  badgeId: string
): Promise<void> {
  const existing = await ctx.db
    .query("user_badges")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .filter((q: any) => q.eq(q.field("badgeId"), badgeId))
    .first();
  if (existing) return;
  await ctx.db.insert("user_badges", { userId, badgeId, earnedAt: Date.now() });
  await ctx.db.insert("notifications", {
    userId,
    type: "badge_earned",
    title: "Yeni Rozet Kazandın!",
    message: badgeId === "road_runner"
      ? "Chicken Road'da 10. şeride ulaştın! 'Road Runner' rozeti kazandın."
      : "Chicken Road'da 15. şeride ulaştın! 'Untouchable' rozeti kazandın.",
    isRead: false,
    createdAt: Date.now(),
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export const startGame = mutation({
  args: {
    userId: v.id("users"),
    betAmount: v.number(),
    autoCashOutAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.status !== "active") throw new Error("Hesabınız aktif değil");
    if (args.betAmount < MIN_BET) throw new Error(`Minimum bahis ${MIN_BET} coin`);
    if (args.betAmount > MAX_BET) throw new Error(`Maksimum bahis ${MAX_BET} coin`);
    if (user.coins < args.betAmount) throw new Error("Yetersiz bakiye");

    // Ensure no active game exists
    const existingActive = await ctx.db
      .query("chicken_games")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
    if (existingActive) throw new Error("Aktif bir oyun zaten devam ediyor");

    const now = Date.now();
    const serverSeed = generateServerSeed();
    const serverSeedHash = await hashSeed(serverSeed);
    const fatalLane = await calculateFatalLane(serverSeed);

    // Deduct bet
    const coinsBefore = user.coins;
    const coinsAfter = coinsBefore - args.betAmount;
    await ctx.db.patch(args.userId, { coins: coinsAfter });

    // Transaction record
    await ctx.db.insert("transactions", {
      userId: args.userId,
      type: "chicken_bet",
      amount: -args.betAmount,
      balanceBefore: coinsBefore,
      balanceAfter: coinsAfter,
      note: `Chicken Road bahis: ${args.betAmount} coin`,
      createdAt: now,
    });

    const gameId = await ctx.db.insert("chicken_games", {
      userId: args.userId,
      betAmount: args.betAmount,
      serverSeed,
      serverSeedHash,
      fatalLane,
      currentLane: 0,
      status: "active",
      autoCashOutAt: args.autoCashOutAt,
      payout: 0,
      createdAt: now,
    });

    return { gameId, serverSeedHash };
  },
});

export const moveForward = mutation({
  args: {
    userId: v.id("users"),
    gameId: v.id("chicken_games"),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Oyun bulunamadı");
    if (game.userId !== args.userId) throw new Error("Bu oyun size ait değil");
    if (game.status !== "active") throw new Error("Oyun aktif değil");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const now = Date.now();

    // Anti-spam: minimum 600ms between moves
    if (game.lastMoveAt && now - game.lastMoveAt < 600) {
      throw new Error("Çok hızlı! Biraz bekle.");
    }

    const newLane = game.currentLane + 1;

    // Check for death
    if (newLane === game.fatalLane) {
      await ctx.db.patch(args.gameId, {
        currentLane: newLane,
        status: "dead",
        payout: 0,
        lastMoveAt: now,
      });

      await ctx.db.insert("transactions", {
        userId: args.userId,
        type: "chicken_death",
        amount: 0,
        balanceBefore: user.coins,
        balanceAfter: user.coins,
        note: `Chicken Road ölüm: Şerit ${newLane}`,
        createdAt: now,
      });

      await ctx.db.insert("game_sessions", {
        userId: args.userId,
        gameType: "chicken_road",
        betAmount: game.betAmount,
        result: "loss",
        payout: 0,
        coinsBefore: user.coins + game.betAmount,
        coinsAfter: user.coins,
        xpEarned: 10,
        createdAt: now,
      });

      // XP for playing
      const newXp = user.xp + 10;
      await ctx.db.patch(args.userId, {
        xp: newXp,
        level: Math.max(1, Math.floor(newXp / 1000) + 1),
        totalGamesPlayed: user.totalGamesPlayed + 1,
      });

      return {
        dead: true,
        newLane,
        multiplier: 0,
        payout: 0,
        serverSeed: game.serverSeed,
      };
    }

    // Safe move — update lane
    await ctx.db.patch(args.gameId, { currentLane: newLane, lastMoveAt: now });

    const multiplier = getMultiplierForLane(newLane);

    // Check auto cash-out
    if (game.autoCashOutAt && multiplier >= game.autoCashOutAt) {
      const rtpFactor = computeCasinoPayoutFactor(
        user.coins,
        user.totalEarned,
        user.totalSpent ?? 0
      );
      const payout = Math.floor(game.betAmount * multiplier * rtpFactor);
      const coinsBefore = user.coins;
      const coinsAfter = coinsBefore + payout;

      const xpBonus = newLane >= 10 ? 100 : 25;
      const newXp = user.xp + xpBonus;
      await ctx.db.patch(args.userId, {
        coins: coinsAfter,
        totalWins: user.totalWins + 1,
        totalEarned: user.totalEarned + payout,
        xp: newXp,
        level: Math.max(1, Math.floor(newXp / 1000) + 1),
        totalGamesPlayed: user.totalGamesPlayed + 1,
      });

      await ctx.db.insert("transactions", {
        userId: args.userId,
        type: "chicken_cashout",
        amount: payout,
        balanceBefore: coinsBefore,
        balanceAfter: coinsAfter,
        note: `Chicken Road auto cash-out: ${multiplier}x = ${payout} coin`,
        createdAt: now,
      });

      await ctx.db.insert("game_sessions", {
        userId: args.userId,
        gameType: "chicken_road",
        betAmount: game.betAmount,
        result: "win",
        payout,
        coinsBefore: coinsBefore - payout + game.betAmount,
        coinsAfter,
        xpEarned: xpBonus,
        createdAt: now,
      });

      await ctx.db.patch(args.gameId, {
        status: "cashed_out",
        cashOutLane: newLane,
        cashOutMultiplier: multiplier,
        payout,
      });

      if (payout > 50_000) {
        await ctx.scheduler.runAfter(0, internal.chickenRoad.sendBigWinNotifications, {
          winnerUserId: args.userId,
          payout,
          multiplier,
          lane: newLane,
        });
      }

      return {
        dead: false,
        autoCashedOut: true,
        newLane,
        multiplier,
        payout,
        serverSeed: game.serverSeed,
      };
    }

    return { dead: false, autoCashedOut: false, newLane, multiplier, payout: 0 };
  },
});

export const cashOut = mutation({
  args: {
    userId: v.id("users"),
    gameId: v.id("chicken_games"),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Oyun bulunamadı");
    if (game.userId !== args.userId) throw new Error("Bu oyun size ait değil");
    if (game.status !== "active") throw new Error("Oyun aktif değil");
    if (game.currentLane === 0) throw new Error("En az bir şerit geçmelisiniz");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const multiplier = getMultiplierForLane(game.currentLane);
    const rtpFactor = computeCasinoPayoutFactor(
      user.coins,
      user.totalEarned,
      user.totalSpent ?? 0
    );
    const payout = Math.floor(game.betAmount * multiplier * rtpFactor);
    const now = Date.now();
    const coinsBefore = user.coins;
    const coinsAfter = coinsBefore + payout;

    const xpBonus = game.currentLane >= 10 ? 100 : 25;
    const newXp = user.xp + xpBonus;
    await ctx.db.patch(args.userId, {
      coins: coinsAfter,
      totalWins: user.totalWins + 1,
      totalEarned: user.totalEarned + payout,
      xp: newXp,
      level: Math.max(1, Math.floor(newXp / 1000) + 1),
      totalGamesPlayed: user.totalGamesPlayed + 1,
    });

    await ctx.db.insert("transactions", {
      userId: args.userId,
      type: "chicken_cashout",
      amount: payout,
      balanceBefore: coinsBefore,
      balanceAfter: coinsAfter,
      note: `Chicken Road cash-out: ${game.currentLane}. şerit, ${multiplier}x = ${payout} coin`,
      createdAt: now,
    });

    await ctx.db.insert("game_sessions", {
      userId: args.userId,
      gameType: "chicken_road",
      betAmount: game.betAmount,
      result: "win",
      payout,
      coinsBefore: coinsBefore - payout + game.betAmount,
      coinsAfter,
      xpEarned: xpBonus,
      createdAt: now,
    });

    await ctx.db.patch(args.gameId, {
      status: "cashed_out",
      cashOutLane: game.currentLane,
      cashOutMultiplier: multiplier,
      payout,
    });

    // Badge awards
    if (game.currentLane >= 10) {
      await awardBadgeIfNotOwned(ctx, args.userId, "road_runner");
    }
    if (game.currentLane >= MAX_LANE) {
      await awardBadgeIfNotOwned(ctx, args.userId, "untouchable");
    }

    if (payout > 50_000) {
      await ctx.scheduler.runAfter(0, internal.chickenRoad.sendBigWinNotifications, {
        winnerUserId: args.userId,
        payout,
        multiplier,
        lane: game.currentLane,
      });
    }

    return {
      payout,
      multiplier,
      lane: game.currentLane,
      serverSeed: game.serverSeed,
    };
  },
});

// ─── Queries ──────────────────────────────────────────────────────────────────

export const getActiveGame = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const game = await ctx.db
      .query("chicken_games")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
    if (!game) return null;
    // Never expose serverSeed while game is active
    return {
      _id: game._id,
      betAmount: game.betAmount,
      serverSeedHash: game.serverSeedHash,
      currentLane: game.currentLane,
      status: game.status,
      autoCashOutAt: game.autoCashOutAt,
      payout: game.payout,
      createdAt: game.createdAt,
    };
  },
});

export const getRecentWins = query({
  args: {},
  handler: async (ctx) => {
    // Use by_status index to avoid full-table scan; then sort in-memory
    const games = await ctx.db
      .query("chicken_games")
      .withIndex("by_status", (q) => q.eq("status", "cashed_out"))
      .order("desc")
      .take(30);

    const results = await Promise.all(
      games.map(async (game) => {
        const user = await ctx.db.get(game.userId);
        return {
          id: game._id,
          username: user?.displayName ?? user?.username ?? "Oyuncu",
          avatar: user?.avatar ?? "🐔",
          payout: game.payout,
          multiplier: game.cashOutMultiplier ?? 0,
          lane: game.cashOutLane ?? 0,
          createdAt: game.createdAt,
        };
      })
    );
    return results;
  },
});

export const getMyStats = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const games = await ctx.db
      .query("chicken_games")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(200);

    const totalGames = games.length;
    const cashedOut = games.filter((g) => g.status === "cashed_out");
    const totalWon = cashedOut.reduce((sum, g) => sum + g.payout, 0);
    const bestLane = cashedOut.reduce((best, g) => Math.max(best, g.cashOutLane ?? 0), 0);
    const bestMultiplier = cashedOut.reduce(
      (best, g) => Math.max(best, g.cashOutMultiplier ?? 0),
      0
    );

    return { totalGames, totalWon, bestLane, bestMultiplier };
  },
});

export const getGameHistory = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const games = await ctx.db
      .query("chicken_games")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(10);

    return games.map((g) => ({
      id: g._id,
      betAmount: g.betAmount,
      status: g.status,
      cashOutLane: g.cashOutLane,
      cashOutMultiplier: g.cashOutMultiplier,
      payout: g.payout,
      serverSeedHash: g.serverSeedHash,
      // Reveal serverSeed only after game ends
      serverSeed: g.status !== "active" ? g.serverSeed : undefined,
      createdAt: g.createdAt,
    }));
  },
});

export const getChickenStats = query({
  args: {},
  handler: async (ctx) => {
    const games = await ctx.db
      .query("chicken_games")
      .withIndex("by_created")
      .order("desc")
      .take(1000);

    const total = games.length;
    const finished = games.filter((g) => g.status !== "active");
    const deaths = finished.filter((g) => g.status === "dead");
    const cashOuts = finished.filter((g) => g.status === "cashed_out");

    const totalBet = finished.reduce((sum, g) => sum + g.betAmount, 0);
    const totalPayout = cashOuts.reduce((sum, g) => sum + g.payout, 0);
    const avgLane =
      cashOuts.length > 0
        ? cashOuts.reduce((sum, g) => sum + (g.cashOutLane ?? 0), 0) / cashOuts.length
        : 0;

    // Find most fatal lane
    const laneDeathCount: Record<number, number> = {};
    for (const g of deaths) {
      const l = g.currentLane;
      laneDeathCount[l] = (laneDeathCount[l] ?? 0) + 1;
    }
    const mostFatalLane =
      Object.entries(laneDeathCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;

    const houseEdge =
      totalBet > 0 ? ((totalBet - totalPayout) / totalBet) * 100 : 0;

    return {
      totalGames: total,
      deathCount: deaths.length,
      cashOutCount: cashOuts.length,
      avgLaneReached: parseFloat(avgLane.toFixed(2)),
      mostFatalLane: Number(mostFatalLane),
      realizedEdgePercent: parseFloat(houseEdge.toFixed(2)),
    };
  },
});

// ─── Internal: Big Win Broadcast ─────────────────────────────────────────────

export const sendBigWinNotifications = internalMutation({
  args: {
    winnerUserId: v.id("users"),
    payout: v.number(),
    multiplier: v.number(),
    lane: v.number(),
  },
  handler: async (ctx, args) => {
    const winner = await ctx.db.get(args.winnerUserId);
    // Notify winner only; use broadcast flag so frontend can show a site-wide banner.
    // Avoids fanning out N inserts to every user in the database.
    await ctx.db.insert("notifications", {
      userId: args.winnerUserId,
      type: "chicken_big_win",
      title: "Chicken Road Büyük Kazanç!",
      message: `${args.lane}. şeritte ${args.multiplier.toFixed(2)}x ile ${args.payout.toLocaleString("tr-TR")} coin kazandın! 🐔`,
      isRead: false,
      data: {
        broadcast: true,
        username: winner?.displayName ?? winner?.username ?? "Bir oyuncu",
        payout: args.payout,
        multiplier: args.multiplier,
        lane: args.lane,
      },
      createdAt: Date.now(),
    });
  },
});
