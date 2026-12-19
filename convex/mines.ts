import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { computeCasinoPayoutFactor } from "./rtpHelper";

// ─── Constants ────────────────────────────────────────────────────────────────

const GRID_SIZE = 25; // 5×5
const MIN_BET = 10;
const MAX_BET = 100_000;

/**
 * House edge factor applied per gem revealed (~3% edge per pick).
 * This compounds: 5 gems → 0.97^5 ≈ 86% of fair value.
 * Combined with computeCasinoPayoutFactor, high-balance players earn much less.
 */
const HOUSE_EDGE_PER_STEP = 0.97;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Gross multiplier for k gems revealed with m mines in 25 cells.
 * Formula: ∏(i=0..k-1) [(25-i)/(25-m-i)] × 0.97
 */
function calcMultiplier(k: number, m: number): number {
  if (k === 0) return 1.0;
  let mult = 1.0;
  for (let i = 0; i < k; i++) {
    mult *= ((GRID_SIZE - i) / (GRID_SIZE - m - i)) * HOUSE_EDGE_PER_STEP;
  }
  return mult;
}

function generateMinePositions(count: number): number[] {
  const positions = Array.from({ length: GRID_SIZE }, (_, i) => i);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions.slice(0, count);
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/** Place a bet and start a new mines game. Deducts coins immediately. */
export const startGame = mutation({
  args: {
    userId: v.id("users"),
    betAmount: v.number(),
    mineCount: v.number(),
  },
  handler: async (ctx, args) => {
    const { userId, betAmount, mineCount } = args;

    if (betAmount < MIN_BET) throw new Error(`Minimum bahis ${MIN_BET} coin`);
    if (betAmount > MAX_BET) throw new Error(`Maksimum bahis ${MAX_BET.toLocaleString()} coin`);
    if (mineCount < 1 || mineCount > 24) throw new Error("Mayın sayısı 1-24 arasında olmalı");

    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.status === "banned") throw new Error("Hesabınız askıya alındı");
    if (user.coins < betAmount) throw new Error("Yetersiz bakiye");

    // Cancel any lingering active game
    const existing = await ctx.db
      .query("mines_games")
      .withIndex("by_user_status", (q) => q.eq("userId", userId).eq("status", "active"))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, { status: "lost", payout: 0 });
    }

    const now = Date.now();
    const coinsBefore = user.coins;

    await ctx.db.patch(userId, {
      coins: coinsBefore - betAmount,
      totalSpent: user.totalSpent + betAmount,
    });

    await ctx.db.insert("transactions", {
      userId,
      type: "mines_bet",
      amount: -betAmount,
      balanceBefore: coinsBefore,
      balanceAfter: coinsBefore - betAmount,
      note: `Mines başlangıç (${mineCount} mayın)`,
      createdAt: now,
    });

    const minePositions = generateMinePositions(mineCount);

    const gameId = await ctx.db.insert("mines_games", {
      userId,
      betAmount,
      mineCount,
      minePositions,
      revealedCells: [],
      status: "active",
      currentMultiplier: 1.0,
      payout: 0,
      createdAt: now,
    });

    return { gameId };
  },
});

/** Reveal a cell. Returns whether it's a mine and the new multiplier. */
export const revealCell = mutation({
  args: {
    gameId: v.id("mines_games"),
    userId: v.id("users"),
    cellIndex: v.number(),
  },
  handler: async (ctx, args) => {
    const { gameId, userId, cellIndex } = args;

    if (cellIndex < 0 || cellIndex >= GRID_SIZE) throw new Error("Geçersiz hücre");

    const game = await ctx.db.get(gameId);
    if (!game) throw new Error("Oyun bulunamadı");
    if (game.userId !== userId) throw new Error("Yetkisiz");
    if (game.status !== "active") throw new Error("Oyun zaten bitti");
    if (game.revealedCells.includes(cellIndex)) throw new Error("Bu hücre zaten açıldı");

    const isMine = game.minePositions.includes(cellIndex);
    const now = Date.now();

    if (isMine) {
      await ctx.db.patch(gameId, {
        status: "lost",
        payout: 0,
        revealedCells: [...game.revealedCells, cellIndex],
      });

      const user = await ctx.db.get(userId);
      if (user) {
        const xpEarned = Math.floor(game.betAmount / 20);
        await ctx.db.patch(userId, {
          totalGamesPlayed: user.totalGamesPlayed + 1,
          xp: user.xp + xpEarned,
          level: Math.max(1, Math.floor((user.xp + xpEarned) / 1000) + 1),
        });
        await ctx.db.insert("game_sessions", {
          userId,
          gameType: "mines",
          betAmount: game.betAmount,
          result: "loss",
          payout: 0,
          coinsBefore: user.coins + game.betAmount,
          coinsAfter: user.coins,
          xpEarned,
          createdAt: now,
        });
      }

      return {
        isMine: true as const,
        minePositions: game.minePositions,
        status: "lost" as const,
        payout: 0,
        multiplier: 0,
        revealedCells: [...game.revealedCells, cellIndex],
        coinsAfter: null as number | null,
      };
    }

    // Safe cell
    const newRevealed = [...game.revealedCells, cellIndex];
    const k = newRevealed.length;
    const newMultiplier = calcMultiplier(k, game.mineCount);
    const safeCells = GRID_SIZE - game.mineCount;

    // All gems found → auto cashout
    if (k >= safeCells) {
      const user = await ctx.db.get(userId);
      if (!user) throw new Error("Kullanıcı bulunamadı");

      const casinoFactor = computeCasinoPayoutFactor(user.coins, user.totalEarned, user.totalSpent ?? 0);
      const finalPayout = Math.floor(game.betAmount * newMultiplier * casinoFactor);

      await ctx.db.patch(gameId, {
        status: "won",
        payout: finalPayout,
        revealedCells: newRevealed,
        currentMultiplier: newMultiplier,
      });
      await ctx.db.patch(userId, {
        coins: user.coins + finalPayout,
        totalEarned: user.totalEarned + finalPayout,
        totalGamesPlayed: user.totalGamesPlayed + 1,
        totalWins: user.totalWins + 1,
      });
      await ctx.db.insert("transactions", {
        userId,
        type: "mines_win",
        amount: finalPayout,
        balanceBefore: user.coins,
        balanceAfter: user.coins + finalPayout,
        note: `Mines tam tarama: ${newMultiplier.toFixed(2)}x`,
        createdAt: now,
      });
      const xpEarned = Math.floor(game.betAmount / 10);
      await ctx.db.insert("game_sessions", {
        userId,
        gameType: "mines",
        betAmount: game.betAmount,
        result: "win",
        payout: finalPayout,
        coinsBefore: user.coins,
        coinsAfter: user.coins + finalPayout,
        xpEarned,
        createdAt: now,
      });
      await ctx.db.patch(userId, {
        xp: user.xp + xpEarned,
        level: Math.max(1, Math.floor((user.xp + xpEarned) / 1000) + 1),
      });

      return {
        isMine: false as const,
        minePositions: game.minePositions,
        status: "won" as const,
        payout: finalPayout,
        multiplier: newMultiplier,
        revealedCells: newRevealed,
        coinsAfter: user.coins + finalPayout,
      };
    }

    await ctx.db.patch(gameId, {
      revealedCells: newRevealed,
      currentMultiplier: newMultiplier,
    });

    return {
      isMine: false as const,
      minePositions: null as number[] | null,
      status: "active" as const,
      payout: null as number | null,
      multiplier: newMultiplier,
      revealedCells: newRevealed,
      coinsAfter: null as number | null,
    };
  },
});

/** Cash out winnings from an active game (at least 1 gem must be revealed). */
export const cashout = mutation({
  args: {
    gameId: v.id("mines_games"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const { gameId, userId } = args;

    const game = await ctx.db.get(gameId);
    if (!game) throw new Error("Oyun bulunamadı");
    if (game.userId !== userId) throw new Error("Yetkisiz");
    if (game.status !== "active") throw new Error("Oyun zaten bitti");
    if (game.revealedCells.length === 0) throw new Error("En az bir gem açmalısın");

    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const now = Date.now();
    const k = game.revealedCells.length;
    const grossMultiplier = calcMultiplier(k, game.mineCount);
    const casinoFactor = computeCasinoPayoutFactor(user.coins, user.totalEarned, user.totalSpent ?? 0);
    const finalPayout = Math.floor(game.betAmount * grossMultiplier * casinoFactor);

    await ctx.db.patch(gameId, {
      status: "won",
      payout: finalPayout,
      currentMultiplier: grossMultiplier,
    });
    await ctx.db.patch(userId, {
      coins: user.coins + finalPayout,
      totalEarned: user.totalEarned + finalPayout,
      totalGamesPlayed: user.totalGamesPlayed + 1,
      totalWins: user.totalWins + 1,
    });
    await ctx.db.insert("transactions", {
      userId,
      type: "mines_win",
      amount: finalPayout,
      balanceBefore: user.coins,
      balanceAfter: user.coins + finalPayout,
      note: `Mines cashout: ${grossMultiplier.toFixed(2)}x (${k} gem)`,
      createdAt: now,
    });
    const xpEarned = Math.floor(game.betAmount / 10);
    await ctx.db.insert("game_sessions", {
      userId,
      gameType: "mines",
      betAmount: game.betAmount,
      result: "win",
      payout: finalPayout,
      coinsBefore: user.coins,
      coinsAfter: user.coins + finalPayout,
      xpEarned,
      createdAt: now,
    });
    await ctx.db.patch(userId, {
      xp: user.xp + xpEarned,
      level: Math.max(1, Math.floor((user.xp + xpEarned) / 1000) + 1),
    });

    return {
      finalPayout,
      multiplier: grossMultiplier,
      minePositions: game.minePositions,
      coinsAfter: user.coins + finalPayout,
    };
  },
});

// ─── Queries ─────────────────────────────────────────────────────────────────

/** Get the user's currently active game (mine positions hidden). */
export const getActiveGame = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const game = await ctx.db
      .query("mines_games")
      .withIndex("by_user_status", (q) => q.eq("userId", args.userId).eq("status", "active"))
      .first();
    if (!game) return null;
    // Never expose mine positions while the game is active
    const { minePositions: _hidden, ...safe } = game;
    return { ...safe, minePositions: null as number[] | null };
  },
});

/** Get last N games for a user (mine positions revealed — game is over). */
export const getRecentGames = query({
  args: { userId: v.id("users"), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 10, 20);
    return await ctx.db
      .query("mines_games")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);
  },
});
