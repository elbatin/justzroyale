import { motion, AnimatePresence } from 'framer-motion';

interface ComboDisplayProps {
  comboCount: number;
  multiplier: number;
  isAnimating?: boolean;
}

export default function ComboDisplay({ comboCount, multiplier, isAnimating = false }: ComboDisplayProps) {
  if (comboCount === 0) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: isAnimating ? [1, 1.2, 1] : 1, opacity: 1 }}
        exit={{ scale: 0.5, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-gradient-to-r from-gold/20 to-orange-500/20 border-2 border-gold rounded-xl p-4"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🔥</span>
            <div>
              <p className="text-gold font-heading font-bold text-lg leading-none">
                {comboCount}x COMBO
              </p>
              <p className="text-xs text-gray-400 mt-1">Ardışık Gol</p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-gold font-heading font-bold text-2xl leading-none">
              {multiplier.toFixed(1)}x
            </p>
            <p className="text-xs text-gray-400 mt-1">Çarpan</p>
          </div>
        </div>

        {/* Progress bar to next level */}
        {comboCount < 5 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Sonraki seviye</span>
              <span>
                {comboCount === 1 && '2.2x'}
                {comboCount === 2 && '2.5x'}
                {comboCount === 3 && '3.0x'}
                {comboCount === 4 && '3.5x (MAX)'}
              </span>
            </div>
            <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                className="h-full bg-gradient-to-r from-gold to-orange-500"
              />
            </div>
          </div>
        )}

        {comboCount >= 5 && (
          <p className="text-center text-gold text-xs font-bold mt-2 animate-pulse">
            ⭐ MAKSİMUM COMBO! ⭐
          </p>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
