import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  MutationCtx,
  QueryCtx,
} from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { requireAdminSession, requireSession } from "./sessions";
import { calculateLevelFromXP, getLevelName } from "./xpLevel";
import {
  EUROPE_LEAGUE_IDS,
  getDailyRequestLimit,
  getRapidApiFootballHost,
  getSportsApiEffectiveRequestBase,
  getSportsApiIncompatibilityMessage,
  LIVE_STATUSES,
  NATIONAL_TEAM_LEAGUE_IDS,
  TRACKED_LEAGUES,
} from "./lib/apiFootball";
import { computeAllOdds, getOddsFor, settleBet, type ExtendedBetType } from "./lib/sportsDerivedOdds";

type SportsMatchDoc = Doc<"sports_matches">;
type SportsBetType = ExtendedBetType;

const LIVE_STATUS_SET = new Set<string>(LIVE_STATUSES);
const NATIONAL_TEAM_SET = new Set<number>(NATIONAL_TEAM_LEAGUE_IDS);
const EUROPE_SET = new Set<number>(EUROPE_LEAGUE_IDS);

const sportsMatchInputValidator = v.object({
  matchId: v.number(),
  leagueId: v.number(),
  leagueName: v.string(),
  leagueLogo: v.optional(v.string()),
  homeTeam: v.string(),
  homeLogo: v.optional(v.string()),
  awayTeam: v.string(),
  awayLogo: v.optional(v.string()),
  homeOdds: v.number(),
  drawOdds: v.number(),
  awayOdds: v.number(),
  status: v.string(),
  homeScore: v.number(),
  awayScore: v.number(),
  minute: v.optional(v.number()),
  startTime: v.number(),
  bttsYesOdds: v.optional(v.number()),
  bttsNoOdds: v.optional(v.number()),
});

const oddsUpdateValidator = v.object({
  matchId: v.number(),
  homeOdds: v.number(),
  drawOdds: v.number(),
  awayOdds: v.number(),
  bttsYesOdds: v.number(),
  bttsNoOdds: v.number(),
});

function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

function getStartAndEndOfToday() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.getTime(), end: end.getTime() };
}

function getLeagueFlag(leagueId: number) {
  return TRACKED_LEAGUES.find((league) => league.id === leagueId)?.flag ?? "⚽";
}

function isNationalTeamMatch(match: Pick<SportsMatchDoc, "leagueId" | "homeTeam" | "awayTeam">) {
  if (!NATIONAL_TEAM_SET.has(match.leagueId)) return false;
  const normalized = `${match.homeTeam} ${match.awayTeam}`.toLowerCase();
  return (
    normalized.includes("türkiye") ||
    normalized.includes("turkiye") ||
    normalized.includes("turkey")
  );
}

/** Avoid crashing every AppShell page if DB/schema/deployment mismatch. */
async function safeSportsRead<T>(label: string, run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run();
  } catch (error) {
    console.error(`[sports:${label}]`, error);
    return fallback;
  }
}

/** Eski kayıtlarda totalSpent eksik/NaN olursa patch Convex'te patlar; diğer oyunlarda ?? 0 kullanılıyor. */
function safeTotalSpent(user: Pick<Doc<"users">, "totalSpent">): number {
  const t = user.totalSpent;
  return typeof t === "number" && Number.isFinite(t) ? t : 0;
}

function getOddsForBetType(
  match: Pick<SportsMatchDoc, "matchId" | "homeOdds" | "drawOdds" | "awayOdds" | "bttsYesOdds" | "bttsNoOdds">,
  betType: SportsBetType
): number {
  const allOdds = computeAllOdds(match);
  return getOddsFor(allOdds, betType);
}

/** Returns true (win), false (loss), or null (unsettleable → refund). */
function betResultForMatch(
  bet: { betType: SportsBetType },
  match: Pick<SportsMatchDoc, "homeScore" | "awayScore" | "htHomeScore" | "htAwayScore">
): boolean | null {
  return settleBet(
    bet.betType,
    match.homeScore,
    match.awayScore,
    match.htHomeScore ?? null,
    match.htAwayScore ?? null,
  );
}

function betWonForMatch(bet: { betType: SportsBetType }, match: Pick<SportsMatchDoc, "homeScore" | "awayScore" | "htHomeScore" | "htAwayScore">): boolean {
  return betResultForMatch(bet, match) === true;
}

async function collectMatchesByStatuses(ctx: QueryCtx | MutationCtx, statuses: readonly string[]) {
  const batches = await Promise.all(
    statuses.map((status) => ctx.db.query("sports_matches").withIndex("by_status", (q) => q.eq("status", status)).collect())
  );
  return batches
    .flat()
    .sort((a, b) => a.startTime - b.startTime || a.matchId - b.matchId);
}

async function getMatchByMatchId(ctx: QueryCtx | MutationCtx, matchId: number) {
  return await ctx.db
    .query("sports_matches")
    .withIndex("by_matchId", (q) => q.eq("matchId", matchId))
    .first();
}

async function mapMatchesByMatchId(ctx: QueryCtx | MutationCtx, matchIds: number[]) {
  const uniqueIds = [...new Set(matchIds)];
  const docs = await Promise.all(uniqueIds.map((matchId) => getMatchByMatchId(ctx, matchId)));
  return new Map(uniqueIds.map((matchId, index) => [matchId, docs[index] ?? null]));
}

function decorateMatch(match: SportsMatchDoc) {
  const derived = computeAllOdds(match) ?? {};
  return {
    ...match,
    ...derived,
    leagueFlag: getLeagueFlag(match.leagueId),
    isLive: LIVE_STATUS_SET.has(match.status),
    isNationalTeamMatch: isNationalTeamMatch(match),
    isEuropeLeagueMatch: EUROPE_SET.has(match.leagueId),
  };
}

async function applySportsXp(
  ctx: MutationCtx,
  user: Doc<"users">,
  xpAmount: number
) {
  const previousLevel = user.level;
  const nextXp = user.xp + xpAmount;
  const nextLevel = calculateLevelFromXP(nextXp);
  const updates: Partial<Doc<"users">> & { xp: number; level: number } = {
    xp: nextXp,
    level: nextLevel,
  };

  let vipUpgraded = false;
  if (nextLevel >= 31 && user.role === "user") {
    updates.role = "vip";
    vipUpgraded = true;
  }

  await ctx.db.patch(user._id, updates);

  if (nextLevel > previousLevel) {
    await ctx.db.insert("notifications", {
      userId: user._id,
      type: "level_up",
      title: "Seviye Atladın!",
      message: `Tebrikler! ${nextLevel}. seviyeye ulaştın: ${getLevelName(nextLevel)}`,
      isRead: false,
      data: {
        oldLevel: previousLevel,
        newLevel: nextLevel,
        levelName: getLevelName(nextLevel),
      },
      createdAt: Date.now(),
    });
  }

  if (vipUpgraded) {
    await ctx.db.insert("notifications", {
      userId: user._id,
      type: "vip_upgrade",
      title: "VIP Yükseltme!",
      message: "Tebrikler! Spor bahislerinde de VIP avantajlarına ulaştın.",
      isRead: false,
      data: { level: nextLevel },
      createdAt: Date.now(),
    });
  }

  return { nextXp, nextLevel };
}

export const checkBudget = internalQuery({
  args: {},
  handler: async (ctx) => {
    const today = getTodayKey();
    const log = await ctx.db
      .query("api_request_log")
      .withIndex("by_date", (q) => q.eq("date", today))
      .first();

    const count = log?.count ?? 0;
    const limit = getDailyRequestLimit();
    return {
      allowed: count < limit,
      count,
      limit,
      remaining: Math.max(0, limit - count),
      date: today,
    };
  },
});

/** Public action `syncSportsFixturesFromClient` için oturum doğrulaması. */
export const checkSessionForSportsSync = internalQuery({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    await requireSession(ctx, args.sessionToken);
    return true;
  },
});

/** İstemcinin bağlandığı deployment’ta API anahtarı var mı (değer sızdırılmaz). */
export const getSportsApiBackendStatus = query({
  args: {},
  handler: async (ctx) => {
    const key =
      process.env.API_FOOTBALL_KEY?.trim() ||
      process.env.RAPIDAPI_KEY?.trim() ||
      process.env.API_SPORTS_KEY?.trim();
    const today = getTodayKey();
    const log = await ctx.db
      .query("api_request_log")
      .withIndex("by_date", (q) => q.eq("date", today))
      .first();
    const count = log?.count ?? 0;
    const limit = getDailyRequestLimit();
    const providerIssue = getSportsApiIncompatibilityMessage();
    return {
      backendHasApiFootballKey: Boolean(key && key.length >= 8),
      /** Hangi RapidAPI / API host ile eşleştiği (gizli anahtar değil). */
      configuredFootballHost: getRapidApiFootballHost(),
      /** Gerçek istek URL kökü (host + API path öneki; anahtar yok). */
      sportsApiBaseUrl: getSportsApiEffectiveRequestBase(),
      dailyApiUsed: count,
      dailyApiLimit: limit,
      dailyApiRemaining: Math.max(0, limit - count),
      /** sportapi7 vb. — API-Football uyumsuzluğu (null = sorun yok). */
      sportsApiProviderIssue: providerIssue,
    };
  },
});

export const getOddsTargets = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    /** 48 saat yalnızca çok yakın maçları kapsıyordu; birkaç gün sonrası hiç oran çekilmiyordu. */
    const cutoff = now + 14 * 24 * 60 * 60 * 1000;
    const upcoming = await ctx.db
      .query("sports_matches")
      .withIndex("by_status", (q) => q.eq("status", "NS"))
      .collect();

    return upcoming
      .filter((match) => match.startTime >= now && match.startTime <= cutoff)
      .sort((a, b) => a.startTime - b.startTime || a.matchId - b.matchId)
      .slice(0, 40);
  },
});

export const getLiveTrackedMatches = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await collectMatchesByStatuses(ctx, LIVE_STATUSES);
  },
});

export const getMatchesByLeague = query({
  args: {
    leagueId: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return safeSportsRead("getMatchesByLeague", async () => {
      const leagueId = args.leagueId;
      const matches =
        typeof leagueId === "number"
          ? await ctx.db
              .query("sports_matches")
              .withIndex("by_league", (q) => q.eq("leagueId", leagueId))
              .collect()
          : await ctx.db.query("sports_matches").collect();

      return matches
        .sort((a, b) => a.startTime - b.startTime || a.matchId - b.matchId)
        .map(decorateMatch);
    }, []);
  },
});

export const getLiveMatches = query({
  args: {},
  handler: async (ctx) => {
    return safeSportsRead("getLiveMatches", async () => {
      const matches = await collectMatchesByStatuses(ctx, LIVE_STATUSES);
      return matches.map(decorateMatch);
    }, []);
  },
});

export const getUpcomingMatches = query({
  args: {},
  handler: async (ctx) => {
    return safeSportsRead("getUpcomingMatches", async () => {
      const now = Date.now();
      const matches = await ctx.db
        .query("sports_matches")
        .withIndex("by_status", (q) => q.eq("status", "NS"))
        .collect();

      return matches
        .filter((match) => match.startTime >= now)
        .sort((a, b) => a.startTime - b.startTime || a.matchId - b.matchId)
        .map(decorateMatch);
    }, []);
  },
});

export const getAllMatches = query({
  args: {},
  handler: async (ctx) => {
    return safeSportsRead("getAllMatches", async () => {
      const matches = await ctx.db.query("sports_matches").collect();
      return matches
        .sort((a, b) => a.startTime - b.startTime || a.matchId - b.matchId)
        .map(decorateMatch);
    }, []);
  },
});

export const getLiveMatchCount = query({
  args: {},
  handler: async (ctx) => {
    return safeSportsRead("getLiveMatchCount", async () => {
      const liveMatches = await collectMatchesByStatuses(ctx, LIVE_STATUSES);
      return liveMatches.length;
    }, 0);
  },
});

export const getTodaysMatches = query({
  args: {},
  handler: async (ctx) => {
    return safeSportsRead("getTodaysMatches", async () => {
      const { start, end } = getStartAndEndOfToday();
      const matches = await ctx.db.query("sports_matches").collect();

      return matches
        .filter((match) => match.startTime >= start && match.startTime < end)
        .sort((a, b) => a.startTime - b.startTime || a.matchId - b.matchId)
        .map(decorateMatch)
        .slice(0, 8);
    }, []);
  },
});

export const getUserBets = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireSession(ctx, args.sessionToken);
    return safeSportsRead("getUserBets", async () => {
      const bets = await ctx.db
        .query("sports_bets")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect();

      bets.sort((a, b) => b.createdAt - a.createdAt);
      const matchMap = await mapMatchesByMatchId(ctx, bets.map((bet) => bet.matchId));

      const enriched = bets.map((bet) => {
        const match = matchMap.get(bet.matchId);
        return {
          ...bet,
          matchStatus: match?.status ?? "unknown",
          startTime: match?.startTime ?? null,
          homeScore: match?.homeScore ?? null,
          awayScore: match?.awayScore ?? null,
          minute: match?.minute ?? null,
          leagueFlag: match ? getLeagueFlag(match.leagueId) : "⚽",
        };
      });

      return {
        activeBets: enriched.filter((bet) => bet.status === "pending"),
        historyBets: enriched.filter((bet) => bet.status !== "pending"),
      };
    }, { activeBets: [], historyBets: [] });
  },
});

export const getUserActiveBets = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireSession(ctx, args.sessionToken);
    return safeSportsRead("getUserActiveBets", async () => {
      const bets = await ctx.db
        .query("sports_bets")
        .withIndex("by_user_and_status", (q) => q.eq("userId", user._id).eq("status", "pending"))
        .collect();

      bets.sort((a, b) => a.createdAt - b.createdAt);
      const matchMap = await mapMatchesByMatchId(ctx, bets.map((bet) => bet.matchId));

      return bets.map((bet) => {
        const match = matchMap.get(bet.matchId);
        return {
          ...bet,
          matchStatus: match?.status ?? "unknown",
          startTime: match?.startTime ?? null,
          leagueFlag: match ? getLeagueFlag(match.leagueId) : "⚽",
        };
      });
    }, []);
  },
});

export const logApiRequest = internalMutation({
  args: {
    count: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const today = getTodayKey();
    const incrementBy = Math.max(1, args.count ?? 1);
    const log = await ctx.db
      .query("api_request_log")
      .withIndex("by_date", (q) => q.eq("date", today))
      .first();

    if (log) {
      await ctx.db.patch(log._id, {
        count: log.count + incrementBy,
        lastRequestAt: Date.now(),
      });
      return log.count + incrementBy;
    }

    await ctx.db.insert("api_request_log", {
      date: today,
      count: incrementBy,
      lastRequestAt: Date.now(),
    });
    return incrementBy;
  },
});

export const upsertMatches = internalMutation({
  args: {
    matches: v.array(sportsMatchInputValidator),
  },
  handler: async (ctx, args) => {
    let created = 0;
    let updated = 0;

    for (const incoming of args.matches) {
      const existing = await getMatchByMatchId(ctx, incoming.matchId);
      const patch = {
        ...incoming,
        homeOdds:
          incoming.homeOdds > 0
            ? incoming.homeOdds
            : existing?.homeOdds ?? incoming.homeOdds,
        drawOdds:
          incoming.drawOdds > 0
            ? incoming.drawOdds
            : existing?.drawOdds ?? incoming.drawOdds,
        awayOdds:
          incoming.awayOdds > 0
            ? incoming.awayOdds
            : existing?.awayOdds ?? incoming.awayOdds,
        bttsYesOdds:
          incoming.bttsYesOdds != null && incoming.bttsYesOdds > 0
            ? incoming.bttsYesOdds
            : existing?.bttsYesOdds,
        bttsNoOdds:
          incoming.bttsNoOdds != null && incoming.bttsNoOdds > 0
            ? incoming.bttsNoOdds
            : existing?.bttsNoOdds,
        lastUpdated: Date.now(),
      };

      if (existing) {
        await ctx.db.patch(existing._id, patch);
        updated += 1;
      } else {
        await ctx.db.insert("sports_matches", patch);
        created += 1;
      }
    }

    return { created, updated };
  },
});

export const updateMatchOdds = internalMutation({
  args: {
    odds: v.array(oddsUpdateValidator),
  },
  handler: async (ctx, args) => {
    let updated = 0;

    for (const odd of args.odds) {
      const match = await getMatchByMatchId(ctx, odd.matchId);
      if (!match || match.status !== "NS") continue;

      await ctx.db.patch(match._id, {
        homeOdds: odd.homeOdds > 0 ? odd.homeOdds : match.homeOdds,
        drawOdds: odd.drawOdds > 0 ? odd.drawOdds : match.drawOdds,
        awayOdds: odd.awayOdds > 0 ? odd.awayOdds : match.awayOdds,
        bttsYesOdds: odd.bttsYesOdds > 0 ? odd.bttsYesOdds : match.bttsYesOdds,
        bttsNoOdds: odd.bttsNoOdds > 0 ? odd.bttsNoOdds : match.bttsNoOdds,
        lastUpdated: Date.now(),
      });
      updated += 1;
    }

    return { updated };
  },
});

export const updateLiveMatchScores = internalMutation({
  args: {
    matches: v.array(sportsMatchInputValidator),
  },
  handler: async (ctx, args) => {
    let updated = 0;
    let inserted = 0;

    for (const incoming of args.matches) {
      const existing = await getMatchByMatchId(ctx, incoming.matchId);
      const patch = {
        ...incoming,
        homeOdds:
          existing?.status === "NS" && existing.homeOdds > 0 ? existing.homeOdds : incoming.homeOdds,
        drawOdds:
          existing?.status === "NS" && existing.drawOdds > 0 ? existing.drawOdds : incoming.drawOdds,
        awayOdds:
          existing?.status === "NS" && existing.awayOdds > 0 ? existing.awayOdds : incoming.awayOdds,
        bttsYesOdds:
          existing?.status === "NS" && (existing.bttsYesOdds ?? 0) > 0
            ? existing.bttsYesOdds
            : (incoming.bttsYesOdds ?? existing?.bttsYesOdds),
        bttsNoOdds:
          existing?.status === "NS" && (existing.bttsNoOdds ?? 0) > 0
            ? existing.bttsNoOdds
            : (incoming.bttsNoOdds ?? existing?.bttsNoOdds),
        lastUpdated: Date.now(),
      };

      if (existing) {
        await ctx.db.patch(existing._id, patch);
        updated += 1;
      } else {
        await ctx.db.insert("sports_matches", patch);
        inserted += 1;
      }
    }

    return { updated, inserted };
  },
});

/**
 * Eski yol: sadece zamanlayıcı. Anında sonuç ve hata için
 * `sportsActions.syncSportsFixturesFromClient` action’ını kullanın.
 */
export const requestSportsDataSync = mutation({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    await requireSession(ctx, args.sessionToken);
    await ctx.scheduler.runAfter(0, internal.sportsActions.fetchUpcomingMatches, {});
    await ctx.scheduler.runAfter(12_000, internal.sportsActions.fetchOdds, {});
    return { ok: true as const };
  },
});

/** Günlük API sayacını sıfırlar (sadece admin/moderator). Kotaya takılınca geliştirme / acil durum. */
export const resetSportsApiDailyUsage = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    await requireAdminSession(ctx, args.sessionToken);
    const today = getTodayKey();
    const log = await ctx.db
      .query("api_request_log")
      .withIndex("by_date", (q) => q.eq("date", today))
      .first();
    if (log) await ctx.db.delete(log._id);
    return { cleared: Boolean(log) };
  },
});

export const placeBet = mutation({
  args: {
    sessionToken: v.string(),
    matchId: v.number(),
    betType: v.union(
      v.literal("home"), v.literal("draw"), v.literal("away"),
      v.literal("btts_yes"), v.literal("btts_no"),
      v.literal("dc_1x"), v.literal("dc_12"), v.literal("dc_x2"),
      v.literal("over25"), v.literal("under25"),
      v.literal("over35"), v.literal("under35"),
      v.literal("ht_over05"), v.literal("ht_under05"),
      v.literal("ht_over15"), v.literal("ht_under15"),
      v.literal("hcp1_home"), v.literal("hcp1_draw"), v.literal("hcp1_away"),
      v.literal("hcp2_home"), v.literal("hcp2_draw"), v.literal("hcp2_away"),
      v.literal("hcp0a_home"), v.literal("hcp0a_draw"), v.literal("hcp0a_away"),
      v.literal("htft_hh"), v.literal("htft_hd"), v.literal("htft_ha"),
      v.literal("htft_dh"), v.literal("htft_dd"), v.literal("htft_da"),
      v.literal("htft_ah"), v.literal("htft_ad"), v.literal("htft_aa"),
      v.literal("ms_home_over15"), v.literal("ms_draw_over15"), v.literal("ms_away_over15"),
      v.literal("ms_home_under15"), v.literal("ms_draw_under15"), v.literal("ms_away_under15")
    ),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireSession(ctx, args.sessionToken);
    const match = await getMatchByMatchId(ctx, args.matchId);

    if (!match) {
      throw new Error("Maç bulunamadı");
    }
    if (match.status !== "NS") {
      throw new Error("Maç başladı, bahis yapılamaz");
    }
    if (match.startTime <= Date.now()) {
      throw new Error("Maçın bahis zamanı geçti");
    }
    if (args.amount < 50 || args.amount > 10000) {
      throw new Error("Bahis miktarı 50 ile 10000 coin arasında olmalıdır");
    }
    if (user.coins < args.amount) {
      throw new Error("Yetersiz coin bakiyesi");
    }

    const existingPending = await ctx.db
      .query("sports_bets")
      .withIndex("by_user_and_status", (q) => q.eq("userId", user._id).eq("status", "pending"))
      .collect();

    if (existingPending.some((bet) => bet.matchId === args.matchId && bet.betType === args.betType)) {
      throw new Error("Aynı maça aynı seçimle zaten aktif bir bahsin var");
    }

    const selectedOdds = getOddsForBetType(match, args.betType);
    if (!Number.isFinite(selectedOdds) || selectedOdds <= 0) {
      throw new Error("Bu maç için oranlar henüz hazır değil");
    }

    const potentialWin = Math.round(args.amount * selectedOdds);
    if (!Number.isFinite(potentialWin) || potentialWin < 0) {
      throw new Error("Geçersiz kazanç hesaplaması");
    }
    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore - args.amount;
    const now = Date.now();

    await ctx.db.patch(user._id, {
      coins: balanceAfter,
      totalSpent: safeTotalSpent(user) + args.amount,
    });

    const betId = await ctx.db.insert("sports_bets", {
      userId: user._id,
      matchId: args.matchId,
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      leagueName: match.leagueName,
      betType: args.betType,
      odds: selectedOdds,
      amount: args.amount,
      potentialWin,
      status: "pending",
      createdAt: now,
    });

    await ctx.db.insert("transactions", {
      userId: user._id,
      type: "sports_bet",
      amount: -args.amount,
      balanceBefore,
      balanceAfter,
      note: `${match.homeTeam} - ${match.awayTeam} spor bahsi`,
      createdAt: now,
    });

    return {
      betId,
      odds: selectedOdds,
      potentialWin,
      balanceAfter,
    };
  },
});

export const cancelBet = mutation({
  args: {
    sessionToken: v.string(),
    betId: v.id("sports_bets"),
  },
  handler: async (ctx, args) => {
    const user = await requireSession(ctx, args.sessionToken);
    const bet = await ctx.db.get(args.betId);

    if (!bet) {
      throw new Error("Bahis bulunamadı");
    }
    if (bet.userId !== user._id) {
      throw new Error("Bu bahsi iptal etme yetkin yok");
    }
    if (bet.status !== "pending") {
      throw new Error("Sadece aktif bahisler iptal edilebilir");
    }

    const match = await getMatchByMatchId(ctx, bet.matchId);
    if (!match || match.status !== "NS" || match.startTime <= Date.now()) {
      throw new Error("Maç başladı, bahis iptal edilemez");
    }

    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore + bet.amount;
    const now = Date.now();

    await ctx.db.patch(user._id, {
      coins: balanceAfter,
      totalSpent: Math.max(0, safeTotalSpent(user) - bet.amount),
    });

    await ctx.db.patch(bet._id, {
      status: "cancelled",
      settledAt: now,
    });

    await ctx.db.insert("transactions", {
      userId: user._id,
      type: "sports_bet_cancel",
      amount: bet.amount,
      balanceBefore,
      balanceAfter,
      note: `${bet.homeTeam} - ${bet.awayTeam} bahis iptali`,
      createdAt: now,
    });

    return {
      refunded: bet.amount,
      balanceAfter,
    };
  },
});

export const settleFinishedMatches = internalMutation({
  args: {},
  handler: async (ctx) => {
    const finishedMatches = await ctx.db
      .query("sports_matches")
      .withIndex("by_status", (q) => q.eq("status", "FT"))
      .collect();

    let settled = 0;
    for (const match of finishedMatches) {
      const bets = await ctx.db
        .query("sports_bets")
        .withIndex("by_match", (q) => q.eq("matchId", match.matchId))
        .collect();

      const pendingBets = bets.filter((bet) => bet.status === "pending");
      if (pendingBets.length === 0) continue;

      const settledAt = Date.now();

      for (const bet of pendingBets) {
        const user = await ctx.db.get(bet.userId);
        if (!user) continue;

        const result = betResultForMatch(bet, match);
        // null = unsettleable (HT score missing) → refund as cancelled
        if (result === null) {
          const balanceBefore = user.coins;
          const balanceAfter = balanceBefore + bet.amount;
          await ctx.db.patch(user._id, {
            coins: balanceAfter,
            totalSpent: Math.max(0, safeTotalSpent(user) - bet.amount),
          });
          await ctx.db.patch(bet._id, { status: "cancelled", settledAt: Date.now() });
          settled += 1;
          continue;
        }

        const won = result === true;
        const xpAmount = won ? 25 : 10;
        const payout = won ? Math.round(bet.amount * bet.odds) : 0;
        const nextBalance = user.coins + payout;
        const nextTotalEarned = user.totalEarned + payout;
        const nextWins = user.totalWins + (won ? 1 : 0);

        await ctx.db.patch(user._id, {
          coins: nextBalance,
          totalEarned: nextTotalEarned,
          totalGamesPlayed: user.totalGamesPlayed + 1,
          totalWins: nextWins,
        });

        await applySportsXp(ctx, { ...user, coins: nextBalance, totalEarned: nextTotalEarned, totalWins: nextWins, totalGamesPlayed: user.totalGamesPlayed + 1 }, xpAmount);

        if (won) {
          await ctx.db.insert("transactions", {
            userId: user._id,
            type: "sports_bet_win",
            amount: payout,
            balanceBefore: user.coins,
            balanceAfter: nextBalance,
            note: `${bet.homeTeam} - ${bet.awayTeam} bahis kazancı`,
            createdAt: settledAt,
          });

          await ctx.db.insert("notifications", {
            userId: user._id,
            type: "sports_bet_win",
            title: "Bahsin kazandı!",
            message: `Tebrikler! ${payout.toLocaleString("tr-TR")} coin kazandın.`,
            isRead: false,
            data: {
              matchId: bet.matchId,
              amount: bet.amount,
              payout,
            },
            createdAt: settledAt,
          });
        } else {
          await ctx.db.insert("transactions", {
            userId: user._id,
            type: "sports_bet_loss",
            amount: 0,
            balanceBefore: user.coins,
            balanceAfter: user.coins,
            note: `${bet.homeTeam} - ${bet.awayTeam} bahis kaybı`,
            createdAt: settledAt,
          });

          await ctx.db.insert("notifications", {
            userId: user._id,
            type: "sports_bet_loss",
            title: "Bahsin kaybetti",
            message: "Bu maç istediğin gibi bitmedi. Sonraki maçta şans seninle olsun!",
            isRead: false,
            data: {
              matchId: bet.matchId,
              amount: bet.amount,
            },
            createdAt: settledAt,
          });
        }

        await ctx.db.patch(bet._id, {
          status: won ? "won" : "lost",
          settledAt,
        });

        settled += 1;
      }
    }

    return { settled };
  },
});

export const handlePostponedMatches = internalMutation({
  args: {},
  handler: async (ctx) => {
    const postponedMatches = await ctx.db
      .query("sports_matches")
      .withIndex("by_status", (q) => q.eq("status", "PST"))
      .collect();

    let refunded = 0;
    for (const match of postponedMatches) {
      const bets = await ctx.db
        .query("sports_bets")
        .withIndex("by_match", (q) => q.eq("matchId", match.matchId))
        .collect();

      const pendingBets = bets.filter((bet) => bet.status === "pending");
      if (pendingBets.length === 0) continue;

      const now = Date.now();
      for (const bet of pendingBets) {
        const user = await ctx.db.get(bet.userId);
        if (!user) continue;

        const balanceBefore = user.coins;
        const balanceAfter = balanceBefore + bet.amount;

        await ctx.db.patch(user._id, {
          coins: balanceAfter,
          totalSpent: Math.max(0, safeTotalSpent(user) - bet.amount),
        });

        await ctx.db.patch(bet._id, {
          status: "cancelled",
          settledAt: now,
        });

        await ctx.db.insert("transactions", {
          userId: user._id,
          type: "sports_bet_cancel",
          amount: bet.amount,
          balanceBefore,
          balanceAfter,
          note: `${bet.homeTeam} - ${bet.awayTeam} ertelenen maç iadesi`,
          createdAt: now,
        });

        await ctx.db.insert("notifications", {
          userId: user._id,
          type: "sports_bet_cancel",
          title: "Bahis iade edildi",
          message: "Maç ertelendiği için bahis tutarın hesabına geri yatırıldı.",
          isRead: false,
          data: {
            matchId: bet.matchId,
            amount: bet.amount,
          },
          createdAt: now,
        });

        refunded += 1;
      }
    }

    return { refunded };
  },
});
