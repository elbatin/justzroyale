import { motion } from 'framer-motion';

interface DirectionSelectorProps {
  selectedDirection?: number;
  onSelectDirection: (direction: number) => void;
  disabled?: boolean;
  hint?: number; // Oracle Eye hint
}

const directionLabels = [
  'Sol Üst',      // 0: top-left
  'Orta Üst',     // 1: top-center
  'Sağ Üst',      // 2: top-right
  'Sol Alt',      // 3: bottom-left
  'Sağ Alt',      // 4: bottom-right
];

export default function DirectionSelector({
  selectedDirection,
  onSelectDirection,
  disabled = false,
  hint,
}: DirectionSelectorProps) {
  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h3 className="text-gold font-heading text-sm font-bold text-center mb-3">
        YÖN SEÇİMİ
      </h3>

      {/* 5-direction grid layout */}
      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
        {/* Top row: 0, 1, 2 */}
        {[0, 1, 2].map((dir) => (
          <motion.button
            key={dir}
            whileHover={!disabled ? { scale: 1.05 } : {}}
            whileTap={!disabled ? { scale: 0.95 } : {}}
            onClick={() => !disabled && onSelectDirection(dir)}
            disabled={disabled}
            className={`
              h-16 rounded-lg font-heading font-bold text-sm transition-all
              ${selectedDirection === dir
                ? 'bg-gold text-gray-900 shadow-lg shadow-gold/50'
                : 'bg-gray-700 text-white hover:bg-gray-600'
              }
              ${hint === dir ? 'ring-2 ring-purple-400 animate-pulse' : ''}
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs opacity-70">{dir}</span>
              <span className="text-xs">{directionLabels[dir]}</span>
            </div>
          </motion.button>
        ))}

        {/* Bottom row: 3, empty, 4 */}
        <motion.button
          key={3}
          whileHover={!disabled ? { scale: 1.05 } : {}}
          whileTap={!disabled ? { scale: 0.95 } : {}}
          onClick={() => !disabled && onSelectDirection(3)}
          disabled={disabled}
          className={`
            h-16 rounded-lg font-heading font-bold text-sm transition-all
            ${selectedDirection === 3
              ? 'bg-gold text-gray-900 shadow-lg shadow-gold/50'
              : 'bg-gray-700 text-white hover:bg-gray-600'
            }
            ${hint === 3 ? 'ring-2 ring-purple-400 animate-pulse' : ''}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs opacity-70">3</span>
            <span className="text-xs">{directionLabels[3]}</span>
          </div>
        </motion.button>

        {/* Empty middle cell */}
        <div />

        <motion.button
          key={4}
          whileHover={!disabled ? { scale: 1.05 } : {}}
          whileTap={!disabled ? { scale: 0.95 } : {}}
          onClick={() => !disabled && onSelectDirection(4)}
          disabled={disabled}
          className={`
            h-16 rounded-lg font-heading font-bold text-sm transition-all
            ${selectedDirection === 4
              ? 'bg-gold text-gray-900 shadow-lg shadow-gold/50'
              : 'bg-gray-700 text-white hover:bg-gray-600'
            }
            ${hint === 4 ? 'ring-2 ring-purple-400 animate-pulse' : ''}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs opacity-70">4</span>
            <span className="text-xs">{directionLabels[4]}</span>
          </div>
        </motion.button>
      </div>

      {hint !== undefined && (
        <p className="text-purple-400 text-xs text-center mt-2">
          🔮 İpucu: Sistem {directionLabels[hint]} civarında
        </p>
      )}
    </div>
  );
}
