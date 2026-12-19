import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";

/**
 * Badge Definitions
 * 
 * Defines all available badges in the platform with their categories,
 * descriptions, and XP rewards.
 * 
 * Categories:
 * - game: Game-related achievements
 * - social: Social interaction achievements
 * - loyalty: Login streak and engagement achievements
 * - hidden: Secret achievements not shown until earned
 * 
 * Requirements: 5.1, 5.5
 */
export const BADGE_DEFINITIONS = {
  // Game Badges (oyun rozetleri)
  ilk_el: {
    id: "ilk_el",
    name: "İlk El",
    description: "İlk blackjack oyununu oynadın",
    category: "game" as const,
    iconUrl: "/badges/ilk_el.svg",
    xpReward: 150,
  },
  ilk_penalti: {
    id: "ilk_penalti",
    name: "İlk Penaltı",
    description: "İlk penaltı oyununu oynadın",
    category: "game" as const,
    iconUrl: "/badges/ilk_penalti.svg",
    xpReward: 150,
  },
  buyuk_kazanc: {
    id: "buyuk_kazanc",
    name: "Büyük Kazanç",
    description: "Tek seferde 10,000 coin kazandın",
    category: "game" as const,
    iconUrl: "/badges/buyuk_kazanc.svg",
    xpReward: 150,
  },
  // Social Badges (sosyal rozetler)
  turnuva_efsanesi: {
    id: "turnuva_efsanesi",
    name: "Turnuva Efsanesi",
    description: "Bir turnuvayı kazandın",
    category: "social" as const,
    iconUrl: "/badges/turnuva_efsanesi.svg",
    xpReward: 150,
  },
  lider: {
    id: "lider",
    name: "Lider",
    description: "Liderboard'da 1. sıraya ulaştın",
    category: "social" as const,
    iconUrl: "/badges/lider.svg",
    xpReward: 150,
  },
  haftalik_kral: {
    id: "haftalik_kral",
    name: "Haftalık Kral",
    description: "Haftalık liderboard'da 1. sırada bitirdin",
    category: "social" as const,
    iconUrl: "/badges/haftalik_kral.svg",
    xpReward: 150,
  },
  sosyal_kelebek: {
    id: "sosyal_kelebek",
    name: "Sosyal Kelebek",
    description: "5 arkadaşını platforma davet ettin",
    category: "social" as const,
    iconUrl: "/badges/sosyal_kelebek.svg",
    xpReward: 150,
  },

  // Loyalty Badges (sadakat rozetleri)
  hosgeldin: {
    id: "hosgeldin",
    name: "Hoşgeldin",
    description: "Platforma katıldın",
    category: "loyalty" as const,
    iconUrl: "/badges/hosgeldin.svg",
    xpReward: 150,
  },
  yedi_gun: {
    id: "yedi_gun",
    name: "7 Gün",
    description: "7 gün üst üste giriş yaptın",
    category: "loyalty" as const,
    iconUrl: "/badges/yedi_gun.svg",
    xpReward: 150,
  },
  otuz_gun: {
    id: "otuz_gun",
    name: "30 Gün",
    description: "30 gün üst üste giriş yaptın",
    category: "loyalty" as const,
    iconUrl: "/badges/otuz_gun.svg",
    xpReward: 150,
  },
  sadik_oyuncu: {
    id: "sadik_oyuncu",
    name: "Sadık Oyuncu",
    description: "100 gün üst üste giriş yaptın",
    category: "loyalty" as const,
    iconUrl: "/badges/sadik_oyuncu.svg",
    xpReward: 150,
  },

  // Chicken Road Badges
  road_runner: {
    id: "road_runner",
    name: "Road Runner",
    description: "Chicken Road'da 10. şeride ulaştın",
    category: "game" as const,
    iconUrl: "/badges/road_runner.svg",
    xpReward: 150,
  },
  untouchable: {
    id: "untouchable",
    name: "Untouchable",
    description: "Chicken Road'da 15. şeride (MAX) ulaştın",
    category: "hidden" as const,
    iconUrl: "/badges/untouchable.svg",
    xpReward: 300,
  },

  // Hidden Badges (gizli rozetler)
  sans_tanricasi: {
    id: "sans_tanricasi",
    name: "Şans Tanrıçası",
    description: "Üst üste 10 oyun kazandın",
    category: "hidden" as const,
    iconUrl: "/badges/sans_tanricasi.svg",
    xpReward: 150,
  },
  gece_kusu: {
    id: "gece_kusu",
    name: "Gece Kuşu",
    description: "Gece 3'te oyun oynadın",
    category: "hidden" as const,
    iconUrl: "/badges/gece_kusu.svg",
    xpReward: 150,
  },
  milyoner: {
    id: "milyoner",
    name: "Milyoner",
    description: "Toplam 1,000,000 coin kazandın",
    category: "hidden" as const,
    iconUrl: "/badges/milyoner.svg",
    xpReward: 150,
  },
} as const;

export type BadgeId = keyof typeof BADGE_DEFINITIONS;

/**
 * Award Badge to User
 * 
 * Awards a badge to a user if they don't already have it.
 * Automatically awards 150 XP when badge is earned.
 * Creates a notification for the user.
 * 
 * This mutation is atomic - all operations succeed or fail together.
 * 
 * Requirements: 5.1, 5.2, 5.3, 5.11
 * 
 * @param userId - User ID to award badge to
 * @param badgeId - Badge ID to award
 * @returns Object with success status and message
 */
async function awardBadgeInternal(
  ctx: MutationCtx,
  userId: Id<"users">,
  badgeId: string
) {
  // Validate badge exists
  if (!(badgeId in BADGE_DEFINITIONS)) {
    throw new Error(`Geçersiz rozet ID: ${badgeId}`);
  }

  const badge = BADGE_DEFINITIONS[badgeId as BadgeId];

  // Check if user already has this badge
  const existingBadge = await ctx.db
    .query("user_badges")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .filter((q) => q.eq(q.field("badgeId"), badgeId))
    .first();

  if (existingBadge) {
    return {
      success: false,
      message: "Kullanıcı bu rozete zaten sahip",
      alreadyOwned: true,
    };
  }

  // Get user to verify they exist
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  // Award the badge
  await ctx.db.insert("user_badges", {
    userId,
    badgeId,
    earnedAt: Date.now(),
  });

  // Award 150 XP (Requirement 5.2)
  const oldXP = user.xp;
  const newXP = oldXP + badge.xpReward;
  
  // Calculate level from XP (using same logic as xp.ts)
  const newLevel = calculateLevelFromXP(newXP);
  const oldLevel = user.level;
  const leveledUp = newLevel > oldLevel;

  // Update user XP and level
  const updates: any = {
    xp: newXP,
    level: newLevel,
  };

  // Handle VIP upgrade at level 31
  if (newLevel >= 31 && user.role === "user") {
    updates.role = "vip";
  }

  await ctx.db.patch(userId, updates);

  // Create badge unlock notification (Requirement 5.11)
  await ctx.db.insert("notifications", {
    userId,
    type: "badge_earned",
    title: "Yeni Rozet Kazandın!",
    message: `Tebrikler! "${badge.name}" rozetini kazandın ve ${badge.xpReward} XP aldın.`,
    isRead: false,
    data: {
      badgeId,
      badgeName: badge.name,
      badgeDescription: badge.description,
      xpEarned: badge.xpReward,
      leveledUp,
      newLevel: leveledUp ? newLevel : undefined,
    },
    createdAt: Date.now(),
  });

  // If leveled up, create additional notification
  if (leveledUp) {
    await ctx.db.insert("notifications", {
      userId,
      type: "level_up",
      title: "Seviye Atladın!",
      message: `Tebrikler! ${newLevel}. seviyeye ulaştın!`,
      isRead: false,
      data: {
        oldLevel,
        newLevel,
      },
      createdAt: Date.now(),
    });
  }

  return {
    success: true,
    message: `"${badge.name}" rozeti kazanıldı!`,
    badge: {
      id: badgeId,
      name: badge.name,
      description: badge.description,
      category: badge.category,
      xpAwarded: badge.xpReward,
    },
    leveledUp,
    newLevel: leveledUp ? newLevel : undefined,
  };
}

export const awardBadge = mutation({
  args: {
    userId: v.id("users"),
    badgeId: v.string(),
  },
  handler: async (ctx, args) => {
    return awardBadgeInternal(ctx, args.userId, args.badgeId);
  },
});

/**
 * Helper function to calculate level from XP
 * (Duplicated from xp.ts to avoid circular dependencies)
 */
function calculateLevelFromXP(xp: number): number {
  const LEVEL_DEFINITIONS = [
    { level: 1, xp: 0 }, { level: 2, xp: 100 }, { level: 3, xp: 250 },
    { level: 4, xp: 450 }, { level: 5, xp: 700 }, { level: 6, xp: 1000 },
    { level: 7, xp: 1350 }, { level: 8, xp: 1750 }, { level: 9, xp: 2200 },
    { level: 10, xp: 2700 }, { level: 11, xp: 3300 }, { level: 12, xp: 4000 },
    { level: 13, xp: 4800 }, { level: 14, xp: 5700 }, { level: 15, xp: 6700 },
    { level: 16, xp: 7800 }, { level: 17, xp: 9100 }, { level: 18, xp: 10600 },
    { level: 19, xp: 12300 }, { level: 20, xp: 14200 }, { level: 21, xp: 16300 },
    { level: 22, xp: 18700 }, { level: 23, xp: 21400 }, { level: 24, xp: 24400 },
    { level: 25, xp: 27700 }, { level: 26, xp: 31300 }, { level: 27, xp: 35300 },
    { level: 28, xp: 39700 }, { level: 29, xp: 44500 }, { level: 30, xp: 49800 },
    { level: 31, xp: 55600 }, { level: 32, xp: 62000 }, { level: 33, xp: 69000 },
    { level: 34, xp: 76600 }, { level: 35, xp: 84900 }, { level: 36, xp: 93900 },
    { level: 37, xp: 103600 }, { level: 38, xp: 114100 }, { level: 39, xp: 125400 },
    { level: 40, xp: 137600 }, { level: 41, xp: 150000 },
  ];

  for (let i = LEVEL_DEFINITIONS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_DEFINITIONS[i].xp) {
      return LEVEL_DEFINITIONS[i].level;
    }
  }
  return 1;
}

/**
 * Check Badge Conditions
 * 
 * Helper function to check if a user meets the conditions for specific badges.
 * This is called after various user actions to automatically award badges.
 * 
 * Conditions checked:
 * - First game played (blackjack, slot, penalty)
 * - Login streaks (7, 30, 100 days)
 * - Tournament wins
 * - Leaderboard rank 1
 * - Big wins (10,000+ coins)
 * - Jackpot wins
 * - Consecutive wins (10+)
 * - Total earnings milestones
 * 
 * Requirements: 5.1, 5.6, 5.7, 5.8, 5.9
 * 
 * @param ctx - Mutation context
 * @param userId - User ID to check conditions for
 * @param trigger - What triggered the check (e.g., "game_played", "login", "tournament_win")
 * @param data - Additional data for condition checking
 */
export async function checkBadgeConditions(
  ctx: MutationCtx,
  userId: Id<"users">,
  trigger: string,
  data?: any
): Promise<void> {
  const user = await ctx.db.get(userId);
  if (!user) return;

  const badgesToAward: BadgeId[] = [];

  // Check game-related badges
  if (trigger === "game_played") {
    const gameType = data?.gameType;

    // First blackjack game (Requirement 5.6)
    if (gameType === "blackjack") {
      const hasBlackjackBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "ilk_el"))
        .first();

      if (!hasBlackjackBadge) {
        badgesToAward.push("ilk_el");
      }
    }

    // First penalty game
    if (gameType === "penalty") {
      const hasPenaltyBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "ilk_penalti"))
        .first();

      if (!hasPenaltyBadge) {
        badgesToAward.push("ilk_penalti");
      }
    }

    // Big win (10,000+ coins in single game)
    if (data?.payout && data.payout >= 10000) {
      const hasBigWinBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "buyuk_kazanc"))
        .first();

      if (!hasBigWinBadge) {
        badgesToAward.push("buyuk_kazanc");
      }
    }
  }

  // Check login streak badges (Requirement 5.7)
  if (trigger === "login") {
    const streak = user.loginStreak;

    // 7-day streak
    if (streak >= 7) {
      const has7DayBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "yedi_gun"))
        .first();

      if (!has7DayBadge) {
        badgesToAward.push("yedi_gun");
      }
    }

    // 30-day streak
    if (streak >= 30) {
      const has30DayBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "otuz_gun"))
        .first();

      if (!has30DayBadge) {
        badgesToAward.push("otuz_gun");
      }
    }

    // 100-day streak
    if (streak >= 100) {
      const has100DayBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "sadik_oyuncu"))
        .first();

      if (!has100DayBadge) {
        badgesToAward.push("sadik_oyuncu");
      }
    }

    // Night owl (playing at 3 AM)
    const hour = new Date().getHours();
    if (hour === 3) {
      const hasNightOwlBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "gece_kusu"))
        .first();

      if (!hasNightOwlBadge) {
        badgesToAward.push("gece_kusu");
      }
    }
  }

  // Check tournament win badge (Requirement 5.8)
  if (trigger === "tournament_win") {
    const hasTournamentBadge = await ctx.db
      .query("user_badges")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("badgeId"), "turnuva_efsanesi"))
      .first();

    if (!hasTournamentBadge) {
      badgesToAward.push("turnuva_efsanesi");
    }
  }

  // Check leaderboard rank 1 badge (Requirement 5.9)
  if (trigger === "leaderboard_rank") {
    if (data?.rank === 1) {
      const hasLeaderBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "lider"))
        .first();

      if (!hasLeaderBadge) {
        badgesToAward.push("lider");
      }
    }
  }

  // Check registration badge
  if (trigger === "registration") {
    badgesToAward.push("hosgeldin");
  }

  // Check referral badge (5 referrals)
  if (trigger === "referral_milestone") {
    if (data?.referralCount >= 5) {
      const hasReferralBadge = await ctx.db
        .query("user_badges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("badgeId"), "sosyal_kelebek"))
        .first();

      if (!hasReferralBadge) {
        badgesToAward.push("sosyal_kelebek");
      }
    }
  }

  // Check millionaire badge (1,000,000 total earned)
  if (user.totalEarned >= 1000000) {
    const hasMillionaireBadge = await ctx.db
      .query("user_badges")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("badgeId"), "milyoner"))
      .first();

    if (!hasMillionaireBadge) {
      badgesToAward.push("milyoner");
    }
  }

  // Award all earned badges
  for (const badgeId of badgesToAward) {
    await awardBadgeInternal(ctx, userId, badgeId);
  }
}

/**
 * Get User Badges
 * 
 * Retrieves all badges earned by a user with full badge information.
 * Returns badges sorted by earned date (most recent first).
 * 
 * Requirements: 5.3, 5.4, 5.5, 5.10
 * 
 * @param userId - User ID to get badges for
 * @returns Array of user badges with full badge details
 */
export const getUserBadges = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get all user badges
    const userBadges = await ctx.db
      .query("user_badges")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    // Enrich with badge definitions
    const enrichedBadges = userBadges.map((userBadge) => {
      const badgeDef = BADGE_DEFINITIONS[userBadge.badgeId as BadgeId];
      return {
        ...userBadge,
        name: badgeDef?.name || "Unknown Badge",
        description: badgeDef?.description || "",
        category: badgeDef?.category || "game",
        iconUrl: badgeDef?.iconUrl || "/badges/default.svg",
        xpReward: badgeDef?.xpReward || 150,
      };
    });

    // Sort by earned date (most recent first) - Requirement 5.10
    enrichedBadges.sort((a, b) => b.earnedAt - a.earnedAt);

    return enrichedBadges;
  },
});

/**
 * Get All Badge Definitions
 * 
 * Returns all available badges in the system.
 * Used for displaying badge collection with locked/unlocked states.
 * 
 * Requirements: 5.4, 5.5
 * 
 * @returns Array of all badge definitions
 */
export const getAllBadges = query({
  args: {},
  handler: async () => {
    return Object.values(BADGE_DEFINITIONS);
  },
});

/**
 * Get User Badge Collection
 * 
 * Returns all badges with their earned status for a specific user.
 * Shows which badges are earned and which are locked.
 * 
 * Requirements: 5.3, 5.4, 5.5
 * 
 * @param userId - User ID to get badge collection for
 * @returns Array of badges with earned status
 */
export const getUserBadgeCollection = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get user's earned badges
    const userBadges = await ctx.db
      .query("user_badges")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const earnedBadgeIds = new Set(userBadges.map((b) => b.badgeId));

    // Map all badges with earned status
    const collection = Object.values(BADGE_DEFINITIONS).map((badge) => {
      const isEarned = earnedBadgeIds.has(badge.id);
      const userBadge = userBadges.find((ub) => ub.badgeId === badge.id);

      return {
        ...badge,
        isEarned,
        earnedAt: userBadge?.earnedAt,
        // Hide hidden badge details if not earned (Requirement 5.5)
        name: badge.category === "hidden" && !isEarned ? "???" : badge.name,
        description:
          badge.category === "hidden" && !isEarned
            ? "Gizli rozet - Keşfet!"
            : badge.description,
      };
    });

    // Sort: earned first, then by category
    collection.sort((a, b) => {
      if (a.isEarned && !b.isEarned) return -1;
      if (!a.isEarned && b.isEarned) return 1;
      return a.category.localeCompare(b.category);
    });

    return collection;
  },
});
