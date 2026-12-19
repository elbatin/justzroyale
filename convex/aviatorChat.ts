import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const MAX_BODY = 280;
const MIN_INTERVAL_MS = 2000;
const DEFAULT_LIMIT = 80;
const MAX_LIMIT = 150;

function normalizeBody(raw: string): string {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  return collapsed.slice(0, MAX_BODY);
}

async function getEquippedChatStyle(
  ctx: MutationCtx,
  userId: Id<"users">
): Promise<{ equippedUsernameColor?: string; avatar?: string }> {
  const inventory = await ctx.db
    .query("user_inventory")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .filter((q) => q.eq(q.field("isEquipped"), true))
    .collect();

  const shopItems = await Promise.all(
    inventory.map((inv) =>
      ctx.db
        .query("shop_items")
        .withIndex("by_item_id", (q) => q.eq("id", inv.itemId))
        .first()
    )
  );

  let equippedUsernameColor: string | undefined;
  for (let i = 0; i < inventory.length; i++) {
    const item = shopItems[i];
    if (item?.category === "username") equippedUsernameColor = inventory[i].itemId;
  }

  const user = await ctx.db.get(userId);
  const avatar = (user as { avatar?: string } | null)?.avatar ?? "🎰";

  return { equippedUsernameColor, avatar };
}

export const listMessages = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const lim = Math.min(Math.max(1, args.limit ?? DEFAULT_LIMIT), MAX_LIMIT);
    const rows = await ctx.db
      .query("aviator_chat_messages")
      .withIndex("by_created")
      .order("desc")
      .take(lim);
    return rows.reverse();
  },
});

export const sendMessage = mutation({
  args: {
    userId: v.id("users"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.status !== "active") throw new Error("Hesabın sohbet için uygun değil");

    const text = normalizeBody(args.body);
    if (text.length < 1) throw new Error("Mesaj boş olamaz");

    const now = Date.now();
    const last = await ctx.db
      .query("aviator_chat_messages")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .order("desc")
      .first();
    if (last && now - last.createdAt < MIN_INTERVAL_MS) {
      throw new Error("Çok hızlı yazıyorsun, biraz bekle");
    }

    const { equippedUsernameColor, avatar } = await getEquippedChatStyle(ctx, args.userId);

    await ctx.db.insert("aviator_chat_messages", {
      userId: args.userId,
      username: user.username,
      avatar,
      equippedUsernameColor,
      body: text,
      createdAt: now,
    });

    return { ok: true as const };
  },
});
