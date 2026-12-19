import { TRACKED_LEAGUES } from "./apiFootball";

/**
 * API-Football `league.id` → SportAPI7 / SofaScore `uniqueTournamentId`.
 * Gerekirse Convex’te `SPORTAPI7_LEAGUE_MAP` ile JSON override: {"203":52,"2":7}
 */
const DEFAULT_UNIQUE_TOURNAMENT: Record<number, number> = {
  203: 52, // Trendyol Süper Lig
  2: 7, // UEFA Champions League
  3: 679, // UEFA Europa League
  848: 17015, // UEFA Conference League
  5: 1077, // UEFA Nations League (yaklaşık; env ile düzeltilebilir)
  4: 1, // UEFA EURO (yaklaşık)
  32: 11, // FIFA DKE / elemeler — yaklaşık; boş veri gelirse env ile düzeltin
};

function parseLeagueMapOverride(): Record<number, number> {
  const raw = process.env.SPORTAPI7_LEAGUE_MAP?.trim();
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw) as Record<string, number>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(obj)) {
      const id = Number.parseInt(k, 10);
      if (Number.isFinite(id) && typeof v === "number" && Number.isFinite(v)) {
        out[id] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getUniqueTournamentIdForApiFootballLeague(leagueId: number): number | undefined {
  const override = parseLeagueMapOverride();
  if (override[leagueId] != null) return override[leagueId];
  return DEFAULT_UNIQUE_TOURNAMENT[leagueId];
}

export function listTrackedLeagueConfigs(): Array<{
  leagueId: number;
  leagueName: string;
  uniqueTournamentId: number;
}> {
  const out: Array<{ leagueId: number; leagueName: string; uniqueTournamentId: number }> = [];
  for (const L of TRACKED_LEAGUES) {
    const ut = getUniqueTournamentIdForApiFootballLeague(L.id);
    if (ut != null) {
      out.push({ leagueId: L.id, leagueName: L.name, uniqueTournamentId: ut });
    }
  }
  return out;
}

export function mapUniqueTournamentToTrackedLeague(
  uniqueTournamentId: number,
): { leagueId: number; leagueName: string } | undefined {
  for (const c of listTrackedLeagueConfigs()) {
    if (c.uniqueTournamentId === uniqueTournamentId) {
      return { leagueId: c.leagueId, leagueName: c.leagueName };
    }
  }
  return undefined;
}
