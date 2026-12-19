import { useState, useCallback } from "react";
import { useAuthStore } from "../stores/authStore";
import AppShell from "../components/layout/AppShell";
import { motion, AnimatePresence } from "framer-motion";

// Generate random mine positions
function generateMines(count: number, excludeIndex?: number): Set<number> {
  const mines = new Set<number>();
  while (mines.size < count) {
    const idx = Math.floor(Math.random() * GRID_SIZE);
    if (idx !== excludeIndex) mines.add(idx);
  }
  return mines;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GRID_SIZE = 25;
const HOUSE_EDGE_PER_STEP = 0.97;
const BET_CHIPS = [25, 50, 100, 250, 500, 1_000, 2_500, 5_000, 10_000];
const MINE_OPTIONS = [1, 2, 3, 5, 10, 15, 20, 24];

function calcMultiplier(k: number, m: number): number {
  if (k === 0) return 1.0;
  let mult = 1.0;
  for (let i = 0; i < k; i++) {
    mult *= ((GRID_SIZE - i) / (GRID_SIZE - m - i)) * HOUSE_EDGE_PER_STEP;
  }
  return mult;
}

function fmt(n: number) {
  return n.toLocaleString("tr-TR");
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "idle" | "active" | "won" | "lost";

interface CellState {
  revealed: boolean;
  isGem: boolean;
  isMine: boolean;
  animating: boolean;
}

function emptyGrid(): CellState[] {
  return Array(GRID_SIZE)
    .fill(null)
    .map(() => ({ revealed: false, isGem: false, isMine: false, animating: false }));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MinesPage() {
  const { user, updateCoins, recordGame } = useAuthStore();

  const [phase, setPhase] = useState<Phase>("idle");
  const [betAmount, setBetAmount] = useState(100);
  const [betInput, setBetInput] = useState("100");
  const [mineCount, setMineCount] = useState(3);
  const [minePositions, setMinePositions] = useState<Set<number>>(new Set());
  const [cells, setCells] = useState<CellState[]>(emptyGrid);
  const [revealedCount, setRevealedCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingCell, setLoadingCell] = useState<number | null>(null);
  const [lastPayout, setLastPayout] = useState<number | null>(null);
  const [finalMultiplier, setFinalMultiplier] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentMultiplier = calcMultiplier(revealedCount, mineCount);
  const nextMultiplier = calcMultiplier(revealedCount + 1, mineCount);
  const currentProfit =
    phase === "active" && revealedCount > 0
      ? Math.floor(betAmount * currentMultiplier) - betAmount
      : 0;

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleBetInput = (val: string) => {
    setBetInput(val);
    const n = parseInt(val.replace(/\D/g, ""), 10);
    if (!isNaN(n)) setBetAmount(n);
  };

  const adjustBet = (multiplier: number) => {
    const next = Math.max(10, Math.min(100_000, Math.floor(betAmount * multiplier)));
    setBetAmount(next);
    setBetInput(String(next));
  };

  const handleStart = useCallback(async () => {
    if (!user) return;
    setError(null);
    if (betAmount < 10) return setError("Minimum bahis 10 coin");
    if (betAmount > 100_000) return setError("Maksimum bahis 100,000 coin");
    if (user.coins < betAmount) return setError("Yetersiz bakiye");

    setIsLoading(true);
    await new Promise(r => setTimeout(r, 300));
    updateCoins(-betAmount);
    const mines = generateMines(mineCount);
    setMinePositions(mines);
    setPhase("active");
    setCells(emptyGrid());
    setRevealedCount(0);
    setLastPayout(null);
    setFinalMultiplier(null);
    setIsLoading(false);
  }, [user, betAmount, mineCount, updateCoins]);

  const handleReveal = useCallback(
    async (index: number) => {
      if (!user || phase !== "active" || cells[index].revealed || loadingCell !== null) return;

      setLoadingCell(index);
      await new Promise(r => setTimeout(r, 150));

      const isMine = minePositions.has(index);
      if (isMine) {
        setCells((prev) => {
          const next = prev.map((c) => ({ ...c }));
          next[index] = { revealed: true, isGem: false, isMine: true, animating: true };
          for (const mIdx of minePositions) {
            if (mIdx !== index) next[mIdx] = { revealed: true, isGem: false, isMine: true, animating: false };
          }
          return next;
        });
        setFinalMultiplier(0);
        setPhase("lost");
        recordGame(false);
      } else {
        const newRevealed = revealedCount + 1;
        setCells((prev) => {
          const next = prev.map((c) => ({ ...c }));
          next[index] = { revealed: true, isGem: true, isMine: false, animating: true };
          return next;
        });
        setRevealedCount(newRevealed);

        // Auto-win if all safe cells revealed
        const safeCells = GRID_SIZE - mineCount;
        if (newRevealed >= safeCells) {
          const mult = calcMultiplier(newRevealed, mineCount);
          const payout = Math.floor(betAmount * mult);
          setCells((prev) => {
            const next = prev.map((c) => ({ ...c }));
            for (const mIdx of minePositions) next[mIdx] = { revealed: true, isGem: false, isMine: true, animating: false };
            return next;
          });
          setLastPayout(payout);
          setFinalMultiplier(mult);
          setPhase("won");
          updateCoins(payout);
          recordGame(true);
        }
      }
      setLoadingCell(null);
    },
    [user, phase, cells, loadingCell, minePositions, revealedCount, mineCount, betAmount, updateCoins, recordGame]
  );

  const handleCashout = useCallback(async () => {
    if (!user || phase !== "active" || revealedCount === 0) return;
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 300));
    const mult = calcMultiplier(revealedCount, mineCount);
    const payout = Math.floor(betAmount * mult);
    setCells((prev) => {
      const next = prev.map((c) => ({ ...c }));
      for (const mIdx of minePositions) {
        if (!next[mIdx].revealed) next[mIdx] = { revealed: true, isGem: false, isMine: true, animating: false };
      }
      return next;
    });
    setLastPayout(payout);
    setFinalMultiplier(mult);
    setPhase("won");
    updateCoins(payout);
    recordGame(true);
    setIsLoading(false);
  }, [user, phase, revealedCount, mineCount, betAmount, minePositions, updateCoins, recordGame]);

  const handleReset = () => {
    setPhase("idle");
    setMinePositions(new Set());
    setCells(emptyGrid());
    setRevealedCount(0);
    setLastPayout(null);
    setFinalMultiplier(null);
    setError(null);
  };

  if (!user) return null;

  // ─── Render ─────────────────────────────────────────────────────────────────

  const canAffordBet = user.coins >= betAmount;
  const safeCells = GRID_SIZE - mineCount;

  return (
    <AppShell title="Mines">
      <div className="max-w-5xl mx-auto px-2 py-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">💣</span>
            <div>
              <h1
                className="text-2xl font-bold text-white"
                style={{ fontFamily: "Cinzel, serif" }}
              >
                Mines
              </h1>
              <p className="text-xs text-gray-400">Mayınları bul, gemlerle kazan</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">Bakiye</div>
            <div className="text-lg font-bold text-[#C9A84C]">🪙 {fmt(user.coins)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          {/* ─── Grid ─────────────────────────────────────────────── */}
          <div className="flex flex-col items-center gap-4">
            {/* Multiplier banner */}
            <AnimatePresence mode="wait">
              {phase === "active" && revealedCount > 0 && (
                <motion.div
                  key="mult"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-emerald-900/60 to-teal-900/40 border border-emerald-600/40 rounded-xl px-5 py-3"
                >
                  <div>
                    <div className="text-xs text-gray-400">Şu an cashout edilirse</div>
                    <div className="text-2xl font-bold text-emerald-400">
                      {currentMultiplier.toFixed(2)}x
                    </div>
                    <div className="text-sm text-emerald-300">
                      +{fmt(currentProfit)} coin
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-400">Sonraki gem</div>
                    <div className="text-xl font-bold text-yellow-400">
                      {nextMultiplier.toFixed(2)}x
                    </div>
                  </div>
                </motion.div>
              )}

              {phase === "won" && (
                <motion.div
                  key="won"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-yellow-900/60 to-amber-900/40 border border-yellow-500/50 rounded-xl px-5 py-3"
                >
                  <div>
                    <div className="text-xs text-gray-300">Kazanç</div>
                    <div className="text-2xl font-bold text-yellow-300">
                      🏆 {fmt(lastPayout ?? 0)} coin
                    </div>
                    <div className="text-sm text-yellow-400">
                      {finalMultiplier?.toFixed(2)}x çarpan
                    </div>
                  </div>
                  <div className="text-4xl">💎</div>
                </motion.div>
              )}

              {phase === "lost" && (
                <motion.div
                  key="lost"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full flex items-center justify-between bg-gradient-to-r from-red-900/60 to-rose-900/40 border border-red-500/40 rounded-xl px-5 py-3"
                >
                  <div>
                    <div className="text-xs text-gray-300">Mayına bastın!</div>
                    <div className="text-2xl font-bold text-red-400">
                      -{fmt(betAmount)} coin kaybettin
                    </div>
                    <div className="text-sm text-gray-400">Şansını bir daha dene</div>
                  </div>
                  <div className="text-4xl">💥</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 5×5 Grid */}
            <div className="grid grid-cols-5 gap-2 w-full max-w-sm sm:max-w-md">
              {cells.map((cell, idx) => {
                const isLoading = loadingCell === idx;
                const isDisabled =
                  phase !== "active" || cell.revealed || loadingCell !== null;

                return (
                  <motion.button
                    key={idx}
                    onClick={() => handleReveal(idx)}
                    disabled={isDisabled}
                    whileHover={!isDisabled ? { scale: 1.06 } : {}}
                    whileTap={!isDisabled ? { scale: 0.94 } : {}}
                    className={[
                      "relative aspect-square rounded-xl border-2 flex items-center justify-center text-2xl font-bold transition-all duration-200 overflow-hidden",
                      cell.revealed && cell.isGem
                        ? "bg-gradient-to-br from-emerald-700 to-teal-800 border-emerald-500 shadow-lg shadow-emerald-900/40"
                        : cell.revealed && cell.isMine
                        ? "bg-gradient-to-br from-red-800 to-rose-900 border-red-500 shadow-lg shadow-red-900/40"
                        : phase === "active"
                        ? "bg-gradient-to-br from-slate-700 to-slate-800 border-slate-600 hover:border-[#C9A84C]/60 hover:from-slate-600 cursor-pointer"
                        : "bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 cursor-default opacity-60",
                    ].join(" ")}
                  >
                    {isLoading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 0.6, ease: "linear" }}
                        className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                      />
                    ) : cell.revealed && cell.isGem ? (
                      <motion.span
                        initial={cell.animating ? { scale: 0, rotate: -20 } : false}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", damping: 10 }}
                      >
                        💎
                      </motion.span>
                    ) : cell.revealed && cell.isMine ? (
                      <motion.span
                        initial={cell.animating ? { scale: 1.5 } : false}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", damping: 8 }}
                      >
                        💣
                      </motion.span>
                    ) : phase === "active" ? (
                      <span className="text-slate-600 text-lg select-none">?</span>
                    ) : null}
                  </motion.button>
                );
              })}
            </div>

            {/* Odds info */}
            {phase === "active" && (
              <div className="text-xs text-gray-500 text-center">
                {safeCells - revealedCount} gem kaldı • {mineCount} mayın gizli •{" "}
                {(((safeCells - revealedCount) / (GRID_SIZE - revealedCount)) * 100).toFixed(1)}% güvenli
              </div>
            )}
          </div>

          {/* ─── Controls Panel ───────────────────────────────────── */}
          <div className="flex flex-col gap-4">
            {/* Bet Amount */}
            <div className="bg-gray-900 border border-gray-700 rounded-2xl p-4">
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-2 block">
                Bahis Miktarı
              </label>
              <div className="flex gap-2 mb-3">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C9A84C]">🪙</span>
                  <input
                    type="number"
                    value={betInput}
                    onChange={(e) => handleBetInput(e.target.value)}
                    disabled={phase === "active"}
                    min={10}
                    max={100_000}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg pl-8 pr-3 py-2 text-white text-sm focus:outline-none focus:border-[#C9A84C] disabled:opacity-50"
                  />
                </div>
                <button
                  onClick={() => adjustBet(0.5)}
                  disabled={phase === "active"}
                  className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-gray-300 disabled:opacity-40 transition-colors"
                >
                  ½
                </button>
                <button
                  onClick={() => adjustBet(2)}
                  disabled={phase === "active"}
                  className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs text-gray-300 disabled:opacity-40 transition-colors"
                >
                  2×
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BET_CHIPS.filter((c) => c <= user.coins || c <= 100).map((chip) => (
                  <button
                    key={chip}
                    onClick={() => {
                      setBetAmount(chip);
                      setBetInput(String(chip));
                    }}
                    disabled={phase === "active" || chip > user.coins}
                    className={[
                      "px-2.5 py-1 rounded-lg text-xs font-medium transition-all",
                      betAmount === chip
                        ? "bg-[#C9A84C] text-black"
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600",
                      phase === "active" || chip > user.coins ? "opacity-40 cursor-not-allowed" : "",
                    ].join(" ")}
                  >
                    {chip >= 1000 ? `${chip / 1000}K` : chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Mine Count */}
            <div className="bg-gray-900 border border-gray-700 rounded-2xl p-4">
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-2 block">
                Mayın Sayısı
              </label>
              <div className="grid grid-cols-4 gap-2">
                {MINE_OPTIONS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMineCount(m)}
                    disabled={phase === "active"}
                    className={[
                      "py-2 rounded-lg text-sm font-bold transition-all",
                      mineCount === m
                        ? "bg-red-600 text-white shadow-lg shadow-red-900/40"
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600",
                      phase === "active" ? "opacity-40 cursor-not-allowed" : "",
                    ].join(" ")}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {phase === "idle" && (
                <div className="mt-2 text-xs text-gray-500 text-center">
                  {mineCount} mayın • {GRID_SIZE - mineCount} gem •{" "}
                  {calcMultiplier(1, mineCount).toFixed(2)}x ilk gem
                </div>
              )}
            </div>

            {/* Multiplier Preview (idle) */}
            {phase === "idle" && (
              <div className="bg-gray-900 border border-gray-700 rounded-2xl p-4">
                <label className="text-xs text-gray-400 uppercase tracking-wider mb-2 block">
                  Çarpan Önizleme
                </label>
                <div className="space-y-1">
                  {[1, 3, 5, 10, 15].filter((k) => k <= GRID_SIZE - mineCount).map((k) => (
                    <div key={k} className="flex justify-between text-sm">
                      <span className="text-gray-400">{k} gem</span>
                      <span className="text-emerald-400 font-bold">
                        {calcMultiplier(k, mineCount).toFixed(2)}x
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-900/30 border border-red-500/40 rounded-xl px-4 py-2 text-red-300 text-sm">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            {phase === "idle" && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleStart}
                disabled={isLoading || !canAffordBet}
                className="w-full py-4 rounded-2xl font-bold text-lg bg-gradient-to-r from-[#C9A84C] to-yellow-500 text-black disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-yellow-900/30"
              >
                {isLoading ? "Başlatılıyor..." : canAffordBet ? "🎲 Oyna" : "Yetersiz Bakiye"}
              </motion.button>
            )}

            {phase === "active" && (
              <div className="flex flex-col gap-2">
                <motion.button
                  whileHover={revealedCount > 0 ? { scale: 1.02 } : {}}
                  whileTap={revealedCount > 0 ? { scale: 0.98 } : {}}
                  onClick={handleCashout}
                  disabled={isLoading || revealedCount === 0 || loadingCell !== null}
                  className={[
                    "w-full py-4 rounded-2xl font-bold text-lg transition-all",
                    revealedCount > 0
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-900/30 hover:from-emerald-400 hover:to-teal-400"
                      : "bg-gray-700 text-gray-500 cursor-not-allowed",
                  ].join(" ")}
                >
                  {isLoading
                    ? "İşleniyor..."
                    : revealedCount > 0
                    ? `💰 Cashout (${Math.floor(betAmount * currentMultiplier).toLocaleString("tr-TR")} coin)`
                    : "Önce bir hücre aç"}
                </motion.button>
                <div className="text-center text-xs text-gray-500">
                  Istediğin zaman çekilebilirsin
                </div>
              </div>
            )}

            {(phase === "won" || phase === "lost") && (
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleReset}
                className="w-full py-4 rounded-2xl font-bold text-lg bg-gradient-to-r from-[#C9A84C] to-yellow-500 text-black shadow-lg shadow-yellow-900/30 transition-all"
              >
                🔄 Yeni Oyun
              </motion.button>
            )}

            {/* Stats */}
            <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4 grid grid-cols-2 gap-3 text-center text-sm">
              <div>
                <div className="text-gray-500 text-xs">Toplam Oyun</div>
                <div className="text-white font-bold">{fmt(user.totalGamesPlayed)}</div>
              </div>
              <div>
                <div className="text-gray-500 text-xs">Toplam Galibiyet</div>
                <div className="text-emerald-400 font-bold">{fmt(user.totalWins)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
