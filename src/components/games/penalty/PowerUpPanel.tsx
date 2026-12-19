import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export type PowerUpType = 'kahin_gozu' | 'demir_yumruk' | 'refleks' | 'sans_cantasi';

interface PowerUp {
  type: PowerUpType;
  name: string;
  description: string;
  icon: string;
}

const powerUps: PowerUp[] = [
  {
    type: 'kahin_gozu',
    name: 'Kahin Gözü',
    description: 'Sistem seçimini gösterir',
    icon: '🔮',
  },
  {
    type: 'demir_yumruk',
    name: 'Demir Yumruk',
    description: '%30 kazanma şansı',
    icon: '👊',
  },
  {
    type: 'refleks',
    name: 'Refleks',
    description: 'Daha fazla süre',
    icon: '⚡',
  },
  {
    type: 'sans_cantasi',
    name: 'Şans Çantası',
    description: 'Rastgele bonus çarpan',
    icon: '🎁',
  },
];

interface PowerUpPanelProps {
  selectedPowerUp?: PowerUpType;
  onSelectPowerUp: (powerUp?: PowerUpType) => void;
  disabled?: boolean;
  lastRefreshAt?: number;
}

export default function PowerUpPanel({
  selectedPowerUp,
  onSelectPowerUp,
  disabled = false,
  lastRefreshAt,
}: PowerUpPanelProps) {
  const [timeUntilRefresh, setTimeUntilRefresh] = useState<string>('');

  useEffect(() => {
    if (!lastRefreshAt) return;

    const updateTimer = () => {
      const now = Date.now();
      const refreshInterval = 12 * 60 * 60 * 1000; // 12 hours
      const nextRefresh = lastRefreshAt + refreshInterval;
      const remaining = nextRefresh - now;

      if (remaining <= 0) {
        setTimeUntilRefresh('Yenilenebilir!');
        return;
      }

      const hours = Math.floor(remaining / (60 * 60 * 1000));
      const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
      setTimeUntilRefresh(`${hours}s ${minutes}d`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [lastRefreshAt]);

  const handleToggle = (type: PowerUpType) => {
    if (disabled) return;
    onSelectPowerUp(selectedPowerUp === type ? undefined : type);
  };

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-gold font-heading text-sm font-bold">GÜÇ ARTTIRICILAR</h3>
        {timeUntilRefresh && (
          <span className="text-xs text-gray-400 font-mono">{timeUntilRefresh}</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {powerUps.map((powerUp) => (
          <motion.button
            key={powerUp.type}
            whileHover={!disabled ? { scale: 1.02 } : {}}
            whileTap={!disabled ? { scale: 0.98 } : {}}
            onClick={() => handleToggle(powerUp.type)}
            disabled={disabled}
            className={`
              p-3 rounded-lg transition-all text-left
              ${selectedPowerUp === powerUp.type
                ? 'bg-gradient-to-br from-purple-600 to-purple-800 shadow-lg shadow-purple-500/50'
                : 'bg-gray-700 hover:bg-gray-600'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <div className="flex items-start gap-2">
              <span className="text-2xl">{powerUp.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-white font-heading font-bold text-xs leading-tight">
                  {powerUp.name}
                </p>
                <p className="text-gray-300 text-[10px] leading-tight mt-0.5">
                  {powerUp.description}
                </p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {selectedPowerUp && (
        <p className="text-purple-400 text-xs text-center mt-2">
          ✨ {powerUps.find((p) => p.type === selectedPowerUp)?.name} seçildi
        </p>
      )}

      <p className="text-gray-500 text-[10px] text-center mt-2">
        Her 12 saatte bir kullanılabilir
      </p>
    </div>
  );
}
