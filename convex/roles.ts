import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdminSession } from "./sessions";

/**
 * Permission helper (pure function — unchanged).
 */
export function checkPermission(userRole: string, action: string): boolean {
  const permissions: Record<string, string[]> = {
    super_admin: [
      "assign_admin",
      "assign_moderator",
      "assign_vip",
      "modify_site_settings",
      "manage_coins",
      "permanent_ban",
      "temporary_ban",
    ],
    admin: [
      "assign_moderator",
      "assign_vip",
      "manage_coins",
      "permanent_ban",
      "temporary_ban",
      "manage_tournaments",
    ],
    moderator: ["temporary_ban"],
    vip: [],
    user: [],
  };
  return (permissions[userRole] ?? []).includes(action);
}

/**
 * Ban check helper (pure function — unchanged).
 */
export function checkBanStatus(user: {
  status: string;
  banExpiresAt?: number;
  banReason?: string;
}): { isBanned: boolean; isPermanent: boolean; expiresAt?: number; reason?: string } {
  if (user.status !== "banned") return { isBanned: false, isPermanent: false };
  const now = Date.now();
  if (user.banExpiresAt && user.banExpiresAt <= now)
    return { isBanned: false, isPermanent: false };
  if (!user.banExpiresAt)
    return { isBanned: true, isPermanent: true, reason: user.banReason };
  return { isBanned: true, isPermanent: false, expiresAt: user.banExpiresAt, reason: user.banReason };
}

// ============================================================================
// Role assignment
// ============================================================================

export const assignRole = mutation({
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

    const targetUser = await ctx.db.get(args.targetUserId);
    if (!targetUser) throw new Error("Hedef kullanıcı bulunamadı");

    if (args.newRole === "admin" && !checkPermission(admin.role, "assign_admin"))
      throw new Error("Admin rolü atamak için Super_Admin yetkisi gerekli");
    if (args.newRole === "moderator" && !checkPermission(admin.role, "assign_moderator"))
      throw new Error("Moderatör rolü atamak için Admin veya Super_Admin yetkisi gerekli");
    if (args.newRole === "vip" && !checkPermission(admin.role, "assign_vip"))
      throw new Error("VIP rolü atamak için Admin veya Super_Admin yetkisi gerekli");

    if (!args.reason || args.reason.trim().length < 5)
      throw new Error("Rol değişikliği için geçerli bir sebep belirtilmelidir (en az 5 karakter)");

    const now = Date.now();
    const oldRole = targetUser.role;
    await ctx.db.patch(args.targetUserId, { role: args.newRole });

    await ctx.db.insert("admin_logs", {
      adminId: admin._id,
      action: "assign_role",
      targetUserId: args.targetUserId,
      details: { before: oldRole, after: args.newRole, note: args.reason },
      createdAt: now,
    });

    await ctx.db.insert("notifications", {
      userId: args.targetUserId,
      type: "role_change",
      title: "Rol Değişikliği",
      message: `Rolünüz ${oldRole} iken ${args.newRole} olarak değiştirildi. Sebep: ${args.reason}`,
      isRead: false,
      data: { oldRole, newRole: args.newRole, adminId: admin._id, reason: args.reason },
      createdAt: now,
    });

    return { success: true, oldRole, newRole: args.newRole };
  },
});

/**
 * Auto-upgrade to VIP when reaching level 31.
 * Still takes userId directly — this is called server-side from XP logic, not from the frontend admin panel.
 */
export const autoUpgradeToVIP = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.role !== "user") return { success: false, message: "Kullanıcı zaten VIP veya daha yüksek bir role sahip" };
    if (user.level < 31) throw new Error("VIP yükseltmesi için seviye 31'e ulaşılmalıdır");

    const now = Date.now();
    await ctx.db.patch(args.userId, { role: "vip" });

    await ctx.db.insert("admin_logs", {
      adminId: args.userId,
      action: "auto_upgrade_vip",
      targetUserId: args.userId,
      details: { before: "user", after: "vip", note: "Seviye 31'e ulaşarak otomatik VIP yükseltmesi" },
      createdAt: now,
    });

    await ctx.db.insert("notifications", {
      userId: args.userId,
      type: "vip_upgrade",
      title: "VIP Yükseltmesi!",
      message: "Tebrikler! Seviye 31'e ulaştığınız için otomatik olarak VIP kullanıcı oldunuz.",
      isRead: false,
      data: { level: user.level, newRole: "vip" },
      createdAt: now,
    });

    return { success: true, newRole: "vip" };
  },
});

// ============================================================================
// Ban / Unban
// ============================================================================

export const banUser = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    durationDays: v.optional(v.number()),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdminSession(ctx, args.sessionToken);

    const targetUser = await ctx.db.get(args.targetUserId);
    if (!targetUser) throw new Error("Hedef kullanıcı bulunamadı");

    if (!args.reason || args.reason.trim().length < 5)
      throw new Error("Ban için geçerli bir sebep belirtilmelidir (en az 5 karakter)");

    const isPermanentBan = args.durationDays === undefined || args.durationDays === null;

    if (isPermanentBan && !checkPermission(admin.role, "permanent_ban"))
      throw new Error("Kalıcı ban uygulamak için Admin veya Super_Admin yetkisi gerekli");
    if (!isPermanentBan && !checkPermission(admin.role, "temporary_ban"))
      throw new Error("Ban uygulamak için en az Moderatör yetkisi gerekli");
    if (!isPermanentBan && admin.role === "moderator" && (args.durationDays ?? 0) > 7)
      throw new Error("Moderatörler maksimum 7 günlük ban uygulayabilir");
    if (!isPermanentBan && (args.durationDays ?? 0) <= 0)
      throw new Error("Ban süresi pozitif bir sayı olmalıdır");

    const now = Date.now();
    const banExpiresAt = !isPermanentBan && args.durationDays
      ? now + args.durationDays * 24 * 60 * 60 * 1000
      : undefined;

    await ctx.db.patch(args.targetUserId, { status: "banned", banExpiresAt, banReason: args.reason });

    await ctx.db.insert("admin_logs", {
      adminId: admin._id,
      action: isPermanentBan ? "permanent_ban" : "temporary_ban",
      targetUserId: args.targetUserId,
      details: {
        before: targetUser.status,
        after: "banned",
        note: `${args.reason} | duration: ${args.durationDays ?? "permanent"} | expires: ${banExpiresAt ?? "never"}`,
      },
      createdAt: now,
    });

    const banMessage = isPermanentBan
      ? `Hesabınız kalıcı olarak yasaklandı. Sebep: ${args.reason}`
      : `Hesabınız ${args.durationDays} gün süreyle yasaklandı. Sebep: ${args.reason}.`;

    await ctx.db.insert("notifications", {
      userId: args.targetUserId,
      type: "user_banned",
      title: "Hesap Yasaklandı",
      message: banMessage,
      isRead: false,
      data: { adminId: admin._id, reason: args.reason, isPermanent: isPermanentBan, durationDays: args.durationDays, expiresAt: banExpiresAt },
      createdAt: now,
    });

    return { success: true, isPermanent: isPermanentBan, expiresAt: banExpiresAt };
  },
});

export const unbanUser = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    note: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdminSession(ctx, args.sessionToken);

    if (!checkPermission(admin.role, "temporary_ban"))
      throw new Error("Ban kaldırmak için en az Moderatör yetkisi gerekli");

    const targetUser = await ctx.db.get(args.targetUserId);
    if (!targetUser) throw new Error("Hedef kullanıcı bulunamadı");
    if (targetUser.status !== "banned") throw new Error("Kullanıcı zaten yasaklı değil");

    if (!args.note || args.note.trim().length < 5)
      throw new Error("Ban kaldırma için geçerli bir not belirtilmelidir (en az 5 karakter)");

    const now = Date.now();
    await ctx.db.patch(args.targetUserId, { status: "active", banExpiresAt: undefined, banReason: undefined });

    await ctx.db.insert("admin_logs", {
      adminId: admin._id,
      action: "unban_user",
      targetUserId: args.targetUserId,
      details: {
        before: "banned",
        after: "active",
        note: `${args.note} | previousReason: ${targetUser.banReason ?? "N/A"}`,
      },
      createdAt: now,
    });

    await ctx.db.insert("notifications", {
      userId: args.targetUserId,
      type: "user_unbanned",
      title: "Hesap Yasağı Kaldırıldı",
      message: `Hesabınızın yasağı kaldırıldı. Not: ${args.note}`,
      isRead: false,
      data: { adminId: admin._id, note: args.note },
      createdAt: now,
    });

    return { success: true };
  },
});

// ============================================================================
// Admin log queries — ALL require admin session
// ============================================================================

export const getAdminLogsByUser = query({
  args: {
    sessionToken: v.string(),
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const limit = args.limit || 50;
    const logs = await ctx.db
      .query("admin_logs")
      .filter((q) => q.eq(q.field("targetUserId"), args.userId))
      .order("desc")
      .take(limit);

    return Promise.all(
      logs.map(async (log) => {
        const admin = await ctx.db.get(log.adminId);
        return {
          ...log,
          adminUsername: admin?.username ?? "Unknown",
          adminDisplayName: admin?.displayName ?? "Unknown",
        };
      })
    );
  },
});

export const getAdminLogsByAdmin = query({
  args: {
    sessionToken: v.string(),
    adminId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const limit = args.limit || 50;
    const logs = await ctx.db
      .query("admin_logs")
      .filter((q) => q.eq(q.field("adminId"), args.adminId))
      .order("desc")
      .take(limit);

    return Promise.all(
      logs.map(async (log) => {
        let targetUsername = null;
        let targetDisplayName = null;
        if (log.targetUserId) {
          const targetUser = await ctx.db.get(log.targetUserId);
          targetUsername = targetUser?.username ?? "Unknown";
          targetDisplayName = targetUser?.displayName ?? "Unknown";
        }
        return { ...log, targetUsername, targetDisplayName };
      })
    );
  },
});

export const getRecentAdminLogs = query({
  args: {
    sessionToken: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const limit = args.limit || 100;
    const logs = await ctx.db.query("admin_logs").order("desc").take(limit);

    return Promise.all(
      logs.map(async (log) => {
        const admin = await ctx.db.get(log.adminId);
        let targetUser = null;
        if (log.targetUserId) targetUser = await ctx.db.get(log.targetUserId);
        return {
          ...log,
          adminUsername: admin?.username ?? "Unknown",
          adminDisplayName: admin?.displayName ?? "Unknown",
          targetUsername: targetUser?.username ?? null,
          targetDisplayName: targetUser?.displayName ?? null,
        };
      })
    );
  },
});
