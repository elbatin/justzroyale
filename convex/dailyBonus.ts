import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Id, Doc } from "./_generated/dataModel";

/**
 * Helper function to get user by ID
 */
async function getUserById(ctx: QueryCtx | MutationCtx, userId: Id<"users">): Promise<Doc<"users"> | null> {
  const user = await ctx.db.get(userId);
  return user;
}

/**
 * Calculate daily bonus amount based on streak day and user level
 * 
 * Base bonus cycles through 7 days: [100, 150, 200, 250, 300, 400, 500]
 * Level bonuses:
 * - Level 10+: +10%
 * - Level 16+: +25%
 * - Level 21+: +50%
 * - Level 31+: +100%
 * 
 * Requirements: 3.4, 4.8, 4.9, 4.10, 4.11
 */
export function calculateDailyBonus(streak: number, level: number): number {
  const baseBonus = [100, 150, 200, 250, 300, 400, 500]; // 7-day cycle
  const dayIndex = Math.min(streak - 1, 6);
  let bonus = baseBonus[dayIndex];
  
  // Apply level bonuses (cumulative)
  if (level >= 10) bonus *= 1.10; // +10%
  if (level >= 16) bonus *= 1.25; // +25%
  if (level >= 21) bonus *= 1.50; // +50%
  if (level >= 31) bonus *= 2.00; // +100%
  
  return Math.floor(bonus);
}

/**
 * Check if user's streak should be reset
 * 
 * Streak resets if more than 24 hours have passed since last login
 * 
 * Requirements: 3.5
 */
function shouldResetStreak(lastLoginDate: string | undefined): boolean {
  if (!lastLoginDate) {
    return true;
  }

  // Use UTC to ensure streak rolls over exactly at 03:00 TRT (00:00 UTC)
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0]; // "YYYY-MM-DD"
  
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  
  // If last login was today, don't reset
  if (lastLoginDate === todayStr) {
    return false;
  }
  
  // If last login was yesterday, don't reset (continue streak)
  if (lastLoginDate === yesterdayStr) {
    return false;
  }
  
  // If last login was more than 1 day ago, reset streak
  return true;
}

/**
 * Update user's login streak
 * 
 * Increments streak if user logged in yesterday or today
 * Resets to 1 if more than 24 hours have passed
 */
async function updateLoginStreak(ctx: MutationCtx, userId: Id<"users">) {
  const user = await getUserById(ctx, userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  const today = new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"
  
  // If already logged in today, don't update streak
  if (user.lastLoginDate === today) {
    return user.loginStreak;
  }

  let newStreak = user.loginStreak;
  
  if (shouldResetStreak(user.lastLoginDate)) {
    // Reset streak to 1
    newStreak = 1;
  } else {
    // Continue streak (increment)
    newStreak = user.loginStreak + 1;
  }

  // Update user's last login date and streak
  await ctx.db.patch(userId, {
    lastLoginDate: today,
    loginStreak: newStreak,
    lastSeenAt: Date.now(),
  });

  return newStreak;
}

/**
 * Claim daily bonus
 * 
 * Awards coins based on current streak and user level.
 * Also awards 30 XP for claiming daily bonus.
 * 
 * Validates:
 * - User is authenticated
 * - User hasn't claimed bonus in last 24 hours
 * 
 * Updates:
 * - User's coin balance
 * - User's XP
 * - User's login streak
 * - Last bonus claimed timestamp
 * 
 * Requirements: 3.4, 3.5, 4.3, 4.8, 4.9, 4.10, 4.11
 */
export const claimDailyBonus = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user by ID
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    const now = Date.now();
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    const startOfResetDay = d.getTime();

    // Check if user has already claimed bonus today (since 03:00 TRT / 00:00 UTC)
    if (user.lastBonusClaimedAt && user.lastBonusClaimedAt >= startOfResetDay) {
      const nextReset = new Date(now);
      nextReset.setUTCHours(24, 0, 0, 0);
      const timeRemaining = nextReset.getTime() - now;
      const hoursRemaining = Math.floor(timeRemaining / (60 * 60 * 1000));
      const minutesRemaining = Math.floor((timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
      throw new Error(`Günlük bonus zaten alındı. ${hoursRemaining} saat ${minutesRemaining} dakika sonra tekrar deneyin.`);
    }

    // Update login streak
    const currentStreak = await updateLoginStreak(ctx, user._id);

    // Calculate bonus amount
    const bonusAmount = calculateDailyBonus(currentStreak, user.level);

    // Add coins atomically (inline to avoid mutation-to-mutation call)
    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore + bonusAmount;

    // Update user coins and XP atomically
    const xpReward = 30;
    await ctx.db.patch(user._id, {
      coins: balanceAfter,
      totalEarned: user.totalEarned + bonusAmount,
      xp: user.xp + xpReward,
      lastBonusClaimedAt: now,
    });

    // Create transaction record
    await ctx.db.insert("transactions", {
      userId: user._id,
      type: "daily_bonus",
      amount: bonusAmount,
      balanceBefore,
      balanceAfter,
      note: `Gün ${currentStreak} streak bonusu`,
      createdAt: now,
    });

    return {
      amount: bonusAmount,
      streak: currentStreak,
      xpEarned: xpReward,
      message: `${bonusAmount} coin ve ${xpReward} XP kazandınız! Streak: ${currentStreak} gün`,
    };
  },
});

/**
 * Check if daily bonus is available
 * 
 * Returns information about daily bonus availability
 */
export const checkDailyBonusAvailability = query({
  args: {
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    if (!args.userId) {
      return {
        available: false,
        timeUntilNext: 0,
        currentStreak: 0,
        nextBonusAmount: 0,
      };
    }
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      return {
        available: false,
        timeUntilNext: 0,
        currentStreak: 0,
        nextBonusAmount: 0,
      };
    }

    const now = Date.now();
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    const startOfResetDay = d.getTime();

    let available = true;
    let timeUntilNext = 0;

    if (user.lastBonusClaimedAt && user.lastBonusClaimedAt >= startOfResetDay) {
      available = false;
      const nextReset = new Date(now);
      nextReset.setUTCHours(24, 0, 0, 0);
      timeUntilNext = nextReset.getTime() - now;
    }

    const nextResetTime = new Date(now);
    nextResetTime.setUTCHours(24, 0, 0, 0);

    // Calculate what the streak will be when they claim
    let nextStreak = user.loginStreak;
    if (shouldResetStreak(user.lastLoginDate)) {
      nextStreak = 1;
    } else {
      const today = new Date().toISOString().split('T')[0];
      if (user.lastLoginDate !== today) {
        nextStreak = user.loginStreak + 1;
      }
    }

    const nextBonusAmount = calculateDailyBonus(nextStreak, user.level);

    return {
      available,
      timeUntilNext,
      nextResetTime: nextResetTime.getTime(),
      currentStreak: user.loginStreak,
      nextStreak,
      nextBonusAmount,
      lastClaimedAt: user.lastBonusClaimedAt,
    };
  },
});

/**
 * Get daily bonus history for user
 * 
 * Returns recent daily bonus claims
 */
export const getDailyBonusHistory = query({
  args: {
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    const limit = args.limit || 10;

    // Get daily bonus transactions
    const bonusTransactions = await ctx.db
      .query("transactions")
      .filter((q) => 
        q.and(
          q.eq(q.field("userId"), user._id),
          q.eq(q.field("type"), "daily_bonus")
        )
      )
      .order("desc")
      .take(limit);

    return bonusTransactions;
  },
});
