import { v } from "convex/values";
import CryptoJS from "crypto-js";
import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { weekStartFromMs } from "./timeUtils";

// Increased from 100ms → 500ms: reduces function invocations by 5x.
// The crash curve is deterministic (getMultiplierAtTime is pure), so the
// client interpolates smoothly; server ticks only resolve auto-cashouts.
const WAITING_MS = 10_000;
const STARTING_MS = 3_000;
const CRASHED_MS = 3_000;
const TICK_MS = 500;

function toHexHmac(seed: string, key: string): string {
  return CryptoJS.HmacSHA256(seed, key).toString(CryptoJS.enc.Hex);
}

function getHmacKey(): string {
  const key = process.env.AVIATOR_HMAC_SECRET;
  if (!key) {
    // Fail loudly in production so the operator knows to set the env var.
    console.error(
      "[Aviator] AVIATOR_HMAC_SECRET env var is not set. " +
      "Set it in Convex dashboard > Settings > Environment Variables."
    );
    throw new Error("Server configuration error: AVIATOR_HMAC_SECRET is not set.");
  }
  return key;
}

function generateServerSeed(): string {
  return CryptoJS.lib.WordArray.random(32).toString(CryptoJS.enc.Hex);
}

function hashSeed(seed: string): string {
  return CryptoJS.SHA256(seed).toString(CryptoJS.enc.Hex);
}

/**
 * Provably fair crash point calculation.
 * House edge: ~3%  → 1 in 33 rounds crash instantly at 1.00x.
 */
export function calculateCrashPoint(serverSeed: string): number {
  const hash = toHexHmac(serverSeed, getHmacKey());
  const h = parseInt(hash.slice(0, 8), 16);
  const e = 0x100000000;
  if (h % 33 === 0) return 1.0;
  const result = Math.floor((100 * e) / (e - h)) / 100;
  return Math.min(Math.max(1.0, result), 1000);
}

export function getMultiplierAtTime(elapsedMs: number): number {
  return parseFloat(Math.pow(Math.E, 0.00006 * elapsedMs).toFixed(2));
}

async function getLatestRound(ctx: any) {
  return await ctx.db.query("aviator_rounds").withIndex("by_created").order("desc").first();
}

async function updateLeaderboardBestMultiplier(
  ctx: any,
  userId: Id<"users">,
  multiplier: number,
  now: number
) {
  const weekStart = weekStartFromMs(now);
  const existing = await ctx.db
    .query("aviator_leaderboard_weekly")
    .withIndex("by_week_user", (q: any) => q.eq("weekStart", weekStart).eq("userId", userId))
    .first();
  if (!existing) {
    await ctx.db.insert("aviator_leaderboard_weekly", {
      weekStart,
      userId,
      bestMultiplier: multiplier,
      updatedAt: now,
    });
    return;
  }
  if (multiplier > existing.bestMultiplier) {
    await ctx.db.patch(existing._id, { bestMultiplier: multiplier, updatedAt: now });
  }
}

async function resolveSingleCashOut(ctx: any, bet: any, multiplier: number, now: number) {
  const already = await ctx.db.get(bet._id);
  if (!already || already.status !== "active") return null;

  const user = await ctx.db.get(already.userId);
  if (!user) return null;

  const payout = Math.floor(already.amount * multiplier);
  await ctx.db.patch(already._id, { cashedOutAt: multiplier, payout, status: "won" });

  const balanceBefore = user.coins;
  const balanceAfter = balanceBefore + payout;
  await ctx.db.patch(already.userId, {
    coins: balanceAfter,
    totalEarned: user.totalEarned + payout,
    totalGamesPlayed: user.totalGamesPlayed + 1,
    totalWins: user.totalWins + 1,
    xp: user.xp + 35,
  });

  await ctx.db.insert("transactions", {
    userId: already.userId,
    type: "aviator_cashout",
    amount: payout,
    balanceBefore,
    balanceAfter,
    note: `Aviator ${multiplier.toFixed(2)}x cash out`,
    createdAt: now,
  });

  const activity = await ctx.db
    .query("aviator_player_activity")
    .withIndex("by_round_user_slot", (q: any) =>
      q.eq("roundId", already.roundId).eq("userId", already.userId).eq("betSlot", already.betSlot)
    )
    .first();
  if (activity) {
    await ctx.db.patch(activity._id, { status: "won", cashedOutAt: multiplier });
  }

  await updateLeaderboardBestMultiplier(ctx, already.userId, multiplier, now);

  if (payout > 10_000) {
    await ctx.scheduler.runAfter(0, internal.aviator.sendBigWinNotification, {
      winnerUserId: already.userId,
      payout,
      multiplier,
    });
  }

  return { payout, multiplier };
}

async function resolveRoundInternally(ctx: any, roundId: Id<"aviator_rounds">, now: number) {
  const round = await ctx.db.get(roundId);
  if (!round || round.status === "crashed") return;
  await ctx.db.patch(roundId, { status: "crashed", crashedAt: now });

  const activeBets = await ctx.db
    .query("aviator_bets")
    .withIndex("by_round_status", (q: any) => q.eq("roundId", roundId).eq("status", "active"))
    .collect();

  for (const bet of activeBets) {
    await ctx.db.patch(bet._id, { status: "lost", payout: 0 });
    const user = await ctx.db.get(bet.userId);
    if (user) {
      await ctx.db.patch(bet.userId, {
        totalGamesPlayed: user.totalGamesPlayed + 1,
        xp: user.xp + 10,
      });
      await ctx.db.insert("transactions", {
        userId: bet.userId,
        type: "aviator_crash",
        amount: 0,
        balanceBefore: user.coins,
        balanceAfter: user.coins,
        note: `Aviator crash ${round.crashPoint.toFixed(2)}x`,
        createdAt: now,
      });
    }
    const activity = await ctx.db
      .query("aviator_player_activity")
      .withIndex("by_round_user_slot", (q: any) =>
        q.eq("roundId", roundId).eq("userId", bet.userId).eq("betSlot", bet.betSlot)
      )
      .first();
    if (activity) {
      await ctx.db.patch(activity._id, { status: "lost" });
    }
  }

  await ctx.scheduler.runAfter(CRASHED_MS, internal.aviator.startNewRound, {});
}

// ─── Public Queries ────────────────────────────────────────────────────────

export const getCurrentRound = query({
  args: {},
  handler: async (ctx) => {
    const round = await getLatestRound(ctx);
    if (!round) return null;
    // Never expose crashPoint or serverSeed while the round is still active.
    // Revealing these before the crash allows clients to time a perfect cash-out.
    // Only reveal after the round has crashed (provably-fair verification).
    const { crashPoint, serverSeed, ...safeFields } = round as any;
    if (round.status === "crashed") {
      return { ...safeFields, crashPoint, serverSeed };
    }
    return safeFields;
  },
});

export const getRoundActivity = query({
  args: { roundId: v.id("aviator_rounds") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("aviator_player_activity")
      .withIndex("by_round", (q) => q.eq("roundId", args.roundId))
      .collect();
  },
});

export const getRecentRounds = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const rounds = await ctx.db
      .query("aviator_rounds")
      .withIndex("by_created")
      .order("desc")
      .take(args.limit ?? 10);
    return rounds.filter((r: any) => r.status === "crashed");
  },
});

export const getMyBets = query({
  args: { userId: v.id("users"), roundId: v.id("aviator_rounds") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("aviator_bets")
      .withIndex("by_user_round", (q) =>
        q.eq("userId", args.userId).eq("roundId", args.roundId)
      )
      .collect();
  },
});

/**
 * Get user's Aviator stats.
 * Capped at the most recent 1000 bets to avoid unbounded collects.
 * For production, migrate to a maintained summary document.
 */
export const getMyStats = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    // Take most recent 1000 bets — avoids unbounded collect for active players
    const bets = await ctx.db
      .query("aviator_bets")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(1000);

    const won = bets.filter((b) => b.status === "won");
    const lost = bets.filter((b) => b.status === "lost");

    let best = 0;
    let avg = 0;
    if (won.length) {
      for (const b of won) {
        const v = b.cashedOutAt ?? 0;
        if (v > best) best = v;
        avg += v;
      }
      avg = avg / won.length;
    }

    const totalWon = won.reduce((s, b) => s + b.payout, 0);
    const totalLost = lost.reduce((s, b) => s + b.amount, 0);
    let biggestWin = 0;
    for (const b of won) {
      const diff = b.payout - b.amount;
      if (diff > biggestWin) biggestWin = diff;
    }

    // Count unique rounds without building a Set from thousands of IDs
    const roundSet = new Set<string>();
    for (const b of bets) roundSet.add(b.roundId.toString());

    return {
      totalRounds: roundSet.size,
      bestCashOut: parseFloat(best.toFixed(2)),
      avgCashOut: parseFloat(avg.toFixed(2)),
      totalWon: Math.round(totalWon),
      totalLost: Math.round(totalLost),
      biggestWin,
    };
  },
});

export const getWeeklyBestMultipliers = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const weekStart = weekStartFromMs();
    const rows = await ctx.db
      .query("aviator_leaderboard_weekly")
      .withIndex("by_week_multiplier", (q) => q.eq("weekStart", weekStart))
      .order("desc")
      .take(args.limit ?? 20);

    // Batch user fetches in parallel
    const users = await Promise.all(rows.map((r) => ctx.db.get(r.userId)));

    return rows
      .map((row, i) => {
        const user = users[i];
        if (!user) return null;
        return {
          userId: row.userId,
          username: user.username,
          avatar: (user as any).avatar ?? "🎰",
          bestMultiplier: row.bestMultiplier,
        };
      })
      .filter(Boolean);
  },
});

// ─── Mutations ─────────────────────────────────────────────────────────────

export const ensureGameRunning = mutation({
  args: {},
  handler: async (ctx) => {
    const latest = await getLatestRound(ctx);
    if (!latest) {
      await ctx.scheduler.runAfter(0, internal.aviator.startNewRound, {});
      return { started: true };
    }
    if (
      latest.status === "waiting" ||
      latest.status === "starting" ||
      latest.status === "flying"
    ) {
      return { started: false };
    }
    await ctx.scheduler.runAfter(0, internal.aviator.startNewRound, {});
    return { started: true };
  },
});

export const placeBet = mutation({
  args: {
    userId: v.id("users"),
    roundId: v.id("aviator_rounds"),
    betSlot: v.union(v.literal(1), v.literal(2)),
    amount: v.number(),
    autoCashOutAt: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round || round.status !== "waiting") throw new Error("Bets are closed");
    if (args.amount < 10 || args.amount > 5000) throw new Error("Bet must be 10-5000");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");
    if (user.coins < args.amount) throw new Error("Insufficient balance");

    const existing = await ctx.db
      .query("aviator_bets")
      .withIndex("by_user_round", (q) =>
        q.eq("userId", args.userId).eq("roundId", args.roundId)
      )
      .collect();
    if (existing.some((b) => b.betSlot === args.betSlot)) throw new Error("Slot already used");
    const totalPerRound = existing.reduce((s, b) => s + b.amount, 0) + args.amount;
    if (totalPerRound > 8000) throw new Error("Max total per round is 8000");

    const before = user.coins;
    const after = before - args.amount;
    await ctx.db.patch(args.userId, {
      coins: after,
      totalSpent: user.totalSpent + args.amount,
    });
    await ctx.db.insert("transactions", {
      userId: args.userId,
      type: "aviator_bet",
      amount: -args.amount,
      balanceBefore: before,
      balanceAfter: after,
      note: `Aviator bet slot ${args.betSlot}`,
      createdAt: Date.now(),
    });

    const betId = await ctx.db.insert("aviator_bets", {
      userId: args.userId,
      roundId: args.roundId,
      betSlot: args.betSlot,
      amount: args.amount,
      autoCashOutAt: args.autoCashOutAt ?? undefined,
      cashedOutAt: undefined,
      payout: 0,
      status: "active",
      createdAt: Date.now(),
    });

    // Batch equipped inventory + shop_items lookups in parallel
    const inventory = await ctx.db
      .query("user_inventory")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("isEquipped"), true))
      .collect();

    // Fetch all shop items in parallel instead of sequential loop
    const shopItems = await Promise.all(
      inventory.map((inv) =>
        ctx.db
          .query("shop_items")
          .withIndex("by_item_id", (q) => q.eq("id", inv.itemId))
          .first()
      )
    );

    let equippedFrame: string | undefined;
    let equippedUsernameColor: string | undefined;
    for (let i = 0; i < inventory.length; i++) {
      const item = shopItems[i];
      const inv = inventory[i];
      if (item?.category === "frame") equippedFrame = inv.itemId;
      if (item?.category === "username") equippedUsernameColor = inv.itemId;
    }

    const existingActivity = await ctx.db
      .query("aviator_player_activity")
      .withIndex("by_round_user_slot", (q) =>
        q.eq("roundId", args.roundId).eq("userId", args.userId).eq("betSlot", args.betSlot)
      )
      .first();
    if (!existingActivity) {
      await ctx.db.insert("aviator_player_activity", {
        roundId: args.roundId,
        userId: args.userId,
        username: user.username,
        equippedFrame,
        equippedUsernameColor,
        betSlot: args.betSlot,
        amount: args.amount,
        cashedOutAt: undefined,
        status: "betting",
        avatar: (user as any).avatar ?? "🎰",
        createdAt: Date.now(),
      });
    }

    const allRoundBets = await ctx.db
      .query("aviator_bets")
      .withIndex("by_round", (q) => q.eq("roundId", args.roundId))
      .collect();
    const uniqueUsers = new Set(allRoundBets.map((b) => b.userId.toString()));
    await ctx.db.patch(args.roundId, {
      participantCount: uniqueUsers.size,
      totalBetAmount: allRoundBets.reduce((s, b) => s + b.amount, 0),
    });

    return { betId, balanceAfter: after };
  },
});

export const cashOut = mutation({
  args: {
    userId: v.id("users"),
    roundId: v.id("aviator_rounds"),
    betSlot: v.union(v.literal(1), v.literal(2)),
  },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round || round.status !== "flying" || !round.startedAt)
      throw new Error("Round is not flying");
    const now = Date.now();
    const multiplier = getMultiplierAtTime(Math.max(0, now - round.startedAt));
    if (multiplier >= round.crashPoint) throw new Error("Plane already flew away");

    const bet = await ctx.db
      .query("aviator_bets")
      .withIndex("by_round_user_slot", (q) =>
        q.eq("roundId", args.roundId).eq("userId", args.userId).eq("betSlot", args.betSlot)
      )
      .first();
    if (!bet || bet.status !== "active") throw new Error("No active bet");

    const result = await resolveSingleCashOut(ctx, bet, multiplier, now);
    if (!result) throw new Error("Bet already resolved");
    return result;
  },
});

/** Refund and remove bet while round is still in waiting, if more than 1s remains before takeoff. */
export const cancelBet = mutation({
  args: {
    userId: v.id("users"),
    roundId: v.id("aviator_rounds"),
    betSlot: v.union(v.literal(1), v.literal(2)),
  },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round || round.status !== "waiting") {
      throw new Error("Bahis geri alınamaz");
    }
    const msLeft = round.createdAt + WAITING_MS - Date.now();
    if (msLeft <= 1000) {
      throw new Error("Geri çekmek için yeterli süre kalmadı");
    }

    const bet = await ctx.db
      .query("aviator_bets")
      .withIndex("by_round_user_slot", (q) =>
        q.eq("roundId", args.roundId).eq("userId", args.userId).eq("betSlot", args.betSlot)
      )
      .first();
    if (!bet || bet.status !== "active") {
      throw new Error("Aktif bahis yok");
    }

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const before = user.coins;
    const after = before + bet.amount;
    await ctx.db.patch(args.userId, {
      coins: after,
      totalSpent: Math.max(0, user.totalSpent - bet.amount),
    });

    await ctx.db.insert("transactions", {
      userId: args.userId,
      type: "aviator_bet",
      amount: bet.amount,
      balanceBefore: before,
      balanceAfter: after,
      note: `Aviator bahis iptali (slot ${args.betSlot})`,
      createdAt: Date.now(),
    });

    await ctx.db.delete(bet._id);

    const activity = await ctx.db
      .query("aviator_player_activity")
      .withIndex("by_round_user_slot", (q) =>
        q.eq("roundId", args.roundId).eq("userId", args.userId).eq("betSlot", args.betSlot)
      )
      .first();
    if (activity) await ctx.db.delete(activity._id);

    const allRoundBets = await ctx.db
      .query("aviator_bets")
      .withIndex("by_round", (q) => q.eq("roundId", args.roundId))
      .collect();
    const uniqueUsers = new Set(allRoundBets.map((b) => b.userId.toString()));
    await ctx.db.patch(args.roundId, {
      participantCount: uniqueUsers.size,
      totalBetAmount: allRoundBets.reduce((s, b) => s + b.amount, 0),
    });

    return { balanceAfter: after };
  },
});

// ─── Internal Mutations ────────────────────────────────────────────────────

export const startNewRound = internalMutation({
  args: {},
  handler: async (ctx) => {
    const latest = await getLatestRound(ctx);
    if (
      latest &&
      (latest.status === "waiting" ||
        latest.status === "starting" ||
        latest.status === "flying")
    )
      return;
    const serverSeed = generateServerSeed();
    const crashPoint = calculateCrashPoint(serverSeed);
    const roundId = await ctx.db.insert("aviator_rounds", {
      status: "waiting",
      crashPoint,
      serverSeed,
      serverSeedHash: hashSeed(serverSeed),
      startedAt: undefined,
      crashedAt: undefined,
      participantCount: 0,
      totalBetAmount: 0,
      createdAt: Date.now(),
    });
    await ctx.scheduler.runAfter(WAITING_MS, internal.aviator.startRound, { roundId });
  },
});

export const startRound = internalMutation({
  args: { roundId: v.id("aviator_rounds") },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round || round.status !== "waiting") return;
    await ctx.db.patch(args.roundId, { status: "starting" });
    await ctx.scheduler.runAfter(STARTING_MS, internal.aviator.flyRound, {
      roundId: args.roundId,
    });
  },
});

export const flyRound = internalMutation({
  args: { roundId: v.id("aviator_rounds") },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round || round.status !== "starting") return;
    const now = Date.now();
    await ctx.db.patch(args.roundId, { status: "flying", startedAt: now });
    const activity = await ctx.db
      .query("aviator_player_activity")
      .withIndex("by_round", (q) => q.eq("roundId", args.roundId))
      .collect();
    for (const row of activity) {
      if (row.status === "betting") await ctx.db.patch(row._id, { status: "flying" });
    }
    await ctx.scheduler.runAfter(TICK_MS, internal.aviator.tickRound, { roundId: args.roundId });
  },
});

export const tickRound = internalMutation({
  args: { roundId: v.id("aviator_rounds") },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round || round.status !== "flying" || !round.startedAt) return;
    const now = Date.now();
    const multiplier = getMultiplierAtTime(now - round.startedAt);

    const activeBets = await ctx.db
      .query("aviator_bets")
      .withIndex("by_round_status", (q) =>
        q.eq("roundId", args.roundId).eq("status", "active")
      )
      .collect();

    for (const bet of activeBets) {
      if (
        bet.autoCashOutAt &&
        multiplier >= bet.autoCashOutAt &&
        bet.autoCashOutAt < round.crashPoint
      ) {
        await resolveSingleCashOut(ctx, bet, bet.autoCashOutAt, now);
      }
    }

    if (multiplier >= round.crashPoint) {
      await resolveRoundInternally(ctx, args.roundId, now);
      return;
    }
    await ctx.scheduler.runAfter(TICK_MS, internal.aviator.tickRound, { roundId: args.roundId });
  },
});

/**
 * Big win notification — single document instead of per-user fan-out.
 * The frontend subscribes to a broadcast feed; no writes to every user.
 */
export const sendBigWinNotification = internalMutation({
  args: {
    winnerUserId: v.id("users"),
    payout: v.number(),
    multiplier: v.number(),
  },
  handler: async (ctx, args) => {
    const winner = await ctx.db.get(args.winnerUserId);
    const now = Date.now();
    // Notify the winner directly
    await ctx.db.insert("notifications", {
      userId: args.winnerUserId,
      type: "aviator_big_win",
      title: "Büyük Kazanç!",
      message: `${args.multiplier.toFixed(2)}x ile ${args.payout.toLocaleString("tr-TR")} coin kazandın!`,
      isRead: false,
      data: {
        type: "aviator_big_win",
        payout: args.payout,
        multiplier: args.multiplier,
        broadcast: true,
        username: winner?.username ?? "Bir oyuncu",
      },
      createdAt: now,
    });
  },
});

export const recoverState = internalMutation({
  args: {},
  handler: async (ctx) => {
    const round = await getLatestRound(ctx);
    if (!round) {
      await ctx.scheduler.runAfter(0, internal.aviator.startNewRound, {});
      return;
    }
    const now = Date.now();
    if (round.status === "waiting") {
      const elapsed = now - round.createdAt;
      await ctx.scheduler.runAfter(
        Math.max(0, WAITING_MS - elapsed),
        internal.aviator.startRound,
        { roundId: round._id }
      );
      return;
    }
    if (round.status === "starting") {
      const elapsed = now - round.createdAt - WAITING_MS;
      await ctx.scheduler.runAfter(
        Math.max(0, STARTING_MS - elapsed),
        internal.aviator.flyRound,
        { roundId: round._id }
      );
      return;
    }
    if (round.status === "flying") {
      if (!round.startedAt) {
        await ctx.scheduler.runAfter(0, internal.aviator.flyRound, { roundId: round._id });
        return;
      }
      const multiplier = getMultiplierAtTime(now - round.startedAt);
      if (multiplier >= round.crashPoint) {
        await resolveRoundInternally(ctx, round._id, now);
      } else {
        await ctx.scheduler.runAfter(0, internal.aviator.tickRound, { roundId: round._id });
      }
      return;
    }
    await ctx.scheduler.runAfter(0, internal.aviator.startNewRound, {});
  },
});
