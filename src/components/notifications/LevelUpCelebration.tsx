import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * LevelUpCelebration Component
 *
 * Full-screen celebration when user levels up.
 * Shows new level number with particle-like animation.
 *
 * Requirements: 11.9
 */

interface LevelUpCelebrationProps {
  newLevel: number | null;
  levelName: string;
  onDismiss: () => void;
}

export const LevelUpCelebration: React.FC<LevelUpCelebrationProps> = ({
  newLevel,
  levelName,
  onDismiss,
}) => {
  useEffect(() => {
    if (!newLevel) return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [newLevel, onDismiss]);

  const particles = Array.from({ length: 12 }, (_, i) => i);

  return (
    <AnimatePresence>
      {newLevel && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black"
            onClick={onDismiss}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', damping: 15, stiffness: 200 }}
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            {/* Particles */}
            {particles.map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                animate={{
                  opacity: 0,
                  x: Math.cos((i / particles.length) * Math.PI * 2) * 180,
                  y: Math.sin((i / particles.length) * Math.PI * 2) * 180,
                  scale: 0,
                }}
                transition={{ duration: 1.2, delay: 0.2, ease: 'easeOut' }}
                className="absolute w-3 h-3 rounded-full bg-[#C9A84C]"
              />
            ))}

            <div
              className="pointer-events-auto bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border-2 border-[#C9A84C] rounded-2xl p-10 max-w-sm w-full mx-4 shadow-2xl text-center relative overflow-hidden"
              onClick={onDismiss}
            >
              {/* Glow effect */}
              <div className="absolute inset-0 bg-[#C9A84C]/5 rounded-2xl" />

              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="relative"
              >
                <div className="text-6xl mb-4">⬆️</div>
                <div className="text-xs font-semibold text-[#C9A84C] uppercase tracking-widest mb-2">
                  Seviye Atladınız!
                </div>
                <div className="text-7xl font-bold text-white font-heading mb-2">
                  {newLevel}
                </div>
                <div className="text-xl text-[#C9A84C] font-semibold mb-6">
                  {levelName}
                </div>
                <p className="text-sm text-gray-400 mb-6">
                  Tebrikler! Yeni seviyenize ulaştınız.
                </p>
                <button
                  onClick={onDismiss}
                  className="px-8 py-3 bg-[#C9A84C] text-gray-900 font-bold rounded-lg hover:bg-yellow-400 transition-colors"
                >
                  Devam Et
                </button>
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
