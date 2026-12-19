import { v } from "convex/values";
import { mutation, query, MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// ============================================================================
// Score Calculation Helper
// Requirements: 9.9
// ============================================================================

/**
 * Calculate tournament score contribution from a game session.
 *
 * scoreType:
 *   - net_earnings:    payout - betAmount (can be negative)
 *   - total_earnings:  payout when result is win, else 0
 *   - highest_single:  payout (used to track max single win)
 */
export function calculateTournamentScore(
  payout: number,
  betAmount: number,
  result: "win" | "loss" | "push",
  scoreType: "net_earnings" | "total_earnings" | "highest_single"
): number {
  switch (scoreType) {
    case "net_earnings":
      return payout - betAmount;
    case "total_earnings":
      return result === "win" ? payout : 0;
    case "highest_single":
      return payout;
    default:
      return 0;
  }
}

// ============================================================================
// Prize Distribution Helper
// Requirements: 9.11, 9.12
// ============================================================================

/**
 * Find the prize for a given rank from the prizes array.
 * Supports both exact rank and rank ranges (rankEnd).
 */
export function findPrizeForRank(
  prizes: Array<{ rank: number; rankEnd?: number; coins: number; badgeId?: string }>,
  rank: number
): { coins: number; badgeId?: string } | null {
  for (const prize of prizes) {
    if (prize.rankEnd !== undefined) {
      if (rank >= prize.rank && rank <= prize.rankEnd) {
        return { coins: prize.coins, badgeId: prize.badgeId };
      }
    } else {
      if (rank === prize.rank) {
        return { coins: prize.coins, badgeId: prize.badgeId };
      }
    }
  }
  return null;
}

// ============================================================================
// createTournament - Admin only
// Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.15, 9.16
// ============================================================================

export const createTournament = mutation({
  args: {
    adminId: v.id("users"),
    name: v.string(),
    description: v.string(),
    bannerUrl: v.optional(v.string()),
    type: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("special"),
      v.literal("vip"),
      v.literal("free_spin")
    ),
    eligibleGames: v.array(v.string()),
    scoreType: v.union(
      v.literal("net_earnings"),
      v.literal("total_earnings"),
      v.literal("highest_single")
    ),
    entryFee: v.number(),
    minLevel: v.optional(v.number()),
    participantLimit: v.number(),
    prizes: v.array(
      v.object({
        rank: v.number(),
        rankEnd: v.optional(v.number()),
        coins: v.number(),
        badgeId: v.optional(v.string()),
      })
    ),
    startAt: v.number(),
    endAt: v.number(),
  },
  handler: async (ctx, args) => {
    // Verify admin role
    const admin = await ctx.db.get(args.adminId);
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    if (args.startAt >= args.endAt) {
      throw new Error("Başlangıç tarihi bitiş tarihinden önce olmalıdır");
    }

    if (args.entryFee < 0) {
      throw new Error("Katılım ücreti negatif olamaz");
    }

    const tournamentId = await ctx.db.insert("tournaments", {
      name: args.name,
      description: args.description,
      bannerUrl: args.bannerUrl,
      type: args.type,
      status: "upcoming",
      eligibleGames: args.eligibleGames,
      scoreType: args.scoreType,
      entryFee: args.entryFee,
      minLevel: args.minLevel,
      participantLimit: args.participantLimit,
      participantCount: 0,
      prizes: args.prizes,
      startAt: args.startAt,
      endAt: args.endAt,
      createdBy: args.adminId,
      createdAt: Date.now(),
    });

    // Log admin action
    await ctx.db.insert("admin_logs", {
      adminId: args.adminId,
      action: "create_tournament",
      targetTournamentId: tournamentId,
      details: {
        after: { name: args.name, type: args.type, startAt: args.startAt, endAt: args.endAt },
        note: `Turnuva oluşturuldu: ${args.name}`,
      },
      createdAt: Date.now(),
    });

    return { tournamentId, message: "Turnuva oluşturuldu" };
  },
});

// ============================================================================
// joinTournament
// Requirements: 9.4, 9.5, 9.6, 9.7
// ============================================================================

export const joinTournament = mutation({
  args: {
    userId: v.id("users"),
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    if (tournament.status !== "upcoming" && tournament.status !== "active") {
      throw new Error("Bu turnuvaya katılım mümkün değil");
    }

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    // VIP tournament level check (Requirement 9.6)
    if (tournament.type === "vip" && tournament.minLevel) {
      if (user.level < tournament.minLevel) {
        throw new Error(
          `Bu turnuvaya katılmak için en az ${tournament.minLevel}. seviyede olmanız gerekiyor`
        );
      }
    }

    // Check if already joined
    const existing = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    if (existing) throw new Error("Bu turnuvaya zaten katıldınız");

    // Participant limit check (0 = unlimited) (Requirement 9.4)
    if (tournament.participantLimit > 0 && tournament.participantCount >= tournament.participantLimit) {
      throw new Error("Turnuva katılımcı kapasitesi doldu");
    }

    // Entry fee deduction (Requirement 9.7)
    if (tournament.entryFee > 0) {
      if (user.coins < tournament.entryFee) {
        throw new Error("Yetersiz bakiye. Katılım ücreti: " + tournament.entryFee + " coin");
      }

      const balanceBefore = user.coins;
      const balanceAfter = balanceBefore - tournament.entryFee;

      await ctx.db.patch(args.userId, {
        coins: balanceAfter,
        totalSpent: user.totalSpent + tournament.entryFee,
      });

      await ctx.db.insert("transactions", {
        userId: args.userId,
        type: "tournament_entry",
        amount: -tournament.entryFee,
        balanceBefore,
        balanceAfter,
        tournamentId: args.tournamentId,
        note: `Turnuva katılım ücreti: ${tournament.name}`,
        createdAt: Date.now(),
      });
    }

    // Add participant
    await ctx.db.insert("tournament_participants", {
      tournamentId: args.tournamentId,
      userId: args.userId,
      score: 0,
      joinedAt: Date.now(),
    });

    // Update participant count
    await ctx.db.patch(args.tournamentId, {
      participantCount: tournament.participantCount + 1,
    });

    return { message: "Turnuvaya başarıyla katıldınız" };
  },
});

// ============================================================================
// leaveTournament
// Requirements: 9.1
// ============================================================================

export const leaveTournament = mutation({
  args: {
    userId: v.id("users"),
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    if (tournament.status === "finished" || tournament.status === "cancelled") {
      throw new Error("Bitmiş veya iptal edilmiş turnuvadan ayrılamazsınız");
    }

    const participant = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    if (!participant) throw new Error("Bu turnuvaya katılmamışsınız");

    await ctx.db.delete(participant._id);

    await ctx.db.patch(args.tournamentId, {
      participantCount: Math.max(0, tournament.participantCount - 1),
    });

    return { message: "Turnuvadan ayrıldınız" };
  },
});

// ============================================================================
// updateTournamentScore - Called after game session completes
// Requirements: 9.8, 9.9
// ============================================================================

export const updateTournamentScore = mutation({
  args: {
    tournamentId: v.id("tournaments"),
    userId: v.id("users"),
    gameSessionId: v.id("game_sessions"),
    payout: v.number(),
    betAmount: v.number(),
    result: v.union(v.literal("win"), v.literal("loss"), v.literal("push")),
  },
  handler: async (ctx, args) => {
    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    if (tournament.status !== "active") {
      return { message: "Turnuva aktif değil, skor güncellenmedi" };
    }

    const participant = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    if (!participant) return { message: "Kullanıcı bu turnuvaya katılmamış" };

    const scoreContribution = calculateTournamentScore(
      args.payout,
      args.betAmount,
      args.result,
      tournament.scoreType
    );

    let newScore: number;
    if (tournament.scoreType === "highest_single") {
      // For highest_single, keep the maximum score
      newScore = Math.max(participant.score, scoreContribution);
    } else {
      // For net_earnings and total_earnings, accumulate
      newScore = participant.score + scoreContribution;
    }

    await ctx.db.patch(participant._id, { score: newScore });

    // Check if rank changed in top 10 and send notification (Requirement 9.14)
    await checkAndNotifyRankChange(ctx, args.tournamentId, args.userId);

    return { message: "Skor güncellendi", newScore };
  },
});

// ============================================================================
// finalizeTournament - Distribute prizes, called by cron or admin
// Requirements: 9.10, 9.11, 9.12
// ============================================================================

export const finalizeTournament = mutation({
  args: {
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    if (tournament.status === "finished") {
      return { message: "Turnuva zaten tamamlandı" };
    }

    if (tournament.status === "cancelled") {
      throw new Error("İptal edilmiş turnuva sonuçlandırılamaz");
    }

    // Get all participants sorted by score descending
    const participants = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .collect();

    // Sort by score descending
    participants.sort((a, b) => b.score - a.score);

    const now = Date.now();
    const prizeRecipients: Array<{ userId: Id<"users">; rank: number; prize: number }> = [];

    // Assign ranks and distribute prizes (Requirement 9.11)
    for (let i = 0; i < participants.length; i++) {
      const rank = i + 1;
      const participant = participants[i];

      await ctx.db.patch(participant._id, { rank });

      const prize = findPrizeForRank(tournament.prizes, rank);

      if (prize && prize.coins > 0) {
        const user = await ctx.db.get(participant.userId);
        if (!user) continue;

        const balanceBefore = user.coins;
        const balanceAfter = balanceBefore + prize.coins;

        await ctx.db.patch(participant.userId, {
          coins: balanceAfter,
          totalEarned: user.totalEarned + prize.coins,
        });

        await ctx.db.insert("transactions", {
          userId: participant.userId,
          type: "tournament_prize",
          amount: prize.coins,
          balanceBefore,
          balanceAfter,
          tournamentId: args.tournamentId,
          note: `Turnuva ödülü: ${tournament.name} - ${rank}. sıra`,
          createdAt: now,
        });

        await ctx.db.patch(participant._id, { prizeEarned: prize.coins });

        prizeRecipients.push({ userId: participant.userId, rank, prize: prize.coins });

        // Award badge if specified
        if (prize.badgeId) {
          await awardBadgeForTournament(ctx, participant.userId, prize.badgeId, tournament.name);
        }

        // Weekly tournament 1st place: 50,000 coins + "Haftalık Efsane" badge (Requirement 9.12)
        if (tournament.type === "weekly" && rank === 1) {
          // Award "haftalik_efsane" badge
          await awardBadgeForTournament(ctx, participant.userId, "haftalik_efsane", tournament.name);
        }

        // Send prize notification (Requirement 9.15)
        await ctx.db.insert("notifications", {
          userId: participant.userId,
          type: "tournament_prize",
          title: "Turnuva Ödülü!",
          message: `"${tournament.name}" turnuvasında ${rank}. sıraya girdiniz ve ${prize.coins} coin kazandınız!`,
          isRead: false,
          data: { tournamentId: args.tournamentId, rank, prize: prize.coins },
          createdAt: now,
        });
      } else {
        // Send end notification without prize
        await ctx.db.insert("notifications", {
          userId: participant.userId,
          type: "tournament_end",
          title: "Turnuva Sona Erdi",
          message: `"${tournament.name}" turnuvası sona erdi. Sıralamanız: ${rank}.`,
          isRead: false,
          data: { tournamentId: args.tournamentId, rank, prize: 0 },
          createdAt: now,
        });
      }
    }

    // Mark tournament as finished
    await ctx.db.patch(args.tournamentId, { status: "finished" });

    return {
      message: "Turnuva sonuçlandırıldı",
      totalParticipants: participants.length,
      prizeRecipients,
    };
  },
});

// ============================================================================
// cancelTournament - Admin only
// Requirements: 9.15
// ============================================================================

export const cancelTournament = mutation({
  args: {
    adminId: v.id("users"),
    tournamentId: v.id("tournaments"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await ctx.db.get(args.adminId);
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    if (tournament.status === "finished") {
      throw new Error("Tamamlanmış turnuva iptal edilemez");
    }

    await ctx.db.patch(args.tournamentId, { status: "cancelled" });

    await ctx.db.insert("admin_logs", {
      adminId: args.adminId,
      action: "cancel_tournament",
      targetTournamentId: args.tournamentId,
      details: {
        before: tournament.status,
        after: "cancelled",
        note: args.reason,
      },
      createdAt: Date.now(),
    });

    return { message: "Turnuva iptal edildi" };
  },
});

// ============================================================================
// activateTournament - Admin only, moves from upcoming to active
// Requirements: 9.15
// ============================================================================

export const activateTournament = mutation({
  args: {
    adminId: v.id("users"),
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    const admin = await ctx.db.get(args.adminId);
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    if (tournament.status !== "upcoming") {
      throw new Error("Sadece 'upcoming' durumundaki turnuvalar aktifleştirilebilir");
    }

    await ctx.db.patch(args.tournamentId, { status: "active" });

    return { message: "Turnuva aktifleştirildi" };
  },
});

// ============================================================================
// sendTournamentStartNotification - 1 hour before start
// Requirements: 9.13
// ============================================================================

export const sendTournamentStartNotification = mutation({
  args: {
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) throw new Error("Turnuva bulunamadı");

    const participants = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .collect();

    const now = Date.now();

    for (const participant of participants) {
      await ctx.db.insert("notifications", {
        userId: participant.userId,
        type: "tournament_starting_soon",
        title: "Turnuva Başlamak Üzere!",
        message: `"${tournament.name}" turnuvası 1 saat içinde başlıyor!`,
        isRead: false,
        data: { tournamentId: args.tournamentId, startAt: tournament.startAt },
        createdAt: now,
      });
    }

    return { message: `${participants.length} katılımcıya bildirim gönderildi` };
  },
});

// ============================================================================
// Internal helpers
// ============================================================================

async function checkAndNotifyRankChange(
  ctx: MutationCtx,
  tournamentId: Id<"tournaments">,
  userId: Id<"users">
): Promise<void> {
  // Get all participants sorted by score
  const participants = await ctx.db
    .query("tournament_participants")
    .withIndex("by_tournament", (q) => q.eq("tournamentId", tournamentId))
    .collect();

  participants.sort((a, b) => b.score - a.score);

  const userIndex = participants.findIndex((p) => p.userId === userId);
  if (userIndex === -1) return;

  const newRank = userIndex + 1;
  const participant = participants[userIndex];
  const oldRank = participant.rank;

  // Only notify if in top 10 and rank changed (Requirement 9.14)
  if (newRank <= 10 && oldRank !== newRank) {
    const tournament = await ctx.db.get(tournamentId);
    if (!tournament) return;

    await ctx.db.insert("notifications", {
      userId,
      type: "tournament_rank_change",
      title: "Sıralama Değişti!",
      message: `"${tournament.name}" turnuvasında ${newRank}. sıraya yükseldiniz!`,
      isRead: false,
      data: { tournamentId, oldRank, newRank },
      createdAt: Date.now(),
    });
  }

  // Update rank in participant record
  await ctx.db.patch(participant._id, { rank: newRank });
}

async function awardBadgeForTournament(
  ctx: MutationCtx,
  userId: Id<"users">,
  badgeId: string,
  tournamentName: string
): Promise<void> {
  // Check if user already has this badge
  const existing = await ctx.db
    .query("user_badges")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .filter((q) => q.eq(q.field("badgeId"), badgeId))
    .first();

  if (existing) return;

  await ctx.db.insert("user_badges", {
    userId,
    badgeId,
    earnedAt: Date.now(),
  });

  // Award 150 XP for badge
  const user = await ctx.db.get(userId);
  if (user) {
    await ctx.db.patch(userId, {
      xp: user.xp + 150,
    });

    await ctx.db.insert("notifications", {
      userId,
      type: "badge_earned",
      title: "Yeni Rozet Kazandın!",
      message: `"${tournamentName}" turnuvasında başarın için rozet kazandın!`,
      isRead: false,
      data: { badgeId, tournamentName },
      createdAt: Date.now(),
    });
  }
}

// ============================================================================
// Queries
// ============================================================================

export const getActiveTournaments = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db
      .query("tournaments")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
  },
});

export const getUpcomingTournaments = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db
      .query("tournaments")
      .withIndex("by_status", (q) => q.eq("status", "upcoming"))
      .collect();
  },
});

export const getTournamentDetail = query({
  args: {
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    const tournament = await ctx.db.get(args.tournamentId);
    if (!tournament) return null;

    const participants = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .collect();

    return { ...tournament, participants };
  },
});

export const getTournamentLeaderboard = query({
  args: {
    tournamentId: v.id("tournaments"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 100;

    const participants = await ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .collect();

    // Sort by score descending
    participants.sort((a, b) => b.score - a.score);

    const top = participants.slice(0, limit);

    // Enrich with user info
    const enriched = await Promise.all(
      top.map(async (p, index) => {
        const user = await ctx.db.get(p.userId);
        return {
          ...p,
          rank: index + 1,
          username: user?.username ?? "Bilinmeyen",
          displayName: user?.displayName ?? "Bilinmeyen",
          avatarId: user?.avatarId ?? 1,
          level: user?.level ?? 1,
        };
      })
    );

    return enriched;
  },
});

export const getUserTournamentParticipation = query({
  args: {
    userId: v.id("users"),
    tournamentId: v.id("tournaments"),
  },
  handler: async (ctx, args) => {
    return ctx.db
      .query("tournament_participants")
      .withIndex("by_tournament", (q) => q.eq("tournamentId", args.tournamentId))
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();
  },
});

export const getUserTournaments = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const participations = await ctx.db
      .query("tournament_participants")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const enriched = await Promise.all(
      participations.map(async (p) => {
        const tournament = await ctx.db.get(p.tournamentId);
        return { ...p, tournament };
      })
    );

    return enriched.filter((e) => e.tournament !== null);
  },
});
