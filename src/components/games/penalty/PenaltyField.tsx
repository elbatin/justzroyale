import { motion } from 'framer-motion';

interface PenaltyFieldProps {
  mode: 'shooter' | 'keeper';
  selectedDirection?: number;
  systemChoice?: number;
  showResult?: boolean;
}

export default function PenaltyField({
  mode,
  selectedDirection,
  systemChoice,
  showResult = false,
}: PenaltyFieldProps) {
  // Direction positions on the goal (0-4)
  const directionPositions = [
    { x: 20, y: 20 }, // 0: top-left
    { x: 50, y: 20 }, // 1: top-center
    { x: 80, y: 20 }, // 2: top-right
    { x: 30, y: 60 }, // 3: bottom-left
    { x: 70, y: 60 }, // 4: bottom-right
  ];

  const ballPosition = selectedDirection !== undefined ? directionPositions[selectedDirection] : { x: 50, y: 90 };
  const keeperPosition = systemChoice !== undefined ? directionPositions[systemChoice] : { x: 50, y: 40 };

  return (
    <div className="relative w-full max-w-md mx-auto aspect-[4/3] bg-gradient-to-b from-green-700 to-green-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Goal frame */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-[85%] h-[70%] border-4 border-white rounded-t-lg">
          {/* Goal net pattern */}
          <div className="absolute inset-0 opacity-20">
            {[...Array(8)].map((_, i) => (
              <div key={`v-${i}`} className="absolute h-full w-px bg-white" style={{ left: `${(i + 1) * 11}%` }} />
            ))}
            {[...Array(6)].map((_, i) => (
              <div key={`h-${i}`} className="absolute w-full h-px bg-white" style={{ top: `${(i + 1) * 14}%` }} />
            ))}
          </div>

          {/* Direction markers (for debugging/reference) */}
          {!showResult && (
            <>
              {directionPositions.map((pos, i) => (
                <div
                  key={i}
                  className={`absolute w-3 h-3 rounded-full transition-all ${
                    selectedDirection === i ? 'bg-gold scale-150' : 'bg-white/20'
                  }`}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
                />
              ))}
            </>
          )}

          {/* Goalkeeper */}
          {showResult && systemChoice !== undefined && (
            <motion.div
              initial={mode === 'keeper' ? { x: 0, y: 0 } : { x: 0, y: 0 }}
              animate={
                mode === 'keeper'
                  ? { x: `${keeperPosition.x - 50}%`, y: `${keeperPosition.y - 40}%` }
                  : { x: `${keeperPosition.x - 50}%`, y: `${keeperPosition.y - 40}%` }
              }
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2"
            >
              <div className="text-4xl">🧤</div>
            </motion.div>
          )}

          {!showResult && (
            <div className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2">
              <div className="text-4xl">🧤</div>
            </div>
          )}
        </div>
      </div>

      {/* Ball */}
      <motion.div
        initial={{ x: 0, y: 0 }}
        animate={
          showResult && selectedDirection !== undefined
            ? {
                x: `${ballPosition.x - 50}%`,
                y: `${ballPosition.y - 90}%`,
              }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        className="absolute left-1/2 bottom-[10%] -translate-x-1/2"
      >
        <div className="text-3xl">⚽</div>
      </motion.div>

      {/* Penalty spot */}
      {!showResult && (
        <div className="absolute left-1/2 bottom-[10%] -translate-x-1/2 w-2 h-2 bg-white rounded-full" />
      )}
    </div>
  );
}
