import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";

/**
 * Notification System
 *
 * Supports in-app notifications (bell icon panel) and toast notifications.
 * All notification types are stored in the notifications table.
 *
 * Requirements: 11.1-11.15
 */

/**
 * Send Notification (Internal)
 *
 * Creates a notification for a user. Called internally by other mutations.
 *
 * Requirements: 11.1, 11.14
 */
export const sendNotification = internalMutation({
  args: {
    userId: v.id("users"),
    type: v.string(),
    title: v.string(),
    message: v.string(),
    data: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const notificationId = await ctx.db.insert("notifications", {
      userId: args.userId,
      type: args.type,
      title: args.title,
      message: args.message,
      isRead: false,
      data: args.data,
      createdAt: Date.now(),
    });
    return notificationId;
  },
});

/**
 * Mark Notification as Read
 *
 * Marks a single notification as read.
 *
 * Requirements: 11.14
 */
export const markAsRead = mutation({
  args: {
    notificationId: v.id("notifications"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const notification = await ctx.db.get(args.notificationId);
    if (!notification) {
      throw new Error("Bildirim bulunamadı");
    }
    if (notification.userId !== args.userId) {
      throw new Error("Bu bildirime erişim yetkiniz yok");
    }
    await ctx.db.patch(args.notificationId, { isRead: true });
    return { success: true };
  },
});

/**
 * Mark All Notifications as Read
 *
 * Marks all unread notifications for a user as read.
 *
 * Requirements: 11.14
 */
export const markAllAsRead = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", args.userId).eq("isRead", false)
      )
      .collect();

    for (const notification of unread) {
      await ctx.db.patch(notification._id, { isRead: true });
    }

    return { success: true, count: unread.length };
  },
});

/**
 * Get User Notifications
 *
 * Returns paginated notifications for a user, newest first.
 *
 * Requirements: 11.1, 11.14
 */
export const getUserNotifications = query({
  args: {
    userId: v.id("users"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 20;

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(limit);

    return notifications;
  },
});

/**
 * Get Unread Count
 *
 * Returns the number of unread notifications for a user.
 *
 * Requirements: 11.14
 */
export const getUnreadCount = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", args.userId).eq("isRead", false)
      )
      .collect();

    return unread.length;
  },
});

/**
 * Notification Types and their display properties.
 * Used for routing notification to correct UI channel.
 *
 * Requirements: 11.2, 11.3, 11.4, 11.5-11.12
 */
export const NOTIFICATION_TYPES = {
  // Coin/Game related
  daily_bonus: { channel: "toast", duration: 4000 },
  free_spin: { channel: "toast", duration: 4000 },
  task_complete: { channel: "toast", duration: 4000 },
  badge_unlock: { channel: "popup", duration: 0 },
  level_up: { channel: "celebration", duration: 0 },
  // Tournament
  tournament_start: { channel: "in_app", duration: 0 },
  tournament_end: { channel: "in_app", duration: 0 },
  tournament_rank: { channel: "in_app", duration: 0 },
  tournament_prize: { channel: "in_app", duration: 0 },
  // Leaderboard
  leaderboard_top100: { channel: "in_app", duration: 0 },
  leaderboard_overtaken: { channel: "in_app", duration: 0 },
  leaderboard_prize: { channel: "in_app", duration: 0 },
  // Referral
  referral_joined: { channel: "in_app", duration: 0 },
  referral_bonus: { channel: "toast", duration: 4000 },
  // System
  welcome: { channel: "in_app", duration: 0 },
  ban: { channel: "in_app", duration: 0 },
  warning: { channel: "in_app", duration: 0 },
} as const;

export type NotificationType = keyof typeof NOTIFICATION_TYPES;
