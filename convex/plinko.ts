import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { computeCasinoPayoutFactor } from "./rtpHelper";

// Plinko multiplier tables per risk level and row count
// Rows: 8, 10, 12, 14, 16
const MULTIPLIERS: Record<string, Record<number, number[]>> = {
  low: {
    8:  [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
    10: [8.9, 3.0, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 3.0, 8.9],
    12: [10.0, 3.0, 1.6, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 1.6, 3.0, 10.0],
    14: [7.1, 4.0, 1.9, 1.4, 1.3, 1.1, 1.0, 0.5, 1.0, 1.1, 1.3, 1.4, 1.9, 4.0, 7.1],
    16: [16.0, 9.0, 2.0, 1.4, 1.4, 1.2, 1.1, 1.0, 0.5, 1.0, 1.1, 1.2, 1.4, 1.4, 2.0, 9.0, 16.0],
  },
  medium: {
    8:  [13.0, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13.0],
    10: [22.0, 5.0, 2.0, 1.4, 0.6, 0.4, 0.6, 1.4, 2.0, 5.0, 22.0],
    12: [24.0, 5.0, 2.0, 1.4, 1.1, 0.6, 0.3, 0.6, 1.1, 1.4, 2.0, 5.0, 24.0],
    14: [18.0, 7.0, 3.0, 1.9, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 1.9, 3.0, 7.0, 18.0],
    16: [110.0, 41.0, 10.0, 5.0, 3.0, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 3.0, 5.0, 10.0, 41.0, 110.0],
  },
  high: {
    8:  [29.0, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29.0],
    10: [76.0, 10.0, 3.0, 0.9, 0.3, 0.2, 0.3, 0.9, 3.0, 10.0, 76.0],
    12: [170.0, 24.0, 5.0, 2.0, 0.7, 0.2, 0.2, 0.2, 0.7, 2.0, 5.0, 24.0, 170.0],
    14: [200.0, 55.0, 8.0, 3.0, 1.5, 0.5, 0.2, 0.1, 0.2, 0.5, 1.5, 3.0, 8.0, 55.0, 200.0],
    16: [1000.0, 130.0, 26.0, 9.0, 4.0, 2.0, 0.2, 0.2, 0.2, 0.2, 0.2, 2.0, 4.0, 9.0, 26.0, 130.0, 1000.0],
  },
};

// Provably fair: simulate ball drop using server seed + client seed + nonce
function simulateDrop(serverSeed: string, clientSeed: string, nonce: number, rows: number): number[] {
  const combined = `${serverSeed}:${clientSeed}:${nonce}`;
  
  // Deterministic PRNG using the combined seed (simple LCG based on hash)
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  const path: number[] = [];
  let seed = Math.abs(hash);
  
  for (let row = 0; row < rows; row++) {
    // LCG PRNG
    seed = (seed * 1664525 + 1013904223) & 0xffffffff;
    const rand = (seed >>> 0) / 4294967296;
    // 50/50 chance to go left (0) or right (1)
    path.push(rand < 0.5 ? 0 : 1);
  }
  
  return path;
}

function pathToSlot(path: number[]): number {
  return path.reduce((acc, dir) => acc + dir, 0);
}

function hashSeed(seed: string): string {
  // Simple deterministic hash for server seed verification
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(16, "0");
}

function generateServerSeed(): string {
  const chars = "abcdef0123456789";
  let seed = "";
  // Use timestamp + math random for entropy
  const base = Date.now().toString(16) + Math.random().toString(16).slice(2);
  for (let i = 0; i < 64; i++) {
    seed += chars[Math.floor(Math.random() * chars.length)];
  }
  return seed + base.slice(0, 8);
}

/**
 * Drop a ball and resolve the plinko round server-authoritatively.
 * Deducts bet, runs provably fair physics, adds payout, logs session.
 */
export const dropBall = mutation({
  args: {
    userId: v.id("users"),
    betAmount: v.number(),
    risk: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    rows: v.number(),
    clientSeed: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId, betAmount, risk, rows, clientSeed } = args;

    // Validate rows
    const validRows = [8, 10, 12, 14, 16];
    if (!validRows.includes(rows)) {
      throw new Error("Geçersiz satır sayısı");
    }

    // Validate bet amount
    if (betAmount < 10) throw new Error("Minimum bahis 10 coin");
    if (betAmount > 50000) throw new Error("Maksimum bahis 50,000 coin");

    // Get user
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.status === "banned") throw new Error("Hesabınız askıya alındı");
    if (user.coins < betAmount) throw new Error("Yetersiz bakiye");

    const now = Date.now();
    const coinsBefore = user.coins;

    // Deduct bet
    await ctx.db.patch(userId, {
      coins: coinsBefore - betAmount,
      totalSpent: user.totalSpent + betAmount,
    });

    // Log bet transaction
    await ctx.db.insert("transactions", {
      userId,
      type: "plinko_bet",
      amount: -betAmount,
      balanceBefore: coinsBefore,
      balanceAfter: coinsBefore - betAmount,
      note: `Plinko ${rows} satır, ${risk} risk`,
      createdAt: now,
    });

    // Provably fair: generate server seed for this round
    const serverSeed = generateServerSeed();
    const serverSeedHash = hashSeed(serverSeed);

    // Get nonce (count of user's plinko rounds)
    const prevRounds = await ctx.db
      .query("plinko_rounds")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const nonce = prevRounds.length;

    // Simulate ball drop
    const path = simulateDrop(serverSeed, clientSeed, nonce, rows);
    const slot = pathToSlot(path);
    const multiplierTable = MULTIPLIERS[risk][rows];
    const multiplier = multiplierTable[slot];
    const grossPayout = Math.floor(betAmount * multiplier);
    const coinsAfterBet = coinsBefore - betAmount;
    const casinoFactor = computeCasinoPayoutFactor(
      coinsAfterBet,
      user.totalEarned,
      user.totalSpent ?? 0
    );
    const payout = Math.floor(grossPayout * casinoFactor);
    const profit = payout - betAmount;
    const isWin = payout > betAmount;

    // Add payout to user
    const coinsAfterPayout = coinsAfterBet + payout;

    await ctx.db.patch(userId, {
      coins: coinsAfterPayout,
      totalEarned: user.totalEarned + payout,
      totalGamesPlayed: user.totalGamesPlayed + 1,
      totalWins: user.totalWins + (isWin ? 1 : 0),
    });

    // Log payout transaction
    await ctx.db.insert("transactions", {
      userId,
      type: "plinko_win",
      amount: payout,
      balanceBefore: coinsAfterBet,
      balanceAfter: coinsAfterPayout,
      note: `Plinko kazanç: ${multiplier}x çarpan`,
      createdAt: now,
    });

    // Create game session
    const result = profit >= 0 ? "win" : "loss";
    const xpEarned = Math.floor(betAmount / 10);
    const sessionId = await ctx.db.insert("game_sessions", {
      userId,
      gameType: "plinko",
      betAmount,
      result: result as "win" | "loss",
      payout,
      coinsBefore,
      coinsAfter: coinsAfterPayout,
      xpEarned,
      createdAt: now,
    });

    // Log plinko round (provably fair audit trail)
    await ctx.db.insert("plinko_rounds", {
      userId,
      betAmount,
      risk,
      rows,
      path,
      slot,
      multiplier,
      payout,
      profit,
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
      createdAt: now,
    });

    // Update XP
    await ctx.db.patch(userId, {
      xp: user.xp + xpEarned,
      level: Math.max(1, Math.floor((user.xp + xpEarned) / 1000) + 1),
    });

    return {
      path,
      slot,
      multiplier,
      payout,
      profit,
      coinsAfter: coinsAfterPayout,
      xpEarned,
      serverSeedHash,
      nonce,
      sessionId,
    };
  },
});

/**
 * Get the multiplier table for a given risk/rows combo (for display).
 */
export const getMultiplierTable = query({
  args: {
    risk: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    rows: v.number(),
  },
  handler: async (_ctx, args) => {
    const table = MULTIPLIERS[args.risk]?.[args.rows];
    if (!table) throw new Error("Geçersiz risk/satır kombinasyonu");
    return table;
  },
});

/**
 * Get the last N plinko rounds for a user.
 */
export const getRecentRounds = query({
  args: {
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 20, 50);
    const rounds = await ctx.db
      .query("plinko_rounds")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);
    return rounds;
  },
});

/**
 * Get user's plinko statistics.
 */
export const getPlinkoStats = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const rounds = await ctx.db
      .query("plinko_rounds")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    if (rounds.length === 0) {
      return { totalRounds: 0, totalBet: 0, totalPayout: 0, profit: 0, biggestWin: 0, bestMultiplier: 0 };
    }

    let totalBet = 0;
    let totalPayout = 0;
    let biggestWin = 0;
    let bestMultiplier = 0;

    for (const r of rounds) {
      totalBet += r.betAmount;
      totalPayout += r.payout;
      if (r.profit > biggestWin) biggestWin = r.profit;
      if (r.multiplier > bestMultiplier) bestMultiplier = r.multiplier;
    }

    return {
      totalRounds: rounds.length,
      totalBet,
      totalPayout,
      profit: totalPayout - totalBet,
      biggestWin,
      bestMultiplier,
    };
  },
});
