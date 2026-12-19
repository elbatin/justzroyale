import { v } from "convex/values";
import { internalMutation, mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Id, Doc } from "./_generated/dataModel";
import { requireSession } from "./sessions";

async function getUserById(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">
): Promise<Doc<"users"> | null> {
  return ctx.db.get(userId);
}

// ============================================================================
// Internal helpers called by server-side game mutations
// ============================================================================

/**
 * Add coins — internal only. Called by Convex game mutations on the server.
 * The caller is responsible for verifying the userId is authorised.
 */
export const addCoinsInternal = internalMutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    type: v.union(
      v.literal("signup_bonus"),
      v.literal("daily_bonus"),
      v.literal("free_spin"),
      v.literal("task_reward"),
      v.literal("achievement_reward"),
      v.literal("tournament_prize"),
      v.literal("leaderboard_prize"),
      v.literal("referral_bonus"),
      v.literal("game_win"),
      v.literal("wheel_spin"),
      v.literal("admin_add"),
      v.literal("plinko_win"),
      v.literal("sports_bet_win"),
      v.literal("sports_bet_cancel")
    ),
    note: v.optional(v.string()),
    gameSessionId: v.optional(v.id("game_sessions")),
    tournamentId: v.optional(v.id("tournaments")),
    adminId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    if (args.amount <= 0) throw new Error("Miktar pozitif olmalıdır");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const now = Date.now();
    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore + args.amount;

    await ctx.db.patch(args.userId, { coins: balanceAfter, totalEarned: user.totalEarned + args.amount });

    const transactionId = await ctx.db.insert("transactions", {
      userId: args.userId,
      type: args.type,
      amount: args.amount,
      balanceBefore,
      balanceAfter,
      gameSessionId: args.gameSessionId,
      tournamentId: args.tournamentId,
      note: args.note,
      adminId: args.adminId,
      createdAt: now,
    });

    return { transactionId, balanceBefore, balanceAfter };
  },
});

/**
 * Deduct coins — internal only. Called by Convex game mutations on the server.
 */
export const deductCoinsInternal = internalMutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
    type: v.union(
      v.literal("game_loss"),
      v.literal("tournament_entry"),
      v.literal("shop_purchase"),
      v.literal("wheel_spin"),
      v.literal("admin_remove"),
      v.literal("plinko_bet"),
      v.literal("sports_bet")
    ),
    note: v.optional(v.string()),
    gameSessionId: v.optional(v.id("game_sessions")),
    tournamentId: v.optional(v.id("tournaments")),
    adminId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    if (args.amount <= 0) throw new Error("Miktar pozitif olmalıdır");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore - args.amount;
    if (balanceAfter < 0) throw new Error("Yetersiz bakiye");

    const now = Date.now();
    await ctx.db.patch(args.userId, { coins: balanceAfter, totalSpent: user.totalSpent + args.amount });

    const transactionId = await ctx.db.insert("transactions", {
      userId: args.userId,
      type: args.type,
      amount: -args.amount,
      balanceBefore,
      balanceAfter,
      gameSessionId: args.gameSessionId,
      tournamentId: args.tournamentId,
      note: args.note,
      adminId: args.adminId,
      createdAt: now,
    });

    return { transactionId, balanceBefore, balanceAfter };
  },
});

// ============================================================================
// Session-authenticated public mutations used by game pages
// ============================================================================

/**
 * Add coins — session-authenticated. Verifies caller owns the userId.
 * Requirements: 3.2, 3.13
 */
export const addCoins = mutation({
  args: {
    sessionToken: v.string(),
    userId: v.id("users"),
    amount: v.number(),
    type: v.union(
      v.literal("signup_bonus"),
      v.literal("daily_bonus"),
      v.literal("free_spin"),
      v.literal("task_reward"),
      v.literal("achievement_reward"),
      v.literal("tournament_prize"),
      v.literal("leaderboard_prize"),
      v.literal("referral_bonus"),
      v.literal("game_win"),
      v.literal("wheel_spin"),
      v.literal("admin_add"),
      v.literal("plinko_win"),
      v.literal("sports_bet_win"),
      v.literal("sports_bet_cancel")
    ),
    note: v.optional(v.string()),
    gameSessionId: v.optional(v.id("game_sessions")),
    tournamentId: v.optional(v.id("tournaments")),
    adminId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const caller = await requireSession(ctx, args.sessionToken);
    if (caller._id !== args.userId)
      throw new Error("Başka bir kullanıcı adına işlem yapamazsınız");
    if (args.amount <= 0) throw new Error("Miktar pozitif olmalıdır");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const now = Date.now();
    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore + args.amount;

    await ctx.db.patch(args.userId, { coins: balanceAfter, totalEarned: user.totalEarned + args.amount });

    const transactionId = await ctx.db.insert("transactions", {
      userId: args.userId,
      type: args.type,
      amount: args.amount,
      balanceBefore,
      balanceAfter,
      gameSessionId: args.gameSessionId,
      tournamentId: args.tournamentId,
      note: args.note,
      adminId: args.adminId,
      createdAt: now,
    });

    return { transactionId, balanceBefore, balanceAfter, message: `${args.amount} coin eklendi` };
  },
});

/**
 * Deduct coins — session-authenticated. Verifies caller owns the userId.
 * Requirements: 3.2, 3.3, 3.11, 3.13
 */
export const deductCoins = mutation({
  args: {
    sessionToken: v.string(),
    userId: v.id("users"),
    amount: v.number(),
    type: v.union(
      v.literal("game_loss"),
      v.literal("tournament_entry"),
      v.literal("shop_purchase"),
      v.literal("wheel_spin"),
      v.literal("admin_remove"),
      v.literal("plinko_bet"),
      v.literal("sports_bet")
    ),
    note: v.optional(v.string()),
    gameSessionId: v.optional(v.id("game_sessions")),
    tournamentId: v.optional(v.id("tournaments")),
    adminId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const caller = await requireSession(ctx, args.sessionToken);
    if (caller._id !== args.userId)
      throw new Error("Başka bir kullanıcı adına işlem yapamazsınız");
    if (args.amount <= 0) throw new Error("Miktar pozitif olmalıdır");

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore - args.amount;
    if (balanceAfter < 0) throw new Error("Yetersiz bakiye");

    const now = Date.now();
    await ctx.db.patch(args.userId, { coins: balanceAfter, totalSpent: user.totalSpent + args.amount });

    const transactionId = await ctx.db.insert("transactions", {
      userId: args.userId,
      type: args.type,
      amount: -args.amount,
      balanceBefore,
      balanceAfter,
      gameSessionId: args.gameSessionId,
      tournamentId: args.tournamentId,
      note: args.note,
      adminId: args.adminId,
      createdAt: now,
    });

    return { transactionId, balanceBefore, balanceAfter, message: `${args.amount} coin düşüldü` };
  },
});

// ============================================================================
// Queries
// ============================================================================

export const getTransactionHistory = query({
  args: {
    userId: v.optional(v.id("users")),
    limit: v.optional(v.number()),
    offset: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (!args.userId) throw new Error("Kullanıcı ID gerekli");

    const limit = args.limit || 20;
    const offset = args.offset || 0;

    const transactions = await ctx.db
      .query("transactions")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .order("desc")
      .take(limit + offset);

    const paginatedTransactions = transactions.slice(offset, offset + limit);

    const allTransactions = await ctx.db
      .query("transactions")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .collect();

    return {
      transactions: paginatedTransactions,
      total: allTransactions.length,
      hasMore: offset + limit < allTransactions.length,
    };
  },
});

export const getCoinBalance = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await getUserById(ctx, args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    return { coins: user.coins, totalEarned: user.totalEarned, totalSpent: user.totalSpent };
  },
});

export const getTransactionStats = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    if (!args.userId) throw new Error("Kullanıcı ID gerekli");

    const transactions = await ctx.db
      .query("transactions")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .collect();

    let totalEarned = 0;
    let totalSpent = 0;
    const transactionsByType: Record<string, number> = {};

    for (const transaction of transactions) {
      if (transaction.amount > 0) {
        totalEarned += transaction.amount;
      } else {
        totalSpent += Math.abs(transaction.amount);
      }
      transactionsByType[transaction.type] =
        (transactionsByType[transaction.type] || 0) + 1;
    }

    return {
      totalTransactions: transactions.length,
      totalEarned,
      totalSpent,
      netBalance: totalEarned - totalSpent,
      transactionsByType,
    };
  },
});
