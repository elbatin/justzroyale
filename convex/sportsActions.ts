import { internalAction, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  apiFetch,
  extractBothTeamsToScoreOdds,
  extractMatchWinnerOdds,
  FixtureResponseItem,
  getFixtureSeasonCandidates,
  getFixturesFromToRange,
  getLeagueMeta,
  getUtcDateStringsInRange,
  isSportApi7Provider,
  isTrackedLeague,
  OddsResponseItem,
  toPositiveOdd,
  TRACKED_LEAGUES,
} from "./lib/apiFootball";
import { listTrackedLeagueConfigs } from "./lib/sportApi7Leagues";
import {
  sportApi7FetchEvent,
  sportApi7FetchEventsForTournamentSeason,
  sportApi7FetchLiveEvents,
  sportApi7FetchOddsForEvent,
  sportApi7ResolveSeasonId,
  type SportApi7StoredMatch,
} from "./lib/sportApi7";

function toStoredMatch(fixture: FixtureResponseItem) {
  const matchId = fixture.fixture?.id;
  const leagueId = fixture.league?.id;
  if (typeof matchId !== "number" || !isTrackedLeague(leagueId)) {
    return null;
  }

  const leagueMeta = getLeagueMeta(leagueId);

  return {
    matchId,
    leagueId,
    leagueName: fixture.league?.name ?? leagueMeta?.name ?? "Bilinmeyen Lig",
    leagueLogo: fixture.league?.logo,
    homeTeam: fixture.teams?.home?.name ?? "Ev Sahibi",
    homeLogo: fixture.teams?.home?.logo,
    awayTeam: fixture.teams?.away?.name ?? "Deplasman",
    awayLogo: fixture.teams?.away?.logo,
    homeOdds: 0,
    drawOdds: 0,
    awayOdds: 0,
    status: fixture.fixture?.status?.short ?? "NS",
    homeScore: fixture.goals?.home ?? 0,
    awayScore: fixture.goals?.away ?? 0,
    minute: fixture.fixture?.status?.elapsed ?? undefined,
    startTime:
      typeof fixture.fixture?.timestamp === "number"
        ? fixture.fixture.timestamp * 1000
        : Date.parse(fixture.fixture?.date ?? "") || Date.now(),
  };
}

function mergeOddsFromDb(m: SportApi7StoredMatch, db: { homeOdds: number; drawOdds: number; awayOdds: number; bttsYesOdds?: number | null; bttsNoOdds?: number | null }) {
  m.homeOdds = toPositiveOdd(db.homeOdds);
  m.drawOdds = toPositiveOdd(db.drawOdds);
  m.awayOdds = toPositiveOdd(db.awayOdds);
  if ((db.bttsYesOdds ?? 0) > 0) m.bttsYesOdds = db.bttsYesOdds ?? undefined;
  if ((db.bttsNoOdds ?? 0) > 0) m.bttsNoOdds = db.bttsNoOdds ?? undefined;
}

export const fetchUpcomingMatches = internalAction({
  args: {},
  handler: async (
    ctx,
  ): Promise<{
    requests: number;
    created: number;
    updated: number;
    ingested: number;
    budgetBlocked?: boolean;
    budgetHitDuringSync?: boolean;
    budget?: { count: number; limit: number; remaining: number };
    lastError?: string;
  }> => {
    const initialBudget = await ctx.runQuery(internal.sports.checkBudget, {});
    if (!initialBudget.allowed) {
      return {
        requests: 0,
        created: 0,
        updated: 0,
        ingested: 0,
        budgetBlocked: true,
        budget: {
          count: initialBudget.count,
          limit: initialBudget.limit,
          remaining: initialBudget.remaining,
        },
      };
    }

    if (isSportApi7Provider()) {
      return await fetchUpcomingMatchesSportApi7(ctx);
    }

    const storedMatches: ReturnType<typeof toStoredMatch>[] = [];
    let requests = 0;
    let lastError: string | undefined;
    let hitBudgetLimitDuringSync = false;
    const { from, to } = getFixturesFromToRange(new Date(), 21);
    let globalWorkingSeason: number | undefined;

    leagueLoop: for (const league of TRACKED_LEAGUES) {
      try {
        let collected: FixtureResponseItem[] = [];
        const seasonsToTry =
          globalWorkingSeason !== undefined
            ? [globalWorkingSeason]
            : getFixtureSeasonCandidates(new Date());

        seasonAttempt: for (const season of seasonsToTry) {
          const budgetNext = await ctx.runQuery(internal.sports.checkBudget, {});
          if (!budgetNext.allowed) {
            hitBudgetLimitDuringSync = requests > 0;
            break leagueLoop;
          }

          try {
            const payload = await apiFetch<FixtureResponseItem>(
              `/fixtures?league=${league.id}&season=${season}&from=${from}&to=${to}`,
            );
            await ctx.runMutation(internal.sports.logApiRequest, {});
            requests += 1;
            collected = payload.response ?? [];
            if (collected.length > 0) {
              if (globalWorkingSeason === undefined) globalWorkingSeason = season;
              break seasonAttempt;
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            lastError = lastError ?? msg;
            console.error(
              `[fetchUpcomingMatches] league ${league.id} (${league.name}) season ${season}`,
              err,
            );
            if (msg.includes("rateLimit") || msg.includes("Too many requests")) {
              await new Promise((r) => setTimeout(r, 1100));
            }
          }
        }

        for (const fixture of collected) {
          const normalized = toStoredMatch(fixture);
          if (normalized) storedMatches.push(normalized);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        lastError = lastError ?? msg;
        console.error(`[fetchUpcomingMatches] league ${league.id} (${league.name})`, err);
      }
    }

    if (storedMatches.length === 0) {
      for (const day of getUtcDateStringsInRange(new Date(), 14)) {
        const budgetDay = await ctx.runQuery(internal.sports.checkBudget, {});
        if (!budgetDay.allowed) {
          hitBudgetLimitDuringSync = requests > 0;
          break;
        }
        try {
          const payloadDay = await apiFetch<FixtureResponseItem>(`/fixtures?date=${day}`);
          await ctx.runMutation(internal.sports.logApiRequest, {});
          requests += 1;
          for (const fixture of payloadDay.response ?? []) {
            const normalized = toStoredMatch(fixture);
            if (normalized) storedMatches.push(normalized);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          lastError = lastError ?? msg;
          console.error(`[fetchUpcomingMatches] date=${day}`, err);
          if (msg.includes("rateLimit") || msg.includes("Too many requests")) {
            await new Promise((r) => setTimeout(r, 1100));
          }
        }
      }
    }

    return await finalizeUpcomingMatchesResult(ctx, {
      storedMatches: storedMatches.filter(Boolean) as NonNullable<(typeof storedMatches)[0]>[],
      requests,
      lastError,
      hitBudgetLimitDuringSync,
    });
  },
});

async function fetchUpcomingMatchesSportApi7(ctx: ActionCtx): Promise<{
  requests: number;
  created: number;
  updated: number;
  ingested: number;
  budgetBlocked?: boolean;
  budgetHitDuringSync?: boolean;
  budget?: { count: number; limit: number; remaining: number };
  lastError?: string;
}> {
  const collected: SportApi7StoredMatch[] = [];
  let requests = 0;
  let lastError: string | undefined;
  let hitBudgetLimitDuringSync = false;
  const seasonByUt = new Map<number, number>();

  utLoop: for (const cfg of listTrackedLeagueConfigs()) {
    try {
      const budgetNext = await ctx.runQuery(internal.sports.checkBudget, {});
      if (!budgetNext.allowed) {
        hitBudgetLimitDuringSync = requests > 0;
        break utLoop;
      }

      let seasonId = seasonByUt.get(cfg.uniqueTournamentId);
      if (seasonId == null) {
        try {
          seasonId = await sportApi7ResolveSeasonId(cfg.uniqueTournamentId);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          lastError = lastError ?? msg;
          console.error(`[fetchUpcomingMatches/s7] seasons ut=${cfg.uniqueTournamentId}`, err);
          continue;
        }
        await ctx.runMutation(internal.sports.logApiRequest, {});
        requests += 1;
        if (seasonId != null) seasonByUt.set(cfg.uniqueTournamentId, seasonId);
      }

      if (seasonId == null) continue;

      const budgetFetch = await ctx.runQuery(internal.sports.checkBudget, {});
      if (!budgetFetch.allowed) {
        hitBudgetLimitDuringSync = true;
        break utLoop;
      }

      try {
        const batch = await sportApi7FetchEventsForTournamentSeason(
          cfg.uniqueTournamentId,
          seasonId,
          cfg.leagueId,
          cfg.leagueName,
        );
        await ctx.runMutation(internal.sports.logApiRequest, {});
        requests += 1;
        collected.push(...batch);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        lastError = lastError ?? msg;
        console.error(
          `[fetchUpcomingMatches/s7] ut=${cfg.uniqueTournamentId} league=${cfg.leagueId}`,
          err,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastError = lastError ?? msg;
      console.error(`[fetchUpcomingMatches/s7] cfg`, err);
    }
  }

  const byMatchId = new Map<number, SportApi7StoredMatch>();
  for (const m of collected) {
    byMatchId.set(m.matchId, m);
  }
  const matches = [...byMatchId.values()];

  return await finalizeUpcomingMatchesResult(ctx, {
    storedMatches: matches,
    requests,
    lastError,
    hitBudgetLimitDuringSync,
  });
}

async function finalizeUpcomingMatchesResult(
  ctx: ActionCtx,
  args: {
    storedMatches: Array<NonNullable<ReturnType<typeof toStoredMatch>> | SportApi7StoredMatch>;
    requests: number;
    lastError?: string;
    hitBudgetLimitDuringSync: boolean;
  },
): Promise<{
  requests: number;
  created: number;
  updated: number;
  ingested: number;
  budgetBlocked?: boolean;
  budgetHitDuringSync?: boolean;
  budget?: { count: number; limit: number; remaining: number };
  lastError?: string;
}> {
  const { storedMatches, requests, lastError, hitBudgetLimitDuringSync } = args;
  const result: { created: number; updated: number } =
    storedMatches.length > 0
      ? await ctx.runMutation(internal.sports.upsertMatches, { matches: storedMatches as any })
      : { created: 0, updated: 0 };

  const endBudget = await ctx.runQuery(internal.sports.checkBudget, {});

  if (requests === 0 && !lastError && !endBudget.allowed) {
    return {
      requests: 0,
      created: result.created,
      updated: result.updated,
      ingested: storedMatches.length,
      budgetBlocked: true,
      budget: {
        count: endBudget.count,
        limit: endBudget.limit,
        remaining: endBudget.remaining,
      },
    };
  }

  return {
    requests,
    created: result.created,
    updated: result.updated,
    ingested: storedMatches.length,
    ...(lastError && requests === 0 ? { lastError } : {}),
    ...(hitBudgetLimitDuringSync
      ? {
          budgetHitDuringSync: true as const,
          budget: {
            count: endBudget.count,
            limit: endBudget.limit,
            remaining: endBudget.remaining,
          },
        }
      : {}),
  };
}

export const fetchOdds = internalAction({
  args: {},
  handler: async (ctx): Promise<{ requests: number; updated: number }> => {
    const targets = await ctx.runQuery(internal.sports.getOddsTargets, {});
    if (targets.length === 0) {
      return { requests: 0, updated: 0 };
    }

    if (isSportApi7Provider()) {
      return await fetchOddsSportApi7(ctx, targets);
    }

    const updates: Array<{
      matchId: number;
      homeOdds: number;
      drawOdds: number;
      awayOdds: number;
      bttsYesOdds: number;
      bttsNoOdds: number;
    }> = [];

    let requests = 0;

    for (const match of targets) {
      const budget = await ctx.runQuery(internal.sports.checkBudget, {});
      if (!budget.allowed) break;

      const payload = await apiFetch<OddsResponseItem>(`/odds?fixture=${match.matchId}`);
      await ctx.runMutation(internal.sports.logApiRequest, {});
      requests += 1;

      const raw = payload.response?.[0] ?? {};
      const odds = extractMatchWinnerOdds(raw);
      const btts = extractBothTeamsToScoreOdds(raw);
      if (
        odds.homeOdds > 0 ||
        odds.drawOdds > 0 ||
        odds.awayOdds > 0 ||
        btts.yesOdds > 0 ||
        btts.noOdds > 0
      ) {
        updates.push({
          matchId: match.matchId,
          homeOdds: odds.homeOdds,
          drawOdds: odds.drawOdds,
          awayOdds: odds.awayOdds,
          bttsYesOdds: btts.yesOdds,
          bttsNoOdds: btts.noOdds,
        });
      }
    }

    const result: { updated: number } =
      updates.length > 0
        ? await ctx.runMutation(internal.sports.updateMatchOdds, { odds: updates })
        : { updated: 0 };

    return {
      requests,
      updated: result.updated,
    };
  },
});

async function fetchOddsSportApi7(
  ctx: ActionCtx,
  targets: Array<{ matchId: number }>,
): Promise<{ requests: number; updated: number }> {
  const updates: Array<{
    matchId: number;
    homeOdds: number;
    drawOdds: number;
    awayOdds: number;
    bttsYesOdds: number;
    bttsNoOdds: number;
  }> = [];
  let requests = 0;

  for (const match of targets) {
    const budget = await ctx.runQuery(internal.sports.checkBudget, {});
    if (!budget.allowed) break;

    let o: Awaited<ReturnType<typeof sportApi7FetchOddsForEvent>> = null;
    try {
      o = await sportApi7FetchOddsForEvent(match.matchId);
    } catch {
      o = null;
    }
    await ctx.runMutation(internal.sports.logApiRequest, {});
    requests += 1;

    if (
      o &&
      (o.homeOdds > 0 || o.drawOdds > 0 || o.awayOdds > 0 || o.bttsYesOdds > 0 || o.bttsNoOdds > 0)
    ) {
      updates.push({
        matchId: match.matchId,
        homeOdds: o.homeOdds,
        drawOdds: o.drawOdds,
        awayOdds: o.awayOdds,
        bttsYesOdds: o.bttsYesOdds,
        bttsNoOdds: o.bttsNoOdds,
      });
    }
  }

  const result: { updated: number } =
    updates.length > 0
      ? await ctx.runMutation(internal.sports.updateMatchOdds, { odds: updates })
      : { updated: 0 };

  return { requests, updated: result.updated };
}

export const fetchLiveScores = internalAction({
  args: {},
  handler: async (ctx): Promise<{ requests: number; updated: number; inserted: number }> => {
    const liveMatches = await ctx.runQuery(internal.sports.getLiveTrackedMatches, {});
    if (liveMatches.length === 0) {
      return { requests: 0, updated: 0, inserted: 0 };
    }

    const budget = await ctx.runQuery(internal.sports.checkBudget, {});
    if (!budget.allowed) {
      return { requests: 0, updated: 0, inserted: 0 };
    }

    if (isSportApi7Provider()) {
      return await fetchLiveScoresSportApi7(ctx, liveMatches);
    }

    const payload = await apiFetch<FixtureResponseItem>("/fixtures?live=all");
    await ctx.runMutation(internal.sports.logApiRequest, {});
    let requests = 1;

    const normalizedMatches = new Map<number, ReturnType<typeof toStoredMatch>>();
    for (const fixture of payload.response ?? []) {
      const normalized = toStoredMatch(fixture);
      if (normalized) {
        normalizedMatches.set(normalized.matchId, normalized);
      }
    }

    for (const match of liveMatches) {
      if (normalizedMatches.has(match.matchId)) continue;

      const refreshedBudget = await ctx.runQuery(internal.sports.checkBudget, {});
      if (!refreshedBudget.allowed) break;

      const singlePayload = await apiFetch<FixtureResponseItem>(`/fixtures?id=${match.matchId}`);
      await ctx.runMutation(internal.sports.logApiRequest, {});
      requests += 1;

      const normalized = toStoredMatch(singlePayload.response?.[0] ?? {});
      if (normalized) {
        normalized.homeOdds = toPositiveOdd(match.homeOdds);
        normalized.drawOdds = toPositiveOdd(match.drawOdds);
        normalized.awayOdds = toPositiveOdd(match.awayOdds);
        normalizedMatches.set(normalized.matchId, normalized);
      }
    }

    const matches = [...normalizedMatches.values()].filter(
      (match): match is NonNullable<typeof match> => Boolean(match),
    );
    const result: { updated: number; inserted: number } =
      matches.length > 0
        ? await ctx.runMutation(internal.sports.updateLiveMatchScores, { matches })
        : { updated: 0, inserted: 0 };

    return {
      requests,
      updated: result.updated,
      inserted: result.inserted,
    };
  },
});

async function fetchLiveScoresSportApi7(
  ctx: ActionCtx,
  liveMatches: Array<{
    matchId: number;
    homeOdds: number;
    drawOdds: number;
    awayOdds: number;
    bttsYesOdds?: number | null;
    bttsNoOdds?: number | null;
  }>,
): Promise<{ requests: number; updated: number; inserted: number }> {
  let requests = 0;
  const normalizedMatches = new Map<number, SportApi7StoredMatch>();

  try {
    const liveBatch = await sportApi7FetchLiveEvents();
    await ctx.runMutation(internal.sports.logApiRequest, {});
    requests += 1;
    for (const m of liveBatch) {
      normalizedMatches.set(m.matchId, m);
    }
  } catch (err) {
    console.error("[fetchLiveScores/s7] live batch", err);
  }

  for (const match of liveMatches) {
    if (normalizedMatches.has(match.matchId)) {
      const u = normalizedMatches.get(match.matchId)!;
      mergeOddsFromDb(u, match);
      continue;
    }

    const refreshedBudget = await ctx.runQuery(internal.sports.checkBudget, {});
    if (!refreshedBudget.allowed) break;

    try {
      const u = await sportApi7FetchEvent(match.matchId);
      await ctx.runMutation(internal.sports.logApiRequest, {});
      requests += 1;
      if (u) {
        mergeOddsFromDb(u, match);
        normalizedMatches.set(u.matchId, u);
      }
    } catch (err) {
      console.error(`[fetchLiveScores/s7] event ${match.matchId}`, err);
    }
  }

  for (const [id, u] of normalizedMatches) {
    const db = liveMatches.find((m) => m.matchId === id);
    if (db) mergeOddsFromDb(u, db);
  }

  const matches = [...normalizedMatches.values()];
  const result: { updated: number; inserted: number } =
    matches.length > 0
      ? await ctx.runMutation(internal.sports.updateLiveMatchScores, { matches })
      : { updated: 0, inserted: 0 };

  return {
    requests,
    updated: result.updated,
    inserted: result.inserted,
  };
}
