import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx, internalMutation } from "./_generated/server";
import { Id, Doc } from "./_generated/dataModel";
import { getEquippedCosmeticsForUser } from "./cosmetics";
import { getWeekStart, getMonthStart } from "./timeUtils";

/**
 * Leaderboard System
 *
 * Implements three leaderboard types:
 * - Weekly: Resets every Monday 00:00, net coins (wins - losses)
 * - Monthly: Resets on 1st of month 00:00, net coins (wins - losses)
 * - All-time: Never resets, cumulative coins (wins only)
 *
 * Requirements: 10.1-10.16
 */

// Re-export for consumers that imported from here directly
export { getWeekStart, getMonthStart };

async function enrichLeaderboardEntries(
  ctx: QueryCtx,
  entries: Array<Doc<"leaderboard_weekly"> | Doc<"leaderboard_monthly"> | Doc<"leaderboard_alltime">>
) {
  // Batch all user fetches in parallel instead of sequential N+1 queries
  const users = await Promise.all(entries.map((e) => ctx.db.get(e.userId)));

  const result = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const user = users[i];
    if (!user) continue;

    const equippedCosmetics = await getEquippedCosmeticsForUser(ctx, entry.userId);

    result.push({
      ...entry,
      username: user.username,
      displayName: user.displayName,
      avatarId: user.avatarId,
      avatar: (user as any).avatar ?? "🎰",
      level: user.level,
      equippedCosmetics,
    });
  }
  return result;
}

/**
 * Update Leaderboard Score
 *
 * Updates user's score on all three leaderboards after a game.
 * - Weekly/Monthly: net coins (payout - betAmount)
 * - All-time: cumulative coins (only positive payouts)
 *
 * Uses composite indexes (by_user_week, by_user_month) to avoid post-filtering.
 *
 * Requirements: 10.1, 10.4, 10.5, 10.6
 */
export const updateLeaderboardScore = internalMutation({
  args: {
    userId: v.id("users"),
    netCoins: v.number(),
    grossCoins: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const weekStart = getWeekStart();
    const monthStart = getMonthStart();

    // Use composite indexes — no post-filtering needed
    const weeklyEntry = await ctx.db
      .query("leaderboard_weekly")
      .withIndex("by_user_week", (q) =>
        q.eq("userId", args.userId).eq("weekStart", weekStart)
      )
      .first();

    if (weeklyEntry) {
      await ctx.db.patch(weeklyEntry._id, {
        score: weeklyEntry.score + args.netCoins,
      });
    } else {
      await ctx.db.insert("leaderboard_weekly", {
        userId: args.userId,
        weekStart,
        score: args.netCoins,
        isVisible: true,
      });
    }

    const monthlyEntry = await ctx.db
      .query("leaderboard_monthly")
      .withIndex("by_user_month", (q) =>
        q.eq("userId", args.userId).eq("monthStart", monthStart)
      )
      .first();

    if (monthlyEntry) {
      await ctx.db.patch(monthlyEntry._id, {
        score: monthlyEntry.score + args.netCoins,
      });
    } else {
      await ctx.db.insert("leaderboard_monthly", {
        userId: args.userId,
        monthStart,
        score: args.netCoins,
        isVisible: true,
      });
    }

    if (args.grossCoins > 0) {
      const alltimeEntry = await ctx.db
        .query("leaderboard_alltime")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .first();

      if (alltimeEntry) {
        await ctx.db.patch(alltimeEntry._id, {
          score: alltimeEntry.score + args.grossCoins,
        });
      } else {
        await ctx.db.insert("leaderboard_alltime", {
          userId: args.userId,
          score: args.grossCoins,
          isVisible: true,
        });
      }
    }
  },
});

/**
 * Get Weekly Leaderboard
 *
 * Requirements: 10.1, 10.6, 10.7, 10.10
 */
export const getWeeklyLeaderboard = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;
    const weekStart = getWeekStart();

    const entries = await ctx.db
      .query("leaderboard_weekly")
      .withIndex("by_week_score", (q) => q.eq("weekStart", weekStart))
      .order("desc")
      .take(limit * 2);

    const visibleEntries = entries.filter((e) => e.isVisible).slice(0, limit);
    const enriched = await enrichLeaderboardEntries(ctx, visibleEntries);
    enriched.forEach((e, i) => { e.rank = i + 1; });
    return enriched;
  },
});

/**
 * Get Monthly Leaderboard
 *
 * Requirements: 10.1, 10.6, 10.10
 */
export const getMonthlyLeaderboard = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;
    const monthStart = getMonthStart();

    const entries = await ctx.db
      .query("leaderboard_monthly")
      .withIndex("by_month_score", (q) => q.eq("monthStart", monthStart))
      .order("desc")
      .take(limit * 2);

    const visibleEntries = entries.filter((e) => e.isVisible).slice(0, limit);
    const enriched = await enrichLeaderboardEntries(ctx, visibleEntries);
    enriched.forEach((e, i) => { e.rank = i + 1; });
    return enriched;
  },
});

/**
 * Get All-Time Leaderboard
 *
 * Requirements: 10.1, 10.6, 10.10
 */
export const getAllTimeLeaderboard = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    const entries = await ctx.db
      .query("leaderboard_alltime")
      .withIndex("by_score")
      .order("desc")
      .take(limit * 2);

    const visibleEntries = entries.filter((e) => e.isVisible).slice(0, limit);
    const enriched = await enrichLeaderboardEntries(ctx, visibleEntries);
    enriched.forEach((e, i) => { e.rank = i + 1; });
    return enriched;
  },
});

/**
 * Get User Rank
 *
 * Uses score-based range count instead of loading the entire leaderboard.
 * O(M) where M = number of users with a higher score, not O(N total).
 *
 * Requirements: 10.1, 10.7
 */
export const getUserRank = query({
  args: {
    userId: v.id("users"),
    type: v.union(v.literal("weekly"), v.literal("monthly"), v.literal("alltime")),
  },
  handler: async (ctx, args) => {
    const weekStart = getWeekStart();
    const monthStart = getMonthStart();

    let entry: Doc<"leaderboard_weekly"> | Doc<"leaderboard_monthly"> | Doc<"leaderboard_alltime"> | null = null;

    if (args.type === "weekly") {
      entry = await ctx.db
        .query("leaderboard_weekly")
        .withIndex("by_user_week", (q) =>
          q.eq("userId", args.userId).eq("weekStart", weekStart)
        )
        .first();
      if (!entry || !entry.isVisible) return null;

      const higherEntries = await ctx.db
        .query("leaderboard_weekly")
        .withIndex("by_week_score", (q) =>
          q.eq("weekStart", weekStart).gt("score", entry!.score)
        )
        .collect();
      const rank = higherEntries.filter((e) => e.isVisible).length + 1;
      return { rank, score: entry.score };

    } else if (args.type === "monthly") {
      entry = await ctx.db
        .query("leaderboard_monthly")
        .withIndex("by_user_month", (q) =>
          q.eq("userId", args.userId).eq("monthStart", monthStart)
        )
        .first();
      if (!entry || !entry.isVisible) return null;

      const higherEntries = await ctx.db
        .query("leaderboard_monthly")
        .withIndex("by_month_score", (q) =>
          q.eq("monthStart", monthStart).gt("score", entry!.score)
        )
        .collect();
      const rank = higherEntries.filter((e) => e.isVisible).length + 1;
      return { rank, score: entry.score };

    } else {
      entry = await ctx.db
        .query("leaderboard_alltime")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .first();
      if (!entry || !entry.isVisible) return null;

      const higherEntries = await ctx.db
        .query("leaderboard_alltime")
        .withIndex("by_score", (q) => q.gt("score", entry!.score))
        .collect();
      const rank = higherEntries.filter((e) => e.isVisible).length + 1;
      return { rank, score: entry.score };
    }
  },
});

/**
 * Hide From Leaderboard
 *
 * Requirements: 10.10, 10.11
 */
export const hideFromLeaderboard = mutation({
  args: {
    userId: v.id("users"),
    hidden: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const weekStart = getWeekStart();
    const monthStart = getMonthStart();

    const weeklyEntry = await ctx.db
      .query("leaderboard_weekly")
      .withIndex("by_user_week", (q) =>
        q.eq("userId", args.userId).eq("weekStart", weekStart)
      )
      .first();
    if (weeklyEntry) {
      await ctx.db.patch(weeklyEntry._id, { isVisible: !args.hidden });
    }

    const monthlyEntry = await ctx.db
      .query("leaderboard_monthly")
      .withIndex("by_user_month", (q) =>
        q.eq("userId", args.userId).eq("monthStart", monthStart)
      )
      .first();
    if (monthlyEntry) {
      await ctx.db.patch(monthlyEntry._id, { isVisible: !args.hidden });
    }

    const alltimeEntry = await ctx.db
      .query("leaderboard_alltime")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();
    if (alltimeEntry) {
      await ctx.db.patch(alltimeEntry._id, { isVisible: !args.hidden });
    }

    return {
      success: true,
      message: args.hidden ? "Liderboard'dan gizlendiniz" : "Liderboard'da görünür durumdasınız",
    };
  },
});

/**
 * Reset Weekly Leaderboard (Internal - Cron Job)
 *
 * Requirements: 10.2
 */
export const resetWeeklyLeaderboard = internalMutation({
  args: {},
  handler: async (_ctx) => {
    const previousWeekStart = getWeekStart(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
    console.log(`Weekly leaderboard reset completed. Previous week: ${previousWeekStart}`);
    return { success: true, previousWeekStart, message: "Haftalık liderboard sıfırlandı" };
  },
});

/**
 * Reset Monthly Leaderboard (Internal - Cron Job)
 *
 * Requirements: 10.3
 */
export const resetMonthlyLeaderboard = internalMutation({
  args: {},
  handler: async (_ctx) => {
    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthStart = getMonthStart(previousMonth);
    console.log(`Monthly leaderboard reset completed. Previous month: ${previousMonthStart}`);
    return { success: true, previousMonthStart, message: "Aylık liderboard sıfırlandı" };
  },
});

/**
 * Distribute Weekly Prizes (Internal - Cron Job)
 *
 * Parallelized: user fetches and writes are batched for speed.
 *
 * Requirements: 10.12, 10.13, 10.14
 */
export const distributeWeeklyPrizes = internalMutation({
  args: {},
  handler: async (ctx) => {
    const previousWeekStart = getWeekStart(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

    const entries = await ctx.db
      .query("leaderboard_weekly")
      .withIndex("by_week_score", (q) => q.eq("weekStart", previousWeekStart))
      .order("desc")
      .take(100);

    const visibleEntries = entries.filter((e) => e.isVisible).slice(0, 50);

    const prizes = [
      { rank: 1, coins: 20000, badge: "haftalik_kral" },
      { rank: 2, coins: 10000 },
      { rank: 3, coins: 7500 },
      { rank: 4, coins: 5000 },
      { rank: 5, coins: 4000 },
      { rank: 6, coins: 3500 },
      { rank: 7, coins: 3000 },
      { rank: 8, coins: 2500 },
      { rank: 9, coins: 2000 },
      { rank: 10, coins: 1500 },
      ...Array.from({ length: 10 }, (_, i) => ({ rank: 11 + i, coins: 1000 })),
      ...Array.from({ length: 10 }, (_, i) => ({ rank: 21 + i, coins: 750 })),
      ...Array.from({ length: 10 }, (_, i) => ({ rank: 31 + i, coins: 500 })),
      ...Array.from({ length: 10 }, (_, i) => ({ rank: 41 + i, coins: 250 })),
    ] as Array<{ rank: number; coins: number; badge?: string }>;

    // Batch user fetches in parallel
    const users = await Promise.all(visibleEntries.map((e) => ctx.db.get(e.userId)));
    const now = Date.now();

    let distributedCount = 0;

    // Process all winners in parallel
    await Promise.all(
      visibleEntries.map(async (entry, i) => {
        const user = users[i];
        const prize = prizes[i];
        if (!user || !prize) return;

        const rank = i + 1;

        await ctx.db.patch(entry.userId, {
          coins: user.coins + prize.coins,
          totalEarned: user.totalEarned + prize.coins,
        });

        await ctx.db.insert("transactions", {
          userId: entry.userId,
          type: "leaderboard_prize",
          amount: prize.coins,
          balanceBefore: user.coins,
          balanceAfter: user.coins + prize.coins,
          note: `Haftalık liderboard ${rank}. sıra ödülü`,
          createdAt: now,
        });

        if (rank === 1 && prize.badge) {
          const existingBadge = await ctx.db
            .query("user_badges")
            .withIndex("by_user", (q) => q.eq("userId", entry.userId))
            .filter((q) => q.eq(q.field("badgeId"), prize.badge))
            .first();
          if (!existingBadge) {
            await ctx.db.insert("user_badges", {
              userId: entry.userId,
              badgeId: prize.badge,
              earnedAt: now,
            });
          }
        }

        await ctx.db.insert("notifications", {
          userId: entry.userId,
          type: "leaderboard_prize",
          title: "Haftalık Liderboard Ödülü!",
          message: `Tebrikler! Haftalık liderboard'da ${rank}. sırada yer aldınız ve ${prize.coins} coin kazandınız!`,
          isRead: false,
          data: { rank, coins: prize.coins, badge: prize.badge, weekStart: previousWeekStart },
          createdAt: now,
        });

        distributedCount++;
      })
    );

    console.log(`Weekly prizes distributed to ${distributedCount} users for week ${previousWeekStart}`);
    return { success: true, distributedCount, weekStart: previousWeekStart, message: `${distributedCount} kullanıcıya ödül dağıtıldı` };
  },
});

/**
 * Check and Send Leaderboard Notifications
 *
 * Uses score-based range count instead of full leaderboard collect.
 *
 * Requirements: 10.15, 10.16
 */
export const checkLeaderboardNotifications = internalMutation({
  args: {
    userId: v.id("users"),
    type: v.union(v.literal("weekly"), v.literal("monthly")),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;

    const weekStart = getWeekStart();
    const monthStart = getMonthStart();

    let entry: Doc<"leaderboard_weekly"> | Doc<"leaderboard_monthly"> | null = null;

    if (args.type === "weekly") {
      entry = await ctx.db
        .query("leaderboard_weekly")
        .withIndex("by_user_week", (q) =>
          q.eq("userId", args.userId).eq("weekStart", weekStart)
        )
        .first();
      if (!entry || !entry.isVisible) return;
    } else {
      entry = await ctx.db
        .query("leaderboard_monthly")
        .withIndex("by_user_month", (q) =>
          q.eq("userId", args.userId).eq("monthStart", monthStart)
        )
        .first();
      if (!entry || !entry.isVisible) return;
    }

    // Score-based rank: count visible entries with higher score
    let rank: number;
    if (args.type === "weekly") {
      const higher = await ctx.db
        .query("leaderboard_weekly")
        .withIndex("by_week_score", (q) =>
          q.eq("weekStart", weekStart).gt("score", entry!.score)
        )
        .collect();
      rank = higher.filter((e) => e.isVisible).length + 1;
    } else {
      const higher = await ctx.db
        .query("leaderboard_monthly")
        .withIndex("by_month_score", (q) =>
          q.eq("monthStart", monthStart).gt("score", entry!.score)
        )
        .collect();
      rank = higher.filter((e) => e.isVisible).length + 1;
    }

    const now = Date.now();
    const period = args.type === "weekly" ? weekStart : monthStart;

    // Notify on first entry into top 100
    if (rank <= 100) {
      const existingNotification = await ctx.db
        .query("notifications")
        .filter((q) =>
          q.and(
            q.eq(q.field("userId"), args.userId),
            q.eq(q.field("type"), "leaderboard_top100"),
            q.eq(q.field("data.type"), args.type),
            q.eq(q.field("data.period"), period)
          )
        )
        .first();

      if (!existingNotification) {
        await ctx.db.insert("notifications", {
          userId: args.userId,
          type: "leaderboard_top100",
          title: "Top 100'e Girdiniz!",
          message: `Tebrikler! ${args.type === "weekly" ? "Haftalık" : "Aylık"} liderboard'da top 100'e girdiniz! Şu anki sıranız: ${rank}`,
          isRead: false,
          data: { type: args.type, rank, period },
          createdAt: now,
        });
      }
    }

    // Notify if overtaken in top 10
    if (rank <= 10) {
      const previousRank = entry.rank;
      if (previousRank && previousRank < rank) {
        await ctx.db.insert("notifications", {
          userId: args.userId,
          type: "leaderboard_overtaken",
          title: "Sıralama Değişti!",
          message: `${args.type === "weekly" ? "Haftalık" : "Aylık"} liderboard'da ${previousRank}. sıradan ${rank}. sıraya düştünüz.`,
          isRead: false,
          data: { type: args.type, previousRank, currentRank: rank, period },
          createdAt: now,
        });
      }
      await ctx.db.patch(entry._id, { rank });
    }
  },
});

/**
 * Coin Leaderboard — sorted by current coin balance (real-time)
 */
export const getCoinLeaderboard = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 100;

    const users = await ctx.db
      .query("users")
      .withIndex("by_coins", (q) => q)
      .order("desc")
      .filter((q) => q.eq(q.field("status"), "active"))
      .take(limit);

    // Sequential inventory lookups avoid bursting Convex with 100+ parallel subqueries
    // (prod was intermittently returning incomplete payloads vs local).
    const rows = [];
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const equippedCosmetics = await getEquippedCosmeticsForUser(ctx, user._id);
      rows.push({
        _id: user._id,
        userId: user._id,
        rank: i + 1,
        username: user.username,
        displayName: user.displayName,
        avatarId: user.avatarId ?? 1,
        avatar: (user as any).avatar ?? "🎰",
        level: user.level,
        score: user.coins,
        equippedCosmetics,
      });
    }

    return rows;
  },
});

/**
 * Aviator Weekly Best Multiplier Leaderboard
 * Parallelized user fetches.
 */
export const getAviatorBestMultiplierWeekly = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    const weekStart = getWeekStart();

    const rows = await ctx.db
      .query("aviator_leaderboard_weekly")
      .withIndex("by_week_multiplier", (q: any) => q.eq("weekStart", weekStart))
      .order("desc")
      .take(limit);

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
