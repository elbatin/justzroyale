import { useState } from "react";
import { motion } from "framer-motion";

export type ExtendedBetType = "home" | "draw" | "away" | "btts_yes" | "btts_no";
export type MatchSelection = ExtendedBetType;

export interface SportsMatchView {
  _id: string;
  matchId: number;
  leagueId: number;
  leagueName: string;
  leagueLogo?: string | null;
  leagueFlag?: string;
  homeTeam: string;
  homeLogo?: string | null;
  awayTeam: string;
  awayLogo?: string | null;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  bttsYesOdds?: number | null;
  bttsNoOdds?: number | null;
  // Derived odds (from backend decorateMatch)
  dc_1x?: number | null; dc_12?: number | null; dc_x2?: number | null;
  over25?: number | null; under25?: number | null;
  over35?: number | null; under35?: number | null;
  ht_over05?: number | null; ht_under05?: number | null;
  ht_over15?: number | null; ht_under15?: number | null;
  hcp1_home?: number | null; hcp1_draw?: number | null; hcp1_away?: number | null;
  hcp2_home?: number | null; hcp2_draw?: number | null; hcp2_away?: number | null;
  hcp0a_home?: number | null; hcp0a_draw?: number | null; hcp0a_away?: number | null;
  htft_hh?: number | null; htft_hd?: number | null; htft_ha?: number | null;
  htft_dh?: number | null; htft_dd?: number | null; htft_da?: number | null;
  htft_ah?: number | null; htft_ad?: number | null; htft_aa?: number | null;
  ms_home_over15?: number | null; ms_draw_over15?: number | null; ms_away_over15?: number | null;
  ms_home_under15?: number | null; ms_draw_under15?: number | null; ms_away_under15?: number | null;
  status: string;
  homeScore: number;
  awayScore: number;
  minute?: number | null;
  startTime: number;
  isLive?: boolean;
  isNationalTeamMatch?: boolean;
}

interface MatchCardProps {
  match: SportsMatchView;
  selectedBetType?: MatchSelection;
  amountInput?: string;
  onSelectBetType?: (matchId: number, betType: MatchSelection) => void;
  onSetAmount?: (matchId: number, amount: string) => void;
  onSubmit?: (match: SportsMatchView) => void;
  locked?: boolean;
}

type CategoryId = "ms" | "dc" | "hcp" | "htft" | "ms_ou" | "kg" | "ou" | "ht_ou";

const CATEGORIES: Array<{ id: CategoryId; label: string }> = [
  { id: "ms",    label: "MS (1-X-2)" },
  { id: "dc",    label: "Çifte Şans" },
  { id: "hcp",   label: "Handikap" },
  { id: "htft",  label: "İY/MS" },
  { id: "ms_ou", label: "MS+Alt/Üst" },
  { id: "kg",    label: "KG" },
  { id: "ou",    label: "Alt/Üst" },
  { id: "ht_ou", label: "İY Alt/Üst" },
];

const BET_PRESETS = [50, 100, 500, 1000];

function odd(v: number | null | undefined): number {
  return v ?? 0;
}

/** MS1/X/2 ve KG alan adları `home`/`away` ile çakıştığı için ayrı okunur. */
export function oddsForSelection(m: SportsMatchView, b: MatchSelection): number {
  if (b === "home") return m.homeOdds;
  if (b === "draw") return m.drawOdds;
  if (b === "away") return m.awayOdds;
  if (b === "btts_yes") return m.bttsYesOdds ?? 0;
  if (b === "btts_no") return m.bttsNoOdds ?? 0;
  const val = (m as unknown as Record<string, unknown>)[b];
  return typeof val === "number" && Number.isFinite(val) ? val : 0;
}

function OddsBtn({
  active, label, o, disabled, onClick,
}: { active: boolean; label: string; o: number; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || o <= 0}
      className={`flex-1 rounded-xl border px-2 py-2.5 text-center transition ${
        active
          ? "border-[#C9A84C] bg-[#C9A84C] text-[#0A0E17]"
          : "border-white/10 bg-white/5 text-white hover:border-[#C9A84C]/50"
      } ${disabled || o <= 0 ? "cursor-not-allowed opacity-40" : ""}`}
    >
      <div className="text-sm font-bold leading-tight">{o > 0 ? o.toFixed(2) : "--"}</div>
      <div className={`mt-0.5 text-[10px] leading-tight ${active ? "text-[#0A0E17]/80" : "text-gray-400"}`}>{label}</div>
    </button>
  );
}

function Row({ items, disabled, selected, onSelect }: {
  items: Array<{ key: MatchSelection; label: string; o: number }>;
  disabled: boolean;
  selected?: MatchSelection;
  onSelect: (k: MatchSelection) => void;
}) {
  return (
    <div className="flex gap-2">
      {items.map((item) => (
        <OddsBtn
          key={item.key}
          active={selected === item.key}
          label={item.label}
          o={item.o}
          disabled={disabled}
          onClick={() => onSelect(item.key)}
        />
      ))}
    </div>
  );
}

function formatKickoff(startTime: number) {
  const date = new Date(startTime);
  const now  = new Date();
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  const matchDay = new Date(date); matchDay.setHours(0, 0, 0, 0);
  const time = date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  if (matchDay.getTime() === today.getTime())    return `Bugün ${time}`;
  if (matchDay.getTime() === tomorrow.getTime()) return `Yarın ${time}`;
  return `${date.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit" })} ${time}`;
}

function TeamBadge({ name, logo }: { name: string; logo?: string | null }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      {logo
        ? <img src={logo} alt={name} className="h-8 w-8 rounded-full bg-white/10 object-contain p-1" loading="lazy" />
        : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-sm">⚽</div>
      }
      <span className="truncate text-sm font-semibold text-white">{name}</span>
    </div>
  );
}

export function getSelectionLabel(betType: MatchSelection, homeTeam: string, awayTeam: string): string {
  const h = homeTeam, a = awayTeam;
  const map: Record<MatchSelection, string> = {
    home: `MS1 — ${h}`,    draw: "MSX — Beraberlik",  away: `MS2 — ${a}`,
    btts_yes: "KG Var",    btts_no: "KG Yok",
    dc_1x: `ÇŞ 1X — ${h} veya Beraberlik`,
    dc_12: `ÇŞ 12 — ${h} veya ${a}`,
    dc_x2: `ÇŞ X2 — Beraberlik veya ${a}`,
    over25: "Üst 2.5",     under25: "Alt 2.5",
    over35: "Üst 3.5",     under35: "Alt 3.5",
    ht_over05: "İY Üst 0.5", ht_under05: "İY Alt 0.5",
    ht_over15: "İY Üst 1.5", ht_under15: "İY Alt 1.5",
    hcp1_home: `HMS1 (1:0) — ${h}`, hcp1_draw: "HMSX (1:0)", hcp1_away: `HMS2 (1:0) — ${a}`,
    hcp2_home: `HMS1 (2:0) — ${h}`, hcp2_draw: "HMSX (2:0)", hcp2_away: `HMS2 (2:0) — ${a}`,
    hcp0a_home: `HMS1 (0:1) — ${h}`, hcp0a_draw: "HMSX (0:1)", hcp0a_away: `HMS2 (0:1) — ${a}`,
    htft_hh: `İY/MS ${h}/${h}`,   htft_hd: `İY/MS ${h}/X`,   htft_ha: `İY/MS ${h}/${a}`,
    htft_dh: `İY/MS X/${h}`,      htft_dd: "İY/MS X/X",      htft_da: `İY/MS X/${a}`,
    htft_ah: `İY/MS ${a}/${h}`,   htft_ad: `İY/MS ${a}/X`,   htft_aa: `İY/MS ${a}/${a}`,
    ms_home_over15: `MS1 + Üst 1.5`, ms_draw_over15: "MSX + Üst 1.5", ms_away_over15: `MS2 + Üst 1.5`,
    ms_home_under15: `MS1 + Alt 1.5`, ms_draw_under15: "MSX + Alt 1.5", ms_away_under15: `MS2 + Alt 1.5`,
  };
  return map[betType] ?? betType;
}

export default function MatchCard({
  match, selectedBetType, amountInput = "",
  onSelectBetType, onSetAmount, onSubmit, locked = false,
}: MatchCardProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("ms");
  const isOpen = match.status === "NS";
  const m = match;
  const amount = Number.parseInt(amountInput || "0", 10);

  const selectedOdds = selectedBetType ? oddsForSelection(m, selectedBetType) : 0;
  const potentialWin = amount > 0 && selectedOdds > 0 ? Math.round(amount * selectedOdds) : 0;

  const sel = (k: MatchSelection) => onSelectBetType?.(m.matchId, k);

  function renderCategory() {
    switch (activeCategory) {
      case "ms":
        return (
          <Row disabled={locked} selected={selectedBetType} onSelect={sel}
            items={[
              { key: "home", label: m.homeTeam, o: m.homeOdds },
              { key: "draw", label: "X",         o: m.drawOdds },
              { key: "away", label: m.awayTeam,  o: m.awayOdds },
            ]}
          />
        );
      case "dc":
        return (
          <Row disabled={locked} selected={selectedBetType} onSelect={sel}
            items={[
              { key: "dc_1x", label: "1X", o: odd(m.dc_1x) },
              { key: "dc_12", label: "12", o: odd(m.dc_12) },
              { key: "dc_x2", label: "X2", o: odd(m.dc_x2) },
            ]}
          />
        );
      case "hcp":
        return (
          <div className="space-y-2">
            <div className="text-[10px] uppercase tracking-wider text-gray-500">Handikap (1:0)</div>
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "hcp1_home", label: "HMS1", o: odd(m.hcp1_home) },
                { key: "hcp1_draw", label: "HMSX", o: odd(m.hcp1_draw) },
                { key: "hcp1_away", label: "HMS2", o: odd(m.hcp1_away) },
              ]}
            />
            <div className="text-[10px] uppercase tracking-wider text-gray-500">Handikap (2:0)</div>
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "hcp2_home", label: "HMS1", o: odd(m.hcp2_home) },
                { key: "hcp2_draw", label: "HMSX", o: odd(m.hcp2_draw) },
                { key: "hcp2_away", label: "HMS2", o: odd(m.hcp2_away) },
              ]}
            />
            <div className="text-[10px] uppercase tracking-wider text-gray-500">Handikap (0:1)</div>
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "hcp0a_home", label: "HMS1", o: odd(m.hcp0a_home) },
                { key: "hcp0a_draw", label: "HMSX", o: odd(m.hcp0a_draw) },
                { key: "hcp0a_away", label: "HMS2", o: odd(m.hcp0a_away) },
              ]}
            />
          </div>
        );
      case "htft": {
        const htRows: Array<{ label: string; items: Array<{ key: MatchSelection; label: string; o: number }> }> = [
          { label: `İY: ${m.homeTeam}`, items: [
            { key: "htft_hh", label: `${m.homeTeam}`, o: odd(m.htft_hh) },
            { key: "htft_hd", label: "X",             o: odd(m.htft_hd) },
            { key: "htft_ha", label: `${m.awayTeam}`, o: odd(m.htft_ha) },
          ]},
          { label: "İY: X (Beraberlik)", items: [
            { key: "htft_dh", label: `${m.homeTeam}`, o: odd(m.htft_dh) },
            { key: "htft_dd", label: "X",             o: odd(m.htft_dd) },
            { key: "htft_da", label: `${m.awayTeam}`, o: odd(m.htft_da) },
          ]},
          { label: `İY: ${m.awayTeam}`, items: [
            { key: "htft_ah", label: `${m.homeTeam}`, o: odd(m.htft_ah) },
            { key: "htft_ad", label: "X",             o: odd(m.htft_ad) },
            { key: "htft_aa", label: `${m.awayTeam}`, o: odd(m.htft_aa) },
          ]},
        ];
        return (
          <div className="space-y-2">
            {htRows.map((row) => (
              <div key={row.label}>
                <div className="mb-1 text-[10px] uppercase tracking-wider text-gray-500">{row.label}</div>
                <Row disabled={locked} selected={selectedBetType} onSelect={sel} items={row.items} />
              </div>
            ))}
          </div>
        );
      }
      case "ms_ou":
        return (
          <div className="space-y-2">
            <div className="text-[10px] uppercase tracking-wider text-gray-500">MS + Üst 1.5</div>
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "ms_home_over15", label: `MS1 + Üst 1.5`, o: odd(m.ms_home_over15) },
                { key: "ms_draw_over15", label: "MSX + Üst 1.5", o: odd(m.ms_draw_over15) },
                { key: "ms_away_over15", label: `MS2 + Üst 1.5`, o: odd(m.ms_away_over15) },
              ]}
            />
            <div className="text-[10px] uppercase tracking-wider text-gray-500">MS + Alt 1.5</div>
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "ms_home_under15", label: "MS1 + Alt 1.5", o: odd(m.ms_home_under15) },
                { key: "ms_draw_under15", label: "MSX + Alt 1.5", o: odd(m.ms_draw_under15) },
                { key: "ms_away_under15", label: "MS2 + Alt 1.5", o: odd(m.ms_away_under15) },
              ]}
            />
          </div>
        );
      case "kg":
        return (
          <Row disabled={locked} selected={selectedBetType} onSelect={sel}
            items={[
              { key: "btts_yes", label: "KG Var",  o: odd(m.bttsYesOdds) },
              { key: "btts_no",  label: "KG Yok",  o: odd(m.bttsNoOdds) },
            ]}
          />
        );
      case "ou":
        return (
          <div className="space-y-2">
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "over25",  label: "Üst 2.5", o: odd(m.over25) },
                { key: "under25", label: "Alt 2.5",  o: odd(m.under25) },
              ]}
            />
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "over35",  label: "Üst 3.5", o: odd(m.over35) },
                { key: "under35", label: "Alt 3.5",  o: odd(m.under35) },
              ]}
            />
          </div>
        );
      case "ht_ou":
        return (
          <div className="space-y-2">
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "ht_over05",  label: "İY Üst 0.5", o: odd(m.ht_over05) },
                { key: "ht_under05", label: "İY Alt 0.5",  o: odd(m.ht_under05) },
              ]}
            />
            <Row disabled={locked} selected={selectedBetType} onSelect={sel}
              items={[
                { key: "ht_over15",  label: "İY Üst 1.5", o: odd(m.ht_over15) },
                { key: "ht_under15", label: "İY Alt 1.5",  o: odd(m.ht_under15) },
              ]}
            />
          </div>
        );
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#111827] to-[#0F172A] p-4 shadow-xl shadow-black/20"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-gray-300">
          {m.isLive ? (
            <>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
              <span className="font-semibold text-red-400">CANLI</span>
              {m.minute ? <span>{m.minute}'</span> : null}
            </>
          ) : (
            <span>{formatKickoff(m.startTime)}</span>
          )}
          <span className="text-gray-500">•</span>
          <span className="text-[#C9A84C]">{m.leagueFlag ?? "⚽"} {m.leagueName}</span>
        </div>
      </div>

      {/* Teams */}
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <TeamBadge name={m.homeTeam} logo={m.homeLogo} />
        <div className="text-center">
          {m.isLive || m.status === "FT" ? (
            <div className="font-mono text-2xl font-black text-white">
              {m.homeScore}<span className="mx-1 text-gray-500">-</span>{m.awayScore}
            </div>
          ) : (
            <div className="text-xs uppercase tracking-[0.2em] text-gray-500">vs</div>
          )}
        </div>
        <div className="flex justify-end">
          <TeamBadge name={m.awayTeam} logo={m.awayLogo} />
        </div>
      </div>

      {!isOpen ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400">
          {m.status === "FT" ? "Maç sona erdi" : m.isLive ? "Bahis kapatıldı (maç devam ediyor)" : "Bahis kapatıldı"}
        </div>
      ) : (
        <>
          {/* Category Tabs */}
          <div className="mt-4 -mx-1 flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition whitespace-nowrap ${
                  activeCategory === cat.id
                    ? "bg-[#C9A84C] text-[#0A0E17]"
                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Category Content */}
          <div className="mt-3">
            {renderCategory()}
          </div>

          {/* Bet Input */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
            <div className="flex flex-wrap gap-1.5">
              {BET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSetAmount?.(m.matchId, String(preset))}
                  disabled={locked}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white transition hover:border-[#C9A84C]/50"
                >
                  {preset}
                </button>
              ))}
              <input
                type="number" min={50} max={10000} step={50} inputMode="numeric"
                value={amountInput}
                onChange={(e) => onSetAmount?.(m.matchId, e.target.value)}
                placeholder="Manuel"
                disabled={locked}
                className="min-w-[90px] flex-1 rounded-lg border border-white/10 bg-[#0A0E17] px-2.5 py-1.5 text-xs text-white outline-none placeholder:text-gray-500 focus:border-[#C9A84C]"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-gray-300">
                {selectedBetType && selectedOdds > 0 ? (
                  <>
                    <span className="text-gray-500">{getSelectionLabel(selectedBetType, m.homeTeam, m.awayTeam)}</span>
                    {" · "}
                    <span className="font-semibold text-[#C9A84C]">{selectedOdds.toFixed(2)}</span>
                    {amount > 0 && (
                      <> → <span className="font-semibold text-emerald-400">{potentialWin.toLocaleString("tr-TR")} coin</span></>
                    )}
                  </>
                ) : (
                  <span className="text-gray-500">Bir seçim yapın</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSubmit?.(m)}
                disabled={locked || !selectedBetType || amount < 50 || amount > 10000 || selectedOdds <= 0}
                className="rounded-xl bg-[#C9A84C] px-4 py-2 text-sm font-semibold text-[#0A0E17] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Bahis Yap →
              </button>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
