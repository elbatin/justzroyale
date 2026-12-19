import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useCosmeticsStore } from '../stores/cosmeticsStore';
import WinEffectOverlay from '../components/cosmetics/WinEffectOverlay';
import { getFieldTheme } from '../lib/cosmetics';
import { reportTaskProgress } from '../lib/taskProgress';

// ─── Types ────────────────────────────────────────────────────────────────────
type Phase = 'idle' | 'choose' | 'preparing' | 'animating' | 'result';
type Mode = 'shooter' | 'keeper';
type ZoneId = 0 | 1 | 2 | 3 | 4;

// ─── Constants ────────────────────────────────────────────────────────────────
const BETS = [25, 50, 100, 250, 500];

// ─── Casino House Edge Configuration ─────────────────────────────────────────
// Çarpan tabloları (COMBO_MULTIPLIERS_*) aynı kalır; sadece kazanma olasılığı burada.
//
// SHOOTER: P(gol) ≈ (4/5) * (1 - SAVE_BIAS_SHOOTER). 0.22 → tek şutta ~%62 gol.
//
// KEEPER: P(kurtarış) ≈ 0.20 * (1 - BALL_BIAS_AWAY_KEEPER). 0.24 → ~%15 kurtarış.

/** Şutçu: “gol olacak” ham durumların bu kadarı kaleciye yönlendirilerek tutulur (0–1). */
const SAVE_BIAS_SHOOTER = 0.22;
/** Kaleci: ham kurtarış ihtimalinin bu kadarı topu başka köşeye kaydırır (gol yersin). */
const BALL_BIAS_AWAY_KEEPER = 0.24;

// Shooter multipliers — ORIGINAL, untouched
const COMBO_MULTIPLIERS_SHOOTER = [0, 1.06, 1.30, 1.75, 2.50];
// Keeper multipliers — yüksek ama kurtarış oranı düşük; uzun vadede EV ev lehine
const COMBO_MULTIPLIERS_KEEPER  = [0, 2.20, 3.50, 5.00, 7.00];

const GOALKEEPER_WIDTH = 64;
const GOALKEEPER_HEIGHT = 86;
function getMultiplier(combo: number, mode: Mode) {
  const multipliers = mode === 'shooter' ? COMBO_MULTIPLIERS_SHOOTER : COMBO_MULTIPLIERS_KEEPER;
  return multipliers[Math.min(combo, multipliers.length - 1)];
}

// ─── Zone Picker ──────────────────────────────────────────────────────────────
function housePickZone(seed: number, playerZone: ZoneId, mode: Mode): ZoneId {
  const h1 = ((seed ^ 0xdeadbeef) + (seed << 6) + (seed >> 2)) >>> 0;

  if (mode === 'shooter') {
    const rawZone = (h1 % 5) as ZoneId;
    if (rawZone !== playerZone) {
      const h2 = ((h1 ^ 0xc0ffee) * 0x6d2b79f5) >>> 0;
      const biasRoll = (h2 >>> 0) / 0xFFFFFFFF;
      if (biasRoll < SAVE_BIAS_SHOOTER) {
        return playerZone;
      }
    }
    return rawZone;
  } else {
    // KEEPER mode: start with a raw random zone
    const rawZone = (h1 % 5) as ZoneId;

    if (rawZone === playerZone) {
      // Would be a player win — apply house bias to re-roll away BALL_BIAS_AWAY_KEEPER of the time
      const h2 = ((h1 ^ 0xc0ffee) * 0x6d2b79f5) >>> 0;
      const biasRoll = (h2 >>> 0) / 0xFFFFFFFF;
      if (biasRoll < BALL_BIAS_AWAY_KEEPER) {
        // Redirect ball to one of the other 4 zones
        const h3 = ((h2 ^ 0xbabe1234) * 0x45d9f3b) >>> 0;
        const others = ([0, 1, 2, 3, 4] as ZoneId[]).filter(z => z !== playerZone);
        return others[h3 % others.length];
      }
    }

    return rawZone;
  }
}

// Zone layout inside the goal (percent of goal width/height)
// Corners pushed tight to the posts/crossbar, top-center also high
const ZONES = [
  { id: 0 as ZoneId, label: 'Sol Üst',  cx:  9, cy: 14 },
  { id: 1 as ZoneId, label: 'Orta Üst', cx: 50, cy: 10 },
  { id: 2 as ZoneId, label: 'Sağ Üst',  cx: 91, cy: 14 },
  { id: 3 as ZoneId, label: 'Sol Alt',  cx:  9, cy: 80 },
  { id: 4 as ZoneId, label: 'Sağ Alt',  cx: 91, cy: 80 },
];


// ─── SVG Characters ───────────────────────────────────────────────────────────
function GoalkeeperSVG() {
  return (
    <motion.svg
      viewBox="0 0 60 80"
      width={GOALKEEPER_WIDTH}
      height={GOALKEEPER_HEIGHT}
      style={{ overflow: 'visible' }}
    >
      {/* Body — red shirt */}
      <ellipse cx="30" cy="52" rx="12" ry="16" fill="#E53E3E" />
      {/* Shorts */}
      <rect x="20" y="62" width="9" height="10" rx="2" fill="#2D3748" />
      <rect x="31" y="62" width="9" height="10" rx="2" fill="#2D3748" />
      {/* Left leg */}
      <rect x="21" y="70" width="7" height="8" rx="2" fill="#1A202C" />
      {/* Right leg */}
      <rect x="32" y="70" width="7" height="8" rx="2" fill="#1A202C" />
      {/* Head */}
      <circle cx="30" cy="36" r="10" fill="#FBBF88" />
      {/* Helmet/headband */}
      <rect x="20" y="30" width="20" height="5" rx="2" fill="#E53E3E" />
      {/* Left glove */}
      <ellipse cx="14" cy="55" rx="6" ry="5" fill="#68D391" />
      {/* Right glove */}
      <ellipse cx="46" cy="55" rx="6" ry="5" fill="#68D391" />
      {/* Shirt number */}
      <text x="30" y="57" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">1</text>
    </motion.svg>
  );
}

function StrikerSVG({ kicking }: { kicking: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 60 80"
      width="44"
      height="59"
      animate={{ scaleX: 1 }}
      style={{ overflow: 'visible' }}
    >
      {/* Body — blue shirt */}
      <ellipse cx="30" cy="52" rx="11" ry="15" fill="#3B82F6" />
      {/* Shorts */}
      <rect x="21" y="61" width="8" height="9" rx="2" fill="#1D4ED8" />
      <rect x="31" y="61" width="8" height="9" rx="2" fill="#1D4ED8" />
      {/* Left leg — static */}
      <rect x="22" y="69" width="6" height="8" rx="2" fill="#1A202C" />
      {/* Right leg — kicking */}
      <motion.rect
        x="32" y="69" width="6" height="8" rx="2" fill="#1A202C"
        animate={kicking ? { rotate: -40, y: 60, x: 38 } : { rotate: 0, y: 69, x: 32 }}
        transition={{ duration: 0.3 }}
        style={{ transformOrigin: '35px 69px' }}
      />
      {/* Head */}
      <circle cx="30" cy="36" r="10" fill="#FBBF88" />
      {/* Hair */}
      <path d="M20 32 Q30 22 40 32" fill="#92400E" />
      {/* Left arm */}
      <rect x="10" y="47" width="8" height="5" rx="2" fill="#FBBF88" transform="rotate(-20 14 49)" />
      {/* Right arm */}
      <rect x="42" y="47" width="8" height="5" rx="2" fill="#FBBF88" transform="rotate(20 46 49)" />
    </motion.svg>
  );
}

function FootballSVG() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="14" fill="white" stroke="#333" strokeWidth="1.5" />
      <polygon points="16,6 20,10 18,15 14,15 12,10" fill="#222" />
      <polygon points="26,14 22,12 20,16 22,20 27,18" fill="#222" />
      <polygon points="22,24 18,22 18,26 21,28 25,26" fill="#222" />
      <polygon points="10,24 14,22 14,26 11,28 7,26" fill="#222" />
      <polygon points="6,14 10,12 12,16 10,20 5,18" fill="#222" />
    </svg>
  );
}

// ─── Stadium background ───────────────────────────────────────────────────────
function StadiumBackground({ fieldId }: { fieldId?: string | null }) {
  const theme = getFieldTheme(fieldId);
  return (
    <svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
      <defs>
        <radialGradient id="spot1" cx="30%" cy="0%" r="60%">
          <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#fff8dc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="spot2" cx="70%" cy="0%" r="60%">
          <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#fff8dc" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fieldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.grassStart} />
          <stop offset="100%" stopColor={theme.grassEnd} />
        </linearGradient>
      </defs>
      {/* Sky */}
      <rect width="600" height="340" fill={theme.sky} />
      {/* Crowd silhouette */}
      {Array.from({ length: 60 }).map((_, i) => (
        <ellipse key={i} cx={i * 10 + 5} cy={70 + Math.sin(i * 2.3) * 12} rx="5" ry="8"
          fill={`hsl(${200 + (i % 5) * 20}, 30%, ${15 + (i % 3) * 5}%)`} />
      ))}
      {/* Field */}
      <rect y="120" width="600" height="220" fill="url(#fieldGrad)" />
      {/* Field stripes */}
      {Array.from({ length: 7 }).map((_, i) => (
        <rect key={i} x={i * 86} y="120" width="43" height="220"
          fill={theme.stripe} opacity={theme.stripeOpacity} />
      ))}
      {/* Spotlights */}
      <rect x="0" y="0" width="600" height="340" fill="url(#spot1)" />
      <rect x="0" y="0" width="600" height="340" fill="url(#spot2)" />
      {/* Penalty arc */}
      <ellipse cx="300" cy="340" rx="80" ry="30" fill="none" stroke="#ffffff22" strokeWidth="1.5" />
      {/* Penalty spot */}
      <circle cx="300" cy="310" r="3" fill="#ffffff44" />
    </svg>
  );
}

// ─── Goal SVG ─────────────────────────────────────────────────────────────────
// Visual logic per mode:
//   SHOOTER mode: player picks where to SHOOT → ball flies to playerZone, keeper dives to systemZone
//   KEEPER  mode: player picks where to DIVE  → ball (CPU shot) flies to systemZone, keeper dives to playerZone
function GoalSVG({
  phase,
  playerZone,
  systemZone,
  mode,
  onZoneClick,
  disabled,
}: {
  phase: Phase;
  playerZone: ZoneId | null;
  systemZone: ZoneId | null;
  mode: Mode;
  onZoneClick: (z: ZoneId) => void;
  disabled: boolean;
}) {
  const [hovered, setHovered] = useState<ZoneId | null>(null);

  // Goal dimensions — enlarged to fill the frame better
  const POST = 3;
  const GL = 30, GR = 370, GT = 15, GB = 210;
  const GW = GR - GL, GH = GB - GT;

  // Convert zone percent to absolute SVG coords within goal
  const zonePos = ZONES.map(z => ({
    ...z,
    ax: GL + (z.cx / 100) * GW,
    ay: GT + (z.cy / 100) * GH,
  }));

  // Keeper always starts at goal center
  const KCX = (GL + GR) / 2;
  const KCY = GT + GH * 0.45;
  const keeperHalfW = GOALKEEPER_WIDTH / 2;
  const keeperHalfH = GOALKEEPER_HEIGHT / 2;

  // Mode-aware zone mapping
  const keeperDiveZone = mode === 'shooter' ? systemZone : playerZone;
  const ballTargetZone = mode === 'shooter' ? playerZone : systemZone;

  // Ball positions
  const ballSX = 200, ballSY = 255;
  const ballTX = ballTargetZone !== null ? zonePos[ballTargetZone].ax : ballSX;
  const ballTY = ballTargetZone !== null ? zonePos[ballTargetZone].ay : ballSY;

  const isPreparing = phase === 'preparing';
  const isAnimating = phase === 'animating';
  const showResult = phase === 'result';
  const isChoosing = phase === 'choose';
  const shouldAnimate = isAnimating || showResult;

  const keeperTX = keeperDiveZone !== null
    ? Math.min(Math.max(zonePos[keeperDiveZone].ax, GL + keeperHalfW), GR - keeperHalfW)
    : KCX;
  const keeperTY = keeperDiveZone !== null
    ? Math.min(Math.max(zonePos[keeperDiveZone].ay, GT + keeperHalfH), GB - keeperHalfH)
    : KCY;

  // Curve mid-point for keeper mode (ball swerves laterally)
  const curveMidX = mode === 'keeper' && ballTargetZone !== null
    ? ballSX + (ballTX - ballSX) * 0.5 + (ballTX > ballSX ? 35 : -35)
    : (ballSX + ballTX) / 2;

  // Striker position (keeper mode only)
  const strikerX = 200, strikerY = 240;

  return (
    <svg viewBox="0 0 400 270" className="w-full h-full" style={{ display: 'block', overflow: 'visible' }}>
      {/* Net grid */}
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={`nv${i}`}
          x1={GL + (i + 1) * (GW / 13)} y1={GT}
          x2={GL + (i + 1) * (GW / 13)} y2={GB}
          stroke="white" strokeWidth="0.5" strokeOpacity="0.15" />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={`nh${i}`}
          x1={GL} y1={GT + (i + 1) * (GH / 9)}
          x2={GR} y2={GT + (i + 1) * (GH / 9)}
          stroke="white" strokeWidth="0.5" strokeOpacity="0.15" />
      ))}

      {/* Goal posts + crossbar */}
      <rect x={GL - POST} y={GT} width={POST * 2} height={GH + POST} fill="white" rx="1.5" />
      <rect x={GR - POST} y={GT} width={POST * 2} height={GH + POST} fill="white" rx="1.5" />
      <rect x={GL - POST} y={GT - POST} width={GW + POST * 2} height={POST * 2} fill="white" rx="1.5" />
      <rect x={GL - POST} y={GB} width={GW + POST * 2} height={POST * 2} fill="white" rx="1.5" />
      <rect x={GL - POST} y={GT} width={POST * 2} height={GH + POST} fill="#C9A84C" opacity="0.12" rx="1.5" />
      <rect x={GR - POST} y={GT} width={POST * 2} height={GH + POST} fill="#C9A84C" opacity="0.12" rx="1.5" />

      {/* Goalkeeper — uses framer motion.g for x,y + nested static g for centering offset */}
      <motion.g
        animate={{
          x: shouldAnimate ? keeperTX : KCX,
          y: shouldAnimate ? keeperTY : KCY,
        }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      >
        <g transform={`translate(${-keeperHalfW}, ${-keeperHalfH})`}>
          <GoalkeeperSVG />
        </g>
      </motion.g>

      {/* Striker (keeper mode only) */}
      {mode === 'keeper' && (
        <g transform={`translate(${strikerX - 22}, ${strikerY - 30})`}>
          <StrikerSVG kicking={isAnimating || showResult} />
        </g>
      )}

      {/* Ball — framer motion.g for position, with curve in keeper mode */}
      <motion.g
        animate={
          shouldAnimate && ballTargetZone !== null
            ? {
                x: mode === 'keeper'
                  ? [ballSX, curveMidX, ballTX]
                  : [ballSX, ballTX],
                y: mode === 'keeper'
                  ? [ballSY, (ballSY + ballTY) / 2, ballTY]
                  : [ballSY, ballTY],
                scale: [1, 0.8, 0.6],
              }
            : isPreparing
              ? { x: [ballSX, ballSX - 3, ballSX + 3, ballSX - 2, ballSX + 2, ballSX], y: ballSY, scale: 1 }
              : { x: ballSX, y: ballSY, scale: 1 }
        }
        transition={
          shouldAnimate
            ? { duration: mode === 'keeper' ? 0.55 : 0.45, ease: 'easeIn', times: mode === 'keeper' ? [0, 0.5, 1] : [0, 1] }
            : isPreparing
              ? { duration: 0.5, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.2 }
        }
      >
        <g transform="translate(-16, -16)">
          <FootballSVG />
        </g>
      </motion.g>

      {/* Zone targets (shown in 'choose' phase) */}
      {isChoosing && ZONES.map(z => {
        const pos = zonePos[z.id];
        const isHov = hovered === z.id;
        return (
          <g key={z.id}>
            {isHov && (
              <circle cx={pos.ax} cy={pos.ay} r="24" fill="#C9A84C" opacity="0.2" />
            )}
            <circle
              cx={pos.ax} cy={pos.ay} r="17"
              fill={isHov ? '#C9A84C' : 'transparent'}
              stroke="#C9A84C"
              strokeWidth="2.5"
              opacity={isHov ? 0.9 : 0.7}
              style={{ cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.15s' }}
              onMouseEnter={() => !disabled && setHovered(z.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => !disabled && onZoneClick(z.id)}
            />
            <circle
              cx={pos.ax} cy={pos.ay} r="7"
              fill={isHov ? 'white' : '#C9A84C'}
              opacity={0.9}
              style={{ pointerEvents: 'none' }}
            />
          </g>
        );
      })}

      {/* Zone result markers: green=player choice, red=CPU choice */}
      {showResult && ZONES.map(z => {
        const pos = zonePos[z.id];
        const isPlayerChoice = playerZone === z.id;
        const isSystemChoice = systemZone === z.id;
        if (!isPlayerChoice && !isSystemChoice) return null;
        return (
          <g key={z.id}>
            {isSystemChoice && (
              <circle cx={pos.ax} cy={pos.ay} r="18" fill="#EF4444" opacity="0.4" />
            )}
            {isPlayerChoice && (
              <circle cx={pos.ax} cy={pos.ay} r="14" fill="#22C55E" opacity="0.5" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function PenaltyGamePage() {
  const navigate = useNavigate();
  const { user, updateCoins, addXP, recordGame } = useAuthStore();
  const { equipped } = useCosmeticsStore();
  const [bet, setBet] = useState(25);
  const [phase, setPhase] = useState<Phase>('idle');
  const [mode, setMode] = useState<Mode>('shooter');
  const [playerZone, setPlayerZone] = useState<ZoneId | null>(null);
  const [systemZone, setSystemZone] = useState<ZoneId | null>(null);
  const [combo, setCombo] = useState(0);
  const [isWin, setIsWin] = useState<boolean | null>(null);
  const [currentWin, setCurrentWin] = useState(0); // Tracks accumulated winnings
  const [payout, setPayout] = useState(0); // Only for display in result
  const [totalGoals, setTotalGoals] = useState(0);
  const [totalShots, setTotalShots] = useState(0);
  const [autoReset, setAutoReset] = useState(false);
  const userCoins = user?.coins ?? 0;

  // Auto-reset if coins = 0
  useEffect(() => {
    if (!user) {
      return;
    }
    if (user.coins === 0 && phase === 'idle') {
      const resetTimer = window.setTimeout(() => {
        updateCoins(1000);
        setAutoReset(true);
      }, 0);
      const hideTimer = window.setTimeout(() => setAutoReset(false), 3500);
      return () => {
        window.clearTimeout(resetTimer);
        window.clearTimeout(hideTimer);
      };
    }
  }, [user, phase, updateCoins]);

  const startRound = useCallback(() => {
    if (!user) return;
    if (userCoins < bet || phase !== 'idle') return;
    updateCoins(-bet); // Only deduct bet on first start of a streak
    setPlayerZone(null);
    setSystemZone(null);
    setIsWin(null);
    setPayout(0);
    setCurrentWin(0);
    setCombo(0);
    setPhase('choose');
  }, [user, userCoins, bet, phase, updateCoins]);

  const handleZoneClick = useCallback((zone: ZoneId) => {
    if (!user) return;
    if (phase !== 'choose') return;

    // Set choices immediately
    setPlayerZone(zone);
    const seed = Date.now() ^ (zone * 0x9e3779b9);
    const sysZone = housePickZone(seed, zone, mode);
    setSystemZone(sysZone);

    // Phase 1: preparing — ball trembles for 750ms
    setPhase('preparing');

    setTimeout(() => {
      // Phase 2: animating — ball flies + keeper dives
      setPhase('animating');

      // Phase 3: result — after animation completes
      setTimeout(() => {
        let win: boolean;
        if (mode === 'shooter') {
          win = zone !== sysZone;
        } else {
          win = zone === sysZone;
        }

        const newCombo = win ? combo + 1 : 0;
        const mult = getMultiplier(win ? newCombo : 0, mode);
        // Payout is calculated based on initial bet and current multiplier
        const pay = win ? Math.floor(bet * mult) : 0;

        const taskUpdates: Array<{ condition: string; increment: number }> = [
          { condition: 'play_penalty_2', increment: 1 },
        ];

        if (win && pay > 0) {
          taskUpdates.push({ condition: 'earn_coins_1000', increment: pay });
        }

        if (mode === 'shooter' && win) {
          taskUpdates.push({ condition: 'score_penalty_3', increment: 1 });
          taskUpdates.push({ condition: 'score_penalty_20', increment: 1 });
        }

        void reportTaskProgress(user._id, taskUpdates).catch((error) => {
          console.error('Failed to update penalty task progress:', error);
        });

        setIsWin(win);
        setCombo(newCombo);
        setPayout(pay);
        if (win) setCurrentWin(prev => prev + pay);
        else setCurrentWin(0);
        setTotalShots(s => s + 1);
        if (win) {
          setTotalGoals(g => g + 1);
          // DON'T update coins here anymore! Must click cashout.
          addXP(Math.floor(pay / 5));
          recordGame(true);
        } else {
          addXP(5);
          recordGame(false);
          // If lost, currentWin is 0, so no money given
        }
        setPhase('result');
      }, 650);
    }, 750);
  }, [user, phase, mode, combo, bet, addXP, recordGame]);

  if (!user) { navigate('/auth'); return null; }


  const continueSession = () => {
    if (!user) return;
    // Kayıptan sonra yeni tur = yeni bahis (ilk tur zaten idle'da düşülmüştü).
    // Galibiyetten sonra combo devamı: ekstra bahis yok.
    if (isWin === false) {
      if (user.coins < bet) return;
      updateCoins(-bet);
    }
    setPlayerZone(null);
    setSystemZone(null);
    setIsWin(null);
    setPayout(0);
    setPhase('choose');
  };

  const cashOut = () => {
    if (currentWin > 0) {
      updateCoins(currentWin);
    }
    setPlayerZone(null);
    setSystemZone(null);
    setIsWin(null);
    setPayout(0);
    setCurrentWin(0);
    setCombo(0);
    setPhase('idle');
  };

  const goToIdle = () => {
    // If they go to idle without cashing out during a streak, they cash out automatically
    if (currentWin > 0) {
      updateCoins(currentWin);
    }
    setPlayerZone(null);
    setSystemZone(null);
    setIsWin(null);
    setPayout(0);
    setCurrentWin(0);
    setCombo(0);
    setPhase('idle');
  };

  const isDisabled = phase === 'preparing' || phase === 'animating';
  const multiplier = getMultiplier(combo + 1, mode);

  // Win/loss message
  let resultTitle = '';
  let resultSub = '';
  if (isWin === true) {
    if (mode === 'shooter') { resultTitle = 'GOL!'; resultSub = `+${payout.toLocaleString('tr-TR')} coin`; }
    else { resultTitle = 'KURTARILDI!'; resultSub = `+${payout.toLocaleString('tr-TR')} coin`; }
  } else if (isWin === false) {
    if (mode === 'shooter') { resultTitle = 'KURTARILDI!'; resultSub = 'Kaleci tuttu'; }
    else { resultTitle = 'GOL YEDİN!'; resultSub = 'Şutçu geçti'; }
  }

  return (
    <div className="min-h-screen text-white overflow-hidden" style={{ background: '#0A0E17' }}>
      {/* Sticky header */}
      <nav className="sticky top-0 z-50 border-b border-white/5 backdrop-blur-lg" style={{ background: 'rgba(10,14,23,0.92)' }}>
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate('/home')}
            className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-1.5"
          >
            ← Ana Sayfa
          </button>
          <span className="font-heading font-bold text-gold tracking-widest text-sm">⚽ PENALTI</span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border"
            style={{ background: 'rgba(201,168,76,0.08)', borderColor: 'rgba(201,168,76,0.25)' }}>
            <span className="text-sm">🪙</span>
            <span className="font-mono font-bold text-gold text-sm">{user.coins.toLocaleString('tr-TR')}</span>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl p-3 text-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <p className="text-xs text-gray-500 mb-0.5">Bakiye</p>
            <p className="font-mono font-bold text-gold text-sm">{user.coins.toLocaleString('tr-TR')}</p>
          </div>
          <div className="rounded-xl p-3 text-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <p className="text-xs text-gray-500 mb-0.5">Gol / Şut</p>
            <p className="font-mono font-bold text-white text-sm">{totalGoals} / {totalShots}</p>
          </div>
          <div className="rounded-xl p-3 text-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <p className="text-xs text-gray-500 mb-0.5">Çarpan</p>
            <p className="font-mono font-bold text-sm" style={{ color: combo > 0 ? '#F97316' : '#9CA3AF' }}>
              {combo > 0 ? `${multiplier.toFixed(2)}x` : `${getMultiplier(1, mode).toFixed(2)}x`}
            </p>
          </div>
        </div>

        {/* Combo streak bar */}
        <AnimatePresence>
          {combo > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="rounded-xl p-3"
              style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.3)' }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-orange-400">🔥 {combo}x COMBO</span>
                <span className="text-xs text-orange-300 font-mono">{multiplier.toFixed(2)}x çarpan</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #F97316, #EF4444)' }}
                  animate={{ width: `${Math.min((combo / 4) * 100, 100)}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                {[1, 2, 3, 4].map(i => (
                  <span key={i}>
                    {getMultiplier(i, mode).toFixed(2)}x{i === 4 ? ' MAX' : ''}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mode switch — only between rounds */}
        {phase === 'idle' && (
          <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
            <button
              onClick={() => setMode('shooter')}
              className="flex-1 py-3 text-sm font-bold transition-all"
              style={{
                background: mode === 'shooter' ? '#C9A84C' : 'rgba(255,255,255,0.04)',
                color: mode === 'shooter' ? '#0A0E17' : '#9CA3AF',
              }}
            >
              ⚽ Şutçu Modu
            </button>
            <button
              onClick={() => setMode('keeper')}
              className="flex-1 py-3 text-sm font-bold transition-all"
              style={{
                background: mode === 'keeper' ? '#C9A84C' : 'rgba(255,255,255,0.04)',
                color: mode === 'keeper' ? '#0A0E17' : '#9CA3AF',
              }}
            >
              🧤 Kaleci Modu
            </button>
          </div>
        )}

        {/* Current mode badge (during game) */}
        {phase !== 'idle' && (
          <div className="flex justify-center">
            <span className="px-3 py-1 rounded-full text-xs font-bold"
              style={{ background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.3)', color: '#C9A84C' }}>
              {mode === 'shooter' ? '⚽ Şutçu Modu' : '🧤 Kaleci Modu'}
            </span>
          </div>
        )}

        {/* Stadium / Goal field */}
        <div className="relative rounded-2xl overflow-hidden shadow-2xl"
          style={{ aspectRatio: '5/3', border: '2px solid rgba(255,255,255,0.08)' }}>
          <WinEffectOverlay effect={equipped.effect} active={phase === 'result' && isWin === true} />
          <StadiumBackground fieldId={equipped.field?.id} />
          <div className="absolute inset-0 flex items-center justify-center" style={{ paddingBottom: '5%' }}>
            <div className="w-full h-full" style={{ maxWidth: '92%', maxHeight: '92%' }}>
              <GoalSVG
                phase={phase}
                playerZone={playerZone}
                systemZone={systemZone}
                mode={mode}
                onZoneClick={handleZoneClick}
                disabled={isDisabled}
              />
            </div>
          </div>

          {/* Instruction overlay */}
          {phase === 'idle' && (
            <div className="absolute bottom-4 left-0 right-0 flex justify-center">
              <span className="px-4 py-1.5 rounded-full text-xs text-white/60"
                style={{ background: 'rgba(0,0,0,0.5)' }}>
                Bahis seç ve Başla'ya bas
              </span>
            </div>
          )}
          {phase === 'choose' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute bottom-4 left-0 right-0 flex justify-center"
            >
              <span className="px-4 py-1.5 rounded-full text-xs font-bold text-white"
                style={{ background: 'rgba(201,168,76,0.7)', backdropFilter: 'blur(4px)' }}>
                {mode === 'shooter' ? '🎯 Altın halkaya tıkla — nereyi seçiyorsun?' : '🧤 Nereye atlıyorsun?'}
              </span>
            </motion.div>
          )}
          {phase === 'preparing' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute bottom-4 left-0 right-0 flex justify-center"
            >
              <span className="px-4 py-1.5 rounded-full text-xs font-bold text-white"
                style={{ background: 'rgba(201,168,76,0.7)', backdropFilter: 'blur(4px)' }}>
                {mode === 'shooter' ? '⚽ Şut çekiliyor...' : '🧤 Hazırlan...'}
              </span>
            </motion.div>
          )}
          {phase === 'animating' && (
            <div className="absolute bottom-4 left-0 right-0 flex justify-center">
              <span className="px-4 py-1.5 rounded-full text-xs text-white/60"
                style={{ background: 'rgba(0,0,0,0.5)' }}>
                ...
              </span>
            </div>
          )}

          {/* Result overlay */}
          <AnimatePresence>
            {phase === 'result' && isWin !== null && (
              <motion.div
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="absolute inset-0 flex flex-col items-center justify-center z-10"
                style={{ background: isWin ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)' }}
              >
                <p className="font-heading font-bold text-5xl drop-shadow-lg mb-1"
                  style={{ color: isWin ? '#22C55E' : '#EF4444' }}>
                  {resultTitle}
                </p>
                <p className="font-mono text-lg text-white/90 drop-shadow">{resultSub}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Auto-reset notice */}
        <AnimatePresence>
          {autoReset && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="text-center text-sm rounded-xl py-3 px-4"
              style={{ background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.3)', color: '#C9A84C' }}
            >
              🎁 Bakiyen bitti! 1,000 coin yüklendi.
            </motion.div>
          )}
        </AnimatePresence>

        {/* BET PHASE */}
        {phase === 'idle' && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500 text-center uppercase tracking-widest">Bahis Miktarı</p>
            <div className="flex gap-2 justify-center flex-wrap">
              {BETS.map(b => (
                <button
                  key={b}
                  onClick={() => setBet(b)}
                  disabled={user.coins < b}
                  className="px-4 py-2 rounded-xl text-sm font-bold transition-all"
                  style={{
                    background: bet === b ? '#C9A84C' : user.coins < b ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)',
                    color: bet === b ? '#0A0E17' : user.coins < b ? '#4B5563' : '#D1D5DB',
                    border: bet === b ? '2px solid #C9A84C' : '2px solid rgba(255,255,255,0.08)',
                    cursor: user.coins < b ? 'not-allowed' : 'pointer',
                  }}
                >
                  {b.toLocaleString('tr-TR')} 🪙
                </button>
              ))}
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={startRound}
              disabled={user.coins < bet}
              className="w-full py-4 rounded-2xl font-heading font-bold text-lg transition-all"
              style={{
                background: user.coins >= bet
                  ? 'linear-gradient(135deg, #C9A84C 0%, #E5C76B 50%, #C9A84C 100%)'
                  : 'rgba(255,255,255,0.05)',
                color: user.coins >= bet ? '#0A0E17' : '#4B5563',
                cursor: user.coins < bet ? 'not-allowed' : 'pointer',
                boxShadow: user.coins >= bet ? '0 4px 24px rgba(201,168,76,0.35)' : 'none',
              }}
            >
              BAŞLA — {bet.toLocaleString('tr-TR')} 🪙
            </motion.button>
          </div>
        )}

      {/* RESULT PHASE actions */}
      {phase === 'result' && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-3"
        >
          {/* Top row: Cashout button if they have current win */}
          {isWin && currentWin > 0 && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={cashOut}
              className="w-full py-4 rounded-2xl font-heading font-bold text-lg transition-all"
              style={{
                background: 'linear-gradient(135deg, #10B981 0%, #34D399 50%, #10B981 100%)',
                color: '#022C22',
                boxShadow: '0 4px 24px rgba(16,185,129,0.35)',
              }}
            >
              OYUNDAN ÇEKİL — {currentWin.toLocaleString('tr-TR')} 🪙
            </motion.button>
          )}

          {/* Bottom row: Mod/Bahis Değiştir + Tekrar (Devam Et) */}
          <div className="flex gap-3">
            <button
              onClick={goToIdle}
              className="flex-1 py-4 rounded-2xl font-bold text-sm transition-all"
              style={{
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#D1D5DB',
              }}
            >
              Bahis / Mod Değiştir
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={continueSession}
              disabled={isWin === false && user.coins < bet}
              className="flex-1 py-4 rounded-2xl font-heading font-bold text-sm transition-all"
              style={{
                background:
                  isWin === false && user.coins < bet
                    ? 'rgba(255,255,255,0.05)'
                    : 'linear-gradient(135deg, #C9A84C 0%, #E5C76B 50%, #C9A84C 100%)',
                color: isWin === false && user.coins < bet ? '#4B5563' : '#0A0E17',
                cursor: isWin === false && user.coins < bet ? 'not-allowed' : 'pointer',
                boxShadow:
                  isWin === false && user.coins < bet ? 'none' : '0 4px 20px rgba(201,168,76,0.3)',
              }}
            >
              {isWin === false && user.coins < bet
                ? `Yetersiz bakiye (${bet.toLocaleString('tr-TR')} 🪙)`
                : isWin === false
                  ? `Devam et — ${bet.toLocaleString('tr-TR')} 🪙`
                  : 'Devam et'}
            </motion.button>
          </div>
        </motion.div>
      )}

        {/* Info card */}
        <div className="rounded-xl p-4 text-xs space-y-1.5"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="text-gray-400">
            <span className="text-gray-300 font-semibold">Şutçu:</span> Kalecinin atlayamadığı yöne şut at → GOL
          </div>
          <div className="text-gray-400">
            <span className="text-gray-300 font-semibold">Kaleci:</span> Şutçunun aynı yönünü seç → KURTARILDI
          </div>
          <div className="text-gray-400">
            <span className="text-gray-300 font-semibold">Combo:</span>{' '}
            {mode === 'shooter'
              ? 'Ard arda kazan → 1.06x → 1.30x → 1.75x → 2.50x MAX'
              : 'Ard arda kurtul → 2.20x → 3.50x → 5.00x → 7.00x MAX'}
          </div>
        </div>
      </div>
    </div>
  );
}
