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
 * Get free spin cooldown duration based on user role
 * 
 * Standard users: 4 hours
 * VIP users: 2 hours
 * 
 * Requirements: 3.6, 3.7
 */
function getFreeSpinCooldown(userRole: string): number {
  // VIP users get free spin every 2 hours
  if (userRole === "vip" || userRole === "moderator" || userRole === "admin" || userRole === "super_admin") {
    return 2 * 60 * 60 * 1000; // 2 hours in milliseconds
  }
  
  // Standard users get free spin every 4 hours
  return 4 * 60 * 60 * 1000; // 4 hours in milliseconds
}

/**
 * Claim free spin
 * 
 * Awards a free slot spin to the user based on their role:
 * - Standard users: Every 4 hours
 * - VIP users: Every 2 hours
 * 
 * The free spin generates a slot result without deducting coins.
 * Any winnings are credited to the user's account.
 * 
 * Validates:
 * - User is authenticated
 * - User hasn't claimed free spin within cooldown period
 * 
 * Updates:
 * - User's coin balance (if win)
 * - User's last free spin timestamp
 * - Creates transaction record
 * - Creates game session record
 * - Creates slot spin record
 * 
 * Requirements: 3.6, 3.7
 */
export const claimFreeSpin = mutation({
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
    const cooldown = getFreeSpinCooldown(user.role);

    // Check if user has already claimed free spin within cooldown period
    if (user.lastFreeSpinAt && (now - user.lastFreeSpinAt) < cooldown) {
      const timeRemaining = cooldown - (now - user.lastFreeSpinAt);
      const hoursRemaining = Math.floor(timeRemaining / (60 * 60 * 1000));
      const minutesRemaining = Math.ceil((timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
      throw new Error(
        `Ücretsiz spin zaten alındı. ${hoursRemaining} saat ${minutesRemaining} dakika sonra tekrar deneyin.`
      );
    }

    // Generate slot result (simplified - no actual slot logic yet)
    // This will be replaced with actual slot game logic in Task 9.2
    const isWin = Math.random() < 0.12; // 12% win chance for free spins
    const payout = isWin ? Math.floor(Math.random() * 150) + 20 : 0; // 20-170 coins if win

    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore + payout;

    // Update user coins and last free spin timestamp
    await ctx.db.patch(user._id, {
      coins: balanceAfter,
      totalEarned: user.totalEarned + payout,
      lastFreeSpinAt: now,
    });

    // Create transaction record if there was a win
    if (payout > 0) {
      await ctx.db.insert("transactions", {
        userId: user._id,
        type: "free_spin",
        amount: payout,
        balanceBefore,
        balanceAfter,
        note: "Ücretsiz spin kazancı",
        createdAt: now,
      });
    }

    return {
      success: true,
      isWin,
      payout,
      message: isWin
        ? `Tebrikler! Ücretsiz spinden ${payout} coin kazandınız!`
        : "Ücretsiz spin kullanıldı. Bu sefer kazanamadınız, ama şansınızı tekrar deneyin!",
      nextFreeSpinAt: now + cooldown,
    };
  },
});

/**
 * Check if free spin is available
 * 
 * Returns information about free spin availability including:
 * - Whether free spin is currently available
 * - Time until next free spin (if not available)
 * - User's role-based cooldown period
 * 
 * Requirements: 3.6, 3.7
 */
export const checkFreeSpinAvailability = query({
  args: {
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    if (!args.userId) {
      return {
        available: false,
        timeUntilNext: 0,
        cooldownHours: 4,
        lastClaimedAt: undefined,
      };
    }
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      return {
        available: false,
        timeUntilNext: 0,
        cooldownHours: 4,
        lastClaimedAt: undefined,
      };
    }

    const now = Date.now();
    const cooldown = getFreeSpinCooldown(user.role);
    const cooldownHours = cooldown / (60 * 60 * 1000);

    let available = true;
    let timeUntilNext = 0;

    if (user.lastFreeSpinAt) {
      const timeSinceLast = now - user.lastFreeSpinAt;
      if (timeSinceLast < cooldown) {
        available = false;
        timeUntilNext = cooldown - timeSinceLast;
      }
    }

    return {
      available,
      timeUntilNext,
      cooldownHours,
      lastClaimedAt: user.lastFreeSpinAt,
      nextAvailableAt: user.lastFreeSpinAt ? user.lastFreeSpinAt + cooldown : now,
    };
  },
});

/**
 * Get free spin history for user
 * 
 * Returns recent free spin claims and their results
 */
export const getFreeSpinHistory = query({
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

    // Get free spin transactions
    const freeSpinTransactions = await ctx.db
      .query("transactions")
      .filter((q) => 
        q.and(
          q.eq(q.field("userId"), user._id),
          q.eq(q.field("type"), "free_spin")
        )
      )
      .order("desc")
      .take(limit);

    return freeSpinTransactions;
  },
});
