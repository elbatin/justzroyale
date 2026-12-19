import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { requireAdminSession, requireSession } from "./sessions";

/**
 * Moderation System
 *
 * All privileged operations require a valid session token belonging to
 * a moderator / admin / super_admin.
 *
 * Requirements: 15.1-15.14
 */

export const FORBIDDEN_USERNAME_PATTERNS = [
  /^admin/i,
  /^mod(erator)?/i,
  /^system/i,
  /^coinrush/i,
  /^support/i,
  /^staff/i,
  /^official/i,
] as const;

export const FORBIDDEN_WORDS = [
  "admin", "mod", "moderator", "system", "coinrush",
  "support", "staff", "official",
] as const;

export function isUsernameAllowed(username: string): { allowed: boolean; reason?: string } {
  for (const pattern of FORBIDDEN_USERNAME_PATTERNS) {
    if (pattern.test(username)) {
      return { allowed: false, reason: `Kullanıcı adı "${username}" bu platformda kullanılamaz` };
    }
  }
  return { allowed: true };
}

export const REPORT_PRIORITIES: Record<string, number> = {
  cheating: 1,
  bot: 1,
  harassment: 2,
  spam: 3,
  inappropriate: 4,
  other: 5,
} as const;

export type ReportType = keyof typeof REPORT_PRIORITIES;

export function getReportPriority(type: string): number {
  return REPORT_PRIORITIES[type] ?? 5;
}

/**
 * Submit a report. Callers must be authenticated (any role).
 * Requirements: 15.1, 15.3, 15.7, 15.8
 */
export const submitReport = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    type: v.union(
      v.literal("cheating"),
      v.literal("bot"),
      v.literal("harassment"),
      v.literal("spam"),
      v.literal("inappropriate"),
      v.literal("other")
    ),
    description: v.string(),
    gameSessionId: v.optional(v.id("game_sessions")),
  },
  handler: async (ctx, args) => {
    const reporter = await requireSession(ctx, args.sessionToken);

    if (reporter._id === args.targetUserId)
      throw new Error("Kendinizi raporlayamazsınız");
    if (args.description.trim().length < 10)
      throw new Error("Açıklama en az 10 karakter olmalıdır");

    const target = (await ctx.db.get(args.targetUserId)) as Doc<"users"> | null;
    if (!target) throw new Error("Hedef kullanıcı bulunamadı");

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartMs = todayStart.getTime();

    const reportsToday = await ctx.db
      .query("reports")
      .withIndex("by_reporter", (q) => q.eq("reporterId", reporter._id))
      .collect();

    const todayCount = reportsToday.filter((r) => r.createdAt >= todayStartMs).length;
    if (todayCount >= 3)
      throw new Error("Günlük rapor limitine ulaştınız (3/gün)");

    const priority = getReportPriority(args.type);
    const reportId = await ctx.db.insert("reports", {
      reporterId: reporter._id,
      targetUserId: args.targetUserId,
      type: args.type,
      description: args.description,
      status: "pending",
      priority,
      gameSessionId: args.gameSessionId,
      createdAt: Date.now(),
    });

    return { success: true, reportId };
  },
});

/**
 * Review a report. Requires moderator / admin / super_admin session.
 * Requirements: 15.4, 15.9, 15.10, 15.11
 */
export const reviewReport = mutation({
  args: {
    sessionToken: v.string(),
    reportId: v.id("reports"),
    action: v.union(v.literal("dismiss"), v.literal("warn"), v.literal("ban")),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error("Rapor bulunamadı");
    if (report.status !== "pending") throw new Error("Bu rapor zaten incelendi");

    const reviewer = await requireAdminSession(ctx, args.sessionToken);

    await ctx.db.patch(args.reportId, {
      status: "resolved",
      reviewedBy: reviewer._id,
      reviewedAt: Date.now(),
      resolution: args.action,
      resolutionNote: args.note,
    });

    if (args.action === "warn") {
      await ctx.db.insert("notifications", {
        userId: report.targetUserId,
        type: "warning",
        title: "Uyarı Aldınız",
        message: `Platform kurallarını ihlal ettiğiniz için uyarı aldınız.${args.note ? ` Not: ${args.note}` : ""}`,
        isRead: false,
        data: { reportId: args.reportId, note: args.note },
        createdAt: Date.now(),
      });
    }

    return { success: true };
  },
});

/**
 * Get pending reports. Requires admin session.
 * Requirements: 15.5, 15.6
 */
export const getPendingReports = query({
  args: {
    sessionToken: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);

    const reports = await ctx.db
      .query("reports")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();

    const sorted = reports.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.createdAt - a.createdAt;
    });

    return sorted.slice(0, args.limit ?? 50);
  },
});
