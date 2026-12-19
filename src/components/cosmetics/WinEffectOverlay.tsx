import { AnimatePresence, motion } from 'framer-motion';
import type { CosmeticItem } from '../../stores/cosmeticsStore';
import { getEffectParticles } from '../../lib/cosmetics';

interface WinEffectOverlayProps {
  effect: CosmeticItem | null;
  active: boolean;
  className?: string;
}

export function WinEffectOverlay({ effect, active, className = '' }: WinEffectOverlayProps) {
  const particles = getEffectParticles(effect);

  return (
    <AnimatePresence>
      {active && effect && particles.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
        >
          {particles.map((particle, index) => (
            <motion.div
              key={`${effect.id}-${index}`}
              initial={{ opacity: 0, y: -24, x: `${(index - particles.length / 2) * 12}px`, scale: 0.7 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: ['-10%', '15%', '55%', '110%'],
                x: [`${(index - particles.length / 2) * 18}px`, `${(index - particles.length / 2) * 28}px`, `${(index - particles.length / 2) * 12}px`],
                scale: [0.7, 1.1, 1, 0.85],
                rotate: [0, index % 2 === 0 ? 18 : -18, 0],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.8, delay: index * 0.08, ease: 'easeOut' }}
              className="absolute left-1/2 top-0 text-3xl drop-shadow-[0_0_12px_rgba(255,255,255,0.35)]"
            >
              {particle}
            </motion.div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default WinEffectOverlay;
