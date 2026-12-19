import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { requireAdminSession, requireSession } from "./sessions";

/**
 * Admin Panel Backend
 *
 * All mutations require a valid session token belonging to an
 * admin / super_admin / moderator — the caller can no longer supply
 * an arbitrary adminId to impersonate a privileged user.
 *
 * Requirements: 12.1-12.18
 */

async function logAdminAction(
  ctx: any,
  adminId: string,
  action: string,
  targetUserId?: string,
  details?: { before?: any; after?: any; note?: string }
) {
  await ctx.db.insert("admin_logs", {
    adminId,
    action,
    targetUserId,
    details: details ?? {},
    createdAt: Date.now(),
  });
}

// ============================================================================
// Dashboard Metrics (Requirements 12.2, 12.3)
// ============================================================================

export const getDashboardMetrics = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;
    const last7d = now - 7 * 24 * 60 * 60 * 1000;

    const [allUsers, recentSessions, allTransactions, activeTournaments, aviatorRounds, aviatorBets, chickenGames] =
      await Promise.all([
        ctx.db.query("users").collect(),
        ctx.db.query("game_sessions").withIndex("by_created").order("desc").take(1000),
        ctx.db.query("transactions").withIndex("by_created").order("desc").take(500),
        ctx.db.query("tournaments").withIndex("by_status", (q: any) => q.eq("status", "active")).collect(),
        ctx.db.query("aviator_rounds").collect(),
        ctx.db.query("aviator_bets").collect(),
        ctx.db.query("chicken_games").withIndex("by_created").order("desc").take(1000),
      ]);

    const activeUsers = allUsers.filter((u) => u.lastSeenAt >= last24h).length;
    const newRegistrations = allUsers.filter((u) => u._creationTime >= last24h).length;
    const sessions24h = recentSessions.filter((s) => s.createdAt >= last24h).length;
    const sessions7d = recentSessions.filter((s) => s.createdAt >= last7d).length;
    const coinsDistributed = allTransactions
      .filter((t) => t.amount > 0 && t.createdAt >= last24h)
      .reduce((sum, t) => sum + t.amount, 0);
    const coinsBurned = allTransactions
      .filter((t) => t.amount < 0 && t.createdAt >= last24h)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const bannedUsers = allUsers.filter((u) => u.status === "banned").length;
    const suspendedUsers = allUsers.filter((u) => u.status === "suspended").length;
    const crashedRounds = aviatorRounds.filter((r) => r.status === "crashed");
    const avgCrashPoint = crashedRounds.length
      ? crashedRounds.reduce((s, r) => s + r.crashPoint, 0) / crashedRounds.length
      : 0;
    const totalAviatorBet = aviatorBets.reduce((s, b) => s + b.amount, 0);
    const totalAviatorPayout = aviatorBets.reduce((s, b) => s + b.payout, 0);
    const aviatorRealizedEdge =
      totalAviatorBet > 0
        ? ((totalAviatorBet - totalAviatorPayout) / totalAviatorBet) * 100
        : 0;

    return {
      users: { total: allUsers.length, active24h: activeUsers, newToday: newRegistrations, banned: bannedUsers, suspended: suspendedUsers },
      games: { sessions24h, sessions7d },
      economy: {
        coinsDistributed24h: coinsDistributed,
        coinsBurned24h: coinsBurned,
        netFlow: coinsDistributed - coinsBurned,
        inflationRate: coinsBurned > 0 ? ((coinsDistributed - coinsBurned) / coinsBurned) * 100 : 0,
      },
      tournaments: { active: activeTournaments.length },
      aviator: {
        totalRounds: aviatorRounds.length,
        averageCrashPoint: parseFloat(avgCrashPoint.toFixed(2)),
        realizedEdgePercent: parseFloat(aviatorRealizedEdge.toFixed(2)),
      },
      chickenRoad: (() => {
        const finished = chickenGames.filter((g) => g.status !== "active");
        const deaths = finished.filter((g) => g.status === "dead");
        const cashOuts = finished.filter((g) => g.status === "cashed_out");
        const totalBet = finished.reduce((s, g) => s + g.betAmount, 0);
        const totalPayout = cashOuts.reduce((s, g) => s + g.payout, 0);
        const avgLane = cashOuts.length
          ? cashOuts.reduce((s, g) => s + (g.cashOutLane ?? 0), 0) / cashOuts.length
          : 0;
        const laneDeaths: Record<number, number> = {};
        for (const g of deaths) {
          const l = g.currentLane;
          laneDeaths[l] = (laneDeaths[l] ?? 0) + 1;
        }
        const mostFatalLane =
          Object.entries(laneDeaths).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
        const edge = totalBet > 0 ? ((totalBet - totalPayout) / totalBet) * 100 : 0;
        return {
          totalGames: finished.length,
          deathCount: deaths.length,
          cashOutCount: cashOuts.length,
          avgLaneReached: parseFloat(avgLane.toFixed(2)),
          mostFatalLane: Number(mostFatalLane),
          realizedEdgePercent: parseFloat(edge.toFixed(2)),
        };
      })(),
    };
  },
});

// ============================================================================
// User Management (Requirements 12.6-12.11)
// ============================================================================

export const searchUsers = query({
  args: {
    sessionToken: v.string(),
    search: v.optional(v.string()),
    role: v.optional(v.string()),
    status: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    let users = await ctx.db.query("users").collect();

    if (args.search) {
      const q = args.search.toLowerCase();
      users = users.filter(
        (u) =>
          u.username.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.displayName.toLowerCase().includes(q)
      );
    }
    if (args.role) users = users.filter((u) => u.role === args.role);
    if (args.status) users = users.filter((u) => u.status === args.status);

    const limit = args.limit ?? 50;
    return users.slice(0, limit).map((u) => ({
      _id: u._id,
      username: u.username,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      status: u.status,
      coins: u.coins,
      level: u.level,
      totalGamesPlayed: u.totalGamesPlayed,
      lastSeenAt: u.lastSeenAt,
      _creationTime: u._creationTime,
    }));
  },
});

export const adjustUserCoins = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    amount: v.number(),
    note: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdminSession(ctx, args.sessionToken);

    if (args.note.trim().length < 5)
      throw new Error("Not en az 5 karakter olmalıdır");

    const target = (await ctx.db.get(args.targetUserId)) as Doc<"users"> | null;
    if (!target) throw new Error("Hedef kullanıcı bulunamadı");

    const balanceBefore = target.coins;
    const balanceAfter = target.coins + args.amount;
    if (balanceAfter < 0)
      throw new Error("Yetersiz bakiye: kullanıcı bakiyesi negatif olamaz");

    await ctx.db.patch(args.targetUserId, {
      coins: balanceAfter,
      totalEarned: args.amount > 0 ? target.totalEarned + args.amount : target.totalEarned,
      totalSpent: args.amount < 0 ? target.totalSpent + Math.abs(args.amount) : target.totalSpent,
    });

    await ctx.db.insert("transactions", {
      userId: args.targetUserId,
      type: args.amount > 0 ? "admin_add" : "admin_remove",
      amount: args.amount,
      balanceBefore,
      balanceAfter,
      note: args.note,
      adminId: admin._id,
      createdAt: Date.now(),
    });

    await logAdminAction(ctx, admin._id, "coin_adjustment", args.targetUserId, {
      before: { coins: balanceBefore },
      after: { coins: balanceAfter },
      note: args.note,
    });

    return { success: true, balanceBefore, balanceAfter };
  },
});

export const changeUserRole = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    newRole: v.union(
      v.literal("user"),
      v.literal("vip"),
      v.literal("moderator"),
      v.literal("admin"),
      v.literal("super_admin")
    ),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdminSession(ctx, args.sessionToken);

    if (
      (args.newRole === "admin" || args.newRole === "super_admin") &&
      admin.role !== "super_admin"
    ) {
      throw new Error("Bu rolü atamak için super_admin yetkisi gereklidir");
    }

    const target = (await ctx.db.get(args.targetUserId)) as Doc<"users"> | null;
    if (!target) throw new Error("Kullanıcı bulunamadı");

    const oldRole = target.role;
    await ctx.db.patch(args.targetUserId, { role: args.newRole });

    await logAdminAction(ctx, admin._id, "role_change", args.targetUserId, {
      before: { role: oldRole },
      after: { role: args.newRole },
      note: args.reason,
    });

    await ctx.db.insert("notifications", {
      userId: args.targetUserId,
      type: "role_change",
      title: "Rol Güncellendi",
      message: `Rolünüz ${oldRole}'dan ${args.newRole}'a güncellendi.`,
      isRead: false,
      data: { oldRole, newRole: args.newRole },
      createdAt: Date.now(),
    });

    return { success: true, oldRole, newRole: args.newRole };
  },
});

export const banUser = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    type: v.union(v.literal("ban"), v.literal("suspend")),
    durationDays: v.optional(v.number()),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdminSession(ctx, args.sessionToken);

    if (args.reason.trim().length < 10)
      throw new Error("Sebep en az 10 karakter olmalıdır");

    const target = (await ctx.db.get(args.targetUserId)) as Doc<"users"> | null;
    if (!target) throw new Error("Kullanıcı bulunamadı");

    if (admin.role === "moderator") {
      if (args.type === "ban" && !args.durationDays)
        throw new Error("Moderatörler kalıcı ban uygulayamaz");
      if (args.durationDays && args.durationDays > 7)
        throw new Error("Moderatörler en fazla 7 günlük ban uygulayabilir");
    }

    const banExpiresAt = args.durationDays
      ? Date.now() + args.durationDays * 24 * 60 * 60 * 1000
      : undefined;

    const newStatus = args.type === "ban" ? "banned" : "suspended";
    await ctx.db.patch(args.targetUserId, {
      status: newStatus,
      banExpiresAt,
      banReason: args.reason,
    });

    await logAdminAction(ctx, admin._id, args.type, args.targetUserId, {
      before: { status: target.status },
      after: { status: newStatus, banExpiresAt, banReason: args.reason },
      note: args.reason,
    });

    await ctx.db.insert("notifications", {
      userId: args.targetUserId,
      type: "ban",
      title: args.type === "ban" ? "Hesabınız Banlandı" : "Hesabınız Askıya Alındı",
      message: `Sebep: ${args.reason}${banExpiresAt ? ` Bitiş: ${new Date(banExpiresAt).toLocaleDateString("tr-TR")}` : ""}`,
      isRead: false,
      data: { reason: args.reason, banExpiresAt },
      createdAt: Date.now(),
    });

    return { success: true, status: newStatus, banExpiresAt };
  },
});

export const unbanUser = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdminSession(ctx, args.sessionToken);

    const target = (await ctx.db.get(args.targetUserId)) as Doc<"users"> | null;
    if (!target) throw new Error("Kullanıcı bulunamadı");

    await ctx.db.patch(args.targetUserId, {
      status: "active",
      banExpiresAt: undefined,
      banReason: undefined,
    });

    await logAdminAction(ctx, admin._id, "unban", args.targetUserId, {
      before: { status: target.status },
      after: { status: "active" },
      note: args.note,
    });

    return { success: true };
  },
});

// ============================================================================
// Admin Logs (Requirements 12.17, 12.18)
// ============================================================================

export const getAdminLogs = query({
  args: {
    sessionToken: v.string(),
    limit: v.optional(v.number()),
    targetUserId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const limit = args.limit ?? 50;
    if (args.targetUserId) {
      return ctx.db
        .query("admin_logs")
        .withIndex("by_target_user", (q: any) => q.eq("targetUserId", args.targetUserId))
        .order("desc")
        .take(limit);
    }
    return ctx.db
      .query("admin_logs")
      .withIndex("by_created")
      .order("desc")
      .take(limit);
  },
});

// ============================================================================
// Site Settings (Requirements 12.15, 12.16)
// ============================================================================

export const getSiteSetting = query({
  args: {
    sessionToken: v.string(),
    key: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);
    const setting = await ctx.db
      .query("site_settings")
      .withIndex("by_key", (q: any) => q.eq("key", args.key))
      .first();
    return setting ?? null;
  },
});

export const updateSiteSetting = mutation({
  args: {
    sessionToken: v.string(),
    key: v.string(),
    value: v.any(),
  },
  handler: async (ctx, args) => {
    const admin = await requireSession(ctx, args.sessionToken);
    if (admin.role !== "super_admin")
      throw new Error("Bu işlem için super_admin yetkisi gereklidir");

    const existing = await ctx.db
      .query("site_settings")
      .withIndex("by_key", (q: any) => q.eq("key", args.key))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        value: args.value,
        updatedBy: admin._id,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("site_settings", {
        key: args.key,
        value: args.value,
        updatedBy: admin._id,
        updatedAt: Date.now(),
      });
    }

    await logAdminAction(ctx, admin._id, "setting_update", undefined, {
      before: { key: args.key, value: existing?.value },
      after: { key: args.key, value: args.value },
    });

    return { success: true };
  },
});

export const ADMIN_ACTIONS = [
  "coin_adjustment",
  "role_change",
  "ban",
  "suspend",
  "unban",
  "setting_update",
  "tournament_create",
  "tournament_cancel",
  "report_resolve",
] as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[number];
