import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Doc } from "./_generated/dataModel";

/**
 * Maintenance Mode System
 *
 * Enable/disable site maintenance, restrict access for non-admins.
 *
 * Requirements: 24.1-24.10
 */

const MAINTENANCE_KEY = "maintenance_mode";

/**
 * Get current maintenance status
 *
 * Requirements: 24.2
 */
export const getMaintenanceStatus = query({
  args: {},
  handler: async (ctx) => {
    const setting = await ctx.db
      .query("site_settings")
      .withIndex("by_key", (q) => q.eq("key", MAINTENANCE_KEY))
      .first();

    if (!setting) return { active: false, message: null, estimatedEnd: null };
    return setting.value as {
      active: boolean;
      message: string | null;
      estimatedEnd: number | null;
    };
  },
});

/**
 * Enable Maintenance Mode (Super_Admin only)
 *
 * Requirements: 24.1, 24.6, 24.7, 24.10
 */
export const enableMaintenanceMode = mutation({
  args: {
    adminId: v.id("users"),
    message: v.string(),
    estimatedEndMs: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const admin = (await ctx.db.get(args.adminId)) as Doc<"users"> | null;
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    const value = {
      active: true,
      message: args.message,
      estimatedEnd: args.estimatedEndMs ?? null,
      activatedBy: args.adminId,
      activatedAt: Date.now(),
    };

    const existing = await ctx.db
      .query("site_settings")
      .withIndex("by_key", (q) => q.eq("key", MAINTENANCE_KEY))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        value,
        updatedBy: args.adminId,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("site_settings", {
        key: MAINTENANCE_KEY,
        value,
        updatedBy: args.adminId,
        updatedAt: Date.now(),
      });
    }

    // Log admin action
    await ctx.db.insert("admin_logs", {
      adminId: args.adminId,
      action: "maintenance_enable",
      details: {
        after: value,
        note: args.message,
      },
      createdAt: Date.now(),
    });

    return { success: true };
  },
});

/**
 * Disable Maintenance Mode (Admin/Super_Admin)
 *
 * Requirements: 24.6, 24.10
 */
export const disableMaintenanceMode = mutation({
  args: {
    adminId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const admin = (await ctx.db.get(args.adminId)) as Doc<"users"> | null;
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    const existing = await ctx.db
      .query("site_settings")
      .withIndex("by_key", (q) => q.eq("key", MAINTENANCE_KEY))
      .first();

    const value = {
      active: false,
      message: null,
      estimatedEnd: null,
    };

    if (existing) {
      await ctx.db.patch(existing._id, {
        value,
        updatedBy: args.adminId,
        updatedAt: Date.now(),
      });
    }

    await ctx.db.insert("admin_logs", {
      adminId: args.adminId,
      action: "maintenance_disable",
      details: { after: value },
      createdAt: Date.now(),
    });

    return { success: true };
  },
});

/**
 * Check if user can bypass maintenance mode
 *
 * Requirements: 24.5
 */
export function canBypassMaintenance(role: string): boolean {
  return ["admin", "super_admin"].includes(role);
}
