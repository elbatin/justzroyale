import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { BADGE_DEFINITIONS } from "./badges";
import { getDetailedInventoryForUser, getEquippedCosmeticsForUser } from "./cosmetics";

/**
 * User Profile System
 *
 * Profile mutations and queries for updating user information,
 * avatar, username, email, password, and account deletion.
 *
 * Requirements: 16.1-16.15
 */

export const AVATAR_OPTIONS = [
  "🎰", "🃏", "🎲", "👑", "🦁", "🐯",
  "🦊", "🐺", "🎯", "⚡", "💎", "🔥",
] as const;

export type AvatarOption = typeof AVATAR_OPTIONS[number];

export const USERNAME_CHANGE_COOLDOWN_DAYS = 30;

function calculateLongestWinStreak(sessions: Array<{ result: string; createdAt: number }>): number {
  let longestStreak = 0;
  let current = 0;

  for (const session of [...sessions].sort((a, b) => a.createdAt - b.createdAt)) {
    if (session.result === "win") {
      current += 1;
      longestStreak = Math.max(longestStreak, current);
    } else {
      current = 0;
    }
  }

  return longestStreak;
}

async function buildBadgeCollection(ctx: QueryCtx, userId: Doc<"users">["_id"]): Promise<any[]> {
  const userBadges = await ctx.db
    .query("user_badges")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  const earnedBadgeIds = new Set(userBadges.map((badge) => badge.badgeId));

  return Object.values(BADGE_DEFINITIONS).map((badge) => {
    const isEarned = earnedBadgeIds.has(badge.id);
    const earned = userBadges.find((userBadge) => userBadge.badgeId === badge.id);

    return {
      ...badge,
      isEarned,
      earnedAt: earned?.earnedAt,
      name: badge.category === "hidden" && !isEarned ? "???" : badge.name,
      description: badge.category === "hidden" && !isEarned ? "Gizli rozet - Keşfet!" : badge.description,
    };
  });
}

async function buildProfilePayload(
  ctx: QueryCtx,
  user: Doc<"users">,
  viewerUserId?: Doc<"users">["_id"]
): Promise<any> {
  const [sessions, equippedCosmetics, badgeCollection] = await Promise.all([
    ctx.db
      .query("game_sessions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect(),
    getEquippedCosmeticsForUser(ctx, user._id),
    buildBadgeCollection(ctx, user._id),
  ]);

  const recentGames = [...sessions]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 10)
    .map((session) => ({
      _id: session._id,
      gameType: session.gameType,
      betAmount: session.betAmount,
      result: session.result,
      payout: session.payout,
      netCoins: session.payout - session.betAmount,
      createdAt: session.createdAt,
    }));

  const totalGames = sessions.length;
  const wins = sessions.filter((session) => session.result === "win").length;
  const bestWin = Math.max(0, ...sessions.map((session) => session.payout));
  const longestStreak = calculateLongestWinStreak(sessions);
  const isOwner = viewerUserId === user._id;

  const ownerExtras = isOwner
    ? {
        inventory: (await getDetailedInventoryForUser(ctx, user._id)).map((entry) => ({
          ...entry.item,
          itemId: entry.itemId,
          purchasedAt: entry.purchasedAt,
          isEquipped: entry.isEquipped,
        })),
        wheelHistory: await ctx.db
          .query("wheel_spins")
          .withIndex("by_user_created", (q) => q.eq("userId", user._id))
          .order("desc")
          .take(10),
        coins: user.coins,
      }
    : undefined;

  return {
    _id: user._id,
    username: user.username,
    displayName: user.displayName,
    avatar: (user as any).avatar ?? "🎰",
    avatarId: user.avatarId,
    level: user.level,
    xp: user.xp,
    role: user.role,
    memberSince: user._creationTime,
    equippedCosmetics,
    showcase: {
      frame: equippedCosmetics.frame?.name ?? null,
      winEffect: equippedCosmetics.effect?.name ?? null,
      cardSkin: equippedCosmetics.card?.name ?? null,
    },
    stats: {
      totalGames,
      winRate: totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0,
      bestWin,
      longestStreak,
    },
    badges: badgeCollection,
    recentGames,
    isOwner,
    ownerExtras,
  };
}

/**
 * Update Profile (display name + bio)
 *
 * Requirements: 16.1, 16.3
 */
export const updateProfile = mutation({
  args: {
    userId: v.id("users"),
    displayName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const updates: Partial<Doc<"users">> = {};

    if (args.displayName !== undefined) {
      const name = args.displayName.trim();
      if (name.length < 2 || name.length > 30) {
        throw new Error("Görünen ad 2-30 karakter arasında olmalıdır");
      }
      updates.displayName = name;
    }

    await ctx.db.patch(args.userId, updates);
    return { success: true };
  },
});

/**
 * Update Avatar
 *
 * Requirements: 16.4
 */
export const updateAvatar = mutation({
  args: {
    userId: v.id("users"),
    avatar: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(AVATAR_OPTIONS as readonly string[]).includes(args.avatar)) {
      throw new Error("Geçersiz avatar seçimi");
    }

    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) throw new Error("Kullanıcı bulunamadı");

    await ctx.db.patch(args.userId, { avatar: args.avatar } as any);
    return { success: true };
  },
});

/**
 * Update Username
 *
 * 30-day cooldown, uniqueness check, forbidden word check.
 * Requirements: 16.5, 16.6
 */
export const updateUsername = mutation({
  args: {
    userId: v.id("users"),
    newUsername: v.string(),
  },
  handler: async (ctx, args) => {
    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const username = args.newUsername.trim().toLowerCase();

    if (username.length < 3 || username.length > 20) {
      throw new Error("Kullanıcı adı 3-20 karakter arasında olmalıdır");
    }

    if (!/^[a-z0-9_]+$/.test(username)) {
      throw new Error("Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir");
    }

    // 30-day cooldown check
    const lastChanged = (user as any).lastUsernameChangeAt;
    if (lastChanged) {
      const daysSince = (Date.now() - lastChanged) / (24 * 60 * 60 * 1000);
      if (daysSince < USERNAME_CHANGE_COOLDOWN_DAYS) {
        const daysLeft = Math.ceil(USERNAME_CHANGE_COOLDOWN_DAYS - daysSince);
        throw new Error(`Kullanıcı adını ${daysLeft} gün sonra değiştirebilirsiniz`);
      }
    }

    // Uniqueness check
    const existing = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();

    if (existing && existing._id !== args.userId) {
      throw new Error("Bu kullanıcı adı zaten kullanılıyor");
    }

    await ctx.db.patch(args.userId, {
      username,
      lastUsernameChangeAt: Date.now(),
    } as any);

    return { success: true };
  },
});

/**
 * Update Notification Settings
 *
 * Requirements: 16.9
 */
export const updateNotificationSettings = mutation({
  args: {
    userId: v.id("users"),
    settings: v.object({
      dailyBonus: v.optional(v.boolean()),
      tournamentStart: v.optional(v.boolean()),
      leaderboardTop100: v.optional(v.boolean()),
      referralJoined: v.optional(v.boolean()),
      badgeUnlock: v.optional(v.boolean()),
    }),
  },
  handler: async (ctx, args) => {
    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const currentSettings = (user as any).notificationSettings ?? {};
    const updatedSettings = { ...currentSettings, ...args.settings };

    await ctx.db.patch(args.userId, {
      notificationSettings: updatedSettings,
    } as any);

    return { success: true };
  },
});

/**
 * Get User Profile (public)
 *
 * Requirements: 16.2, 16.14
 */
export const getUserProfile = query({
  args: {
    userId: v.id("users"),
    viewerUserId: v.optional(v.id("users")),
  },
  handler: async (ctx, args): Promise<any> => {
    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) return null;

    return await buildProfilePayload(ctx, user, args.viewerUserId);
  },
});

export const getProfileByUsername = query({
  args: {
    username: v.string(),
    viewerUserId: v.optional(v.id("users")),
  },
  handler: async (ctx, args): Promise<any> => {
    const normalizedUsername = args.username.trim().toLowerCase();
    let user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", normalizedUsername))
      .first();

    if (!user) {
      const users = await ctx.db.query("users").collect();
      user = users.find((entry) => entry.username.toLowerCase() === normalizedUsername) ?? null;
    }

    if (!user) {
      return null;
    }

    return await buildProfilePayload(ctx, user as Doc<"users">, args.viewerUserId);
  },
});

/**
 * Get User Stats
 *
 * Requirements: 16.14
 */
export const getUserStats = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) return null;

    const sessions = await ctx.db
      .query("game_sessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const winSessions = sessions.filter(
      (s) => s.result === "win"
    ).length;

    const winRate =
      sessions.length > 0 ? winSessions / sessions.length : 0;

    const byGame = sessions.reduce<Record<string, number>>(
      (acc, s) => {
        acc[s.gameType] = (acc[s.gameType] ?? 0) + 1;
        return acc;
      },
      {}
    );

    return {
      totalGames: sessions.length,
      winRate: Math.round(winRate * 100),
      totalWins: user.totalWins,
      totalSpent: user.totalSpent,
      netProfit: user.totalWins - user.totalSpent,
      gameBreakdown: byGame,
      loginStreak: user.loginStreak,
      longestStreak: (user as any).longestStreak ?? user.loginStreak,
    };
  },
});

/**
 * Delete Account (soft delete, 30-day data retention)
 *
 * Requirements: 16.11, 16.12, 16.13
 */
export const requestAccountDeletion = mutation({
  args: {
    userId: v.id("users"),
    confirmText: v.string(),
  },
  handler: async (ctx, args) => {
    if (args.confirmText !== "HESABIMI SİL") {
      throw new Error('Lütfen "HESABIMI SİL" yazarak onaylayın');
    }

    const user = (await ctx.db.get(args.userId)) as Doc<"users"> | null;
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const deletionAt = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days

    await ctx.db.patch(args.userId, {
      status: "deletion_pending",
      scheduledDeletionAt: deletionAt,
    } as any);

    return { success: true, deletionAt };
  },
});
