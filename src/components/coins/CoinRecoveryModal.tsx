import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * CoinRecoveryModal Component
 *
 * Displayed when user runs out of coins or has insufficient balance.
 * Shows available recovery options with countdown timers.
 *
 * Requirements: 20.1-20.9
 */

interface RecoveryOption {
  id: string;
  icon: string;
  title: string;
  description: string;
  reward: string;
  available: boolean;
  cooldownMs?: number;
  lastUsedAt?: number;
  action: () => void;
}

interface CoinRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCoins: number;
  dailyBonusAvailable: boolean;
  dailyBonusNextAt?: number;
  freeSpinAvailable: boolean;
  freeSpinNextAt?: number;
  activeTasks: Array<{ title: string; reward: number; progress: number; target: number }>;
  activeTournaments: Array<{ name: string; entryFee: number }>;
  onClaimDailyBonus: () => void;
  onClaimFreeSpin: () => void;
}

function useCountdown(targetMs?: number) {
  const [remaining, setRemaining] = useState<string>('');

  useEffect(() => {
    if (!targetMs) return;

    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setRemaining('');
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${h > 0 ? `${h}s ` : ''}${m}d ${s}sn`);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetMs]);

  return remaining;
}

export const CoinRecoveryModal: React.FC<CoinRecoveryModalProps> = ({
  isOpen,
  onClose,
  currentCoins,
  dailyBonusAvailable,
  dailyBonusNextAt,
  freeSpinAvailable,
  freeSpinNextAt,
  activeTasks,
  activeTournaments,
  onClaimDailyBonus,
  onClaimFreeSpin,
}) => {
  const dailyCountdown = useCountdown(!dailyBonusAvailable ? dailyBonusNextAt : undefined);
  const spinCountdown = useCountdown(!freeSpinAvailable ? freeSpinNextAt : undefined);

  const options: RecoveryOption[] = [
    {
      id: 'daily_bonus',
      icon: '🎁',
      title: 'Günlük Bonus',
      description: 'Her gün ücretsiz coin al',
      reward: '100–500 coin',
      available: dailyBonusAvailable,
      action: onClaimDailyBonus,
    },
    {
      id: 'free_spin',
      icon: '🎰',
      title: 'Ücretsiz Spin',
      description: 'Slot makinesi ücretsiz dön',
      reward: 'Rastgele ödül',
      available: freeSpinAvailable,
      action: onClaimFreeSpin,
    },
  ];

  const isBroke = currentCoins === 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="pointer-events-auto bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-5 border-b border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl mb-1">{isBroke ? '💸' : '⚠️'}</div>
                    <h2 className="text-xl font-bold text-white">
                      {isBroke ? 'Coin\'iniz Tükendi!' : 'Yetersiz Bakiye'}
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">
                      {isBroke
                        ? 'Endişelenme! Ücretsiz yollarla coin kazanabilirsin.'
                        : `Mevcut bakiyeniz: ${currentCoins.toLocaleString('tr-TR')} coin`}
                    </p>
                  </div>
                  <button
                    onClick={onClose}
                    className="text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="px-6 py-4 space-y-3 max-h-[60vh] overflow-y-auto">
                {/* Primary Recovery Options */}
                <div className="space-y-2">
                  {options.map((opt) => {
                    const countdown = opt.id === 'daily_bonus' ? dailyCountdown : spinCountdown;
                    return (
                      <motion.button
                        key={opt.id}
                        whileHover={opt.available ? { scale: 1.01 } : {}}
                        whileTap={opt.available ? { scale: 0.99 } : {}}
                        onClick={opt.available ? opt.action : undefined}
                        disabled={!opt.available}
                        className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                          opt.available
                            ? 'bg-gray-800 border-[#C9A84C]/50 hover:border-[#C9A84C] cursor-pointer'
                            : 'bg-gray-800/50 border-gray-700 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <span className="text-3xl">{opt.icon}</span>
                        <div className="flex-1 text-left">
                          <div className="font-semibold text-white">{opt.title}</div>
                          <div className="text-xs text-gray-400">{opt.description}</div>
                          {!opt.available && countdown && (
                            <div className="text-xs text-[#C9A84C] mt-1">⏱ {countdown}</div>
                          )}
                        </div>
                        <div className="text-right">
                          {opt.available ? (
                            <span className="text-sm font-semibold text-green-400">{opt.reward}</span>
                          ) : (
                            <span className="text-xs text-gray-500">Bekleniyor</span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Active Tasks Section */}
                {activeTasks.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      Aktif Görevler
                    </div>
                    <div className="space-y-2">
                      {activeTasks.map((task, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg"
                        >
                          <span className="text-xl">📋</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-white truncate">{task.title}</div>
                            <div className="mt-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#C9A84C] rounded-full transition-all"
                                style={{
                                  width: `${Math.min(100, (task.progress / task.target) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div className="text-xs text-green-400 font-semibold whitespace-nowrap">
                            +{task.reward}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Free Tournaments Section */}
                {activeTournaments.filter((t) => t.entryFee === 0).length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                      Ücretsiz Turnuvalar
                    </div>
                    <div className="space-y-2">
                      {activeTournaments
                        .filter((t) => t.entryFee === 0)
                        .map((t, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg"
                          >
                            <span className="text-xl">🏆</span>
                            <div className="text-sm text-white">{t.name}</div>
                            <span className="ml-auto text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                              Ücretsiz
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Guarantee message */}
                <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <span className="text-lg">💡</span>
                  <p className="text-xs text-blue-300">
                    Her 24 saatte en az bir ücretsiz coin kazanma fırsatın var.
                    Günlük bonusu ve ücretsiz spinleri kaçırma!
                  </p>
                </div>
              </div>

              <div className="px-6 pb-5">
                <button
                  onClick={onClose}
                  className="w-full py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-xl transition-colors text-sm font-medium"
                >
                  Kapat
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
