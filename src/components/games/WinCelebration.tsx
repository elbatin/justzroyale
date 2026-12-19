import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WinTier } from '../../lib/casinoSounds';

// ─── Config per tier ──────────────────────────────────────────────────────────

const TIER: Record<WinTier, {
  label: string;
  sub: string;
  textClass: string;
  glowColor: string;
  bgFrom: string;
  particles: number;
  shake: boolean;
}> = {
  win: {
    label: 'WIN',
    sub: 'Kazandın!',
    textClass: 'text-yellow-300',
    glowColor: '#fbbf24',
    bgFrom: 'rgba(120,80,0,0.35)',
    particles: 18,
    shake: false,
  },
  big_win: {
    label: 'BIG WIN',
    sub: 'Büyük Kazanç!',
    textClass: 'text-yellow-200',
    glowColor: '#ffd700',
    bgFrom: 'rgba(150,100,0,0.45)',
    particles: 36,
    shake: false,
  },
  super_win: {
    label: 'SUPER WIN',
    sub: 'Süper Kazanç!',
    textClass: 'text-purple-200',
    glowColor: '#c084fc',
    bgFrom: 'rgba(100,30,150,0.55)',
    particles: 55,
    shake: false,
  },
  mega_win: {
    label: 'MEGA WIN',
    sub: 'İnanılmaz Kazanç!',
    textClass: 'text-orange-200',
    glowColor: '#fb923c',
    bgFrom: 'rgba(150,50,0,0.6)',
    particles: 75,
    shake: true,
  },
  ultra_win: {
    label: 'ULTRA WIN',
    sub: 'EFSANEVİ KAZANÇ!',
    textClass: 'text-cyan-200',
    glowColor: '#67e8f9',
    bgFrom: 'rgba(0,80,120,0.65)',
    particles: 110,
    shake: true,
  },
};

// ─── Coin particle ────────────────────────────────────────────────────────────

function CoinParticle({ index, glow }: { index: number; glow: string }) {
  const x = Math.random() * 100;
  const dur = 1.2 + Math.random() * 1.4;
  const delay = Math.random() * 0.9;
  const size = 8 + Math.random() * 12;
  return (
    <motion.div
      className="absolute top-0 rounded-full pointer-events-none"
      style={{ left: `${x}%`, width: size, height: size, background: glow, boxShadow: `0 0 6px ${glow}` }}
      initial={{ y: -20, opacity: 1, scale: 1 }}
      animate={{ y: '110vh', opacity: [1, 1, 0], scale: [1, 0.8, 0.4], rotate: Math.random() * 360 }}
      transition={{ duration: dur, delay, ease: 'easeIn' }}
    />
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  tier: WinTier | null;
  amount: number;
  onDone: () => void;
  theme?: 'pink' | 'gold';
}

export default function WinCelebration({ tier, amount, onDone, theme = 'gold' }: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!tier) return;
    const durations: Record<WinTier, number> = {
      win: 1800,
      big_win: 2800,
      super_win: 3400,
      mega_win: 4000,
      ultra_win: 5000,
    };
    timerRef.current = setTimeout(onDone, durations[tier]);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [tier, onDone]);

  const cfg = tier ? TIER[tier] : null;

  return (
    <AnimatePresence>
      {tier && cfg && (
        <motion.div
          key={tier}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center pointer-events-none overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          style={{ background: `radial-gradient(ellipse at center, ${cfg.bgFrom} 0%, transparent 70%)` }}
        >
          {/* Screen flash */}
          <motion.div
            className="absolute inset-0"
            style={{ background: cfg.glowColor }}
            initial={{ opacity: 0.35 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />

          {/* Particles */}
          {Array.from({ length: cfg.particles }, (_, i) => (
            <CoinParticle key={i} index={i} glow={cfg.glowColor} />
          ))}

          {/* Shake wrapper */}
          <motion.div
            animate={cfg.shake ? {
              x: [0, -8, 8, -6, 6, -3, 3, 0],
              y: [0, -4, 4, -3, 3, -2, 2, 0],
            } : {}}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="flex flex-col items-center gap-4"
          >
            {/* Stars ring */}
            <motion.div
              className="flex gap-2 text-2xl"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.05, type: 'spring', stiffness: 300 }}
            >
              {['⭐','✨','⭐','✨','⭐'].map((s, i) => (
                <motion.span
                  key={i}
                  animate={{ rotate: [0, 20, -20, 0], scale: [1, 1.3, 1] }}
                  transition={{ duration: 1.2, delay: i * 0.1, repeat: Infinity }}
                >
                  {s}
                </motion.span>
              ))}
            </motion.div>

            {/* Main label */}
            <motion.div
              className={`font-black tracking-widest text-center select-none ${cfg.textClass}`}
              style={{
                fontSize: tier === 'win' ? '3.5rem'
                  : tier === 'big_win' ? '4.5rem'
                  : tier === 'super_win' ? '5rem'
                  : tier === 'mega_win' ? '5.5rem'
                  : '6rem',
                textShadow: `0 0 20px ${cfg.glowColor}, 0 0 40px ${cfg.glowColor}, 0 0 80px ${cfg.glowColor}88`,
                WebkitTextStroke: `1px ${cfg.glowColor}66`,
              }}
              initial={{ scale: 0.3, opacity: 0, y: 30 }}
              animate={{ scale: [0.3, 1.15, 0.95, 1.05, 1], opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            >
              {cfg.label}
            </motion.div>

            {/* Sub label */}
            <motion.div
              className="text-white/80 text-lg font-semibold tracking-wide"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              {cfg.sub}
            </motion.div>

            {/* Amount */}
            <motion.div
              className="font-black text-4xl"
              style={{ color: cfg.glowColor, textShadow: `0 0 12px ${cfg.glowColor}` }}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, type: 'spring', stiffness: 200 }}
            >
              🪙 {amount.toLocaleString('tr-TR')}
            </motion.div>

            {/* Pulsing ring */}
            {(tier === 'mega_win' || tier === 'ultra_win') && (
              <motion.div
                className="absolute rounded-full border-4 pointer-events-none"
                style={{ borderColor: cfg.glowColor, width: 300, height: 300 }}
                animate={{ scale: [0.5, 2.5], opacity: [0.6, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
