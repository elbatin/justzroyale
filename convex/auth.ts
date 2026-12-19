import { v } from "convex/values";
import { internalMutation, mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id, Doc } from "./_generated/dataModel";
import { compareSync, hashSync } from "bcryptjs";
import {
  generateVerificationCode,
  isVerificationCodeValid,
  canResendVerification,
  EMAIL_VERIFICATION,
} from "./email";
import { createSession, requireSession, invalidateUserSessions } from "./sessions";
import { MAX_REFERRALS } from "./referral";

const MAX_VERIFY_ATTEMPTS = 5;

async function getUserById(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">
): Promise<Doc<"users"> | null> {
  return ctx.db.get(userId);
}

function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => chars[b % chars.length]).join("");
}

/**
 * Register a new user with email, password, and username.
 * Requirements: 1.1, 1.4, 1.7, 3.1
 */
export const register = mutation({
  args: {
    email: v.string(),
    username: v.string(),
    password: v.optional(v.string()),
    referralCode: v.optional(v.string()),
    consentAge: v.boolean(),
    consentTerms: v.boolean(),
    consentVirtual: v.boolean(),
  },
  handler: async (ctx, args) => {
    if (args.consentAge !== true || args.consentTerms !== true || args.consentVirtual !== true) {
      throw new Error("Kayıt için tüm onay kutularını işaretlemelisiniz.");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(args.email)) throw new Error("Geçersiz email adresi");

    if (args.username.length < 3)
      throw new Error("Kullanıcı adı en az 3 karakter olmalıdır");
    if (args.username.length > 20)
      throw new Error("Kullanıcı adı en fazla 20 karakter olabilir");

    if (args.password) {
      if (args.password.length < 8)
        throw new Error("Şifre en az 8 karakter olmalıdır");
      if (!/[A-Z]/.test(args.password))
        throw new Error("Şifre en az 1 büyük harf içermelidir");
      if (!/[0-9]/.test(args.password))
        throw new Error("Şifre en az 1 rakam içermelidir");
    }

    const lowerUsername = args.username.toLowerCase();
    if (lowerUsername.includes("allah")) throw new Error("Bu isim alınamaz");
    const bannedWords = ["admin", "mod", "moderator", "system", "justzroyale", "coinrush"];
    for (const word of bannedWords) {
      if (lowerUsername.includes(word))
        throw new Error("Bu kullanıcı adı kullanılamaz");
    }

    const existingUsername = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("username"), args.username))
      .first();
    if (existingUsername) throw new Error("Bu kullanıcı adı zaten kullanılıyor");

    const normalizedEmail = args.email.trim().toLowerCase();
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();
    if (existingUser) throw new Error("Bu email adresi zaten kayıtlı");

    const now = Date.now();
    const passwordHash = args.password ? hashSync(args.password, 10) : undefined;

    let referrerId: Id<"users"> | undefined;
    if (args.referralCode) {
      const referrer = await ctx.db
        .query("users")
        .withIndex("by_referral_code" as any, (q: any) =>
          q.eq("referralCode", args.referralCode!)
        )
        .first();
      if (referrer) {
        if ((referrer.referralCount ?? 0) >= MAX_REFERRALS) {
          throw new Error(
            `Bu referans kodunun davet limiti dolmuştur (${MAX_REFERRALS}/${MAX_REFERRALS}). Farklı bir kod deneyin.`
          );
        }
        referrerId = referrer._id;
      }
    }

    // Generate unique referral code using CSPRNG
    let newReferralCode = generateReferralCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_referral_code" as any, (q: any) =>
          q.eq("referralCode", newReferralCode)
        )
        .first();
      if (!existing) break;
      newReferralCode = generateReferralCode();
      attempts++;
    }

    const startingCoins = referrerId ? 1500 : 1000;

    const userId = await ctx.db.insert("users", {
      email: normalizedEmail,
      username: args.username,
      displayName: args.username,
      avatarId: 1,
      role: "user",
      status: "active",
      coins: startingCoins,
      totalEarned: startingCoins,
      totalSpent: 0,
      level: 1,
      xp: 0,
      loginStreak: 0,
      totalGamesPlayed: 0,
      totalWins: 0,
      emailVerified: false,
      lastSeenAt: now,
      passwordHash,
      consentAge: true,
      consentTerms: true,
      consentVirtual: true,
      consentDate: now,
    } as any);

    await ctx.db.patch(userId, {
      referralCode: newReferralCode,
      referredBy: referrerId,
      referralCount: 0,
    } as any);

    await ctx.db.insert("transactions", {
      userId,
      type: "signup_bonus",
      amount: 1000,
      balanceBefore: 0,
      balanceAfter: 1000,
      note: "Hoş geldin bonusu",
      createdAt: now,
    });

    if (referrerId) {
      await ctx.db.insert("transactions", {
        userId,
        type: "referral_bonus",
        amount: 500,
        balanceBefore: 1000,
        balanceAfter: 1500,
        note: "Referans kodu ile kayıt bonusu",
        createdAt: now,
      });

      const referrer = await ctx.db.get(referrerId);
      if (referrer) {
        const referrerBonus = 1000;
        const newReferrerCoins = referrer.coins + referrerBonus;
        await ctx.db.patch(referrerId, {
          coins: newReferrerCoins,
          totalEarned: referrer.totalEarned + referrerBonus,
          referralCount: (referrer.referralCount ?? 0) + 1,
        } as any);

        await ctx.db.insert("transactions", {
          userId: referrerId,
          type: "referral_bonus",
          amount: referrerBonus,
          balanceBefore: referrer.coins,
          balanceAfter: newReferrerCoins,
          note: `${args.username} referansınızla kayıt oldu`,
          createdAt: now,
        });

        await ctx.db.insert("notifications", {
          userId: referrerId,
          type: "referral_success",
          title: "Referans Bonusu!",
          message: `${args.username} referans kodunuzla kayıt oldu! ${referrerBonus} coin kazandınız.`,
          isRead: false,
          data: { newUserId: userId, newUsername: args.username, coinsEarned: referrerBonus },
          createdAt: now,
        });
      }
    }

    const verificationCode = generateVerificationCode();
    const now2 = Date.now();
    await ctx.db.insert("email_verification_codes", {
      userId,
      code: verificationCode,
      createdAt: now2,
      expiresAt: now2 + EMAIL_VERIFICATION.validityMs,
      attemptCount: 0,
    });

    await ctx.scheduler.runAfter(0, internal.emailActions.sendVerificationEmail, {
      email: normalizedEmail,
      username: args.username,
      code: verificationCode,
    });

    return {
      userId,
      message: "Kayıt başarılı! Email adresinizi doğrulayın.",
      referralCode: newReferralCode,
    };
  },
});

/**
 * Login with email and password. Returns a session token.
 * Requirements: 1.5, 1.8, 1.9
 */
export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (!user || !user.passwordHash) {
      throw new Error("Bu e-posta ile kayıtlı hesap bulunamadı");
    }

    if (!compareSync(args.password, user.passwordHash)) {
      throw new Error("Şifre hatalı");
    }

    if (user.status === "banned") {
      if (!user.banExpiresAt || user.banExpiresAt > Date.now()) {
        throw new Error(
          `Hesabınız yasaklanmıştır. Sebep: ${user.banReason ?? "Belirtilmemiş"}`
        );
      }
      // Expired ban — reactivate
      await ctx.db.patch(user._id, {
        status: "active",
        banExpiresAt: undefined,
        banReason: undefined,
      });
    }

    if (user.status === "suspended") {
      throw new Error("Hesabınız askıya alınmıştır. Lütfen destek ile iletişime geçin.");
    }

    const now = Date.now();
    const today = new Date(now).toISOString().split("T")[0];
    let newStreak = user.loginStreak || 0;

    if (user.lastLoginDate) {
      const yesterday = new Date(now - 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
      if (user.lastLoginDate === yesterday) {
        newStreak += 1;
      } else if (user.lastLoginDate !== today) {
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }

    await ctx.db.patch(user._id, {
      lastSeenAt: now,
      lastLoginDate: today,
      loginStreak: newStreak,
    });

    const sessionToken = await createSession(ctx, user._id);

    return {
      sessionToken,
      _id: user._id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatarId: user.avatarId,
      role: user.role,
      status: user.status,
      coins: user.coins,
      totalEarned: user.totalEarned,
      totalSpent: user.totalSpent,
      level: user.level,
      xp: user.xp,
      loginStreak: newStreak,
      lastLoginDate: today,
      lastBonusClaimedAt: user.lastBonusClaimedAt,
      lastFreeSpinAt: user.lastFreeSpinAt,
      totalGamesPlayed: user.totalGamesPlayed,
      totalWins: user.totalWins,
      emailVerified: user.emailVerified,
    };
  },
});

/**
 * Logout: invalidate the session token.
 */
export const logout = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token", (q) => q.eq("token", args.sessionToken))
      .first();
    if (session) await ctx.db.delete(session._id);
    return { success: true };
  },
});

/**
 * Update user login info (internal use only after verifying session externally).
 * Requirements: 1.5, 1.8, 1.9
 */
export const updateLoginInfo = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const user = await requireSession(ctx, args.sessionToken);

    const now = Date.now();
    const today = new Date(now).toISOString().split("T")[0];
    let newStreak = user.loginStreak || 0;

    if (user.lastLoginDate) {
      const yesterday = new Date(now - 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
      if (user.lastLoginDate === yesterday) {
        newStreak += 1;
      } else if (user.lastLoginDate !== today) {
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }

    await ctx.db.patch(user._id, {
      lastSeenAt: now,
      lastLoginDate: today,
      loginStreak: newStreak,
    });

    return {
      userId: user._id,
      username: user.username,
      coins: user.coins,
      level: user.level,
      streak: newStreak,
    };
  },
});

/**
 * Get current authenticated user (by session token or userId fallback for read-only queries).
 * Requirements: 1.5
 */
export const getCurrentUser = query({
  args: {
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    if (!args.userId) return null;
    const user = await getUserById(ctx, args.userId);
    if (!user) return null;

    return {
      _id: user._id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatarId: user.avatarId,
      role: user.role,
      status: user.status,
      coins: user.coins,
      totalEarned: user.totalEarned,
      totalSpent: user.totalSpent,
      level: user.level,
      xp: user.xp,
      loginStreak: user.loginStreak,
      lastLoginDate: user.lastLoginDate,
      lastBonusClaimedAt: user.lastBonusClaimedAt,
      lastFreeSpinAt: user.lastFreeSpinAt,
      totalGamesPlayed: user.totalGamesPlayed,
      totalWins: user.totalWins,
      emailVerified: user.emailVerified,
      referralCode: user.referralCode,
      referralCount: user.referralCount ?? 0,
    };
  },
});

/**
 * Verify email with 6-digit code.
 * Rate-limited: max 5 attempts per code before invalidation.
 * Requirements: 1.3
 */
export const verifyEmail = mutation({
  args: {
    userId: v.id("users"),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    if (!/^\d{6}$/.test(args.code)) {
      throw new Error("Doğrulama kodu 6 haneli olmalıdır");
    }

    const user = await getUserById(ctx, args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.emailVerified) return { message: "Email zaten doğrulanmış" };

    const verificationRecord = await ctx.db
      .query("email_verification_codes")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .first();

    if (!verificationRecord)
      throw new Error("Doğrulama kodu bulunamadı. Yeni kod talep edin.");

    const attempts = (verificationRecord.attemptCount ?? 0) + 1;

    // Invalidate code after MAX_VERIFY_ATTEMPTS failed attempts
    if (attempts > MAX_VERIFY_ATTEMPTS) {
      await ctx.db.delete(verificationRecord._id);
      throw new Error(
        "Çok fazla hatalı deneme. Lütfen yeni bir doğrulama kodu talep edin."
      );
    }

    if (Date.now() > verificationRecord.expiresAt) {
      await ctx.db.delete(verificationRecord._id);
      throw new Error("Doğrulama kodunun süresi dolmuş. Yeni kod talep edin.");
    }

    if (!isVerificationCodeValid(verificationRecord.code, verificationRecord.createdAt, args.code)) {
      // Increment attempt counter
      await ctx.db.patch(verificationRecord._id, { attemptCount: attempts });
      const remaining = MAX_VERIFY_ATTEMPTS - attempts;
      if (remaining <= 0) {
        await ctx.db.delete(verificationRecord._id);
        throw new Error(
          "Çok fazla hatalı deneme. Lütfen yeni bir doğrulama kodu talep edin."
        );
      }
      throw new Error(
        `Doğrulama kodu hatalı. ${remaining} deneme hakkınız kaldı.`
      );
    }

    await ctx.db.patch(user._id, { emailVerified: true });
    await ctx.db.delete(verificationRecord._id);
    return { message: "Email başarıyla doğrulandı" };
  },
});

/**
 * Resend verification email (60s cooldown).
 */
export const resendVerificationEmail = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await getUserById(ctx, args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.emailVerified) throw new Error("Email zaten doğrulanmış");

    const lastCode = await ctx.db
      .query("email_verification_codes")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .first();

    if (lastCode && !canResendVerification(lastCode.createdAt)) {
      const secondsLeft = Math.ceil(
        (EMAIL_VERIFICATION.resendCooldownMs - (Date.now() - lastCode.createdAt)) / 1000
      );
      throw new Error(`Lütfen ${secondsLeft} saniye bekleyin`);
    }

    const oldCodes = await ctx.db
      .query("email_verification_codes")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    for (const old of oldCodes) await ctx.db.delete(old._id);

    const code = generateVerificationCode();
    const now = Date.now();
    await ctx.db.insert("email_verification_codes", {
      userId: args.userId,
      code,
      createdAt: now,
      expiresAt: now + EMAIL_VERIFICATION.validityMs,
      attemptCount: 0,
    });

    await ctx.scheduler.runAfter(0, internal.emailActions.sendVerificationEmail, {
      email: user.email,
      username: user.username,
      code,
    });

    return { message: "Doğrulama kodu email adresinize gönderildi" };
  },
});

/**
 * Request password reset: generates a 6-digit code and emails it.
 * Returns generic message to prevent email enumeration.
 */
export const requestPasswordReset = mutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    // Generic response to prevent email enumeration
    if (!user) {
      return { message: "Eğer bu email kayıtlıysa, doğrulama kodu gönderildi" };
    }

    // Delete any existing reset codes for this user
    const oldCodes = await ctx.db
      .query("password_reset_codes")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const c of oldCodes) await ctx.db.delete(c._id);

    const code = generateVerificationCode();
    const now = Date.now();
    await ctx.db.insert("password_reset_codes", {
      userId: user._id,
      email,
      code,
      createdAt: now,
      expiresAt: now + EMAIL_VERIFICATION.validityMs,
      used: false,
    });

    await ctx.scheduler.runAfter(0, internal.emailActions.sendPasswordResetEmail, {
      email,
      username: user.username,
      code,
    });

    return { message: "Eğer bu email kayıtlıysa, doğrulama kodu gönderildi" };
  },
});

/**
 * Reset password with the emailed 6-digit code.
 */
export const resetPassword = mutation({
  args: {
    email: v.string(),
    code: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    if (!/^\d{6}$/.test(args.code))
      throw new Error("Doğrulama kodu 6 haneli olmalıdır");
    if (args.newPassword.length < 8)
      throw new Error("Şifre en az 8 karakter olmalıdır");
    if (!/[A-Z]/.test(args.newPassword))
      throw new Error("Şifre en az 1 büyük harf içermelidir");
    if (!/[0-9]/.test(args.newPassword))
      throw new Error("Şifre en az 1 rakam içermelidir");

    const email = args.email.trim().toLowerCase();
    const resetRecord = await ctx.db
      .query("password_reset_codes")
      .withIndex("by_email", (q) => q.eq("email", email))
      .order("desc")
      .first();

    if (!resetRecord || resetRecord.used)
      throw new Error("Geçersiz veya kullanılmış sıfırlama kodu");
    if (Date.now() > resetRecord.expiresAt)
      throw new Error("Sıfırlama kodunun süresi dolmuş. Yeni kod talep edin.");
    if (resetRecord.code !== args.code)
      throw new Error("Doğrulama kodu hatalı");

    const newHash = hashSync(args.newPassword, 10);
    await ctx.db.patch(resetRecord.userId, { passwordHash: newHash });
    await ctx.db.patch(resetRecord._id, { used: true });

    // Invalidate all active sessions after password change
    await invalidateUserSessions(ctx, resetRecord.userId);

    return { message: "Şifre başarıyla değiştirildi. Lütfen tekrar giriş yapın." };
  },
});

/**
 * EMERGENCY: Force-set a user's password (internal only).
 * Accessible from Convex dashboard only.
 */
export const forceSetPassword = internalMutation({
  args: {
    email: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    let user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (!user) {
      const all = await ctx.db.query("users").collect();
      user = all.find((u) => u.email.toLowerCase() === email) ?? null;
      if (!user) throw new Error(`Kullanıcı bulunamadı: ${email}`);
    }

    const newHash = hashSync(args.newPassword, 10);
    await ctx.db.patch(user._id, { passwordHash: newHash });

    // Audit log
    await ctx.db.insert("admin_logs", {
      adminId: user._id,
      action: "force_set_password",
      targetUserId: user._id,
      details: {
        note: "Dashboard üzerinden acil şifre sıfırlaması",
      },
      createdAt: Date.now(),
    });

    // Invalidate all sessions
    await invalidateUserSessions(ctx, user._id);

    return { ok: true, updated: email };
  },
});
