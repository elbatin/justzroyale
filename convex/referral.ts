import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Referral bonus constants.
 * Referrer earns REFERRAL_BONUSES.referrerSignupBonus on new user signup,
 * and REFERRAL_BONUSES.referrerStreakBonus + XP after 7-day streak (future).
 */
export const REFERRAL_BONUSES = {
  newUserBonus: 1500,          // total starting coins when joined via referral (1000 hoş geldin + 500 referans)
  referrerSignupBonus: 1000,   // coins referrer earns when someone uses their code
  referrerStreakBonus: 500,    // coins referrer earns when referred user hits 7-day streak (future)
  referrerXPBonus: 200,        // XP referrer earns with streak bonus (future)
};

export const MAX_REFERRALS = 10;

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Generate or return existing referral code for a user.
 * Called from ProfilePage for users who don't have a code yet.
 */
export const ensureReferralCode = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const existing = (user as any).referralCode;
    if (existing) return { referralCode: existing };

    // Generate unique code
    let code = generateReferralCode();
    for (let i = 0; i < 10; i++) {
      const taken = await ctx.db
        .query("users")
        .withIndex("by_referral_code" as any, (q: any) => q.eq("referralCode", code))
        .first();
      if (!taken) break;
      code = generateReferralCode();
    }

    await ctx.db.patch(args.userId, { referralCode: code, referralCount: 0 } as any);
    return { referralCode: code };
  },
});

/**
 * Get referral stats for a user
 */
export const getReferralStats = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const referralTransactions = await ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("type"), "referral_bonus"))
      .collect();

    const coinsFromReferrals = referralTransactions
      .filter((t) => t.note && t.note.includes("referansınızla kayıt oldu"))
      .reduce((sum, t) => sum + t.amount, 0);

    const referralCount = (user as any).referralCount ?? 0;
    return {
      referralCode: (user as any).referralCode ?? null,
      referralCount,
      coinsEarned: coinsFromReferrals,
      limitReached: referralCount >= MAX_REFERRALS,
      maxReferrals: MAX_REFERRALS,
    };
  },
});

/**
 * Validate a referral code — returns the referrer username if valid
 */
export const validateReferralCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    if (!args.code || args.code.length < 6) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_referral_code" as any, (q: any) => q.eq("referralCode", args.code.toUpperCase()))
      .first();

    if (!user) return null;
    const referralCount = (user as any).referralCount ?? 0;
    if (referralCount >= MAX_REFERRALS) {
      return { username: user.username, displayName: user.displayName, limitReached: true };
    }
    return { username: user.username, displayName: user.displayName, limitReached: false };
  },
});
