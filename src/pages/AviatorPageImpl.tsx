import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AppShell from "../components/layout/AppShell";
import { useAuthStore } from "../stores/authStore";
import { useCosmeticsStore } from "../stores/cosmeticsStore";
import WinEffectOverlay from "../components/cosmetics/WinEffectOverlay";
import AviatorLiveChat from "../components/games/aviator/AviatorLiveChat";

/* ─── Types ─────────────────────────────────────────────── */
type SlotState = { amount: number; autoEnabled: boolean; autoCashOutAt: string };
type CashFlash = { id: number; slot: number; payout: number; multiplier: number };

/* ─── Constants ─────────────────────────────────────────── */
const CHIPS = [25, 50, 100, 250, 500, 1000];

function multAt(ms: number) {
  return parseFloat(Math.pow(Math.E, 0.00006 * ms).toFixed(2));
}

function pillColor(cp: number) {
  if (cp >= 50) return "bg-yellow-500 text-black animate-pulse";
  if (cp >= 10) return "bg-purple-500 text-white";
  if (cp >= 2) return "bg-blue-500 text-white";
  return "bg-red-500 text-white";
}

/* ─── Canvas renderer ────────────────────────────────────── */

function drawPlane(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, planeColor = "#FF1744") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = planeColor;

  // Fuselage
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-18, 6);
  ctx.closePath();
  ctx.fill();

  // Wing (swept)
  ctx.beginPath();
  ctx.moveTo(4, -1);
  ctx.lineTo(-8, -20);
  ctx.lineTo(-18, -3);
  ctx.closePath();
  ctx.fill();

  // Tail fin
  ctx.beginPath();
  ctx.moveTo(-12, -1);
  ctx.lineTo(-20, -13);
  ctx.lineTo(-18, -1);
  ctx.closePath();
  ctx.fill();

  // Cockpit
  ctx.fillStyle = "rgba(255,200,200,0.6)";
  ctx.beginPath();
  ctx.ellipse(10, -2, 5, 3, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

type AviatorTheme = {
  bgColor: string;
  sunburstRgb: string;
  strokeColor: string;
  fillRgb: string;
};

const DEFAULT_AVIATOR_THEME: AviatorTheme = {
  bgColor: "#0A0A0A",
  sunburstRgb: "35,35,35",
  strokeColor: "#FF2050",
  fillRgb: "180,10,40",
};

function renderCanvas(
  canvas: HTMLCanvasElement,
  status: string,
  live: number,
  crashPoint: number | undefined,
  crashFlash: number,   // 0–1, fades after crash
  crashShake: number,   // pixels offset when crashing
  planeColor = "#FF1744",
  theme: AviatorTheme = DEFAULT_AVIATOR_THEME,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const W = rect.width;
  const H = rect.height;

  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const isCrashed = status === "crashed";
  const isActive = status === "flying" || isCrashed;

  const lm = 40;
  const bm = 36;
  const tm = 16;
  const rm = 28;

  const ox = lm;         // curve origin x
  const oy = H - bm;    // curve origin y

  /* ── 1. Background ─────────────────────────────────── */
  ctx.fillStyle = theme.bgColor;
  ctx.fillRect(0, 0, W, H);

  /* ── 2. Radial sunburst stripes from origin ─────────── */
  const numRays = 32;
  const rayRadius = Math.hypot(W, H) * 1.5;
  for (let i = 0; i < numRays; i++) {
    // Fan from pointing-right (0) to pointing-up (-π/2) in screen coords
    const a1 = -Math.PI / 2 + (i / numRays) * (Math.PI / 2);
    const a2 = -Math.PI / 2 + ((i + 0.5) / numRays) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(a1) * rayRadius, oy + Math.sin(a1) * rayRadius);
    ctx.lineTo(ox + Math.cos(a2) * rayRadius, oy + Math.sin(a2) * rayRadius);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? `rgba(${theme.sunburstRgb},0.45)` : "rgba(0,0,0,0)";
    ctx.fill();
  }

  /* ── 3. X-axis line ─────────────────────────────────── */
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(W - rm, oy);
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();

  /* Tick marks on x-axis */
  for (let t = 0; t < 6; t++) {
    const tx = ox + (t / 5) * (W - rm - ox);
    ctx.beginPath();
    ctx.moveTo(tx, oy);
    ctx.lineTo(tx, oy + 5);
    ctx.stroke();
  }

  if (!isActive) return;

  /* ── 4. Curve points ─────────────────────────────────── */
  const m = Math.max(1.001, live);
  const STEPS = 120;
  const endX = W - rm;
  const endY = tm;
  const visibleTarget = Math.max(8, Math.min(30, crashPoint ?? m, m));
  const progress = Math.max(
    0,
    Math.min(1, Math.log(m) / Math.log(visibleTarget)),
  );

  const pts: [number, number][] = [];
  for (let i = 0; i <= STEPS; i++) {
    const f = i / STEPS;
    const xProgress = progress * f;
    const yProgress = Math.pow(xProgress, 1.65);
    pts.push([
      ox + xProgress * (endX - ox),
      oy - yProgress * (oy - endY),
    ]);
  }

  const [planeX, planeY] = pts[STEPS];

  /* ── 5. Filled area under curve ─────────────────────── */
  let fillAlpha = isCrashed ? Math.max(0.3, 0.4 - crashFlash * 0.1) : 0.35;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.lineTo(planeX, oy);
  ctx.closePath();

  if (crashFlash > 0.5) {
    // Orange-white flash on crash
    ctx.fillStyle = `rgba(255,${Math.floor(180 * (1 - crashFlash))},0,${fillAlpha + crashFlash * 0.25})`;
  } else {
    ctx.fillStyle = `rgba(${theme.fillRgb},${fillAlpha})`;
  }
  ctx.fill();

  /* ── 6. Curve stroke line ────────────────────────────── */
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= STEPS; i++) ctx.lineTo(pts[i][0], pts[i][1]);

  const strokeColor = crashFlash > 0 ? `rgba(255,${Math.floor(100 * (1 - crashFlash))},0,1)` : theme.strokeColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = strokeColor;
  ctx.shadowBlur = 6;
  ctx.stroke();
  ctx.shadowBlur = 0;

  /* ── 7. Plane or explosion ───────────────────────────── */
  const shakeX = crashShake > 0 ? (Math.random() - 0.5) * crashShake * 6 : 0;
  const shakeY = crashShake > 0 ? (Math.random() - 0.5) * crashShake * 6 : 0;

  if (isCrashed && crashFlash > 0) {
    // Explosion burst
    const ex = planeX + shakeX;
    const ey = planeY + shakeY;

    // Inner glow
    const grad = ctx.createRadialGradient(ex, ey, 0, ex, ey, 30 + 20 * crashFlash);
    grad.addColorStop(0, `rgba(255,255,180,${crashFlash})`);
    grad.addColorStop(0.4, `rgba(255,120,0,${crashFlash * 0.8})`);
    grad.addColorStop(1, "rgba(255,30,0,0)");
    ctx.beginPath();
    ctx.arc(ex, ey, 50 + 20 * crashFlash, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Debris particles
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const dist = (12 + (i % 4) * 9) * Math.max(0.3, crashFlash);
      ctx.beginPath();
      ctx.arc(ex + Math.cos(ang) * dist, ey + Math.sin(ang) * dist, 3 + i % 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? "#FF1744" : "#FF6D00";
      ctx.fill();
    }

    // Full-screen red overlay
    ctx.fillStyle = `rgba(220,10,10,${crashFlash * 0.38})`;
    ctx.fillRect(0, 0, W, H);
  } else if (!isCrashed) {
    // Compute angle from last two curve points
    const [px0, py0] = pts[STEPS - 2];
    const [px1, py1] = pts[STEPS];
    const angle = Math.atan2(py1 - py0, px1 - px0);
    drawPlane(ctx, planeX + shakeX, planeY + shakeY, angle, planeColor);
  }
}

/* ─── Bet Slot ───────────────────────────────────────────── */
function BetSlot({
  slot, state, setState, bet, roundStatus, live, waitLeftMs, onPlace, onCash, onCancel,
}: {
  slot: 1 | 2;
  state: SlotState;
  setState: (v: SlotState) => void;
  bet: any;
  roundStatus: string | undefined;
  live: number;
  waitLeftMs: number;
  onPlace: () => void;
  onCash: () => void;
  onCancel: () => void;
}) {
  const canBet = roundStatus === "waiting" && !bet;
  const canCash = roundStatus === "flying" && bet?.status === "active";
  const canCancelBet =
    roundStatus === "waiting" && bet?.status === "active" && waitLeftMs > 1000;
  const pulse = canCash && live > 3;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111827] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Slot {slot}</span>
        {bet && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-mono font-bold ${
            bet.status === "won" ? "bg-green-500/20 text-green-300" :
            bet.status === "lost" ? "bg-red-500/20 text-red-300" :
            "bg-blue-500/20 text-blue-300"
          }`}>
            {bet.status === "won" ? `✓ +${bet.payout}` :
             bet.status === "lost" ? `✗ −${bet.amount}` :
             `${bet.amount} coin`}
          </span>
        )}
      </div>

      {!bet ? (
        <>
          <div className="relative">
            <input
              className="w-full rounded-xl border border-white/10 bg-[#1C2538] px-3 py-2.5 text-center font-mono text-lg focus:border-[#C9A84C]/50 focus:outline-none"
              type="number" min={10} max={5000}
              value={state.amount}
              onChange={(e) => setState({ ...state, amount: Math.max(10, Math.min(5000, Number(e.target.value) || 10)) })}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">coin</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {CHIPS.map((c) => (
              <button key={c}
                className={`rounded-lg py-1.5 text-xs font-bold transition-colors ${state.amount === c ? "bg-[#C9A84C] text-[#0A0E17]" : "bg-white/5 text-gray-300 hover:bg-white/10"}`}
                onClick={() => setState({ ...state, amount: c })}
              >{c}</button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1C2538] px-3 py-2">
            <span className="text-xs text-gray-400">Otomatik çekim</span>
            <div className="flex items-center gap-2">
              {state.autoEnabled && (
                <input
                  className="w-16 rounded bg-white/10 px-2 py-1 text-center text-xs font-mono"
                  type="number" min={1.1} max={1000} step={0.1}
                  value={state.autoCashOutAt}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setState({ ...state, autoCashOutAt: e.target.value })}
                />
              )}
              <div
                className={`relative h-5 w-9 rounded-full transition-colors ${state.autoEnabled ? "bg-[#C9A84C]" : "bg-white/20"}`}
                onClick={() => setState({ ...state, autoEnabled: !state.autoEnabled })}
              >
                <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${state.autoEnabled ? "translate-x-4" : "translate-x-0.5"}`} />
              </div>
            </div>
          </label>

          <button
            disabled={!canBet}
            onClick={onPlace}
            className="w-full rounded-xl bg-[#C9A84C] py-3 font-bold text-[#0A0E17] transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {roundStatus === "waiting" ? "BAHİS KOY" :
             roundStatus === "starting" ? "Başlıyor…" : "Bahis Kapalı"}
          </button>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-white/10 bg-[#1C2538] p-3 text-center">
            <div className="mb-0.5 text-xs text-gray-400">Bahis</div>
            <div className="font-mono text-lg font-bold">{bet.amount.toLocaleString("tr-TR")} coin</div>
            {bet.autoCashOutAt && <div className="text-xs text-gray-500">Oto: {bet.autoCashOutAt}x</div>}
          </div>

          {bet.status === "active" && roundStatus === "flying" && (
            <div className="rounded-xl border border-white/10 bg-[#1C2538] p-2 text-center">
              <div className="text-xs text-gray-400">Anlık</div>
              <div className="font-mono font-bold text-green-400">~{Math.floor(bet.amount * live).toLocaleString("tr-TR")}</div>
            </div>
          )}

          {canCancelBet && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/20"
            >
              Bahsi geri çek
            </button>
          )}

          <motion.button
            animate={pulse ? { scale: [1, 1.04, 1] } : {}}
            transition={pulse ? { repeat: Infinity, duration: 0.5 } : {}}
            disabled={!canCash}
            onClick={onCash}
            className={`w-full rounded-xl py-3 font-bold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
              canCash ? "bg-green-500 text-white shadow-lg shadow-green-500/25" : "bg-white/10 text-gray-400"
            }`}
          >
            {canCash ? `ÇEK (${live.toFixed(2)}x)` :
             bet.status === "won" ? `✓ ${bet.cashedOutAt?.toFixed(2)}x  +${bet.payout.toLocaleString("tr-TR")}` :
             bet.status === "lost" ? "❌ Uçtu Gitti" : "Bekleniyor…"}
          </motion.button>
        </div>
      )}
    </div>
  );
}

// ─── Mock round state for demo ────────────────────────────────────────────────
type MockRoundStatus = "waiting" | "starting" | "flying" | "crashed";
interface MockRound {
  _id: string;
  status: MockRoundStatus;
  startedAt: number | null;
  createdAt: number;
  crashPoint: number;
  serverSeedHash: string;
}

function genCrashPoint(): number {
  const r = Math.random();
  if (r < 0.50) return 1 + Math.random() * 0.5;
  if (r < 0.75) return 1.5 + Math.random() * 1;
  if (r < 0.90) return 2.5 + Math.random() * 2.5;
  if (r < 0.97) return 5 + Math.random() * 10;
  return 15 + Math.random() * 85;
}

/* ─── Main Page ──────────────────────────────────────────── */
export default function AviatorPageImpl() {
  const { user, updateCoins } = useAuthStore();
  const { equipped } = useCosmeticsStore();
  const [showWinEffect, setShowWinEffect] = useState(false);

  // Mock round state
  const [round, setRound] = useState<MockRound>({
    _id: 'round-1', status: 'waiting', startedAt: null,
    createdAt: Date.now(), crashPoint: genCrashPoint(), serverSeedHash: Math.random().toString(36).slice(2),
  });
  const [myBets, setMyBets] = useState<Map<1|2, {amount: number; cashedOut: boolean; multiplier?: number}>>(new Map());
  const [recentRounds, setRecentRounds] = useState<Array<{_id: string; crashPoint: number; createdAt: number}>>([]);
  const recent = recentRounds;
  const bets: any[] = [...myBets.entries()].map(([slot, b]) => ({ betSlot: slot, ...b, status: b.cashedOut ? 'cashedout' : 'active' }));

  const [s1, setS1] = useState<SlotState>({ amount: 100, autoEnabled: false, autoCashOutAt: "2" });
  const [s2, setS2] = useState<SlotState>({ amount: 100, autoEnabled: false, autoCashOutAt: "2" });
  const [now, setNow]               = useState(Date.now());
  const [error, setError]           = useState("");
  const [showStats, setShowStats]   = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [copied, setCopied]         = useState(false);

  // Crash animation state
  const [crashFlash, setCrashFlash]   = useState(0);  // 0→1 on crash, then fades
  const [crashShake, setCrashShake]   = useState(0);
  const [cashFlashes, setCashFlashes] = useState<CashFlash[]>([]);
  const [flashCounter, setFlashCounter] = useState(0);

  // Snapshot of recent rounds frozen at crash start so the live query update
  // (which arrives as the server confirms the crash) doesn't pop a new pill
  // in while the crash animation is still playing (~600 ms).
  const [recentSnapshot, setRecentSnapshot] = useState<any[] | null>(null);

  const canvasRef             = useRef<HTMLCanvasElement>(null);
  const rafRef                = useRef<number>(0);
  const prevVisuallyCrashedRef = useRef(false);
  const prevBetsRef           = useRef<any[]>([]);
  const drawStateRef          = useRef({
    roundStatus: undefined as string | undefined,
    live: 1,
    crashPoint: undefined as number | undefined,
    crashFlash: 0,
    crashShake: 0,
    planeColor: "#FF1744",
    aviatorTheme: DEFAULT_AVIATOR_THEME as AviatorTheme,
    visuallyCrashed: false,
  });

  // Mock round lifecycle
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (round.status === 'waiting') {
      timer = setTimeout(() => {
        setRound(r => ({ ...r, status: 'starting', createdAt: r.createdAt }));
      }, 5000);
    } else if (round.status === 'starting') {
      timer = setTimeout(() => {
        setRound(r => ({ ...r, status: 'flying', startedAt: Date.now() }));
      }, 3000);
    } else if (round.status === 'flying' && round.startedAt) {
      const crashAt = round.startedAt + Math.log(round.crashPoint) * 1000 / Math.log(1.2) * 100;
      const delay = Math.max(500, crashAt - Date.now());
      timer = setTimeout(() => {
        setRound(r => {
          // Auto cashout check for active bets
          setMyBets(prev => {
            const next = new Map(prev);
            for (const [slot, bet] of next.entries()) {
              if (!bet.cashedOut) {
                // Lost — bet already deducted
                next.delete(slot);
              }
            }
            return next;
          });
          const crashed: MockRound = { ...r, status: 'crashed' };
          setRecentRounds(prev => [{ _id: r._id, crashPoint: r.crashPoint, createdAt: r.createdAt }, ...prev.slice(0, 11)]);
          setTimeout(() => {
            setMyBets(new Map());
            setRound({ _id: 'round-' + Date.now(), status: 'waiting', startedAt: null, createdAt: Date.now(), crashPoint: genCrashPoint(), serverSeedHash: Math.random().toString(36).slice(2) });
          }, 3000);
          return crashed;
        });
      }, delay);
    }
    return () => clearTimeout(timer);
  }, [round.status, round.startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const live = useMemo(() => {
    if (!round) return 1;
    if (round.status === "crashed") return round.crashPoint ?? 1;
    if (round.status === "flying" && round.startedAt) {
      return multAt(Math.max(0, now - round.startedAt));
    }
    return 1;
  }, [round, now]);

  const visuallyCrashed = round?.status === "crashed";

  // Start game loop on mount

  // 100ms live multiplier tick
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  // Detect crash → trigger animation (visuallyCrashed fires immediately, even before server confirms)
  useEffect(() => {
    if (visuallyCrashed && !prevVisuallyCrashedRef.current) {
      // Freeze recent-rounds pills so the server-confirmed entry doesn't
      // appear during the crash animation (~600 ms).
      setRecentSnapshot(recent ?? []);

      setCrashFlash(1);
      setCrashShake(1);

      let step = 0;
      const id = setInterval(() => {
        step++;
        const frac = step / 8;
        setCrashFlash(Math.max(0, 1 - frac));
        if (step >= 3) setCrashShake(0);
        if (step >= 8) {
          clearInterval(id);
          // Release the snapshot after the animation fully settles.
          setRecentSnapshot(null);
        }
      }, 75);

      prevVisuallyCrashedRef.current = true;
      return () => clearInterval(id);
    }
    if (!visuallyCrashed) {
      prevVisuallyCrashedRef.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visuallyCrashed]);

  // Detect new cash-outs → floating coin animation
  useEffect(() => {
    const cur = bets ?? [];
    for (const b of cur) {
      const was = prevBetsRef.current.find((p: any) => p._id === b._id && p.status === "active");
      if (was && b.status === "won" && b.cashedOutAt != null) {
        const f: CashFlash = { id: flashCounter, slot: b.betSlot, payout: b.payout, multiplier: b.cashedOutAt };
        setFlashCounter(n => n + 1);
        setCashFlashes(arr => [...arr, f]);
        setTimeout(() => setCashFlashes(arr => arr.filter(x => x.id !== f.id)), 2500);
        setShowWinEffect(true);
        setTimeout(() => setShowWinEffect(false), 3000);
      }
    }
    prevBetsRef.current = cur;
  }, [bets, flashCounter]);

  const liveColorClass = live >= 10 ? "#EF4444" : live >= 5 ? "#C9A84C" : live >= 2 ? "#22C55E" : "#A5C8FF";

  // Keep drawStateRef in sync — updated every render, read inside the stable RAF callback
  drawStateRef.current.roundStatus = round?.status;
  drawStateRef.current.live = live;
  drawStateRef.current.crashPoint = round?.crashPoint;
  drawStateRef.current.crashFlash = crashFlash;
  drawStateRef.current.crashShake = crashShake;
  drawStateRef.current.visuallyCrashed = visuallyCrashed;
  drawStateRef.current.planeColor = (equipped as any)?.plane?.previewData?.planeColor ?? "#FF1744";
  const equippedThemeData = (equipped as any)?.aviator_theme?.previewData;
  drawStateRef.current.aviatorTheme = equippedThemeData
    ? {
        bgColor: equippedThemeData.bgColor ?? DEFAULT_AVIATOR_THEME.bgColor,
        sunburstRgb: equippedThemeData.sunburstRgb ?? DEFAULT_AVIATOR_THEME.sunburstRgb,
        strokeColor: equippedThemeData.strokeColor ?? DEFAULT_AVIATOR_THEME.strokeColor,
        fillRgb: equippedThemeData.fillRgb ?? DEFAULT_AVIATOR_THEME.fillRgb,
      }
    : DEFAULT_AVIATOR_THEME;

  // Stable RAF callback — never recreated, reads latest values via ref
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const s = drawStateRef.current;
    if (canvas && s.roundStatus) {
      renderCanvas(
        canvas,
        s.visuallyCrashed ? "crashed" : s.roundStatus,
        s.live,
        s.crashPoint,
        s.crashFlash,
        s.crashShake,
        s.planeColor,
        s.aviatorTheme,
      );
    }
    rafRef.current = requestAnimationFrame(draw);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  if (!user) return null;

  const bySlot = new Map(bets.map((b: any) => [b.betSlot, b]));
  const waitLeft  = round?.status === "waiting"  ? Math.max(0, 5000  - (now - round.createdAt)) : 0;
  const startLeft = round?.status === "starting" ? Math.max(0, 3000  - (now - (round.createdAt + 5000))) : 0;

  const doPlace = async (slot: 1 | 2, st: SlotState) => {
    if (!user || round.status === 'flying' || round.status === 'crashed') { setError("Bahis süresi geçti"); return; }
    if ((user.coins) < st.amount) { setError("Yetersiz bakiye"); return; }
    updateCoins(-st.amount);
    setMyBets(prev => new Map(prev).set(slot, { amount: st.amount, cashedOut: false }));
    setError("");
  };

  const doCash = async (slot: 1 | 2) => {
    if (!user || round.status !== 'flying') { setError("Çekim yapılamaz"); return; }
    const bet = myBets.get(slot);
    if (!bet || bet.cashedOut) return;
    const payout = Math.floor(bet.amount * live);
    updateCoins(payout);
    setMyBets(prev => { const n = new Map(prev); n.set(slot, { ...bet, cashedOut: true, multiplier: live }); return n; });
    setError("");
  };

  const doCancel = async (slot: 1 | 2) => {
    if (round.status === 'flying') return;
    const bet = myBets.get(slot);
    if (bet) { updateCoins(bet.amount); }
    setMyBets(prev => { const n = new Map(prev); n.delete(slot); return n; });
    setError("");
  };

  const copyHash = () => {
    if (!round?.serverSeedHash) return;
    void navigator.clipboard.writeText(round.serverSeedHash).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <AppShell title="Aviator">
      {/* Previous rounds pills */}
      <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1">
        <span className="shrink-0 text-xs text-gray-500">Geçmiş:</span>
        {(recentSnapshot ?? recent).map((r: any) => (
          <button
            key={r._id}
            title={`${r.participantCount} oyuncu • ${new Date(r.createdAt).toLocaleTimeString("tr-TR")}`}
            className={`shrink-0 cursor-default rounded-full px-3 py-1 text-xs font-bold ${pillColor(r.crashPoint)}`}
          >
            {r.crashPoint.toFixed(2)}x
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
        {/* LEFT: canvas + bets */}
        <div className="space-y-4">
          {/* Game canvas */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
            <WinEffectOverlay effect={equipped.effect} active={showWinEffect} />
            <canvas
              ref={canvasRef}
              className="w-full"
              style={{ height: "clamp(240px,34vw,400px)", display: "block" }}
            />

            {/* Multiplier / countdown overlay */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <AnimatePresence mode="wait">
                {round?.status === "waiting" && (
                  <motion.div key="w" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="text-center">
                    <div className="font-mono text-5xl font-bold text-white">{(waitLeft / 1000).toFixed(1)}s</div>
                    <div className="mt-1 text-sm text-gray-400">Bahis yap, uçak kalkıyor…</div>
                  </motion.div>
                )}

                {round?.status === "starting" && (
                  <motion.div key="s"
                    initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    className="text-center">
                    <div className="text-7xl font-bold text-[#C9A84C]">{Math.max(1, Math.ceil(startLeft / 1000))}</div>
                    <div className="mt-1 text-sm text-gray-400">Bahisler kapandı</div>
                  </motion.div>
                )}

                {(round?.status === "flying" || visuallyCrashed) && (
                  <motion.div key="f">
                    <div
                      className="text-center leading-none font-bold"
                      style={{
                        fontFamily: "Cinzel, serif",
                        fontSize: "clamp(3rem,9vw,6rem)",
                        color: visuallyCrashed ? "#EF4444" : liveColorClass,
                        textShadow: `0 0 40px ${visuallyCrashed ? "#EF444488" : liveColorClass + "66"}`,
                      }}
                    >
                      {live.toFixed(2)}x
                    </div>
                    {visuallyCrashed && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        className="mt-2 text-center text-base font-bold uppercase tracking-widest text-red-400"
                      >
                        Uçtu Gitti!
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {!round && (
                  <div className="text-sm text-gray-600">Yükleniyor…</div>
                )}
              </AnimatePresence>
            </div>

            {/* Floating cash-out animations */}
            <AnimatePresence>
              {cashFlashes.map(f => (
                <motion.div key={f.id}
                  initial={{ opacity: 1, y: 0, x: f.slot === 1 ? "15%" : "55%" }}
                  animate={{ opacity: 0, y: -90 }} exit={{ opacity: 0 }}
                  transition={{ duration: 2.2, ease: "easeOut" }}
                  className="pointer-events-none absolute bottom-10 flex items-center gap-1 rounded-full bg-green-500/90 px-3 py-1.5 text-sm font-bold text-white shadow-xl"
                >
                  🪙 +{f.payout.toLocaleString("tr-TR")}  {f.multiplier.toFixed(2)}x
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
              >{error}</motion.div>
            )}
          </AnimatePresence>

          {/* Live balance bar */}
          <div className="flex items-center justify-between rounded-2xl border border-[#C9A84C]/20 bg-[#C9A84C]/5 px-4 py-2.5">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Bakiye</span>
            <div className="flex items-center gap-2">
              <span className="text-lg">🪙</span>
              <span className="font-mono text-lg font-bold text-[#C9A84C]">
                {(user.coins ?? 0).toLocaleString("tr-TR")}
              </span>
            </div>
          </div>

          {/* Bet slots */}
          <div className="grid grid-cols-2 gap-3">
            <BetSlot slot={1} state={s1} setState={setS1} bet={bySlot.get(1)}
              roundStatus={round?.status} live={live} waitLeftMs={waitLeft}
              onPlace={() => void doPlace(1, s1)} onCash={() => void doCash(1)}
              onCancel={() => void doCancel(1)} />
            <BetSlot slot={2} state={s2} setState={setS2} bet={bySlot.get(2)}
              roundStatus={round?.status} live={live} waitLeftMs={waitLeft}
              onPlace={() => void doPlace(2, s2)} onCash={() => void doCash(2)}
              onCancel={() => void doCancel(2)} />
          </div>

          {/* Provably fair strip */}
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-4 text-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Adil Doğrulama</span>
              <button onClick={() => setShowVerify(true)} className="text-xs text-[#C9A84C] hover:underline">Nasıl çalışır? ↗</button>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-xs text-gray-500">Seed hash:</span>
                <span className="flex-1 truncate font-mono text-xs text-gray-300">{round?.serverSeedHash ?? "—"}</span>
                <button onClick={copyHash} className="shrink-0 rounded bg-white/5 px-2 py-0.5 text-xs hover:bg-white/10">
                  {copied ? "✓" : "Kopyala"}
                </button>
              </div>
              {(round?.status === "crashed") && (
                <div className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-xs text-gray-500">Server seed:</span>
                  <span className="flex-1 truncate font-mono text-xs text-green-400">{round.serverSeedHash}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: feed + stats */}
        <div className="space-y-4">
          {/* Live feed */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-sm font-semibold text-gray-300">👥 Bu Tur</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-gray-400">{bets.length} bahis</span>
            </div>
            <div className="max-h-[320px] divide-y divide-white/5 overflow-y-auto">
              {bets.length === 0
                ? <div className="px-4 py-8 text-center text-sm text-gray-600">Henüz bahis yok</div>
                : bets.map((b: any) => (
                    <div key={b.betSlot} className="flex items-center gap-2 px-4 py-2.5 text-sm border-l-2 border-[#C9A84C] bg-[#C9A84C]/5">
                      <span className="shrink-0 text-base">{user.avatar}</span>
                      <span className="min-w-0 flex-1 truncate font-medium text-white">{user.username}</span>
                      <span className="shrink-0 font-mono text-xs text-gray-400">{b.amount}</span>
                      <span className={`shrink-0 text-xs font-bold ${b.cashedOut ? "text-green-400" : "text-blue-300"}`}>
                        {b.cashedOut ? `✅ ${b.multiplier?.toFixed(2)}x` : "✈️"}
                      </span>
                    </div>
                  ))
              }
            </div>
          </div>

          <AviatorLiveChat />

          {/* Stats panel */}
          <div className="rounded-2xl border border-white/10 bg-[#111827]">
            <button className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-gray-300"
              onClick={() => setShowStats(v => !v)}>
              <span>📊 İstatistiklerim</span>
              <span className="text-xs text-gray-500">{showStats ? "▲" : "▼"}</span>
            </button>
            <AnimatePresence>
              {showStats && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                    {[
                      ["Toplam Tur",     user.totalGamesPlayed],
                      ["En İyi Çekim",   "3.45x"],
                      ["Ort. Çekim",     "1.82x"],
                      ["En Büyük Kazanç", `${(2500).toLocaleString("tr-TR")} coin`],
                      ["Toplam Kazanç",  `+${user.totalEarned.toLocaleString("tr-TR")}`],
                      ["Toplam Kayıp",   `−${user.totalSpent.toLocaleString("tr-TR")}`],
                    ].map(([label, value]) => (
                      <div key={String(label)} className="rounded-xl bg-white/5 p-2.5">
                        <div className="mb-0.5 text-xs text-gray-500">{label}</div>
                        <div className="font-mono font-bold text-white text-sm">{value}</div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Provably Fair modal */}
      <AnimatePresence>
        {showVerify && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setShowVerify(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold">Adil Doğrulama</h2>
                <button onClick={() => setShowVerify(false)} className="text-xl text-gray-500 hover:text-white">✕</button>
              </div>
              <div className="space-y-4 text-sm text-gray-300">
                <p>Her tur başında bir <strong>server seed</strong> oluşturulur; hash'i önceden gösterilir. Tur bitince seed açıklanır ve herkes sonucu doğrulayabilir.</p>
                <div className="rounded-xl bg-black/50 p-3 font-mono text-xs space-y-1">
                  <div className="text-gray-500">// Crash noktası hesaplama (3% house edge)</div>
                  <div>hash = HMAC‑SHA256(serverSeed, <span className="text-green-400">"coinrush-aviator"</span>)</div>
                  <div>h    = parseInt(hash.slice(0,8), 16)  <span className="text-gray-500">// 32 bit</span></div>
                  <div>e    = 2 ** 32</div>
                  <div className="text-yellow-400">if (h % 33 === 0) return 1.00  <span className="text-gray-500">// house edge</span></div>
                  <div>crashPoint = Math.floor(100 * e / (e - h)) / 100</div>
                </div>
                <p>Seed hash doğrulamak için:</p>
                <div className="rounded-xl bg-black/50 p-3 font-mono text-xs">SHA256(serverSeed) === serverSeedHash</div>
                <p className="text-xs text-gray-500">Herhangi bir online SHA256 / HMAC-SHA256 aracıyla kontrol edebilirsiniz.</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
