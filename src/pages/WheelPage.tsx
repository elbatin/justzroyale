import { useState } from 'react';
import AppShell from '../components/layout/AppShell';
import { useAuthStore } from '../stores/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '../lib/i18n';

const WHEEL_SPIN_MS = 4200;
const WHEEL_SPIN_EASE = 'cubic-bezier(0.12, 0.76, 0.22, 1)';
const WHEEL_FULL_SPINS_DEG = 360 * 5;
const PREMIUM_SPIN_COST = 500;

type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'special';

interface WheelSegment {
  index: number;
  key: string;
  label: string;
  shortLabel: string;
  rarity: Rarity;
  coinsWon: number;
}

const SEGMENTS: WheelSegment[] = [
  { index: 0, key: 'coins_100', label: '100 🪙', shortLabel: '100🪙', rarity: 'common', coinsWon: 100 },
  { index: 1, key: 'coins_250', label: '250 🪙', shortLabel: '250🪙', rarity: 'rare', coinsWon: 250 },
  { index: 2, key: 'coins_50', label: '50 🪙', shortLabel: '50🪙', rarity: 'common', coinsWon: 50 },
  { index: 3, key: 'coins_500', label: '500 🪙', shortLabel: '500🪙', rarity: 'epic', coinsWon: 500 },
  { index: 4, key: 'coins_75', label: '75 🪙', shortLabel: '75🪙', rarity: 'common', coinsWon: 75 },
  { index: 5, key: 'coins_1000', label: '1000 🪙', shortLabel: '1K🪙', rarity: 'legendary', coinsWon: 1000 },
  { index: 6, key: 'coins_150', label: '150 🪙', shortLabel: '150🪙', rarity: 'common', coinsWon: 150 },
  { index: 7, key: 'coins_300', label: '300 🪙', shortLabel: '300🪙', rarity: 'rare', coinsWon: 300 },
  { index: 8, key: 'coins_200', label: '200 🪙', shortLabel: '200🪙', rarity: 'common', coinsWon: 200 },
  { index: 9, key: 'coins_750', label: '750 🪙', shortLabel: '750🪙', rarity: 'epic', coinsWon: 750 },
  { index: 10, key: 'coins_125', label: '125 🪙', shortLabel: '125🪙', rarity: 'common', coinsWon: 125 },
  { index: 11, key: 'coins_5000', label: '5000 🪙', shortLabel: '5K🪙', rarity: 'special', coinsWon: 5000 },
];

const RARITY_COLORS: Record<Rarity, string> = {
  common: '#4B5563',
  rare: '#2563EB',
  epic: '#7C3AED',
  legendary: '#D97706',
  special: '#0891B2',
};

const RARITY_WEIGHTS: Record<Rarity, number> = {
  common: 40,
  rare: 25,
  epic: 15,
  legendary: 10,
  special: 5,
};

function pickWeightedSegment(): WheelSegment {
  const totalWeight = SEGMENTS.reduce((sum, s) => sum + RARITY_WEIGHTS[s.rarity], 0);
  let rand = Math.random() * totalWeight;
  for (const seg of SEGMENTS) {
    rand -= RARITY_WEIGHTS[seg.rarity];
    if (rand <= 0) return seg;
  }
  return SEGMENTS[0]!;
}

interface HistoryEntry {
  id: string;
  label: string;
  coinsWon: number;
  spinType: 'free' | 'premium';
  rarity: Rarity;
  ts: number;
}

export default function WheelPage() {
  const { user, updateCoins } = useAuthStore();
  const { lang } = useLang();
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<WheelSegment | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [freeSpinUsed, setFreeSpinUsed] = useState(false);

  const canFree = !freeSpinUsed;
  const canPremium = (user?.coins ?? 0) >= PREMIUM_SPIN_COST;

  const createSegmentPath = (index: number, total: number) => {
    const angle = (360 / total) * index;
    const segmentAngle = 360 / total;
    const startAngle = (angle - 90) * (Math.PI / 180);
    const endAngle = (angle + segmentAngle - 90) * (Math.PI / 180);
    const radius = 180;
    const cx = 180;
    const cy = 180;
    const x1 = cx + radius * Math.cos(startAngle);
    const y1 = cy + radius * Math.sin(startAngle);
    const x2 = cx + radius * Math.cos(endAngle);
    const y2 = cy + radius * Math.sin(endAngle);
    return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`;
  };

  const handleSpin = (spinType: 'free' | 'premium') => {
    if (spinning || !user) return;
    if (spinType === 'free' && !canFree) return;
    if (spinType === 'premium') {
      if (!canPremium) return;
      updateCoins(-PREMIUM_SPIN_COST);
    }
    if (spinType === 'free') setFreeSpinUsed(true);

    const picked = pickWeightedSegment();
    setSpinning(true);
    setResult(null);

    const n = SEGMENTS.length;
    const segmentAngle = 360 / n;
    const desiredMod = (((picked.index + 0.5) * segmentAngle) % 360 + 360) % 360;

    setRotation((prev) => {
      const currentMod = ((prev % 360) + 360) % 360;
      let deltaMod = (desiredMod - currentMod + 360) % 360;
      if (deltaMod === 0) deltaMod = 360;
      return prev + WHEEL_FULL_SPINS_DEG + deltaMod;
    });

    window.setTimeout(() => {
      setResult(picked);
      setSpinning(false);
      updateCoins(picked.coinsWon);
      setHistory((prev) => [{
        id: Date.now().toString(),
        label: picked.label,
        coinsWon: picked.coinsWon,
        spinType,
        rarity: picked.rarity,
        ts: Date.now(),
      }, ...prev.slice(0, 9)]);
    }, WHEEL_SPIN_MS + 300);
  };

  const rarityLabel = (r: Rarity) => {
    if (lang === 'en') return r.charAt(0).toUpperCase() + r.slice(1);
    const map: Record<Rarity, string> = { common: 'Yaygın', rare: 'Nadir', epic: 'Efsanevi', legendary: 'Efsane', special: 'Özel' };
    return map[r];
  };

  if (!user) return null;

  return (
    <AppShell title={lang === 'tr' ? 'Şans Çarkı' : 'Lucky Wheel'}>
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/5 bg-[#111827] p-6">
          <h1 className="text-4xl font-bold text-center bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent" style={{ fontFamily: 'Cinzel, serif' }}>
            🎡 {lang === 'tr' ? 'Şans Çarkı' : 'Lucky Wheel'}
          </h1>
          <p className="mt-2 text-center text-sm text-gray-400">
            {lang === 'tr' ? 'Harika ödüller kazanmak için çarkı çevir!' : 'Spin the wheel to win amazing prizes!'}
          </p>
        </motion.div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          {/* Wheel */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl border border-white/5 bg-[#111827] p-6">
            <div className="relative mx-auto flex h-[420px] w-[420px] max-w-full items-center justify-center">
              <div className="absolute -top-2 left-1/2 z-30 -translate-x-1/2 text-4xl drop-shadow-lg">👇</div>
              <div
                className="relative h-[360px] w-[360px] overflow-hidden rounded-full border-[12px] border-amber-500 shadow-2xl will-change-transform"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: `transform ${WHEEL_SPIN_MS}ms ${WHEEL_SPIN_EASE}`,
                  boxShadow: '0 0 50px rgba(251, 191, 36, 0.3)',
                }}
              >
                <svg className="pointer-events-none absolute inset-0 z-[1] h-full w-full" viewBox="0 0 360 360" aria-hidden>
                  {SEGMENTS.map((segment) => (
                    <path
                      key={segment.key}
                      d={createSegmentPath(segment.index, SEGMENTS.length)}
                      fill={RARITY_COLORS[segment.rarity]}
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
                {SEGMENTS.map((segment) => {
                  const n = SEGMENTS.length;
                  const segmentAngle = 360 / n;
                  const midDeg = (segment.index + 0.5) * segmentAngle - 90;
                  return (
                    <div
                      key={`lbl-${segment.key}`}
                      className="pointer-events-none absolute left-1/2 top-1/2 z-[8] h-0 w-0"
                      style={{ transform: `rotate(${midDeg}deg) translateY(-124px)` }}
                    >
                      <div
                        style={{ transform: `translate(-50%, -50%) rotate(${-midDeg - rotation}deg)`, transition: `transform ${WHEEL_SPIN_MS}ms ${WHEEL_SPIN_EASE}` }}
                        className="flex w-[92px] flex-col items-center justify-center text-center"
                      >
                        <span className="line-clamp-2 text-[11px] font-bold leading-tight tracking-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                          {segment.shortLabel}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div className="absolute left-1/2 top-1/2 z-10 flex h-28 w-28 shrink-0 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-br from-amber-600 to-amber-700 text-white shadow-xl">
                  <span className="select-none text-4xl leading-none">🎡</span>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              {canFree && (
                <motion.button
                  whileHover={{ scale: spinning ? 1 : 1.02 }}
                  whileTap={{ scale: spinning ? 1 : 0.98 }}
                  onClick={() => handleSpin('free')}
                  disabled={spinning}
                  className={`w-full rounded-2xl border-2 px-6 py-4 font-bold text-lg transition-all ${
                    spinning ? 'border-emerald-800 bg-emerald-900/50 text-emerald-400 cursor-not-allowed animate-pulse' : 'border-emerald-500 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white hover:from-emerald-700 hover:to-emerald-800 shadow-lg'
                  }`}
                >
                  {spinning ? (lang === 'tr' ? '⏳ Çevriliyor...' : '⏳ Spinning...') : (lang === 'tr' ? '🎁 ÜCRETSİZ ÇEVİR' : '🎁 FREE SPIN')}
                </motion.button>
              )}

              <motion.button
                whileHover={{ scale: (spinning || !canPremium) ? 1 : 1.02 }}
                whileTap={{ scale: (spinning || !canPremium) ? 1 : 0.98 }}
                onClick={() => handleSpin('premium')}
                disabled={spinning || !canPremium}
                className={`w-full rounded-2xl border-2 px-6 py-4 font-bold text-lg transition-all ${
                  spinning ? 'border-amber-700 bg-amber-800/50 text-amber-300 cursor-not-allowed animate-pulse'
                  : !canPremium ? 'border-gray-700 bg-gray-800 text-gray-500 cursor-not-allowed'
                  : 'border-amber-500 bg-gradient-to-r from-amber-600 to-amber-700 text-white hover:from-amber-700 hover:to-amber-800 shadow-lg'
                }`}
              >
                {spinning ? (lang === 'tr' ? '⏳ Çevriliyor...' : '⏳ Spinning...')
                  : lang === 'tr' ? `💎 PREMIUM ÇEVİR — ${PREMIUM_SPIN_COST.toLocaleString('tr-TR')} 🪙` : `💎 PREMIUM SPIN — ${PREMIUM_SPIN_COST.toLocaleString()} 🪙`}
              </motion.button>
            </div>
          </motion.div>

          {/* Side panel */}
          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="rounded-3xl border border-white/5 bg-[#111827] p-6">
              <div className="text-xs uppercase tracking-[0.24em] text-amber-400/70 font-bold mb-4">
                {lang === 'tr' ? 'Çark Durumu' : 'Wheel Status'}
              </div>
              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">{lang === 'tr' ? 'Ücretsiz Spin' : 'Free Spin'}</span>
                  <span className={`font-bold ${canFree ? 'text-emerald-400' : 'text-gray-500'}`}>
                    {canFree ? (lang === 'tr' ? 'Hazır ✓' : 'Ready ✓') : (lang === 'tr' ? 'Kullanıldı' : 'Used')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">{lang === 'tr' ? 'Bakiye' : 'Balance'}</span>
                  <span className="font-bold text-amber-400">{user.coins.toLocaleString('tr-TR')} 🪙</span>
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="rounded-3xl border border-white/5 bg-[#111827] p-6">
              <div className="mb-4 text-xs uppercase tracking-[0.24em] text-amber-400/70 font-bold">
                {lang === 'tr' ? 'Son Çevirmeler' : 'Recent Spins'}
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {history.length === 0 ? (
                  <p className="text-gray-600 text-sm">{lang === 'tr' ? 'Henüz çevirme yok' : 'No spins yet'}</p>
                ) : (
                  history.map((entry) => (
                    <div key={entry.id} className="rounded-xl border border-white/5 bg-[#1C2538] p-3">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-white text-sm">{entry.label}</span>
                        <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full ${entry.spinType === 'free' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                          {entry.spinType === 'free' ? (lang === 'tr' ? 'Ücretsiz' : 'Free') : 'Premium'}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">{rarityLabel(entry.rarity)} · {new Date(entry.ts).toLocaleTimeString(lang === 'tr' ? 'tr-TR' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111827] p-8 text-center"
            >
              <div className="text-xs uppercase tracking-[0.24em] text-amber-400/70 font-bold">
                {lang === 'tr' ? 'Tebrikler!' : 'Congratulations!'}
              </div>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }} className="mt-4 text-6xl">
                🪙
              </motion.div>
              <h2 className="mt-4 text-3xl font-bold text-white" style={{ fontFamily: 'Cinzel, serif' }}>
                {result.label}
              </h2>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-4 text-2xl font-bold text-amber-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                +{result.coinsWon.toLocaleString('tr-TR')} 🪙
              </motion.div>
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setResult(null)}
                className="mt-6 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-3 font-semibold text-white"
              >
                {lang === 'tr' ? 'Harika!' : 'Awesome!'}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}