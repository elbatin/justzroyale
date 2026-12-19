import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useCosmeticsStore } from '../stores/cosmeticsStore';
import WinEffectOverlay from '../components/cosmetics/WinEffectOverlay';

// ─── Types ────────────────────────────────────────────────────────────────────
type Risk = 'low' | 'medium' | 'high';
type GamePhase = 'idle' | 'dropping' | 'result';

interface PhysicsBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  path: number[];
  slot: number;
  waypointIndex: number;
  waypoints: { x: number; y: number }[];
  landed: boolean;
  notified: boolean;
  trail: { x: number; y: number }[];
  payout: number;
  profit: number;
  multiplier: number;
  xpEarned: number;
  isWin: boolean;
}

interface HistoryEntry {
  multiplier: number;
  betAmount: number;
  payout: number;
  profit: number;
  risk: Risk;
  rows: number;
  createdAt: number;
}

interface MultiResult {
  multipliers: number[];
  totalPayout: number;
  totalProfit: number;
}

// ─── Multiplier tables (mirrors convex/plinko.ts) ─────────────────────────────
const MULTIPLIERS: Record<Risk, Record<number, number[]>> = {
  low: {
    8:  [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
    10: [8.9, 3.0, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 3.0, 8.9],
    12: [10.0, 3.0, 1.6, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 1.6, 3.0, 10.0],
    14: [7.1, 4.0, 1.9, 1.4, 1.3, 1.1, 1.0, 0.5, 1.0, 1.1, 1.3, 1.4, 1.9, 4.0, 7.1],
    16: [16.0, 9.0, 2.0, 1.4, 1.4, 1.2, 1.1, 1.0, 0.5, 1.0, 1.1, 1.2, 1.4, 1.4, 2.0, 9.0, 16.0],
  },
  medium: {
    8:  [13.0, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13.0],
    10: [22.0, 5.0, 2.0, 1.4, 0.6, 0.4, 0.6, 1.4, 2.0, 5.0, 22.0],
    12: [24.0, 5.0, 2.0, 1.4, 1.1, 0.6, 0.3, 0.6, 1.1, 1.4, 2.0, 5.0, 24.0],
    14: [18.0, 7.0, 3.0, 1.9, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 1.9, 3.0, 7.0, 18.0],
    16: [110.0, 41.0, 10.0, 5.0, 3.0, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 3.0, 5.0, 10.0, 41.0, 110.0],
  },
  high: {
    8:  [29.0, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29.0],
    10: [76.0, 10.0, 3.0, 0.9, 0.3, 0.2, 0.3, 0.9, 3.0, 10.0, 76.0],
    12: [170.0, 24.0, 5.0, 2.0, 0.7, 0.2, 0.2, 0.2, 0.7, 2.0, 5.0, 24.0, 170.0],
    14: [200.0, 55.0, 8.0, 3.0, 1.5, 0.5, 0.2, 0.1, 0.2, 0.5, 1.5, 3.0, 8.0, 55.0, 200.0],
    16: [1000.0, 130.0, 26.0, 9.0, 4.0, 2.0, 0.2, 0.2, 0.2, 0.2, 0.2, 2.0, 4.0, 9.0, 26.0, 130.0, 1000.0],
  },
};

const RISK_COLORS: Record<Risk, { base: string; glow: string; label: string }> = {
  low:    { base: '#22c55e', glow: '#16a34a', label: 'Düşük' },
  medium: { base: '#f59e0b', glow: '#d97706', label: 'Orta' },
  high:   { base: '#ef4444', glow: '#dc2626', label: 'Yüksek' },
};

const ROW_OPTIONS = [8, 10, 12, 14, 16];
const BET_PRESETS = [10, 25, 50, 100, 250, 500, 1000];
const BALL_COUNT_OPTIONS = [1, 2, 3, 5, 10];

// ─── Physics constants ────────────────────────────────────────────────────────
const GRAVITY = 0.42;
const H_GUIDE = 0.012;       // gentle horizontal correction toward next waypoint
const PEG_DROP_DAMP = 0.72;  // keep motion downward after peg contact
const LATERAL_VX = 0.08;     // small sideways push on peg contact
const VX_DAMP = 0.92;        // stronger horizontal damping each frame
const MAX_VX = 3.6;

// ─── Canvas constants ─────────────────────────────────────────────────────────
const CANVAS_W = 560;
const CANVAS_H = 540;
const PEG_RADIUS = 5;
const BALL_R = 8;
const SLOT_H = 44;

function getMultiplierColor(mult: number): string {
  if (mult >= 10) return '#ef4444';
  if (mult >= 3)  return '#f59e0b';
  if (mult >= 1)  return '#22c55e';
  return '#6b7280';
}

function generateClientSeed(): string {
  return Math.random().toString(36).slice(2, 18) + Date.now().toString(36);
}

// ─── Canvas layout helpers ────────────────────────────────────────────────────
function getPegPositions(rows: number) {
  const pegs: { x: number; y: number; row: number; col: number }[] = [];
  const startY = 52;
  const endY = CANVAS_H - SLOT_H - 16;
  const rowSpacing = (endY - startY) / (rows - 1);

  for (let row = 0; row < rows; row++) {
    const pegsInRow = row + 2;
    const rowWidth = (pegsInRow - 1) * (CANVAS_W / (rows + 1));
    const startX = (CANVAS_W - rowWidth) / 2;
    const colSpacing = rowWidth / (pegsInRow - 1);

    for (let col = 0; col < pegsInRow; col++) {
      pegs.push({
        x: startX + col * colSpacing,
        y: startY + row * rowSpacing,
        row,
        col,
      });
    }
  }
  return pegs;
}

function getSlotPositions(rows: number) {
  const slotCount = rows + 1;
  const slots: { x: number; width: number; centerX: number }[] = [];
  const totalW = CANVAS_W - 20;
  const slotW = totalW / slotCount;

  for (let i = 0; i < slotCount; i++) {
    const x = 10 + i * slotW;
    slots.push({ x, width: slotW, centerX: x + slotW / 2 });
  }
  return slots;
}

// Compute waypoints: start → peg hits → final slot
function computeWaypoints(path: number[], rows: number): { x: number; y: number }[] {
  const pegs = getPegPositions(rows);
  const slots = getSlotPositions(rows);
  const waypoints: { x: number; y: number }[] = [];

  waypoints.push({ x: CANVAS_W / 2, y: 20 });

  let col = 0;
  for (let row = 0; row < rows; row++) {
    const dir = path[row];
    const pegIndex = col + dir;
    const rowPegs = pegs.filter(p => p.row === row);
    const hitPeg = rowPegs[pegIndex];
    if (hitPeg) {
      waypoints.push({
        x: hitPeg.x + (dir === 0 ? -14 : 14),
        y: hitPeg.y,
      });
    }
    col = col + dir;
  }

  waypoints.push({
    x: slots[col]?.centerX ?? CANVAS_W / 2,
    y: CANVAS_H - SLOT_H / 2 - 4,
  });

  return waypoints;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function PlinkoGamePage() {
  const dropBallMutation = async (args: Record<string, unknown>) => {
    await new Promise(r => setTimeout(r, 300));
    const bi = Math.floor(Math.random() * 9); return { bucketIndex: bi, multiplier: 1.0, payout: 0, coins: 0, path: [], slot: bi, profit: 0, xpEarned: 10 };
  };
  const recentRounds: unknown[] = [];
  const plinkoStats = { totalRounds: 0, bestMultiplier: 0, totalWon: 0, totalLost: 0, roi: 0, avgMultiplier: 0, above2xCount: 0, jackpotCount: 0, totalBet: 0, totalPayout: 0, profit: 0, biggestWin: 0 };
  const navigate = useNavigate();
  const { user, updateCoins, addXP, recordGame } = useAuthStore();
  const { equipped } = useCosmeticsStore();
  const [showWinEffect, setShowWinEffect] = useState(false);


  // Canvas & animation
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animLoopRef = useRef<number>(0);
  const animRunningRef = useRef(false);
  const ballsRef = useRef<PhysicsBall[]>([]);
  const ballIdRef = useRef(0);

  // Refs for values read inside RAF (avoid stale closures)
  const rowsRef = useRef(16);
  const riskRef = useRef<Risk>('medium');
  const highlightedSlotsRef = useRef<number[]>([]);

  const [roundsSnapshot, setRoundsSnapshot] = useState<HistoryEntry[] | null>(null);

  // Always-fresh action refs
  const updateCoinsRef = useRef(updateCoins);
  const addXPRef = useRef(addXP);
  const recordGameRef = useRef(recordGame);
  useEffect(() => { updateCoinsRef.current = updateCoins; }, [updateCoins]);
  useEffect(() => { addXPRef.current = addXP; }, [addXP]);
  useEffect(() => { recordGameRef.current = recordGame; }, [recordGame]);

  const [risk, setRisk] = useState<Risk>('medium');
  const [rows, setRows] = useState(16);
  const [betAmount, setBetAmount] = useState(50);
  const [betInput, setBetInput] = useState('50');
  const [phase, setPhase] = useState<GamePhase>('idle');
  const [multiResult, setMultiResult] = useState<MultiResult | null>(null);
  const [highlightedSlots, setHighlightedSlots] = useState<number[]>([]);
  const [ballCount, setBallCount] = useState(1);
  const [ballCountInput, setBallCountInput] = useState('1');

  /** While balls are animating, keep stats panel on pre-drop values so net kâr doesn't spoil the outcome. */
  const [plinkoStatsUntilLand, setPlinkoStatsUntilLand] = useState<{
    totalRounds: number;
    totalBet: number;
    totalPayout: number;
    profit: number;
    biggestWin: number;
    bestMultiplier: number;
  } | null>(null);

  // Sync state → refs so RAF reads latest without deps
  useEffect(() => { rowsRef.current = rows; }, [rows]);
  useEffect(() => { riskRef.current = risk; }, [risk]);
  useEffect(() => {
    highlightedSlotsRef.current = highlightedSlots;
  }, [highlightedSlots]);

  const multipliers = MULTIPLIERS[risk][rows];
  const _slotPositions = getSlotPositions(rows); void _slotPositions;

  const statsForPanel = plinkoStatsUntilLand ?? plinkoStats;

  // Callbacks used inside RAF (stored as refs to stay current)
  const onBallLandedRef = useRef<(ball: PhysicsBall) => void>(() => {});
  const onAllLandedRef = useRef<() => void>(() => {});

  // ── Stable canvas draw (reads from refs, no React deps) ───────────────────
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    const r = rowsRef.current;
    const rk = riskRef.current;
    const hl = highlightedSlotsRef.current;

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const pegs = getPegPositions(r);
    const slots = getSlotPositions(r);
    const mults = MULTIPLIERS[rk][r];
    const riskColor = RISK_COLORS[rk];

    // Slots
    slots.forEach((slot, i) => {
      const mult = mults[i];
      const isHighlighted = hl.includes(i);
      const color = getMultiplierColor(mult);

      ctx.save();
      if (isHighlighted) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = isHighlighted ? color : color + '33';
      ctx.beginPath();
      ctx.roundRect(slot.x + 2, CANVAS_H - SLOT_H + 2, slot.width - 4, SLOT_H - 4, 6);
      ctx.fill();
      ctx.strokeStyle = color + (isHighlighted ? 'ff' : '66');
      ctx.lineWidth = isHighlighted ? 2 : 1;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = isHighlighted ? '#fff' : color;
      ctx.font = `bold ${mult >= 10 ? 9 : 10}px JetBrains Mono, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mult}x`, slot.centerX, CANVAS_H - SLOT_H / 2);
      ctx.restore();
    });

    // Pegs
    pegs.forEach(peg => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, PEG_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = riskColor.base + 'cc';
      ctx.shadowColor = riskColor.glow;
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.restore();
    });

    // All balls
    ballsRef.current.forEach(ball => {
      // Trail
      ball.trail.forEach((pt, i) => {
        const alpha = (i / ball.trail.length) * 0.45;
        const r2 = ball.radius * (0.25 + 0.75 * (i / ball.trail.length));
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(201, 168, 76, ${alpha})`;
        ctx.fill();
        ctx.restore();
      });

      // Ball
      ctx.save();
      const grad = ctx.createRadialGradient(
        ball.x - 2, ball.y - 2, 1,
        ball.x, ball.y, ball.radius
      );
      grad.addColorStop(0, '#ffe566');
      grad.addColorStop(1, '#C9A84C');
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.shadowColor = '#C9A84C';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();
    });
  }, []); // stable — all data read from refs

  // Re-draw when static config changes (rows, risk) or highlights update
  useEffect(() => {
    rowsRef.current = rows;
    riskRef.current = risk;
    if (!animRunningRef.current) drawFrame();
  }, [rows, risk, drawFrame]);

  useEffect(() => {
    highlightedSlotsRef.current = highlightedSlots;
    if (!animRunningRef.current) drawFrame();
  }, [highlightedSlots, drawFrame]);

  // ── Physics animation loop ────────────────────────────────────────────────
  const runLoop = useCallback(() => {
    const balls = ballsRef.current;

    for (const ball of balls) {
      if (ball.landed) continue;

      const target = ball.waypoints[ball.waypointIndex];
      if (!target) {
        ball.landed = true;
        if (!ball.notified) {
          ball.notified = true;
          onBallLandedRef.current(ball);
        }
        continue;
      }

      // Gravity
      ball.vy += GRAVITY;

      // Keep the ball mostly vertical while still guiding it toward the slot path.
      ball.vx += (target.x - ball.x) * H_GUIDE;
      ball.vx *= VX_DAMP;
      ball.vx = Math.max(-MAX_VX, Math.min(MAX_VX, ball.vx));

      // Integrate
      ball.x += ball.vx;
      ball.y += ball.vy;

      // Prevent balls from leaving the visible board.
      const minX = ball.radius + 6;
      const maxX = CANVAS_W - ball.radius - 6;
      if (ball.x < minX) {
        ball.x = minX;
        ball.vx = Math.abs(ball.vx) * 0.35;
      } else if (ball.x > maxX) {
        ball.x = maxX;
        ball.vx = -Math.abs(ball.vx) * 0.35;
      }

      // Trail
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 22) ball.trail.shift();

      // Reached (or passed) the next waypoint's y?
      if (ball.y >= target.y) {
        const isLast = ball.waypointIndex === ball.waypoints.length - 1;

        if (isLast) {
          // Land in slot
          ball.x = target.x;
          ball.y = target.y;
          ball.vx = 0;
          ball.vy = 0;
          ball.landed = true;
          if (!ball.notified) {
            ball.notified = true;
            onBallLandedRef.current(ball);
          }
        } else {
          // Peg contact: do not launch upward. Keep falling and apply only a
          // small horizontal nudge so the motion reads as a clean plinko drop.
          ball.y = target.y;
          ball.vy = Math.max(ball.vy * PEG_DROP_DAMP, 1.8);

          const nextTarget = ball.waypoints[ball.waypointIndex + 1];
          if (nextTarget) {
            const dx = nextTarget.x - target.x;
            ball.vx = Math.max(
              -MAX_VX,
              Math.min(MAX_VX, dx * LATERAL_VX + (Math.random() - 0.5) * 0.15)
            );
          }

          ball.waypointIndex++;
        }
      }
    }

    drawFrame();

    const anyMoving = balls.some(b => !b.landed);
    if (anyMoving) {
      animLoopRef.current = requestAnimationFrame(runLoop);
    } else {
      animRunningRef.current = false;
      onAllLandedRef.current();
    }
  }, [drawFrame]);

  // ── Callbacks wired into loop refs ────────────────────────────────────────
  useEffect(() => {
    onBallLandedRef.current = (ball: PhysicsBall) => {
      setHighlightedSlots(prev => {
        const next = [...new Set([...prev, ball.slot])];
        highlightedSlotsRef.current = next;
        return next;
      });
      updateCoinsRef.current(ball.payout);
      addXPRef.current(ball.xpEarned);
      recordGameRef.current(ball.isWin);
      if (ball.isWin) {
        setShowWinEffect(true);
        setTimeout(() => setShowWinEffect(false), 3000);
      }
    };

    onAllLandedRef.current = () => {
      const landed = ballsRef.current.filter(b => b.landed);
      if (landed.length === 0) return;
      const totalPayout = landed.reduce((s, b) => s + b.payout, 0);
      const totalProfit = landed.reduce((s, b) => s + b.profit, 0);
      setPlinkoStatsUntilLand(null);
      setMultiResult({
        multipliers: landed.map(b => b.multiplier),
        totalPayout,
        totalProfit,
      });
      setTimeout(() => {
        setPhase('result');
        setRoundsSnapshot(null);
      }, 300);
    };
  });

  // ── Start/ensure animation loop is running ────────────────────────────────
  const ensureLoopRunning = useCallback(() => {
    if (animRunningRef.current) return;
    animRunningRef.current = true;
    animLoopRef.current = requestAnimationFrame(runLoop);
  }, [runLoop]);

  // ── Drop handler ──────────────────────────────────────────────────────────
  const handleDrop = useCallback(async () => {
    if (!user || phase === 'dropping') return;
    const totalCost = betAmount * ballCount;
    if (user.coins < totalCost) return;
    if (betAmount < 10) return;

    setPhase('dropping');
    setMultiResult(null);
    setPlinkoStatsUntilLand(
      plinkoStats
        ? {
            totalRounds: plinkoStats.totalRounds,
            totalBet: plinkoStats.totalBet,
            totalPayout: plinkoStats.totalPayout,
            profit: plinkoStats.profit,
            biggestWin: plinkoStats.biggestWin,
            bestMultiplier: plinkoStats.bestMultiplier,
          }
        : null,
    );
    setHighlightedSlots([]);
    highlightedSlotsRef.current = [];
    ballsRef.current = [];

    setRoundsSnapshot((recentRounds as HistoryEntry[] | undefined) ?? []);

    // Optimistic deduction for all balls upfront
    updateCoins(-totalCost);

    // Fire all N mutations simultaneously
    const drops = Array.from({ length: ballCount }, () =>
      dropBallMutation({
        userId: user._id as any,
        betAmount,
        risk,
        rows,
        clientSeed: generateClientSeed(),
      })
    );

    let resolvedCount = 0;
    let failedCount = 0;

    drops.forEach(async (drop) => {
      try {
        const result = await drop;
        const waypoints = computeWaypoints(result.path, rows);
        const id = ballIdRef.current++;

        // Very small spread so multi-ball drops do not look chaotic.
        const spreadX = (Math.random() - 0.5) * 4;
        const startWp = waypoints[0];
        const firstTarget = waypoints[1];

        const ball: PhysicsBall = {
          id,
          x: startWp.x + spreadX,
          y: startWp.y,
          vx: firstTarget ? (firstTarget.x - startWp.x) * 0.015 + spreadX * 0.05 : 0,
          vy: 0.5,
          radius: BALL_R,
          path: result.path,
          slot: result.slot,
          waypointIndex: 1,
          waypoints,
          landed: false,
          notified: false,
          trail: [],
          payout: result.payout,
          profit: result.profit,
          multiplier: result.multiplier,
          xpEarned: result.xpEarned,
          isWin: result.profit >= 0,
        };

        ballsRef.current.push(ball);
        ensureLoopRunning();
      } catch (err: any) {
        // Refund this specific ball's bet
        updateCoins(betAmount);
        failedCount++;
        console.error('Plinko error:', err?.message);
      }

      resolvedCount++;

      // If all balls failed to resolve, reset phase
      if (resolvedCount === drops.length && failedCount === drops.length) {
        setPlinkoStatsUntilLand(null);
        setPhase('idle');
        setRoundsSnapshot(null);
      }
    });
  }, [user, phase, betAmount, ballCount, risk, rows, dropBallMutation, updateCoins, ensureLoopRunning, recentRounds, plinkoStats]);

  // Release history snapshot when done
  useEffect(() => {
    if (phase === 'idle') setRoundsSnapshot(null);
  }, [phase]);

  // Initial canvas draw
  useEffect(() => {
    drawFrame();
    return () => cancelAnimationFrame(animLoopRef.current);
  }, [drawFrame]);

  // ── Bet input ─────────────────────────────────────────────────────────────
  const handleBetInput = (val: string) => {
    setBetInput(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 10) setBetAmount(num);
  };

  const handlePreset = (val: number) => {
    setBetAmount(val);
    setBetInput(String(val));
  };

  const handleHalf = () => {
    const v = Math.max(10, Math.floor(betAmount / 2));
    setBetAmount(v);
    setBetInput(String(v));
  };

  const handleDouble = () => {
    const max = user ? user.coins : 50000;
    const v = Math.min(50000, Math.min(max, betAmount * 2));
    setBetAmount(v);
    setBetInput(String(v));
  };

  const handleMax = () => {
    if (!user) return;
    const v = Math.min(50000, user.coins);
    setBetAmount(v);
    setBetInput(String(v));
  };

  const handleBallCountInput = (val: string) => {
    setBallCountInput(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 1 && num <= 10) setBallCount(num);
  };

  if (!user) return null;

  const totalCost = betAmount * ballCount;
  const canAfford = user.coins >= totalCost && betAmount >= 10;
  const isDropping = phase === 'dropping';
  const displayedRounds = (roundsSnapshot ?? (recentRounds as HistoryEntry[] | undefined) ?? []) as HistoryEntry[];
  const _riskColor = RISK_COLORS[risk]; void _riskColor;

  return (
    <div className="min-h-screen bg-[#0A0E17] text-white flex flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-[#0A0E17]/95 backdrop-blur border-b border-gray-800/60 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/home')}
            className="text-gray-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-gray-800"
          >
            ← Geri
          </button>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🪩</span>
            <span className="font-bold text-lg" style={{ fontFamily: 'Cinzel, serif' }}>Plinko</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-gray-900 px-3 py-1.5 rounded-xl border border-gray-700">
          <span className="text-[#C9A84C]">🪙</span>
          <span className="font-bold text-[#C9A84C]" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {user.coins.toLocaleString('tr-TR')}
          </span>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 max-w-[1400px] mx-auto w-full">
        {/* Left: Controls */}
        <div className="w-full lg:w-72 flex flex-col gap-4">
          {/* Bet Amount */}
          <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
            <div className="text-xs text-gray-400 mb-2 font-semibold uppercase tracking-wider">Bahis Miktarı</div>
            <div className="flex items-center gap-2 mb-3">
              <input
                type="number"
                min={10}
                max={50000}
                value={betInput}
                onChange={e => handleBetInput(e.target.value)}
                disabled={isDropping}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-[#C9A84C] disabled:opacity-50"
              />
              <span className="text-[#C9A84C] text-sm">🪙</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 mb-3">
              {BET_PRESETS.slice(0, 4).map(p => (
                <button
                  key={p}
                  onClick={() => handlePreset(p)}
                  disabled={isDropping}
                  className={`text-xs py-1.5 rounded-lg font-mono transition-all disabled:opacity-40 ${
                    betAmount === p
                      ? 'bg-[#C9A84C] text-black font-bold'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {BET_PRESETS.slice(4).map(p => (
                <button
                  key={p}
                  onClick={() => handlePreset(p)}
                  disabled={isDropping}
                  className={`text-xs py-1.5 rounded-lg font-mono transition-all disabled:opacity-40 ${
                    betAmount === p
                      ? 'bg-[#C9A84C] text-black font-bold'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <button onClick={handleHalf} disabled={isDropping} className="text-xs py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg disabled:opacity-40 transition-all">½</button>
              <button onClick={handleDouble} disabled={isDropping} className="text-xs py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg disabled:opacity-40 transition-all">2×</button>
              <button onClick={handleMax} disabled={isDropping} className="text-xs py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg disabled:opacity-40 transition-all">Max</button>
            </div>
          </div>

          {/* Risk */}
          <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
            <div className="text-xs text-gray-400 mb-2 font-semibold uppercase tracking-wider">Risk Seviyesi</div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as Risk[]).map(r => (
                <button
                  key={r}
                  onClick={() => !isDropping && setRisk(r)}
                  disabled={isDropping}
                  className={`py-2 rounded-xl text-sm font-bold transition-all disabled:opacity-50 border ${
                    risk === r
                      ? 'border-transparent text-black'
                      : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'
                  }`}
                  style={risk === r ? { backgroundColor: RISK_COLORS[r].base } : {}}
                >
                  {RISK_COLORS[r].label}
                </button>
              ))}
            </div>
          </div>

          {/* Rows */}
          <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
            <div className="text-xs text-gray-400 mb-2 font-semibold uppercase tracking-wider">Satır Sayısı</div>
            <div className="grid grid-cols-5 gap-1.5">
              {ROW_OPTIONS.map(r => (
                <button
                  key={r}
                  onClick={() => !isDropping && setRows(r)}
                  disabled={isDropping}
                  className={`py-2 rounded-lg text-sm font-mono font-bold transition-all disabled:opacity-50 ${
                    rows === r
                      ? 'bg-[#C9A84C] text-black'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Ball Count */}
          <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
            <div className="text-xs text-gray-400 mb-2 font-semibold uppercase tracking-wider">Top Sayısı</div>
            <div className="flex items-center gap-2 mb-3">
              <input
                type="number"
                min={1}
                max={10}
                value={ballCountInput}
                onChange={e => handleBallCountInput(e.target.value)}
                disabled={isDropping}
                className="w-20 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white font-mono text-sm text-center focus:outline-none focus:border-[#C9A84C] disabled:opacity-50"
              />
              <span className="text-xs text-gray-500">adet (max 10)</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {BALL_COUNT_OPTIONS.map(n => (
                <button
                  key={n}
                  onClick={() => { if (!isDropping) { setBallCount(n); setBallCountInput(String(n)); } }}
                  disabled={isDropping}
                  className={`py-1.5 rounded-lg text-sm font-mono font-bold transition-all disabled:opacity-50 ${
                    ballCount === n
                      ? 'bg-[#C9A84C] text-black'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            {ballCount > 1 && (
              <div className="mt-2 flex justify-between text-xs">
                <span className="text-gray-500">Toplam bahis:</span>
                <span className="text-[#C9A84C] font-mono font-bold">{totalCost.toLocaleString('tr-TR')} 🪙</span>
              </div>
            )}
          </div>

          {/* Drop Button */}
          <motion.button
            whileHover={canAfford && !isDropping ? { scale: 1.02 } : {}}
            whileTap={canAfford && !isDropping ? { scale: 0.98 } : {}}
            onClick={() => { void handleDrop(); }}
            disabled={!canAfford || isDropping}
            className={`w-full py-4 rounded-2xl font-bold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed border ${
              canAfford && !isDropping
                ? 'bg-[#C9A84C] hover:bg-[#E5C76B] text-black border-[#C9A84C] shadow-lg shadow-[#C9A84C]/20'
                : 'bg-gray-800 border-gray-700 text-gray-400'
            }`}
          >
            {isDropping ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {ballCount > 1 ? `${ballCount} Top Düşüyor...` : 'Top Düşüyor...'}
              </span>
            ) : (
              <>🪩 {ballCount > 1 ? `${ballCount} Top Bırak` : 'Topu Bırak'}</>
            )}
          </motion.button>

          {/* Stats */}
          {statsForPanel && statsForPanel.totalRounds > 0 && (
            <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
              <div className="text-xs text-gray-400 mb-3 font-semibold uppercase tracking-wider">İstatistikler</div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Toplam Oyun</span>
                  <span className="font-mono text-white">{statsForPanel.totalRounds}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Net Kâr</span>
                  <span className={`font-mono font-bold ${statsForPanel.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {statsForPanel.profit >= 0 ? '+' : ''}{statsForPanel.profit.toLocaleString('tr-TR')} 🪙
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">En İyi Çarpan</span>
                  <span className="font-mono text-[#C9A84C]">{statsForPanel.bestMultiplier}x</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">En Büyük Kazanç</span>
                  <span className="font-mono text-green-400">+{statsForPanel.biggestWin.toLocaleString('tr-TR')} 🪙</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center: Canvas + Result */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Result Banner */}
          <AnimatePresence>
            {multiResult && phase === 'result' && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`rounded-2xl p-4 border flex items-center justify-between ${
                  multiResult.totalProfit >= 0
                    ? 'bg-green-900/30 border-green-600/50'
                    : 'bg-red-900/30 border-red-600/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{multiResult.totalProfit >= 0 ? '🎉' : '😔'}</span>
                  <div>
                    <div className="flex flex-wrap gap-1 mb-1">
                      {multiResult.multipliers.map((m, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 rounded text-xs font-mono font-bold"
                          style={{
                            backgroundColor: getMultiplierColor(m) + '33',
                            color: getMultiplierColor(m),
                          }}
                        >
                          {m}x
                        </span>
                      ))}
                    </div>
                    <div className="text-sm text-gray-400">
                      {multiResult.totalProfit >= 0 ? 'Kazandın!' : 'Kaybettin'}
                      {multiResult.multipliers.length > 1 && ` (${multiResult.multipliers.length} top)`}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-xl font-bold font-mono ${multiResult.totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {multiResult.totalProfit >= 0 ? '+' : ''}{multiResult.totalProfit.toLocaleString('tr-TR')} 🪙
                  </div>
                  <div className="text-sm text-gray-400">Kazanç: {multiResult.totalPayout.toLocaleString('tr-TR')}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Canvas */}
          <div className="relative bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden flex-1 flex items-center justify-center p-2">
            <WinEffectOverlay effect={equipped.effect} active={showWinEffect} />
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="rounded-xl"
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          </div>

          {/* Multiplier legend */}
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-3">
            <div className="text-xs text-gray-500 mb-2 text-center">
              Çarpan Tablosu — {rows} Satır · {RISK_COLORS[risk].label} Risk
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {multipliers.map((mult, i) => (
                <motion.div
                  key={i}
                  animate={highlightedSlots.includes(i) ? { scale: 1.15 } : { scale: 1 }}
                  className={`px-2 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                    highlightedSlots.includes(i) ? 'border-white shadow-lg' : 'border-transparent'
                  }`}
                  style={{
                    backgroundColor: getMultiplierColor(mult) + (highlightedSlots.includes(i) ? 'ff' : '22'),
                    color: highlightedSlots.includes(i) ? '#fff' : getMultiplierColor(mult),
                  }}
                >
                  {mult}x
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: History */}
        <div className="w-full lg:w-60 flex flex-col gap-4">
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4">
            <div className="text-xs text-gray-400 mb-3 font-semibold uppercase tracking-wider">Son Turlar</div>
            {displayedRounds.length === 0 ? (
              <p className="text-gray-600 text-sm text-center py-4">Henüz oyun yok</p>
            ) : (
              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {displayedRounds.map((r, i) => (
                  <motion.div
                    key={i}
                    initial={i === 0 ? { opacity: 0, x: 10 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between bg-gray-800/60 rounded-lg px-3 py-2 border border-gray-700/40"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-10 text-center text-xs font-mono font-bold rounded-md px-1 py-0.5"
                        style={{
                          backgroundColor: getMultiplierColor(r.multiplier) + '33',
                          color: getMultiplierColor(r.multiplier),
                        }}
                      >
                        {r.multiplier}x
                      </span>
                      <span className="text-xs text-gray-500">{r.betAmount}🪙</span>
                    </div>
                    <span className={`text-xs font-mono font-bold ${r.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {r.profit >= 0 ? '+' : ''}{r.profit}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* How to play */}
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4">
            <div className="text-xs text-gray-400 mb-3 font-semibold uppercase tracking-wider">Nasıl Oynanır?</div>
            <div className="space-y-2 text-xs text-gray-500">
              <p>🪩 Top sayısını seç ve hepsini aynı anda bırak.</p>
              <p>💎 Her top peg'lere çarparak gerçekçi fizikle düşer.</p>
              <p>⚡ Risk arttıkça uç çarpanlar büyür, ortası küçülür.</p>
              <p>🎲 Her top düşüşü provably fair algoritmaya göre belirlenir.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
