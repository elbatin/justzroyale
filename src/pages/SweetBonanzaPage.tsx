import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import AppShell from "../components/layout/AppShell";
import { type BoardCell, type SpinOutcome, createBoard, SWEET_COLUMNS, SWEET_ROWS } from "../lib/sweetBonanza";
import { SWEET_SYMBOL_COMPONENTS } from "../lib/sweetBonanzaSymbols";
import WinCelebration from "../components/games/WinCelebration";
import {
  unlockAudio, playSpinStart, playSymbolDrop, playClusterWin, playTumble,
  playFreeSpinTrigger, playScatterLand, playCoinRain,
  getWinTier, playWinByTier, toggleMute, isMuted, stopCasinoSounds,
  type WinTier,
} from "../lib/casinoSounds";

// ─── Constants ────────────────────────────────────────────────────────────────

const BET_CHIPS = [25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000];
const AUTO_ROUNDS = [5, 10, 25, 50, 100] as const;

const CELL_GLOW: Record<string, string> = {
  banana: "#facc15", grape: "#c084fc", apple: "#f87171",
  plum: "#fb923c", watermelon: "#4ade80", blueCandy: "#60a5fa",
  pinkCandy: "#f472b6", scatter: "#fbbf24", multiplier: "#a855f7",
};

function sleep(ms: number) { return new Promise<void>((r) => setTimeout(r, ms)); }

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "idle" | "spinning" | "cascading" | "freespin_banner" | "freespinning" | "result";

interface FullResult {
  baseOutcome: SpinOutcome;
  freeSpinOutcomes: SpinOutcome[];
  effectiveBet: number;
  totalWin: number;
  coinsAfter: number;
  payoutScale: number;
}

// ─── Cell ─────────────────────────────────────────────────────────────────────

function SlotCell({ cell, col, row, highlighted, dropping }:
  { cell: BoardCell; col: number; row: number; highlighted: boolean; dropping: boolean }) {
  const Symbol = SWEET_SYMBOL_COMPONENTS[cell.kind] ?? SWEET_SYMBOL_COMPONENTS.scatter;
  const glow = CELL_GLOW[cell.kind] ?? "#fbbf24";

  useEffect(() => {
    if (dropping) playSymbolDrop(col);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      key={`${col}-${row}-${cell.kind}-${dropping}`}
      initial={dropping ? { y: -50, opacity: 0, scale: 0.75 } : false}
      animate={{ y: 0, opacity: 1, scale: highlighted ? 1.07 : 1 }}
      transition={dropping
        ? { type: "spring", stiffness: 380, damping: 22, delay: col * 0.045 + row * 0.025 }
        : { duration: 0.15 }
      }
      className="relative w-full h-full"
      style={{ filter: highlighted ? `drop-shadow(0 0 8px ${glow}) drop-shadow(0 0 18px ${glow}88)` : undefined }}
    >
      {highlighted && (
        <motion.div
          className="absolute inset-0 rounded-xl z-0"
          style={{ background: glow }}
          animate={{ opacity: [0.25, 0.45, 0.25] }}
          transition={{ duration: 0.7, repeat: Infinity }}
        />
      )}
      <Symbol className="w-full h-full relative z-10" value={cell.kind === "multiplier" ? cell.multiplier : undefined} />
      {cell.kind === "multiplier" && cell.multiplier && (
        <div className="absolute bottom-0.5 right-0.5 text-[8px] font-black bg-violet-600 text-white rounded px-1 z-20 leading-tight">
          ×{cell.multiplier}
        </div>
      )}
    </motion.div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function SweetBonanzaPage() {
  const spinMutation = async (args: Record<string, unknown>) => {
    await new Promise(r => setTimeout(r, 500));
    return { totalWin: 0, coins: 0, grid: [], freeSpinsLeft: 0, multipliers: [] };
  };
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [phase, setPhase] = useState<Phase>("idle");
  const [displayBoard, setDisplayBoard] = useState<BoardCell[][]>(() => createBoard());
  const [dropping, setDropping] = useState(false);
  const [highlighted, setHighlighted] = useState<Set<string>>(new Set());
  const [bet, setBet] = useState(100);
  const [anteBet, setAnteBet] = useState(false);
  const [sessionWin, setSessionWin] = useState(0);
  const [lastCascadeWin, setLastCascadeWin] = useState(0);
  const [freeSpinsTotal, setFreeSpinsTotal] = useState(0);
  const [freeSpinIdx, setFreeSpinIdx] = useState(0);
  const [freeSpinAccMult, setFreeSpinAccMult] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [winTier, setWinTier] = useState<WinTier | null>(null);
  const [winAmount, setWinAmount] = useState(0);

  // Autoplay
  const [autoRounds, setAutoRounds] = useState<number | null>(null);
  const [autoRemaining, setAutoRemaining] = useState(0);
  const [autoRunning, setAutoRunning] = useState(false);
  const [showAutoMenu, setShowAutoMenu] = useState(false);
  const autoStopRef = useRef(false);
  const cancelRef = useRef(false);
  const mountedRef = useRef(true);

  const coins = user?.coins ?? 0;
  const effectiveBet = anteBet ? Math.ceil(bet * 1.25) : bet;
  const canSpin = phase === "idle" && coins >= effectiveBet;
  const isBusy = phase !== "idle" && phase !== "result";

  const playOutcome = useCallback(async (outcome: SpinOutcome, isFree: boolean, payoutScale = 1): Promise<void> => {
    const scale = Number.isFinite(payoutScale) ? Math.max(0, payoutScale) : 1;
    const noPayVisual = scale <= 0 && outcome.rawWin > 0;
    const tDrop = noPayVisual ? 140 : 320;
    const tCluster = noPayVisual ? 380 : 950;
    const tTumble = noPayVisual ? 80 : 200;
    for (const cascade of outcome.cascades) {
      if (cancelRef.current) break;
      setDropping(true);
      setDisplayBoard(cascade.board);
      setHighlighted(new Set());
      await sleep(tDrop);
      setDropping(false);
      if (cascade.clusters.length === 0) continue;

      const winSet = new Set(cascade.clusters.flatMap((c) => c.positions.map(({ col, row }) => `${col}-${row}`)));
      playClusterWin();
      setHighlighted(winSet);
      setLastCascadeWin(Math.max(0, Math.round(cascade.tumbleWin * scale)));

      // Scatter land sound
      const hasScatter = cascade.clusters.some((c) => c.symbol === 'scatter');
      if (hasScatter) playScatterLand();

      if (isFree) {
        const mult = cascade.multiplierValues?.reduce((s, v) => s + v, 0) ?? 0;
        if (mult > 0) setFreeSpinAccMult((p) => p + mult);
      }

      await sleep(tCluster);
      if (cancelRef.current) break;
      playTumble();
      setHighlighted(new Set());
      await sleep(tTumble);
    }
    setDisplayBoard(outcome.finalBoard);
    setHighlighted(new Set());
  }, []);

  const resetSpinFx = useCallback(() => {
    setDropping(false);
    setHighlighted(new Set());
  }, []);

  const doSpin = useCallback(async (): Promise<number> => {
    if (!user) return 0;
    if (!useAuthStore.getState().beginSlotDeduction(effectiveBet)) return 0;
    setErrorMsg(null);
    resetSpinFx();
    setPhase("spinning");
    setSessionWin(0);
    setLastCascadeWin(0);
    setFreeSpinsTotal(0);
    setFreeSpinIdx(0);
    setFreeSpinAccMult(0);
    setWinTier(null);

    unlockAudio();
    playSpinStart();

    try {
      // Abort before sending to server if cleanup already ran
      if (cancelRef.current || !mountedRef.current) {
        useAuthStore.getState().rollbackSlotDeduction();
        return 0;
      }
      const res = await spinMutation({ userId: user._id, betAmount: bet, anteBet });
      if (!mountedRef.current) return res.totalWin;

      const payScale = typeof res.payoutScale === "number" ? res.payoutScale : 1;
      const full: FullResult = {
        baseOutcome: res.baseOutcome as unknown as SpinOutcome,
        freeSpinOutcomes: res.freeSpinOutcomes as unknown as SpinOutcome[],
        effectiveBet: res.effectiveBet,
        totalWin: res.totalWin,
        coinsAfter: res.coinsAfter,
        payoutScale: payScale,
      };

      setPhase("cascading");
      await playOutcome(full.baseOutcome, false, payScale);
      if (!mountedRef.current) return res.totalWin;

      if (full.freeSpinOutcomes.length > 0) {
        playFreeSpinTrigger();
        setFreeSpinsTotal(full.freeSpinOutcomes.length);
        setFreeSpinAccMult(0);
        setPhase("freespin_banner");
        await sleep(2200);
        if (!mountedRef.current) return res.totalWin;
        setPhase("freespinning");
        for (let i = 0; i < full.freeSpinOutcomes.length; i++) {
          if (cancelRef.current) break;
          setFreeSpinIdx(i + 1);
          await playOutcome(full.freeSpinOutcomes[i], true, payScale);
          await sleep(500);
          if (!mountedRef.current) return res.totalWin;
        }
      }

      setLastCascadeWin(0);
      useAuthStore.getState().finishSlotRound(res.coinsAfter, { totalWin: res.totalWin });

      const tier = getWinTier(res.totalWin, full.effectiveBet);
      setSessionWin(res.totalWin);
      setPhase("result");

      if (tier && res.totalWin > 0) {
        setWinTier(tier);
        setWinAmount(res.totalWin);
        playWinByTier(tier);
        if (tier === 'win' || tier === 'big_win') playCoinRain();
      }

      await sleep(tier && tier !== 'win' ? 4500 : 2000);
      if (!mountedRef.current) return res.totalWin;
      setWinTier(null);
      setPhase("idle");
      return res.totalWin;
    } catch (err) {
      useAuthStore.getState().rollbackSlotDeduction();
      resetSpinFx();
      if (mountedRef.current) setPhase("idle");
      throw err;
    }
  }, [user, bet, anteBet, effectiveBet, spinMutation, playOutcome, resetSpinFx]);

  const handleSpin = useCallback(async () => {
    if (!canSpin) return;
    cancelRef.current = false;
    try {
      await doSpin();
    } catch (err) {
      if (mountedRef.current) setErrorMsg(err instanceof Error ? err.message : "Hata oluştu");
    }
  }, [canSpin, doSpin]);

  // Autoplay loop
  const startAutoplay = useCallback(async (rounds: number) => {
    if (!user || !canSpin) return;
    setAutoRunning(true);
    setAutoRemaining(rounds);
    autoStopRef.current = false;
    cancelRef.current = false;
    setShowAutoMenu(false);

    let remaining = rounds;
    while (remaining > 0 && !autoStopRef.current && mountedRef.current) {
      const coinsNow = useAuthStore.getState().user?.coins ?? 0;
      if (coinsNow < effectiveBet) break;
      try {
        await doSpin();
      } catch (e) {
        if (mountedRef.current) setErrorMsg(e instanceof Error ? e.message : "Otomatik turda hata");
        break;
      }
      remaining--;
      if (mountedRef.current) setAutoRemaining(remaining);
      if (remaining > 0 && !autoStopRef.current && mountedRef.current) await sleep(600);
    }
    if (mountedRef.current) {
      setAutoRunning(false);
      setAutoRemaining(0);
    }
  }, [user, canSpin, effectiveBet, doSpin]);

  const stopAutoplay = useCallback(() => {
    autoStopRef.current = true;
    setAutoRunning(false);
    setAutoRemaining(0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && phase === "idle" && !autoRunning) {
        e.preventDefault(); void handleSpin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, handleSpin, autoRunning]);

  useEffect(() => {
    mountedRef.current = true;
    const abortActiveGame = () => {
      cancelRef.current = true;
      autoStopRef.current = true;
      stopCasinoSounds();
    };
    const onPageHide = () => abortActiveGame();
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onPageHide);
    return () => {
      abortActiveGame();
      mountedRef.current = false;
      useAuthStore.getState().clearSlotRoundSync();
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onPageHide);
    };
  }, []);

  if (!user) return null;

  return (
    <AppShell title="Sweet Bonanza">
      {/* Win celebration overlay */}
      <WinCelebration
        tier={winTier}
        amount={winAmount}
        onDone={() => setWinTier(null)}
        theme="pink"
      />

      <div className="max-w-2xl mx-auto space-y-3 pb-6 sm:pb-4">

        {/* Header */}
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate("/home")} className="text-gray-400 hover:text-white text-sm transition-colors">← Geri</button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-pink-300">🍬 Sweet Bonanza</h1>
            <p className="text-xs text-gray-500">Cluster ödülleri · Tumble · Free Spin</p>
          </div>
          <button
            type="button"
            onClick={() => { setMuted(toggleMute()); }}
            className="text-gray-400 hover:text-white text-lg transition-colors px-1"
            title={muted ? "Sesi Aç" : "Sesi Kapat"}
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <div className="text-right">
            <div className="text-xs text-gray-500">Bakiye</div>
            <div className="font-bold text-[#C9A84C] text-sm">🪙 {coins.toLocaleString("tr-TR")}</div>
          </div>
        </div>

        {/* Free Spin Banner */}
        <AnimatePresence>
          {phase === "freespin_banner" && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.2, opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 pointer-events-none"
            >
              <motion.div
                className="bg-gradient-to-br from-pink-700 via-fuchsia-700 to-purple-800 rounded-3xl px-16 py-12 text-center shadow-2xl border-2 border-pink-400/50"
                animate={{ boxShadow: ['0 0 30px #e879f9', '0 0 60px #e879f9', '0 0 30px #e879f9'] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                <motion.div
                  className="text-6xl mb-3"
                  animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                >
                  🎉
                </motion.div>
                <div className="text-5xl font-black text-white tracking-wide" style={{ textShadow: '0 0 20px #e879f9' }}>
                  FREE SPIN!
                </div>
                <motion.div
                  className="text-2xl text-pink-200 font-bold mt-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  {freeSpinsTotal} tur kazandın! ✨
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Free spin counter */}
        <AnimatePresence>
          {(phase === "freespinning" || phase === "freespin_banner") && (
            <motion.div
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-pink-900/60 to-purple-900/60 border border-pink-500/40 px-4 py-2"
            >
              <motion.span className="text-lg" animate={{ rotate: [0, 20, -20, 0] }} transition={{ duration: 1, repeat: Infinity }}>🎰</motion.span>
              <span className="text-sm font-bold text-pink-300">FREE SPIN</span>
              <span className="ml-auto font-mono text-sm text-pink-200">{freeSpinIdx}/{freeSpinsTotal}</span>
              {freeSpinAccMult > 0 && (
                <motion.span
                  className="text-sm font-black text-violet-200 bg-violet-900/60 rounded-lg px-2 py-0.5 border border-violet-500/40"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                >
                  ×{freeSpinAccMult}
                </motion.span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Board ─── */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#1a0a2e] to-[#0d0718] border border-pink-900/30 p-2">
          {phase === "spinning" && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm rounded-2xl pointer-events-none">
              <motion.div
                animate={{ rotate: 360, scale: [1, 1.2, 1] }}
                transition={{ duration: 0.65, repeat: Infinity, ease: "linear" }}
                className="text-5xl"
              >
                🍬
              </motion.div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: `repeat(${SWEET_COLUMNS}, 1fr)`, gap: "5px" }}>
            {Array.from({ length: SWEET_ROWS }, (_, row) =>
              Array.from({ length: SWEET_COLUMNS }, (_, col) => {
                const cell = displayBoard[col]?.[row];
                const isHighlighted = highlighted.has(`${col}-${row}`);
                return (
                  <div
                    key={`${col}-${row}`}
                    style={{ aspectRatio: "1 / 1" }}
                    className={`rounded-xl overflow-hidden transition-all duration-150 ${isHighlighted ? "ring-2 ring-yellow-300/70" : ""}`}
                  >
                    {cell && (
                      <SlotCell cell={cell} col={col} row={row} highlighted={isHighlighted} dropping={dropping} />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Win display */}
        <AnimatePresence mode="wait">
          {lastCascadeWin > 0 && phase !== "idle" && phase !== "result" && (
            <motion.div key={lastCascadeWin} initial={{ opacity: 0, y: 6, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
              className="text-center py-1"
            >
              <span className="text-2xl font-black text-yellow-300" style={{ textShadow: '0 0 10px #fbbf24' }}>
                +{lastCascadeWin.toLocaleString("tr-TR")} 🪙
              </span>
            </motion.div>
          )}
          {phase === "result" && sessionWin > 0 && (
            <motion.div key="total" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-1 pb-2">
              <div className="text-xs text-gray-400 mb-0.5">Toplam Kazanç</div>
              <span className="text-2xl sm:text-3xl font-black text-[#C9A84C]">{sessionWin.toLocaleString("tr-TR")} 🪙</span>
            </motion.div>
          )}
          {phase === "result" && sessionWin === 0 && (
            <motion.div key="nope" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-1 text-gray-500 text-sm">
              Kazanç yok — tekrar dene!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        {errorMsg && (
          <div className="rounded-xl bg-red-900/40 border border-red-700/40 px-4 py-2 text-sm text-red-300 text-center">
            {errorMsg}
          </div>
        )}

        {/* ─── Bet panel ─── */}
        <div className="rounded-2xl bg-[#111827] border border-white/5 p-4 space-y-3">
          <div>
            <div className="text-xs text-gray-500 mb-2">Bahis Miktarı</div>
            <div className="flex flex-wrap gap-1.5">
              {BET_CHIPS.map((chip) => (
                <button key={chip} type="button" disabled={isBusy || autoRunning} onClick={() => setBet(chip)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-bold transition-all ${
                    bet === chip ? "bg-pink-600 text-white ring-1 ring-pink-400 scale-105" : "bg-white/5 text-gray-300 hover:bg-white/10 disabled:opacity-40"
                  }`}
                >
                  {chip >= 1000 ? `${chip / 1000}K` : chip}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Ante */}
            <button type="button" disabled={isBusy || autoRunning} onClick={() => setAnteBet((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold border transition-all ${
                anteBet ? "bg-violet-700/60 border-violet-500/60 text-violet-200" : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
              } disabled:opacity-40`}
              title="Scatter / free spin şansını artırır; tur maliyeti +%25"
            >
              <span>{anteBet ? "✅" : "⬜"}</span>
              <span>Ante +25%</span>
            </button>

            <div className="flex-1 text-center min-w-0">
              <div className="text-xs text-gray-500">Tur ücreti</div>
              <div className="text-sm font-bold text-[#C9A84C]">🪙 {effectiveBet.toLocaleString("tr-TR")}</div>
              {anteBet && <div className="text-[10px] text-violet-400/90 truncate">Taban {bet.toLocaleString("tr-TR")} · bonus şansı ↑</div>}
            </div>

            {/* Auto */}
            <div className="relative">
              {autoRunning ? (
                <button
                  type="button"
                  onClick={stopAutoplay}
                  className="rounded-xl px-3 py-2 bg-red-700/70 hover:bg-red-600/80 border border-red-500/50 text-white text-xs font-bold transition-all"
                >
                  STOP<br/><span className="text-[10px] opacity-80">{autoRemaining} kaldı</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setShowAutoMenu((v) => !v)}
                  className="rounded-xl px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-xs font-bold transition-all disabled:opacity-40"
                >
                  AUTO
                </button>
              )}
              <AnimatePresence>
                {showAutoMenu && !autoRunning && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.92 }}
                    className="absolute bottom-full right-0 mb-2 bg-[#1a2035] border border-white/10 rounded-xl p-3 shadow-xl z-20 min-w-[150px]"
                  >
                    <div className="text-xs text-gray-400 mb-2 font-semibold">Tur Sayısı</div>
                    <div className="flex flex-wrap gap-1.5">
                      {AUTO_ROUNDS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => { setAutoRounds(r); void startAutoplay(r); }}
                          className="rounded-lg px-2.5 py-1 text-xs font-bold bg-pink-700/60 hover:bg-pink-600/70 text-white border border-pink-500/40 transition-all"
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Spin */}
            <button
              type="button"
              disabled={!canSpin || autoRunning}
              onClick={() => void handleSpin()}
              className={`flex-1 rounded-2xl py-3 font-black text-lg transition-all active:scale-95 ${
                canSpin && !autoRunning
                  ? "bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-lg shadow-pink-900/40"
                  : "bg-gray-700 text-gray-500 cursor-not-allowed"
              }`}
            >
              {phase === "spinning" ? "⏳" : isBusy ? "▶" : "SPIN 🎰"}
            </button>
          </div>

          {/* Autoplay running indicator */}
          {autoRunning && (
            <div className="flex items-center gap-2 rounded-lg bg-pink-900/30 border border-pink-700/30 px-3 py-1.5">
              <motion.div className="w-2 h-2 rounded-full bg-pink-400" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.8, repeat: Infinity }} />
              <span className="text-xs text-pink-300 font-semibold">Otomatik Oyun: {autoRemaining} tur kaldı</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="rounded-2xl bg-[#111827] border border-white/5 p-4">
          <div className="text-sm font-semibold text-gray-300 mb-2">Nasıl Oynanır?</div>
          <ul className="space-y-1 text-xs text-gray-500">
            <li>🍬 Aynı sembollerin <strong className="text-gray-300">7+</strong> kümesi kazandırır</li>
            <li>🔄 Kazananlar patlar, yenileri düşer — zincir cascade!</li>
            <li>💰 <strong className="text-gray-300">4+ Scatter</strong> = <strong className="text-gray-300">10 Free Spin</strong></li>
            <li>🎲 <strong className="text-gray-300">Ante +25%</strong>: tur başına daha fazla coin; scatter (free spin) şansı artar</li>
            <li>✨ Free Spin'de çarpan sembolleri birikir ve toplam kazanca uygulanır</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
