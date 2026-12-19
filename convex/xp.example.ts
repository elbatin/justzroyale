/**
 * XP System Integration Examples
 * 
 * This file demonstrates how to integrate the XP system with game mutations.
 * These are example patterns - actual game implementations will vary.
 */

import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { api } from "./_generated/api";

/**
 * Example: Slot Game Integration
 * 
 * Shows how to award XP after a slot spin:
 * - 10 XP for playing (Requirement 4.1)
 * - Additional 25 XP for winning (Requirement 4.2)
 */
export const playSlotExample = mutation({
  args: {
    userId: v.id("users"),
    betAmount: v.number(),
  },
  handler: async (ctx, args) => {
    // Get user by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // ... Game logic here (deduct bet, generate result, calculate payout) ...
    const gameResult = {
      win: true, // Example result
      payout: 200,
    };

    // Award XP for playing (10 XP - Requirement 4.1)
    await ctx.runMutation(api.xp.addXP, {
      userId: user._id,
      amount: 10,
      source: "game_play",
    });

    // Award additional XP for winning (25 XP - Requirement 4.2)
    if (gameResult.win) {
      await ctx.runMutation(api.xp.addXP, {
        userId: user._id,
        amount: 25,
        source: "game_win",
      });
    }

    return gameResult;
  },
});

/**
 * Example: Daily Bonus Integration
 * 
 * Shows how to award XP when claiming daily bonus:
 * - 30 XP for daily bonus (Requirement 4.3)
 */
export const claimDailyBonusExample = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // ... Daily bonus logic here (check eligibility, calculate bonus) ...
    const bonusAmount = 100;

    // Award coins (using transactions.ts addCoins)
    // await addCoins(ctx, { ... });

    // Award XP for daily bonus (30 XP - Requirement 4.3)
    await ctx.runMutation(api.xp.addXP, {
      userId: user._id,
      amount: 30,
      source: "daily_bonus",
    });

    return {
      bonusAmount,
      xpAwarded: 30,
    };
  },
});

/**
 * Example: Task Completion Integration
 * 
 * Shows how to award XP when completing tasks:
 * - 100 XP for daily task (Requirement 4.4)
 * - 300 XP for weekly task (Requirement 4.5)
 */
export const completeTaskExample = mutation({
  args: {
    userId: v.id("users"),
    taskId: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    // Get user by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Get task
    const task = await ctx.db.get(args.taskId);
    if (!task) {
      throw new Error("Görev bulunamadı");
    }

    // ... Task completion logic here ...

    // Award XP based on task type
    const xpAmount = task.type === "daily" ? 100 : 300;
    const xpSource = task.type === "daily" ? "daily_task" : "weekly_task";

    await ctx.runMutation(api.xp.addXP, {
      userId: user._id,
      amount: xpAmount,
      source: xpSource as "daily_task" | "weekly_task",
    });

    return {
      taskCompleted: true,
      xpAwarded: xpAmount,
      coinReward: task.reward,
    };
  },
});

/**
 * Example: Badge Earned Integration
 * 
 * Shows how to award XP when earning a badge:
 * - 150 XP for badge earned
 */
export const awardBadgeExample = mutation({
  args: {
    userId: v.id("users"),
    badgeId: v.string(),
  },
  handler: async (ctx, args) => {
    // Get user by ID
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Check if user already has this badge
    const existingBadge = await ctx.db
      .query("user_badges")
      .filter((q) =>
        q.and(
          q.eq(q.field("userId"), user._id),
          q.eq(q.field("badgeId"), args.badgeId)
        )
      )
      .first();

    if (existingBadge) {
      throw new Error("Bu rozet zaten kazanılmış");
    }

    // Award badge
    await ctx.db.insert("user_badges", {
      userId: user._id,
      badgeId: args.badgeId,
      earnedAt: Date.now(),
    });

    // Award XP for badge (150 XP)
    await ctx.runMutation(api.xp.addXP, {
      userId: user._id,
      amount: 150,
      source: "badge_earned",
    });

    return {
      badgeAwarded: true,
      xpAwarded: 150,
    };
  },
});
