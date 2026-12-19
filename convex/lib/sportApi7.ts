import { getSportsApiKey, LIVE_STATUSES } from "./apiFootball";
import { mapUniqueTournamentToTrackedLeague } from "./sportApi7Leagues";

const SPORTAPI7_HOST = "sportapi7.p.rapidapi.com";
const BASE = `https://${SPORTAPI7_HOST}`;

const LIVE_SET = new Set<string>(LIVE_STATUSES);

function headers(): Record<string, string> {
  return {
    "x-rapidapi-key": getSportsApiKey(),
    "x-rapidapi-host": SPORTAPI7_HOST,
    "Accept": "application/json",
  };
}

export async function sportApi7Get(path: string): Promise<unknown> {
  const p = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${BASE}${p}`, { headers: headers() });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`SportAPI7 (${res.status}): ${text.slice(0, 500)}`);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`SportAPI7: geçersiz JSON`);
  }
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function pickSeasonId(seasonsPayload: unknown): number | undefined {
  const root = asRecord(seasonsPayload);
  const list =
    (Array.isArray(seasonsPayload) ? seasonsPayload : null) ??
    (root && Array.isArray(root.seasons) ? root.seasons : null) ??
    (root && Array.isArray(root["seasons"]) ? (root["seasons"] as unknown[]) : null) ??
    (root && Array.isArray(root.data) ? root.data : null);
  if (!list || list.length === 0) return undefined;

  const scored = list
    .map((s) => {
      const o = asRecord(s);
      if (!o) return null;
      const id = typeof o.id === "number" ? o.id : Number(o.id);
      if (!Number.isFinite(id)) return null;
      const name = String(o.name ?? o.year ?? "");
      const year = String(o.year ?? "");
      let score = id;
      const now = new Date();
      const y = now.getUTCFullYear();
      if (name.includes(String(y)) || name.includes(String(y).slice(2)) || year.includes(String(y))) {
        score += 1_000_000;
      }
      if (name.includes("25/26") || name.includes("26/27")) score += 500_000;
      return { id: id as number, score };
    })
    .filter((x): x is { id: number; score: number } => x != null);

  if (scored.length === 0) return undefined;
  scored.sort((a, b) => b.score - a.score || b.id - a.id);
  return scored[0].id;
}

function flattenEvents(payload: unknown): unknown[] {
  const root = asRecord(payload);
  if (Array.isArray(payload)) return payload;
  if (root && Array.isArray(root.events)) return root.events;
  if (root && Array.isArray(root["events"])) return root["events"] as unknown[];
  if (root && Array.isArray(root.data)) return root.data;
  if (root && Array.isArray(root.groups)) {
    const out: unknown[] = [];
    for (const g of root.groups as unknown[]) {
      const gr = asRecord(g);
      if (gr && Array.isArray(gr.events)) out.push(...gr.events);
    }
    if (out.length) return out;
  }
  return [];
}

function teamName(side: unknown): string {
  const o = asRecord(side);
  if (!o) return "?";
  if (typeof o.name === "string") return o.name;
  const sn = asRecord(o.shortName);
  if (sn && typeof sn.default === "string") return sn.default;
  if (typeof o.shortName === "string") return o.shortName;
  return "?";
}

function teamLogo(side: unknown): string | undefined {
  const o = asRecord(side);
  if (!o) return undefined;
  if (typeof o.image === "string") return o.image;
  const img = asRecord(o.team);
  if (img && typeof img.image === "string") return img.image;
  return undefined;
}

function mapStatusType(t: string): string {
  const s = t.toLowerCase();
  if (s === "notstarted") return "NS";
  if (s === "inprogress" || s === "live") return "1H";
  if (s === "finished") return "FT";
  if (s === "postponed") return "PST";
  if (s === "canceled" || s === "cancelled") return "PST";
  return "NS";
}

function scoreCurrent(side: unknown): number {
  const o = asRecord(side);
  if (!o) return 0;
  if (typeof o.current === "number") return o.current;
  const cur = asRecord(o.current);
  if (cur && typeof cur.current === "number") return cur.current;
  if (typeof o.display === "number") return o.display;
  return 0;
}

function eventElapsed(status: unknown): number | undefined {
  const o = asRecord(status);
  if (!o) return undefined;
  if (typeof o.time === "number") return o.time;
  if (typeof o.displayClock === "string") {
    const m = /^(\d+)/.exec(o.displayClock);
    if (m) return Number.parseInt(m[1], 10);
  }
  return undefined;
}

function uniqueTournamentIdFromEvent(ev: unknown): number | undefined {
  const o = asRecord(ev);
  if (!o) return undefined;
  const t = asRecord(o.tournament);
  const ut = t ? asRecord(t.uniqueTournament) : null;
  if (ut && typeof ut.id === "number") return ut.id;
  if (ut && typeof ut.id === "string") return Number.parseInt(ut.id, 10);
  return undefined;
}

export type SportApi7StoredMatch = {
  matchId: number;
  leagueId: number;
  leagueName: string;
  leagueLogo?: string;
  homeTeam: string;
  homeLogo?: string;
  awayTeam: string;
  awayLogo?: string;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  status: string;
  homeScore: number;
  awayScore: number;
  minute?: number;
  startTime: number;
  bttsYesOdds?: number;
  bttsNoOdds?: number;
};

const SYNTH_1X2 = { homeOdds: 2.12, drawOdds: 3.35, awayOdds: 3.45, bttsYesOdds: 1.92, bttsNoOdds: 1.88 };

export function sportApi7EventToStored(
  ev: unknown,
  leagueId: number,
  leagueName: string,
  leagueLogo?: string,
): SportApi7StoredMatch | null {
  const o = asRecord(ev);
  if (!o) return null;
  const id = typeof o.id === "number" ? o.id : Number(o.id);
  if (!Number.isFinite(id)) return null;

  const home = o.homeTeam ?? o.home;
  const away = o.awayTeam ?? o.away;
  const status = asRecord(o.status);
  const typeStr = status && typeof status.type === "string" ? status.type : "notstarted";
  let short = mapStatusType(typeStr);
  if (short === "1H" && typeStr.toLowerCase() === "inprogress") {
    const desc = String(status?.description ?? "").toLowerCase();
    if (desc.includes("2nd") || desc.includes("2h")) short = "2H";
    if (desc.includes("half") && desc.includes("break")) short = "HT";
  }

  const start =
    typeof o.startTimestamp === "number"
      ? o.startTimestamp * 1000
      : typeof o.startTime === "number"
        ? o.startTime > 1e12
          ? o.startTime
          : o.startTime * 1000
        : Date.now();

  return {
    matchId: id,
    leagueId,
    leagueName,
    leagueLogo,
    homeTeam: teamName(home),
    homeLogo: teamLogo(home),
    awayTeam: teamName(away),
    awayLogo: teamLogo(away),
    homeOdds: SYNTH_1X2.homeOdds,
    drawOdds: SYNTH_1X2.drawOdds,
    awayOdds: SYNTH_1X2.awayOdds,
    bttsYesOdds: SYNTH_1X2.bttsYesOdds,
    bttsNoOdds: SYNTH_1X2.bttsNoOdds,
    status: short,
    homeScore: scoreCurrent(o.homeScore),
    awayScore: scoreCurrent(o.awayScore),
    minute: eventElapsed(o.status),
    startTime: start,
  };
}

export async function sportApi7ResolveSeasonId(uniqueTournamentId: number): Promise<number | undefined> {
  const data = await sportApi7Get(`/api/v1/unique-tournament/${uniqueTournamentId}/seasons`);
  return pickSeasonId(data);
}

/** next + last (yaklaşan + oynanmış; canlı skor güncellemesi için last önemli) */
export async function sportApi7FetchEventsForTournamentSeason(
  uniqueTournamentId: number,
  seasonId: number,
  leagueId: number,
  leagueName: string,
  leagueLogo?: string,
): Promise<SportApi7StoredMatch[]> {
  const matches: SportApi7StoredMatch[] = [];
  const seen = new Set<number>();

  for (const kind of ["next", "last"] as const) {
    for (let page = 0; page < 4; page++) {
      const path = `/api/v1/unique-tournament/${uniqueTournamentId}/season/${seasonId}/events/${kind}/${page}`;
      let data: unknown;
      try {
        data = await sportApi7Get(path);
      } catch {
        break;
      }
      const events = flattenEvents(data);
      if (events.length === 0) break;
      for (const ev of events) {
        const m = sportApi7EventToStored(ev, leagueId, leagueName, leagueLogo);
        if (!m) continue;
        if (seen.has(m.matchId)) continue;
        seen.add(m.matchId);
        matches.push(m);
      }
      if (events.length < 8) break;
    }
  }
  return matches;
}

export async function sportApi7FetchEvent(matchId: number): Promise<SportApi7StoredMatch | null> {
  const data = await sportApi7Get(`/api/v1/event/${matchId}`);
  const root = asRecord(data);
  const ev = root && (root.event ?? root);
  if (!ev) return null;
  const o = asRecord(ev);
  const utId = uniqueTournamentIdFromEvent(ev);
  const mapped = utId != null ? mapUniqueTournamentToTrackedLeague(utId) : undefined;
  const leagueName =
    mapped?.leagueName ??
    (o && asRecord(o.tournament)?.name != null ? String(asRecord(o.tournament)?.name) : "Maç");
  const leagueId = mapped?.leagueId ?? 203;
  return sportApi7EventToStored(ev, leagueId, leagueName);
}

/** Basit 1X2 çıkarımı (yapı ürüne göre değişebilir) */
export function sportApi7Extract1x2(oddsPayload: unknown): {
  home: number;
  draw: number;
  away: number;
  bttsYes: number;
  bttsNo: number;
} | null {
  const root = asRecord(oddsPayload);
  const markets =
    (root && Array.isArray(root.markets) ? root.markets : null) ??
    (root && Array.isArray(root.choiceGroup) ? root.choiceGroup : null) ??
    (root && Array.isArray(root.groups) ? root.groups : null);
  if (!markets) return null;

  let home = 0,
    draw = 0,
    away = 0,
    bttsYes = 0,
    bttsNo = 0;

  for (const m of markets) {
    const mr = asRecord(m);
    const name = String(mr?.name ?? mr?.marketName ?? "").toLowerCase();
    const choices = (Array.isArray(mr?.choices) ? mr.choices : Array.isArray(mr?.outcomes) ? mr.outcomes : []) as unknown[];

    const pick = (label: string): number => {
      for (const c of choices) {
        const cr = asRecord(c);
        const n = String(cr?.name ?? cr?.label ?? "").toLowerCase();
        if (n === label || n.includes(label)) {
          const v =
            typeof cr?.decimalValue === "number"
              ? cr.decimalValue
              : Number.parseFloat(String(cr?.odds ?? cr?.value ?? cr?.fractionalValue ?? 0));
          return Number.isFinite(v) && v > 1 ? v : 0;
        }
      }
      return 0;
    };

    if (name.includes("full time") || name === "1x2" || name.includes("match winner") || name.includes("result")) {
      home = pick("1") || pick("home") || home;
      draw = pick("x") || pick("draw") || draw;
      away = pick("2") || pick("away") || away;
    }
    if (name.includes("both teams") || name.includes("btts")) {
      bttsYes = pick("yes") || bttsYes;
      bttsNo = pick("no") || bttsNo;
    }
  }

  if (home > 0 && draw > 0 && away > 0) {
    return {
      home,
      draw,
      away,
      bttsYes: bttsYes || SYNTH_1X2.bttsYesOdds,
      bttsNo: bttsNo || SYNTH_1X2.bttsNoOdds,
    };
  }
  return null;
}

export async function sportApi7FetchOddsForEvent(matchId: number): Promise<{
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  bttsYesOdds: number;
  bttsNoOdds: number;
} | null> {
  try {
    const data = await sportApi7Get(`/api/v1/event/${matchId}/odds`);
    const parsed = sportApi7Extract1x2(data);
    if (!parsed) return null;
    return {
      homeOdds: parsed.home,
      drawOdds: parsed.draw,
      awayOdds: parsed.away,
      bttsYesOdds: parsed.bttsYes,
      bttsNoOdds: parsed.bttsNo,
    };
  } catch {
    return null;
  }
}

export async function sportApi7FetchLiveEvents(): Promise<SportApi7StoredMatch[]> {
  const paths = ["/api/v1/sport/1/events/live", "/api/v1/sport/football/events/live"];
  for (const path of paths) {
    try {
      const data = await sportApi7Get(path);
      const events = flattenEvents(data);
      if (events.length === 0) continue;
      const out: SportApi7StoredMatch[] = [];
      for (const ev of events) {
        const utId = uniqueTournamentIdFromEvent(ev);
        const mapped = utId != null ? mapUniqueTournamentToTrackedLeague(utId) : undefined;
        const o = asRecord(ev);
        const leagueName =
          mapped?.leagueName ??
          (o && asRecord(o.tournament)?.name != null ? String(asRecord(o.tournament)?.name) : "Canlı");
        const leagueId = mapped?.leagueId ?? 203;
        const m = sportApi7EventToStored(ev, leagueId, leagueName);
        if (m && (LIVE_SET.has(m.status) || m.status === "HT")) {
          out.push(m);
        }
      }
      return out;
    } catch {
      continue;
    }
  }
  return [];
}
