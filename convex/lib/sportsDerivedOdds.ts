/**
 * Deterministic derived odds computation from base 1X2 + BTTS odds.
 * Used by both backend (getOddsForBetType, decorateMatch) and settlement.
 */

export interface MatchBaseOdds {
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  bttsYesOdds?: number | null;
  bttsNoOdds?: number | null;
  matchId: number;
}

export type ExtendedBetType =
  | "home" | "draw" | "away"
  | "btts_yes" | "btts_no"
  | "dc_1x" | "dc_12" | "dc_x2"
  | "over25" | "under25" | "over35" | "under35"
  | "ht_over05" | "ht_under05" | "ht_over15" | "ht_under15"
  | "hcp1_home" | "hcp1_draw" | "hcp1_away"
  | "hcp2_home" | "hcp2_draw" | "hcp2_away"
  | "hcp0a_home" | "hcp0a_draw" | "hcp0a_away"
  | "htft_hh" | "htft_hd" | "htft_ha"
  | "htft_dh" | "htft_dd" | "htft_da"
  | "htft_ah" | "htft_ad" | "htft_aa"
  | "ms_home_over15" | "ms_draw_over15" | "ms_away_over15"
  | "ms_home_under15" | "ms_draw_under15" | "ms_away_under15";

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function bookOdds(p: number, margin: number): number {
  if (p <= 0) return 99.99;
  return Math.max(1.01, r2(1 / (p * margin)));
}

export function computeAllOdds(match: MatchBaseOdds) {
  const H = match.homeOdds, D = match.drawOdds, A = match.awayOdds;
  if (H <= 0 || D <= 0 || A <= 0) return null;

  // Normalize implied probs (strip bookmaker margin)
  const totalImpl = 1 / H + 1 / D + 1 / A;
  const pH = (1 / H) / totalImpl;
  const pD = (1 / D) / totalImpl;
  const pA = (1 / A) / totalImpl;

  // ── Double Chance ─────────────────────────────────────────────────────────
  const dc_1x = bookOdds(pH + pD, 1.04);
  const dc_12 = bookOdds(pH + pA, 1.04);
  const dc_x2 = bookOdds(pD + pA, 1.04);

  // ── Goal expectation ──────────────────────────────────────────────────────
  const bttsP =
    match.bttsYesOdds && match.bttsYesOdds > 1
      ? 1 / match.bttsYesOdds
      : 0.22 + (1 - pD) * 0.40;
  const p_over25 = Math.min(0.72, Math.max(0.30, 0.28 + bttsP * 0.60));
  const p_over35 = Math.min(0.44, Math.max(0.08, 0.07 + p_over25 * 0.48));

  // ── Alt / Üst ─────────────────────────────────────────────────────────────
  const over25 = bookOdds(p_over25, 1.06);
  const under25 = bookOdds(1 - p_over25, 1.06);
  const over35 = bookOdds(p_over35, 1.06);
  const under35 = bookOdds(1 - p_over35, 1.06);

  // ── İlk Yarı Alt / Üst ───────────────────────────────────────────────────
  const p_ht_over05 = Math.min(0.82, Math.max(0.52, 0.50 + p_over25 * 0.30));
  const p_ht_over15 = Math.min(0.50, Math.max(0.16, 0.12 + p_over25 * 0.42));
  const ht_over05  = bookOdds(p_ht_over05,       1.06);
  const ht_under05 = bookOdds(1 - p_ht_over05,   1.06);
  const ht_over15  = bookOdds(p_ht_over15,        1.06);
  const ht_under15 = bookOdds(1 - p_ht_over15,   1.06);

  // ── Handicap (1:0): home gets +1 ─────────────────────────────────────────
  // HMS1: h >= a  |  HMSX: a-h==1  |  HMS2: a-h>=2
  const p_h1x = Math.min(0.38, pA * 0.55);
  const p_h1a = Math.max(0.02, pA - p_h1x);
  const p_h1h = Math.max(0.02, 1 - p_h1x - p_h1a);
  const hcp1T = p_h1h + p_h1x + p_h1a;
  const hcp1_home = bookOdds(p_h1h / hcp1T, 1.055);
  const hcp1_draw = bookOdds(p_h1x / hcp1T, 1.055);
  const hcp1_away = bookOdds(p_h1a / hcp1T, 1.055);

  // ── Handicap (2:0): home gets +2 ─────────────────────────────────────────
  // HMS1: h >= a-1  |  HMSX: a-h==2  |  HMS2: a-h>=3
  const p_h2x = Math.min(0.28, pA * 0.30);
  const p_h2a = Math.max(0.01, pA - p_h1x - p_h2x);
  const p_h2h = Math.max(0.02, 1 - p_h2x - p_h2a);
  const hcp2T = p_h2h + p_h2x + p_h2a;
  const hcp2_home = bookOdds(p_h2h / hcp2T, 1.055);
  const hcp2_draw = bookOdds(p_h2x / hcp2T, 1.055);
  const hcp2_away = bookOdds(p_h2a / hcp2T, 1.055);

  // ── Handicap (0:1): away gets +1 ─────────────────────────────────────────
  // HMS1: h-a>=2  |  HMSX: h-a==1  |  HMS2: h<=a
  const p_0a_x = Math.min(0.38, pH * 0.55);
  const p_0a_h = Math.max(0.02, pH - p_0a_x);
  const p_0a_a = Math.max(0.02, 1 - p_0a_h - p_0a_x);
  const hcp0aT = p_0a_h + p_0a_x + p_0a_a;
  const hcp0a_home = bookOdds(p_0a_h / hcp0aT, 1.055);
  const hcp0a_draw = bookOdds(p_0a_x / hcp0aT, 1.055);
  const hcp0a_away = bookOdds(p_0a_a / hcp0aT, 1.055);

  // ── İlk Yarı / Maç Sonucu ────────────────────────────────────────────────
  // Approximate HT probs from FT probs
  const pHTh = Math.min(0.50, pH * 0.72 + 0.06);
  const pHTa = Math.min(0.38, pA * 0.72 + 0.05);
  const pHTd = Math.max(0.30, 1 - pHTh - pHTa);
  const htT  = pHTh + pHTd + pHTa;
  const phth = pHTh / htT, phtd = pHTd / htT, phta = pHTa / htT;

  // Conditional FT given HT (teams that are winning tend to hold, reversals rare)
  const rawHtft: Record<string, number> = {
    htft_hh: phth * (pH * 1.35),
    htft_hd: phth * (pD * 0.70),
    htft_ha: phth * (pA * 0.22),
    htft_dh: phtd * (pH * 0.90),
    htft_dd: phtd * (pD * 1.10),
    htft_da: phtd * (pA * 0.90),
    htft_ah: phta * (pH * 0.22),
    htft_ad: phta * (pD * 0.70),
    htft_aa: phta * (pA * 1.35),
  };
  const htftSum = Object.values(rawHtft).reduce((s, v) => s + v, 0);

  const htft_hh = bookOdds(rawHtft.htft_hh / htftSum, 1.08);
  const htft_hd = bookOdds(rawHtft.htft_hd / htftSum, 1.08);
  const htft_ha = bookOdds(rawHtft.htft_ha / htftSum, 1.08);
  const htft_dh = bookOdds(rawHtft.htft_dh / htftSum, 1.08);
  const htft_dd = bookOdds(rawHtft.htft_dd / htftSum, 1.08);
  const htft_da = bookOdds(rawHtft.htft_da / htftSum, 1.08);
  const htft_ah = bookOdds(rawHtft.htft_ah / htftSum, 1.08);
  const htft_ad = bookOdds(rawHtft.htft_ad / htftSum, 1.08);
  const htft_aa = bookOdds(rawHtft.htft_aa / htftSum, 1.08);

  // ── Maç Sonucu + Alt/Üst 1.5 ─────────────────────────────────────────────
  const p_over15 = Math.min(0.88, Math.max(0.52, 0.50 + p_over25 * 0.45));
  const p_under15 = 1 - p_over15;
  const ms_home_over15  = bookOdds(pH * p_over15,  1.07);
  const ms_draw_over15  = bookOdds(pD * p_over15,  1.07);
  const ms_away_over15  = bookOdds(pA * p_over15,  1.07);
  const ms_home_under15 = bookOdds(pH * p_under15, 1.07);
  const ms_draw_under15 = bookOdds(pD * p_under15, 1.07);
  const ms_away_under15 = bookOdds(pA * p_under15, 1.07);

  // Fallback BTTS if not provided
  const bttsYes = (match.bttsYesOdds && match.bttsYesOdds > 1)
    ? match.bttsYesOdds
    : bookOdds(bttsP, 1.06);
  const bttsNo = (match.bttsNoOdds && match.bttsNoOdds > 1)
    ? match.bttsNoOdds
    : bookOdds(1 - bttsP, 1.06);

  return {
    // Base odds
    homeOdds: H, drawOdds: D, awayOdds: A,
    bttsYesOdds: bttsYes, bttsNoOdds: bttsNo,
    // Double Chance
    dc_1x, dc_12, dc_x2,
    // Alt/Üst
    over25, under25, over35, under35,
    // İY Alt/Üst
    ht_over05, ht_under05, ht_over15, ht_under15,
    // Handicap
    hcp1_home, hcp1_draw, hcp1_away,
    hcp2_home, hcp2_draw, hcp2_away,
    hcp0a_home, hcp0a_draw, hcp0a_away,
    // İY/MS
    htft_hh, htft_hd, htft_ha,
    htft_dh, htft_dd, htft_da,
    htft_ah, htft_ad, htft_aa,
    // MS+Alt 1.5
    ms_home_over15, ms_draw_over15, ms_away_over15,
    ms_home_under15, ms_draw_under15, ms_away_under15,
  };
}

/** Returns odds for a given betType, or 0 if not applicable. */
export function getOddsFor(allOdds: ReturnType<typeof computeAllOdds>, betType: ExtendedBetType): number {
  if (!allOdds) return 0;
  // computeAllOdds uses homeOdds/drawOdds/awayOdds and bttsYesOdds/bttsNoOdds, not home/draw/away/btts_*.
  switch (betType) {
    case "home":
      return allOdds.homeOdds;
    case "draw":
      return allOdds.drawOdds;
    case "away":
      return allOdds.awayOdds;
    case "btts_yes":
      return allOdds.bttsYesOdds ?? 0;
    case "btts_no":
      return allOdds.bttsNoOdds ?? 0;
    default: {
      const rec = allOdds as Record<string, number>;
      return rec[betType] ?? 0;
    }
  }
}

/** Settlement: returns true (win), false (loss), or null (unsettleable – refund). */
export function settleBet(
  betType: ExtendedBetType,
  homeScore: number,
  awayScore: number,
  htHomeScore: number | null | undefined,
  htAwayScore: number | null | undefined,
): boolean | null {
  const total = homeScore + awayScore;
  const diff  = homeScore - awayScore;

  switch (betType) {
    case "home":   return homeScore > awayScore;
    case "draw":   return homeScore === awayScore;
    case "away":   return awayScore > homeScore;
    case "btts_yes": return homeScore > 0 && awayScore > 0;
    case "btts_no":  return !(homeScore > 0 && awayScore > 0);
    // Double Chance
    case "dc_1x": return homeScore >= awayScore;
    case "dc_12": return homeScore !== awayScore;
    case "dc_x2": return awayScore >= homeScore;
    // Alt/Üst
    case "over25":  return total >= 3;
    case "under25": return total <= 2;
    case "over35":  return total >= 4;
    case "under35": return total <= 3;
    // Handicap (1:0) – home gets +1
    case "hcp1_home": return diff >= 0;
    case "hcp1_draw": return diff === -1;
    case "hcp1_away": return diff <= -2;
    // Handicap (2:0) – home gets +2
    case "hcp2_home": return diff >= -1;
    case "hcp2_draw": return diff === -2;
    case "hcp2_away": return diff <= -3;
    // Handicap (0:1) – away gets +1
    case "hcp0a_home": return diff >= 2;
    case "hcp0a_draw": return diff === 1;
    case "hcp0a_away": return diff <= 0;
    // MS + Alt 1.5
    case "ms_home_over15":  return homeScore > awayScore && total >= 2;
    case "ms_draw_over15":  return homeScore === awayScore && total >= 2;
    case "ms_away_over15":  return awayScore > homeScore && total >= 2;
    case "ms_home_under15": return homeScore > awayScore && total <= 1;
    case "ms_draw_under15": return homeScore === awayScore && total <= 1;
    case "ms_away_under15": return awayScore > homeScore && total <= 1;
    // HT O/U & HT/FT – need HT score
    case "ht_over05":
    case "ht_under05":
    case "ht_over15":
    case "ht_under15": {
      if (htHomeScore == null || htAwayScore == null) return null;
      const htT = htHomeScore + htAwayScore;
      if (betType === "ht_over05")  return htT >= 1;
      if (betType === "ht_under05") return htT === 0;
      if (betType === "ht_over15")  return htT >= 2;
      return htT <= 1;
    }
    case "htft_hh": case "htft_hd": case "htft_ha":
    case "htft_dh": case "htft_dd": case "htft_da":
    case "htft_ah": case "htft_ad": case "htft_aa": {
      if (htHomeScore == null || htAwayScore == null) return null;
      const htRes = htHomeScore > htAwayScore ? "h" : htHomeScore < htAwayScore ? "a" : "d";
      const ftRes = homeScore  > awayScore    ? "h" : homeScore  < awayScore    ? "a" : "d";
      return betType === `htft_${htRes}${ftRes}`;
    }
    default: return false;
  }
}
