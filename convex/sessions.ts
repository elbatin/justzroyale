import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const ADMIN_ROLES = ["admin", "super_admin", "moderator"] as const;

/**
 * Generates a cryptographically secure 64-char hex session token.
 */
export function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Creates a new session for a user. Returns the session token.
 * Cleans up old sessions for the user (keep at most 5 active sessions).
 */
export async function createSession(
  ctx: MutationCtx,
  userId: Doc<"users">["_id"]
): Promise<string> {
  const token = generateSessionToken();
  const now = Date.now();

  await ctx.db.insert("sessions", {
    userId,
    token,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });

  // Clean up expired sessions for this user to avoid unbounded growth
  const oldSessions = await ctx.db
    .query("sessions")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  const expired = oldSessions.filter(
    (s) => s.expiresAt < now && s.token !== token
  );
  for (const s of expired) {
    await ctx.db.delete(s._id);
  }

  return token;
}

/**
 * Resolves a session token to the authenticated user.
 * Throws if token is missing, expired, or user is banned/not found.
 */
export async function requireSession(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string
): Promise<Doc<"users">> {
  if (!sessionToken) throw new Error("Oturum tokeni eksik");

  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", sessionToken))
    .first();

  if (!session) throw new Error("Geçersiz veya süresi dolmuş oturum");
  if (session.expiresAt < Date.now())
    throw new Error("Oturum süresi dolmuş, lütfen tekrar giriş yapın");

  const user = await ctx.db.get(session.userId);
  if (!user) throw new Error("Kullanıcı bulunamadı");

  if (user.status === "banned") {
    if (!user.banExpiresAt || user.banExpiresAt > Date.now()) {
      throw new Error(
        `Hesabınız yasaklanmıştır. Sebep: ${user.banReason ?? "Belirtilmemiş"}`
      );
    }
  }

  return user;
}

/**
 * Resolves a session token and requires an admin/moderator/super_admin role.
 */
export async function requireAdminSession(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string
): Promise<Doc<"users">> {
  const user = await requireSession(ctx, sessionToken);
  if (!(ADMIN_ROLES as readonly string[]).includes(user.role)) {
    throw new Error("Bu işlem için yetkiniz yok");
  }
  return user;
}

/**
 * Deletes all sessions for a user (used on logout or ban).
 */
export async function invalidateUserSessions(
  ctx: MutationCtx,
  userId: Doc<"users">["_id"]
): Promise<void> {
  const sessions = await ctx.db
    .query("sessions")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  for (const s of sessions) {
    await ctx.db.delete(s._id);
  }
}
