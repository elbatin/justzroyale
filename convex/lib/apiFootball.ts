/** API-Sports uyumlu RapidAPI proxy’lerde path öneki (ör. football-api7). */
export const API_SPORTS_PATH_PREFIX = "/v3.football.api-sports.io";

/**
 * Convex: `RAPIDAPI_FOOTBALL_HOST`
 * - Boş / yok: `v3.football.api-sports.io` — RapidAPI’deki resmi **API-Football** (api-sports) ile uyumlu
 * - `football-api7.p.rapidapi.com`: `/v3.football.api-sports.io` + `/fixtures` (proxy)
 *
 * RapidAPI **SportAPI / sportapi7** (rapidsportapi) API-Football değildir; `/fixtures`, `/odds` sunmaz — desteklenmez.
 *
 * `RAPIDAPI_FOOTBALL_PATH_STYLE`: `apisports` | `v3` önek zorlar; `root` yalnızca bilerek önek kapatmak için.
 */
const DEFAULT_FOOTBALL_HOST = "v3.football.api-sports.io";

export function isSportApi7Provider(): boolean {
  return getRapidApiFootballHost().toLowerCase().includes("sportapi7");
}

/** Şimdilik uyumluluk uyarısı yok (SportAPI7 ayrı modülde). */
export function getSportsApiIncompatibilityMessage(): string | null {
  return null;
}

export function assertApiFootballCompatibleHost(): void {
  /* API-Football özel ek kontrol yok */
}

export function getRapidApiFootballHost(): string {
  return (
    process.env.RAPIDAPI_FOOTBALL_HOST?.trim() ||
    process.env.SPORTAPI_RAPID_HOST?.trim() ||
    DEFAULT_FOOTBALL_HOST
  );
}

/** Şema + host (path öneki hariç). */
export function getSportsApiBaseUrl(): string {
  return `https://${getRapidApiFootballHost()}`;
}

/**
 * `apiFetch("/fixtures?...")` öncesi URL’e eklenecek segment.
 * Doğrudan v3.football.api-sports.io → boş. Birçok RapidAPI proxy → /v3.football.api-sports.io
 */
export function getRapidApiFootballPathPrefix(): string {
  const override = process.env.RAPIDAPI_FOOTBALL_PATH_STYLE?.trim().toLowerCase();
  if (override === "root" || override === "flat") {
    return "";
  }
  if (override === "apisports" || override === "api-football" || override === "v3") {
    return API_SPORTS_PATH_PREFIX;
  }

  const host = getRapidApiFootballHost().toLowerCase();
  if (!host.includes("p.rapidapi.com")) {
    return "";
  }
  if (host.includes("sportapi7")) {
    return "";
  }
  if (
    host.includes("football-api7") ||
    host.includes("football-api-7") ||
    host.includes("api-football") ||
    host.includes("apisports")
  ) {
    return API_SPORTS_PATH_PREFIX;
  }
  /** Bilinmeyen *.p.rapidapi.com: çoğu API-Football proxy bu öneki kullanır */
  return API_SPORTS_PATH_PREFIX;
}

/** Dashboard’da gösterim: gerçek istek kökü (host + path öneki). */
export function getSportsApiEffectiveRequestBase(): string {
  return `${getSportsApiBaseUrl()}${getRapidApiFootballPathPrefix()}`;
}

/** Varsayılan referans; canlı sorgularda `getPrimaryApiFootballSeason()` kullan. */
export const SEASON = 2025;

/** Env ile verilen üst tavan (çok yüksek RapidAPI / ücretli planlar için). */
const DAILY_CAP_MAX = 1_000_000;

/**
 * Günlük Convex istek sayacı üst sınırı (env: `API_FOOTBALL_DAILY_CAP`).
 * RapidAPI kotası değil — bizim tarafımızda günlük kaç `apiFetch` sayılacağı.
 * Env yoksa: `*.p.rapidapi.com` host (SportAPI vb.) → 25_000; doğrudan api-sports → 100 (ücretsiz plan uyumu).
 */
export function getDailyRequestLimit(): number {
  const raw = process.env.API_FOOTBALL_DAILY_CAP;
  const host = getRapidApiFootballHost();
  const defaultWhenUnset = host.includes("p.rapidapi.com") ? 25_000 : 100;

  if (raw === undefined || raw === "") {
    return Math.min(DAILY_CAP_MAX, defaultWhenUnset);
  }
  const parsed = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return Math.min(DAILY_CAP_MAX, defaultWhenUnset);
  }
  return Math.min(DAILY_CAP_MAX, parsed);
}
export const LIVE_STATUSES = ["1H", "HT", "2H"] as const;
export const OPEN_STATUSES = ["NS"] as const;
export const FINISHED_STATUSES = ["FT"] as const;
export const POSTPONED_STATUSES = ["PST"] as const;

export const TRACKED_LEAGUES = [
  { id: 203, name: "Süper Lig", flag: "🇹🇷" },
  { id: 32, name: "Dünya Kupası Elemeleri", flag: "🌍" },
  { id: 5, name: "UEFA Nations League", flag: "🏆" },
  { id: 4, name: "EURO Şampiyonası", flag: "🏆" },
  { id: 2, name: "Şampiyonlar Ligi", flag: "⭐" },
  { id: 3, name: "Avrupa Ligi", flag: "🟠" },
  { id: 848, name: "Konferans Ligi", flag: "🟢" },
] as const;

export const TRACKED_LEAGUE_IDS = TRACKED_LEAGUES.map((league) => league.id);
const TRACKED_LEAGUE_ID_SET = new Set<number>(TRACKED_LEAGUE_IDS as readonly number[]);
export const NATIONAL_TEAM_LEAGUE_IDS = [32, 5, 4] as const;
export const EUROPE_LEAGUE_IDS = [3, 848] as const;

export type TrackedLeague = (typeof TRACKED_LEAGUES)[number];
export type SportsBetType = "home" | "draw" | "away";

export interface ApiFootballResponse<T> {
  response?: T[];
  errors?: Record<string, string>;
  results?: number;
}

/**
 * API-Football lig sezonu: sezon genelde Ağustos'ta başlayan kampanyanın başladığı takvim yılı.
 * (Örn. Mart 2026 → hâlâ 2025/26 sezonu → 2025)
 */
export function getPrimaryApiFootballSeason(date = new Date()): number {
  const y = date.getUTCFullYear();
  const month = date.getUTCMonth();
  return month >= 7 ? y : y - 1;
}

/**
 * Fikstür istekleri için sezon sırası: önce gerçek kampanya, sonra API-Sports ücretsiz planın
 * izin verdiği 2024–2022 (ücretli planda 2025+ genelde açılır).
 */
export function getFixtureSeasonCandidates(date = new Date()): number[] {
  const p = getPrimaryApiFootballSeason(date);
  /** Ücretli planda p önce; ücretsiz planda çoğunlukla yalnızca ≤2024 + from/to çalışır. */
  const chain = [p, p + 1, 2024, 2023, 2022];
  const out: number[] = [];
  for (const s of chain) {
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

/** `from`/`to` yanında sezon uyumsuzsa boş döner; günlük taramada `date` kullanılır (ücretsiz planda). */
export function getUtcDateStringsInRange(date = new Date(), daysAhead = 14): string[] {
  const out: string[] = [];
  for (let d = 0; d <= daysAhead; d++) {
    const t = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + d);
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

/** Dün–+N gün (UTC) — bugünkü ve yaklaşan NS maçları yakalamak için. */
export function getFixturesFromToRange(
  date = new Date(),
  daysAhead = 14
): { from: string; to: string } {
  const start = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - 1)
  );
  const end = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + daysAhead)
  );
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

export function assertNoApiFootballErrors<T>(data: ApiFootballResponse<T>): void {
  if (!data.errors) return;
  const keys = Object.keys(data.errors);
  if (keys.length === 0) return;
  const parts = keys.map((k) => `${k}: ${String((data.errors as Record<string, string>)[k])}`);
  throw new Error(`API-Football: ${parts.join("; ")}`);
}

export interface FixtureResponseItem {
  fixture?: {
    id?: number;
    date?: string;
    timestamp?: number;
    status?: {
      short?: string;
      elapsed?: number | null;
    };
  };
  league?: {
    id?: number;
    name?: string;
    logo?: string;
  };
  teams?: {
    home?: {
      name?: string;
      logo?: string;
    };
    away?: {
      name?: string;
      logo?: string;
    };
  };
  goals?: {
    home?: number | null;
    away?: number | null;
  };
}

export interface OddsResponseItem {
  fixture?: {
    id?: number;
  };
  bookmakers?: Array<{
    bets?: Array<{
      name?: string;
      values?: Array<{
        value?: string;
        odd?: string;
      }>;
    }>;
  }>;
}

export function getSportsApiKey(): string {
  const key =
    process.env.API_FOOTBALL_KEY?.trim() ||
    process.env.RAPIDAPI_KEY?.trim() ||
    process.env.API_SPORTS_KEY?.trim();
  if (!key) {
    throw new Error(
      "API anahtarı yok: Convex’e RAPIDAPI_KEY veya API_FOOTBALL_KEY ekleyin (Dashboard → Settings → Environment Variables). RapidAPI SportAPI için RAPIDAPI_FOOTBALL_HOST=sportapi7.p.rapidapi.com kullanın."
    );
  }
  return key;
}

export function buildApiFootballHeaders() {
  const key = getSportsApiKey();
  const host = getRapidApiFootballHost();
  return {
    "x-rapidapi-key": key,
    "x-rapidapi-host": host,
  };
}

export async function apiFetch<T>(endpoint: string): Promise<ApiFootballResponse<T>> {
  if (isSportApi7Provider()) {
    throw new Error("SportAPI7 etkin: apiFetch devre dışı.");
  }
  assertApiFootballCompatibleHost();
  const base = getSportsApiBaseUrl();
  const prefix = getRapidApiFootballPathPrefix();
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const response = await fetch(`${base}${prefix}${path}`, {
    headers: buildApiFootballHeaders(),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Spor API isteği başarısız (${response.status}): ${body}`);
  }

  const data = (await response.json()) as ApiFootballResponse<T>;
  assertNoApiFootballErrors(data);
  return data;
}

export function isTrackedLeague(leagueId: number | undefined): leagueId is number {
  return typeof leagueId === "number" && TRACKED_LEAGUE_ID_SET.has(leagueId);
}

export function getLeagueMeta(leagueId: number | undefined): TrackedLeague | undefined {
  if (typeof leagueId !== "number") return undefined;
  return TRACKED_LEAGUES.find((league) => league.id === leagueId);
}

export function toPositiveOdd(input: string | number | undefined | null): number {
  const value =
    typeof input === "number" ? input : typeof input === "string" ? Number.parseFloat(input) : NaN;
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function pick1x2FromValues(values: Array<{ value?: string; odd?: string }> | undefined) {
  const vals = values ?? [];
  const homeOdds = toPositiveOdd(
    vals.find((e) => e.value === "Home" || e.value === "1")?.odd
  );
  const drawOdds = toPositiveOdd(
    vals.find((e) => e.value === "Draw" || e.value === "X")?.odd
  );
  const awayOdds = toPositiveOdd(
    vals.find((e) => e.value === "Away" || e.value === "2")?.odd
  );
  return { homeOdds, drawOdds, awayOdds };
}

export function extractMatchWinnerOdds(item: OddsResponseItem): {
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
} {
  const bookmakers = item.bookmakers ?? [];

  for (const bookmaker of bookmakers) {
    const bets = bookmaker.bets ?? [];
    const matchWinner =
      bets.find((bet) => {
        const n = (bet.name ?? "").toLowerCase();
        return n === "match winner" || n === "full time result" || n === "1x2";
      }) ??
      bets.find((bet) => {
        const n = (bet.name ?? "").toLowerCase();
        return n.includes("match winner") && !n.includes("both");
      });

    if (!matchWinner) continue;

    const { homeOdds, drawOdds, awayOdds } = pick1x2FromValues(matchWinner.values ?? []);

    if (homeOdds > 0 || drawOdds > 0 || awayOdds > 0) {
      return { homeOdds, drawOdds, awayOdds };
    }
  }

  return { homeOdds: 0, drawOdds: 0, awayOdds: 0 };
}

/** Karşılıklı gol (Both Teams to Score) — API’de bet adı lig/bahisçiye göre değişir. */
export function extractBothTeamsToScoreOdds(item: OddsResponseItem): {
  yesOdds: number;
  noOdds: number;
} {
  const bookmakers = item.bookmakers ?? [];

  for (const bookmaker of bookmakers) {
    const bets = bookmaker.bets ?? [];
    const btts = bets.find((bet) => {
      const n = (bet.name ?? "").toLowerCase();
      return (
        n.includes("both teams") ||
        n.includes("both team") ||
        n === "btts" ||
        (n.includes("goal") && n.includes("both"))
      );
    });

    if (!btts) continue;

    const vals = btts.values ?? [];
    const yesOdds = toPositiveOdd(
      vals.find(
        (e) =>
          (e.value ?? "").toLowerCase() === "yes" ||
          (e.value ?? "").toLowerCase() === "var" ||
          (e.value ?? "").toLowerCase() === "gg"
      )?.odd
    );
    const noOdds = toPositiveOdd(
      vals.find(
        (e) =>
          (e.value ?? "").toLowerCase() === "no" ||
          (e.value ?? "").toLowerCase() === "yok" ||
          (e.value ?? "").toLowerCase() === "ng"
      )?.odd
    );

    if (yesOdds > 0 || noOdds > 0) {
      return { yesOdds, noOdds };
    }
  }

  return { yesOdds: 0, noOdds: 0 };
}
