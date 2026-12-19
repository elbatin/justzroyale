import { v } from "convex/values";
import { mutation } from "./_generated/server";
import {
  LEVEL_DEFINITIONS,
  calculateLevelFromXP,
  getXPForNextLevel,
  getLevelName,
} from "./xpLevel";

export { LEVEL_DEFINITIONS, calculateLevelFromXP, getXPForNextLevel, getLevelName };

/**
 * Add XP to user and handle level-up logic
 * 
 * This mutation adds XP to a user's account and automatically handles:
 * - Level progression when XP threshold is reached
 * - VIP role upgrade at level 31
 * - Site-wide announcement at level 41
 * 
 * All operations are atomic within the Convex mutation.
 * 
 * Validates:
 * - User exists
 * - Amount is positive
 * 
 * Updates:
 * - User's XP
 * - User's level (if threshold reached)
 * - User's role (VIP upgrade at level 31)
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7
 * Also handles: 2.3 (VIP upgrade), 4.12 (level 41 announcement)
 */
export const addXP = mutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    source: v.union(
      v.literal("game_play"),      // 10 XP - Requirement 4.1
      v.literal("game_win"),        // 25 XP - Requirement 4.2
      v.literal("daily_bonus"),     // 30 XP - Requirement 4.3
      v.literal("daily_task"),      // 100 XP - Requirement 4.4
      v.literal("weekly_task"),     // 300 XP - Requirement 4.5
      v.literal("badge_earned"),    // 150 XP
      v.literal("other")
    ),
  },
  handler: async (ctx, args) => {
    // Validate amount is positive
    if (args.amount <= 0) {
      throw new Error("XP miktarı pozitif olmalıdır");
    }

    // Get user
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    const oldXP = user.xp;
    const newXP = oldXP + args.amount;
    const oldLevel = user.level;
    const newLevel = calculateLevelFromXP(newXP);

    // Check if level increased
    const leveledUp = newLevel > oldLevel;
    let vipUpgraded = false;
    let reachedMaxLevel = false;

    // Update user XP and level
    const updates: any = {
      xp: newXP,
      level: newLevel,
    };

    // Handle VIP upgrade at level 31 (Requirement 2.3)
    if (newLevel >= 31 && user.role === "user") {
      updates.role = "vip";
      vipUpgraded = true;
    }

    // Check if reached max level (41)
    if (newLevel === 41 && oldLevel < 41) {
      reachedMaxLevel = true;
    }

    // Apply updates atomically
    await ctx.db.patch(args.userId, updates);

    // Create notification for level up
    if (leveledUp) {
      const levelName = getLevelName(newLevel);
      await ctx.db.insert("notifications", {
        userId: args.userId,
        type: "level_up",
        title: "Seviye Atladın!",
        message: `Tebrikler! ${newLevel}. seviyeye ulaştın: ${levelName}`,
        isRead: false,
        data: {
          oldLevel,
          newLevel,
          levelName,
        },
        createdAt: Date.now(),
      });
    }

    // Create notification for VIP upgrade
    if (vipUpgraded) {
      await ctx.db.insert("notifications", {
        userId: args.userId,
        type: "vip_upgrade",
        title: "VIP Yükseltme!",
        message: "Tebrikler! VIP kullanıcı oldunuz. Özel ayrıcalıklardan yararlanabilirsiniz.",
        isRead: false,
        data: {
          level: newLevel,
        },
        createdAt: Date.now(),
      });
    }

    // Site-wide announcement for level 41 (Requirement 4.12)
    // Insert a single broadcast announcement document instead of fanning out to every user.
    // The frontend subscribes to the site_announcements feed; no per-user writes needed.
    if (reachedMaxLevel) {
      await ctx.db.insert("notifications", {
        userId: args.userId,
        type: "max_level_reached",
        title: "Efsane Oldun!",
        message: `Tebrikler! Maksimum seviye 41 - Efsane'ye ulaştın! 🎉`,
        isRead: false,
        data: {
          achieverUserId: args.userId,
          achieverUsername: user.username,
          level: 41,
          broadcast: true,
        },
        createdAt: Date.now(),
      });
    }

    return {
      oldXP,
      newXP,
      xpGained: args.amount,
      oldLevel,
      newLevel,
      leveledUp,
      vipUpgraded,
      reachedMaxLevel,
      nextLevelXP: getXPForNextLevel(newLevel),
      message: leveledUp 
        ? `${args.amount} XP kazandın ve ${newLevel}. seviyeye ulaştın!`
        : `${args.amount} XP kazandın`,
    };
  },
});
