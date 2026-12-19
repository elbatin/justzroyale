import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AppShell from '../components/layout/AppShell';
import { useAuthStore } from '../stores/authStore';
import { useCosmeticsStore } from '../stores/cosmeticsStore';
import WinEffectOverlay from '../components/cosmetics/WinEffectOverlay';

type RacePhase = 'idle' | 'countdown' | 'racing' | 'finished';

type RaceResultModal = {
  won: boolean;
  payout: number;
  winnerName: string;
  amountWagered: number;
};

type Horse = {
  id: string;
  name: string;
  odds: number;
  color: string;
};

type LaneState = {
  position: number;
  speed: number;
  burst: boolean;
  finished: boolean;
};

type RaceProfile = {
  baseSpeed: number;
  burstChance: number;
  stamina: number;
  kick: number;
  cadenceOffset: number;
};

/** Görünen çarpanlar (düşük = favori). Simülasyon gücü bu listeden çok hafif etkilenir; Thunder ekstra dengelenir. */
const HORSES: Horse[] = [
  { id: 'thunder', name: 'Thunder', odds: 1.58, color: '#4e342e' },
  { id: 'lightning', name: 'Lightning', odds: 1.72, color: '#8d6e63' },
  { id: 'storm', name: 'Storm', odds: 1.92, color: '#6d4c41' },
  { id: 'blaze', name: 'Blaze', odds: 1.62, color: '#7b3f2a' },
  { id: 'shadow', name: 'Shadow', odds: 2.08, color: '#2b2b2b' },
  { id: 'wind', name: 'Wind', odds: 1.82, color: '#b89b72' },
];

/** Kazançta hafif ev payı: uzun vadede ne çok kazandırır ne de sert kaybettirir. */
const HORSE_RACING_NET_PAYOUT_MULT = 0.93;

const TICK_MS = 90;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function formatCoins(value: number) {
  return value.toLocaleString('tr-TR');
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace('#', '');
  const safeHex = normalized.length === 3
    ? normalized.split('').map((char) => `${char}${char}`).join('')
    : normalized;

  const parsed = Number.parseInt(safeHex, 16);
  const red = (parsed >> 16) & 255;
  const green = (parsed >> 8) & 255;
  const blue = parsed & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function createInitialLaneStates() {
  return HORSES.reduce<Record<string, LaneState>>((accumulator, horse) => {
    accumulator[horse.id] = { position: 0, speed: 0, burst: false, finished: false };
    return accumulator;
  }, {});
}

function createRaceProfiles() {
  // Eski (6 - odds)*0.11 favorileri (özellikle Thunder) aşırı güçlendiriyordu; fark ~0.05–0.09 bandında kalsın.
  const refOdds = 2.12;
  return HORSES.reduce<Record<string, RaceProfile>>((accumulator, horse) => {
    const favoriteBoost = clamp((refOdds - horse.odds) * 0.085, 0, 0.09);
    let baseSpeed = 0.94 + favoriteBoost + Math.random() * 0.22;
    if (horse.id === 'thunder') {
      baseSpeed -= 0.04;
    }
    if (horse.id === 'shadow' || horse.id === 'storm') {
      baseSpeed += 0.018;
    }

    const burstBias =
      horse.id === 'thunder' ? -0.025
        : horse.id === 'shadow' ? 0.03
          : horse.id === 'storm' ? 0.02
            : 0;

    accumulator[horse.id] = {
      baseSpeed,
      burstChance: clamp(0.124 + burstBias + Math.random() * 0.058, 0.072, 0.21),
      stamina: 0.8 + Math.random() * 0.24,
      kick: 0.52 + Math.random() * 0.38,
      cadenceOffset: Math.random() * Math.PI * 2,
    };
    return accumulator;
  }, {});
}

function HorseSprite({
  horse,
  isSelected,
  isWinner,
  isRacing,
  burst,
}: {
  horse: Horse;
  isSelected: boolean;
  isWinner: boolean;
  isRacing: boolean;
  burst: boolean;
}) {
  const glow = isWinner ? 'rgba(250, 204, 21, 0.28)' : hexToRgba(horse.color, isSelected ? 0.22 : 0.12);

  // We use a CSS filter to colorize the horse emoji dynamically based on the horse's assigned color.
  // Since we can't perfectly colorize an emoji with a simple CSS hex, we'll give it a strong colored drop-shadow.
  return (
    <div className="relative flex h-24 w-[120px] items-center justify-center">
      {/* Shadow under the horse */}
      <motion.div
        className="absolute bottom-2 left-4 h-3 w-20 rounded-[100%] blur-md"
        style={{ background: 'rgba(15, 23, 42, 0.65)' }}
        animate={isRacing ? { scaleX: [1, 1.2, 0.9, 1], opacity: [0.4, 0.6, 0.3, 0.4] } : { scaleX: [1, 1.05, 1], opacity: [0.3, 0.4, 0.3] }}
        transition={{ duration: isRacing ? 0.45 : 1.4, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
      />

      {burst && (
        <div className="pointer-events-none absolute inset-y-4 -left-6 w-16">
          {[0, 1, 2].map((particle) => (
            <motion.span
              key={particle}
              className="absolute rounded-full bg-white/90"
              style={{
                left: `${particle * 12}px`,
                top: `${16 + particle * 6}px`,
                width: `${8 - particle}px`,
                height: `${8 - particle}px`,
                boxShadow: `0 0 20px ${glow}`,
              }}
              animate={{ x: [0, -20 - particle * 5], y: [0, -4 - particle], opacity: [1, 0], scale: [1, 0.5] }}
              transition={{ duration: 0.35 + particle * 0.05, repeat: Number.POSITIVE_INFINITY, ease: 'easeOut' }}
            />
          ))}
        </div>
      )}

      {/* The Horse Emoji */}
      <motion.div
        className="relative text-[64px] leading-none"
        style={{ 
          filter: `drop-shadow(0 4px 12px ${hexToRgba(horse.color, 0.6)}) ${isSelected ? `drop-shadow(0 0 24px ${hexToRgba(horse.color, 0.4)})` : ''}`,
          textShadow: '0 0 0 rgba(0,0,0,0)', // Clean rendering
          transform: 'scaleX(-1)' // Emojis face left natively (🏇), so we MUST flip them using scaleX(-1) to face right
        }}
        initial={{ scaleX: -1 }} // Ensures it starts facing the right way (to the right finish line)
        animate={isRacing 
          ? { 
              y: [0, -8, 2, 0], 
              rotate: [-2, 4, -4, -2],
              scaleY: [1, 1.05, 0.95, 1],
              scaleX: [-1, -0.98, -1.02, -1] // Keep it negative so it stays flipped!
            } 
          : { y: [0, -2, 0], scaleX: -1 }
        }
        transition={{ duration: isRacing ? 0.45 : 1.6, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
      >
        🏇
      </motion.div>
    </div>
  );
}

export default function HorseRacingPage() {
  const { user, updateCoins, recordGame } = useAuthStore();
  const { equipped } = useCosmeticsStore();
  const [selectedHorse, setSelectedHorse] = useState<string>('thunder');
  const [betAmount, setBetAmount] = useState(150);
  const [racePhase, setRacePhase] = useState<RacePhase>('idle');
  const [countdown, setCountdown] = useState<number | 'GO' | null>(null);
  const [lanes, setLanes] = useState<Record<string, LaneState>>(() => createInitialLaneStates());
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [lastRaceResult, setLastRaceResult] = useState<RaceResultModal | null>(null);
  const [showWinEffect, setShowWinEffect] = useState(false);

  const countdownIntervalRef = useRef<number | null>(null);
  const countdownLaunchRef = useRef<number | null>(null);
  const raceLoopRef = useRef<number | null>(null);
  const lanesRef = useRef<Record<string, LaneState>>(createInitialLaneStates());
  const profilesRef = useRef<Record<string, RaceProfile>>(createRaceProfiles());
  const tickRef = useRef(0);
  const winnerRef = useRef<string | null>(null);
  const winnerTickRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = 'At Yarışı - JustzRoyale';
  }, []);

  const clearRaceTimers = useCallback(() => {
    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (countdownLaunchRef.current) {
      window.clearTimeout(countdownLaunchRef.current);
      countdownLaunchRef.current = null;
    }
    if (raceLoopRef.current) {
      window.clearInterval(raceLoopRef.current);
      raceLoopRef.current = null;
    }
  }, []);

  useEffect(() => () => clearRaceTimers(), [clearRaceTimers]);

  const controlsLocked = racePhase === 'countdown' || racePhase === 'racing';
  const selectedHorseMeta = useMemo(
    () => HORSES.find((horse) => horse.id === selectedHorse) ?? HORSES[0],
    [selectedHorse],
  );
  const projectedPayout = Math.floor(betAmount * selectedHorseMeta.odds * HORSE_RACING_NET_PAYOUT_MULT);
  const quickBetOptions = useMemo(() => {
    if (!user) {
      return [50, 100, 250, 500];
    }

    const dynamicCap = Math.max(50, Math.floor(user.coins / 4 / 50) * 50);
    return Array.from(new Set([50, 100, 250, 500, dynamicCap, betAmount]))
      .filter((value) => value >= 50)
      .sort((left, right) => left - right)
      .slice(0, 6);
  }, [betAmount, user]);

  const statusLabel = racePhase === 'countdown'
    ? 'Start hazırlanıyor'
    : racePhase === 'racing'
      ? 'Yarış devam ediyor'
      : racePhase === 'finished'
        ? 'Koşu tamamlandı'
        : 'Hazır';

  const finalizeRace = useCallback((resolvedWinnerId: string, currentBet: { horseId: string; amount: number }) => {
    clearRaceTimers();
    setRacePhase('finished');
    setCountdown(null);
    setWinnerId(resolvedWinnerId);
    winnerRef.current = resolvedWinnerId;

    const resolvedWinner = HORSES.find((horse) => horse.id === resolvedWinnerId) ?? HORSES[0];
    const selectedWon = resolvedWinnerId === currentBet.horseId;
    const payout = selectedWon
      ? Math.floor(currentBet.amount * resolvedWinner.odds * HORSE_RACING_NET_PAYOUT_MULT)
      : 0;

    if (selectedWon) {
      updateCoins(payout);
      setShowWinEffect(true);
      setTimeout(() => setShowWinEffect(false), 3000);
    }

    setLastRaceResult({
      won: selectedWon,
      payout,
      winnerName: resolvedWinner.name,
      amountWagered: currentBet.amount,
    });

    recordGame(selectedWon);
  }, [clearRaceTimers, recordGame, updateCoins, user]);

  const startRaceLoop = useCallback((currentBet: { horseId: string; amount: number }) => {
    setRacePhase('racing');
    tickRef.current = 0;
    winnerRef.current = null;
    winnerTickRef.current = null;
    setWinnerId(null);

    raceLoopRef.current = window.setInterval(() => {
      tickRef.current += 1;
      const currentLanes = lanesRef.current;
      const leaderPosition = Math.max(...HORSES.map((horse) => currentLanes[horse.id]?.position ?? 0));
      const nextLanes: Record<string, LaneState> = {};
      let allFinished = true;
      let detectedWinner: string | null = null;

      HORSES.forEach((horse) => {
        const lane = currentLanes[horse.id] ?? { position: 0, speed: 0, burst: false, finished: false };
        const profile = profilesRef.current[horse.id];

        if (lane.finished) {
          nextLanes[horse.id] = { ...lane, speed: Math.max(lane.speed * 0.85, 0.25), burst: false };
          return;
        }

        const progressRatio = lane.position / 100;
        const cadence = (Math.sin(tickRef.current * 0.56 + profile.cadenceOffset) + 1) / 2;
        const draftingBoost = leaderPosition - lane.position > 11 ? 0.24 : 0;
        const burst = Math.random() < profile.burstChance * (progressRatio < 0.85 ? 1 : 0.58);
        const fatigue = progressRatio > 0.72 ? (progressRatio - 0.72) * (1.18 - profile.stamina) * 2.2 : 0;
        const finalKick = progressRatio > 0.82 ? profile.kick * 0.42 : 0;
        const increment = clamp(
          profile.baseSpeed + cadence * 0.62 + draftingBoost + (burst ? 0.9 + Math.random() * 0.75 : 0) + finalKick - fatigue + (Math.random() - 0.5) * 0.31,
          0.46,
          3.15,
        );

        const nextPosition = clamp(lane.position + increment, 0, 100);
        const finished = nextPosition >= 100;

        if (!finished) {
          allFinished = false;
        }
        if (!winnerRef.current && !detectedWinner && finished) {
          detectedWinner = horse.id;
        }

        nextLanes[horse.id] = {
          position: nextPosition,
          speed: increment,
          burst,
          finished,
        };
      });

      lanesRef.current = nextLanes;
      setLanes(nextLanes);

      const liveBoard = HORSES
        .map((horse) => ({ horse, lane: nextLanes[horse.id] }))
        .sort((left, right) => right.lane.position - left.lane.position || right.lane.speed - left.lane.speed);

      if (detectedWinner && !winnerRef.current) {
        winnerRef.current = detectedWinner;
        winnerTickRef.current = tickRef.current;
        setWinnerId(detectedWinner);
      }

      const enoughGapAfterWinner = winnerRef.current
        && winnerTickRef.current !== null
        && tickRef.current - winnerTickRef.current >= 14;

      if (allFinished || tickRef.current > 170 || enoughGapAfterWinner) {
        const resolvedWinnerId = winnerRef.current ?? liveBoard[0].horse.id;
        finalizeRace(resolvedWinnerId, currentBet);
      }
    }, TICK_MS);
  }, [finalizeRace]);

  const handlePlaceBet = useCallback(() => {
    if (!user || controlsLocked || betAmount < 50 || user.coins < betAmount) {
      return;
    }

    const currentBet = { horseId: selectedHorse, amount: betAmount };
    clearRaceTimers();
    updateCoins(-betAmount);
    profilesRef.current = createRaceProfiles();
    lanesRef.current = createInitialLaneStates();
    setLanes(lanesRef.current);
    setRacePhase('countdown');
    setCountdown(3);
    setWinnerId(null);
    setLastRaceResult(null);

    let currentCountdown = 3;
    countdownIntervalRef.current = window.setInterval(() => {
      currentCountdown -= 1;

      if (currentCountdown > 0) {
        setCountdown(currentCountdown);
        return;
      }

      window.clearInterval(countdownIntervalRef.current!);
      countdownIntervalRef.current = null;
      setCountdown('GO');
      countdownLaunchRef.current = window.setTimeout(() => {
        setCountdown(null);
        startRaceLoop(currentBet);
      }, 620);
    }, 820);
  }, [betAmount, clearRaceTimers, controlsLocked, selectedHorse, startRaceLoop, updateCoins, user]);

  if (!user) {
    return null;
  }

  return (
    <AppShell title="At Yarışı">
      <div className="mx-auto max-w-7xl space-y-5 px-2 pb-4 sm:px-0">
        <motion.section
          className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#08111f] p-4 shadow-[0_24px_80px_rgba(8,17,31,0.65)] sm:p-6"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <WinEffectOverlay effect={equipped.effect} active={showWinEffect} />
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.32em] text-white/45">Yarış Pisti</div>
              <div className="mt-1 text-2xl font-black text-white">Uzun Pist Modu</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70">
                {statusLabel}
              </span>
              {winnerId && (
                <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-xs font-semibold text-amber-100">
                  Kazanan: {HORSES.find((horse) => horse.id === winnerId)?.name}
                </span>
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(51,65,85,0.4),_rgba(2,6,23,0.98)_65%)] p-3 sm:p-5">
            <motion.div
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent,rgba(255,255,255,0.05),transparent)]"
              animate={{ x: ['-120%', '120%'] }}
              transition={{ duration: 4.2, repeat: Number.POSITIVE_INFINITY, ease: 'linear' }}
            />

            <AnimatePresence>
              {countdown !== null && (
                <motion.div
                  className="absolute inset-0 z-20 grid place-items-center bg-slate-950/72 backdrop-blur-md"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.div
                    key={countdown}
                    className="rounded-full border border-amber-300/30 bg-amber-300/10 px-10 py-8 text-center shadow-[0_0_60px_rgba(250,204,21,0.18)]"
                    initial={{ opacity: 0, scale: 0.72, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 1.2, y: -18 }}
                  >
                    <div className="text-xs font-black uppercase tracking-[0.35em] text-amber-200">Start</div>
                    <div className="mt-3 text-7xl font-black text-white">{countdown}</div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-3">
              {HORSES.map((horse) => {
                const lane = lanes[horse.id] ?? { position: 0, speed: 0, burst: false, finished: false };
                const isSelected = horse.id === selectedHorse;
                const isWinner = horse.id === winnerId;
                const renderedLeft = clamp(lane.position, 1, 95);

                return (
                  <div
                    key={horse.id}
                    className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[120px_minmax(0,1fr)]"
                  >
                    <div className="truncate text-sm font-black uppercase tracking-[0.14em] text-white/88 sm:text-base">
                      {horse.name}
                    </div>

                    <div
                      className="relative h-[120px] overflow-hidden rounded-[1.5rem] border"
                      style={{
                        borderColor: isSelected ? hexToRgba(horse.color, 0.6) : 'rgba(255,255,255,0.08)',
                        background: `linear-gradient(180deg, ${hexToRgba(horse.color, 0.12)}, rgba(4, 12, 24, 0.95))`,
                        boxShadow: isWinner ? '0 0 0 1px rgba(250,204,21,0.35), 0 0 44px rgba(250,204,21,0.12)' : 'none',
                      }}
                    >
                      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(148,163,184,0.06),transparent_22%,transparent_76%,rgba(255,255,255,0.04))]" />
                      <div className="absolute inset-y-0 left-0 right-0 bg-[repeating-linear-gradient(90deg,transparent,transparent_90px,rgba(255,255,255,0.04)_90px,rgba(255,255,255,0.04)_94px)]" />
                      <div className="absolute bottom-0 left-0 right-0 h-8 bg-[linear-gradient(180deg,rgba(120,53,15,0.06),rgba(120,53,15,0.26))]" />
                      <div className="absolute right-6 top-0 bottom-0 flex w-4 items-center justify-center">
                        <div className="h-full w-1 rounded-full bg-[repeating-linear-gradient(180deg,#fff,#fff_12px,transparent_12px,transparent_20px)] opacity-90" />
                      </div>

                      <motion.div
                        className="absolute top-1/2 -translate-y-1/2"
                        animate={{ left: `calc(${renderedLeft}% - 5.5rem)` }}
                        transition={{ duration: TICK_MS / 1000, ease: 'linear' }}
                      >
                        <HorseSprite
                          horse={horse}
                          isSelected={isSelected}
                          isWinner={isWinner}
                          isRacing={racePhase === 'racing'}
                          burst={lane.burst}
                        />
                      </motion.div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section
          className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-[0_22px_60px_rgba(8,15,31,0.32)] backdrop-blur-md"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.28em] text-white/45">Bahis</div>
              <div className="mt-1 text-2xl font-black text-white">Atını seç ve başlat</div>
            </div>
            <div className="rounded-2xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-right">
              <div className="text-[11px] uppercase tracking-[0.2em] text-amber-100/70">Bakiye</div>
              <div className="text-lg font-black text-amber-200">{formatCoins(user.coins)} 🪙</div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {HORSES.map((horse) => {
              const isActive = selectedHorse === horse.id;
              return (
                <button
                  key={horse.id}
                  type="button"
                  onClick={() => setSelectedHorse(horse.id)}
                  disabled={controlsLocked}
                  className={`rounded-[1.4rem] border p-4 text-left transition ${controlsLocked ? 'cursor-not-allowed opacity-60' : 'hover:-translate-y-0.5'}`}
                  style={{
                    borderColor: isActive ? hexToRgba(horse.color, 0.72) : 'rgba(255,255,255,0.08)',
                    background: isActive
                      ? `linear-gradient(135deg, ${hexToRgba(horse.color, 0.24)}, rgba(15, 23, 42, 0.88))`
                      : 'rgba(15, 23, 42, 0.55)',
                    boxShadow: isActive ? `0 0 38px ${hexToRgba(horse.color, 0.14)}` : 'none',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-lg font-black text-white">{horse.name}</div>
                    <div className="text-lg font-black text-white/75">{horse.odds}x</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_auto] xl:items-end">
            <div>
              <div className="mb-2 flex items-center justify-between text-sm">
                <label htmlFor="horse-race-bet" className="text-white/60">Bahis miktarı</label>
                <span className="font-bold text-emerald-200">{formatCoins(projectedPayout)} 🪙</span>
              </div>
              <input
                id="horse-race-bet"
                type="number"
                min={50}
                max={Math.max(user.coins, 50)}
                step={50}
                value={betAmount}
                disabled={controlsLocked}
                onChange={(event) => {
                  const nextValue = Number(event.target.value);
                  setBetAmount(clamp(Number.isNaN(nextValue) ? 50 : nextValue, 50, Math.max(user.coins, 50)));
                }}
                className="w-full rounded-[1.2rem] border border-white/10 bg-slate-950/70 px-4 py-4 text-xl font-black text-white outline-none transition focus:border-amber-300/45"
              />
            </div>

            <button
              type="button"
              onClick={handlePlaceBet}
              disabled={controlsLocked || user.coins < betAmount || betAmount < 50}
              className={`rounded-[1.4rem] px-6 py-4 text-base font-black transition xl:min-w-[260px] ${
                controlsLocked || user.coins < betAmount || betAmount < 50
                  ? 'cursor-not-allowed bg-slate-800 text-white/35'
                  : 'bg-[linear-gradient(135deg,#facc15,#f59e0b)] text-slate-950 shadow-[0_16px_40px_rgba(250,204,21,0.28)] hover:-translate-y-0.5'
              }`}
            >
              {racePhase === 'countdown'
                ? 'Start hazırlanıyor...'
                : racePhase === 'racing'
                  ? 'Yarış canlı akıyor...'
                  : `${formatCoins(betAmount)} 🪙 ile başlat`}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {quickBetOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setBetAmount(clamp(option, 50, Math.max(user.coins, 50)))}
                disabled={controlsLocked}
                className={`rounded-2xl border px-3 py-3 text-sm font-bold transition ${
                  betAmount === option
                    ? 'border-amber-300 bg-amber-300 text-slate-950'
                    : 'border-white/10 bg-slate-950/55 text-white/75 hover:border-amber-300/40'
                } ${controlsLocked ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                {formatCoins(option)}
              </button>
            ))}
          </div>
        </motion.section>
      </div>

      <AnimatePresence>
        {racePhase === 'finished' && lastRaceResult && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B14]/80 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="w-full max-w-md overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#0A1120] shadow-[0_32px_100px_rgba(0,0,0,0.8)]"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
            >
              <div className={`p-8 text-center ${lastRaceResult.won ? 'bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.15),_transparent_70%)]' : 'bg-[radial-gradient(ellipse_at_top,_rgba(244,63,94,0.15),_transparent_70%)]'}`}>
                <div className="mb-4 text-[80px] leading-none">
                  {lastRaceResult.won ? '🎉' : '💸'}
                </div>
                <h2 className="text-3xl font-black text-white">
                  {lastRaceResult.won ? 'KAZANDIN!' : 'KAYBETTİN'}
                </h2>
                <p className="mt-2 text-lg text-white/70">
                  <strong className="text-white">{lastRaceResult.winnerName}</strong> yarışı birinci tamamladı.
                </p>
                
                <div className="mt-6 flex justify-center">
                  <div className={`rounded-2xl border px-8 py-5 ${
                    lastRaceResult.won 
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' 
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  }`}>
                    <div className="text-xs font-bold uppercase tracking-widest opacity-80">
                      {lastRaceResult.won ? 'Kazanılan Miktar' : 'Kaybedilen Miktar'}
                    </div>
                    <div className="mt-1 text-4xl font-black">
                      {lastRaceResult.won ? '+' : '-'}{formatCoins(lastRaceResult.won ? lastRaceResult.payout : lastRaceResult.amountWagered)} 🪙
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => setRacePhase('idle')}
                  className="mt-8 w-full rounded-[1.4rem] bg-white/10 px-6 py-4 text-base font-black text-white transition hover:bg-white/20 active:scale-95"
                >
                  Yeni Yarışa Geç
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
