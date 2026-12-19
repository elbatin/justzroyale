import { v } from "convex/values";
import { query } from "./_generated/server";

/**
 * Game Statistics & History
 *
 * Requirements: 26.1-26.12
 */

const GAME_TYPES = ["blackjack", "penalty", "chicken_road"] as const;
type GameType = (typeof GAME_TYPES)[number];

interface GameTypeStat {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  totalCoinsWon: number;
  totalCoinsLost: number;
  biggestWin: number;
}

/**
 * Get User Game History (paginated, 20 per page)
 *
 * Uses by_user_created composite index for ordered, index-only pagination.
 *
 * Requirements: 26.1, 26.2
 */
export const getUserGameHistory = query({
  args: {
    userId: v.id("users"),
    gameType: v.optional(
      v.union(v.literal("blackjack"), v.literal("penalty"), v.literal("chicken_road"))
    ),
    page: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const PAGE_SIZE = 20;
    const page = args.page ?? 0;

    // Fetch a reasonable window; by_user_created orders by createdAt desc
    const MAX_FETCH = 500;
    let sessions = await ctx.db
      .query("game_sessions")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(MAX_FETCH);

    if (args.gameType) {
      sessions = sessions.filter((s) => s.gameType === args.gameType);
    }

    const total = sessions.length;
    const paginated = sessions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    return {
      sessions: paginated,
      total,
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
      hasMore: (page + 1) * PAGE_SIZE < total,
    };
  },
});

/**
 * Get User Game Stats (per game type)
 *
 * Single-pass O(N) aggregation instead of multiple filter/reduce passes.
 *
 * Requirements: 26.3-26.7
 */
export const getUserGameStats = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const sessions = await ctx.db
      .query("game_sessions")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(2000); // Cap at recent 2000 sessions for display

    // Initialize per-game-type stat buckets
    const statsMap = new Map<string, GameTypeStat>(
      GAME_TYPES.map((gt) => [
        gt,
        { totalGames: 0, wins: 0, losses: 0, winRate: 0, totalCoinsWon: 0, totalCoinsLost: 0, biggestWin: 0 },
      ])
    );

    let totalWins = 0;
    let currentStreak = 0;
    let streakBroken = false;
    let longestStreak = 0;
    let tempStreak = 0;

    // Single pass over sessions (already ordered desc by createdAt)
    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      const isWin = s.result === "win";
      const isLoss = s.result === "loss";

      // Overall counters
      if (isWin) totalWins++;

      // Current streak (from beginning of desc-ordered list = most recent)
      if (!streakBroken) {
        if (isWin) currentStreak++;
        else streakBroken = true;
      }

      // Per-game-type bucket
      const stat = statsMap.get(s.gameType);
      if (stat) {
        stat.totalGames++;
        if (isWin) {
          stat.wins++;
          stat.totalCoinsWon += s.payout;
          if (s.payout > stat.biggestWin) stat.biggestWin = s.payout;
        } else if (isLoss) {
          stat.losses++;
          stat.totalCoinsLost += s.betAmount;
        }
      }
    }

    // Compute longest streak in a separate asc pass (or asc slice)
    for (let i = sessions.length - 1; i >= 0; i--) {
      if (sessions[i].result === "win") {
        tempStreak++;
        if (tempStreak > longestStreak) longestStreak = tempStreak;
      } else {
        tempStreak = 0;
      }
    }

    // Compute winRates
    const byGameType: Record<string, GameTypeStat> = {};
    for (const [gt, stat] of statsMap.entries()) {
      stat.winRate =
        stat.totalGames > 0 ? Math.round((stat.wins / stat.totalGames) * 100) : 0;
      byGameType[gt] = stat;
    }

    return {
      overall: {
        totalGames: sessions.length,
        wins: totalWins,
        winRate:
          sessions.length > 0 ? Math.round((totalWins / sessions.length) * 100) : 0,
        currentStreak,
        longestStreak,
      },
      byGameType,
    };
  },
});
