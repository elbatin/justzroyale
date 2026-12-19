import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../stores/authStore';
import { useLang } from '../../lib/i18n';

interface DailyBonusProps {
  className?: string;
}

const STREAK_REWARDS = [100, 150, 200, 250, 300, 400, 600];

export default function DailyBonus({ className = '' }: DailyBonusProps) {
  const { user, updateCoins, addXP, setUser } = useAuthStore();
  const { lang } = useLang();
  const [isClaiming, setIsClaiming] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [lastClaimAmount, setLastClaimAmount] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isAvailable = useMemo(() => {
    if (!user?.lastBonusClaimedAt) return true;
    const lastClaim = user.lastBonusClaimedAt;
    const nextReset = new Date(lastClaim);
    nextReset.setHours(24, 0, 0, 0);
    return now >= nextReset.getTime();
  }, [user?.lastBonusClaimedAt, now]);

  const countdownMs = useMemo(() => {
    if (isAvailable || !user?.lastBonusClaimedAt) return 0;
    const lastClaim = user.lastBonusClaimedAt;
    const nextReset = new Date(lastClaim);
    nextReset.setHours(24, 0, 0, 0);
    return Math.max(0, nextReset.getTime() - now);
  }, [isAvailable, user?.lastBonusClaimedAt, now]);

  const streak = user?.loginStreak ?? 1;
  const dayInCycle = ((streak - 1) % 7);
  const bonusAmount = STREAK_REWARDS[dayInCycle] ?? 100;
  const hoursRemaining = Math.ceil(countdownMs / (1000 * 60 * 60));

  const handleClaimBonus = async () => {
    if (!user || isClaiming || !isAvailable) return;
    setIsClaiming(true);
    await new Promise((r) => setTimeout(r, 600));
    updateCoins(bonusAmount);
    addXP(50);
    setUser({ ...user, loginStreak: streak + 1, lastBonusClaimedAt: Date.now() });
    setLastClaimAmount(bonusAmount);
    setShowCelebration(true);
    setTimeout(() => setShowCelebration(false), 3000);
    setIsClaiming(false);
  };

  if (!user) return null;

  return (
    <div className={`bg-gradient-to-br from-amber-900/40 to-orange-900/40 rounded-xl p-6 border border-amber-700/50 relative overflow-hidden ${className}`}>
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-orange-500/10 rounded-full blur-2xl" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-amber-400 mb-1">
              🎁 {lang === 'tr' ? 'Günlük Bonus' : 'Daily Bonus'}
            </h3>
            <p className="text-sm text-gray-300">
              {isAvailable
                ? (lang === 'tr' ? 'Bonusun hazır!' : 'Your bonus is ready!')
                : (lang === 'tr' ? 'Bugün bonus alındı' : 'Bonus claimed today')}
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-amber-300">🔥 {streak}</div>
            <div className="text-xs text-gray-400">{lang === 'tr' ? 'Gün Serisi' : 'Day Streak'}</div>
          </div>
        </div>

        <div className="bg-black/30 rounded-lg p-4 mb-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-amber-300 mb-1">
              {bonusAmount.toLocaleString('tr-TR')} 🪙
            </div>
            <div className="text-xs text-gray-400">
              {lang === 'tr' ? `Seviye ${user.level} bonus dahil` : `Level ${user.level} bonus included`}
            </div>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-400 mb-2">
            <span>{lang === 'tr' ? 'Seri İlerlemesi' : 'Streak Progress'}</span>
            <span>{lang === 'tr' ? `Gün ${(dayInCycle) + 1}/7` : `Day ${(dayInCycle) + 1}/7`}</span>
          </div>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
              <div
                key={day}
                className={`flex-1 h-2 rounded-full transition-all ${day < dayInCycle ? 'bg-amber-500' : 'bg-gray-700'} ${day === dayInCycle && isAvailable ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-gray-800' : ''}`}
              />
            ))}
          </div>
        </div>

        {isAvailable ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleClaimBonus}
            disabled={isClaiming}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-lg transition-all disabled:opacity-50"
          >
            {isClaiming ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {lang === 'tr' ? 'Alınıyor...' : 'Claiming...'}
              </span>
            ) : (
              <span>🎁 {lang === 'tr' ? 'Bonusu Al' : 'Claim Bonus'}</span>
            )}
          </motion.button>
        ) : (
          <div className="text-center">
            <p className="text-sm text-gray-400 mb-1">
              {lang === 'tr' ? `Sonraki bonus: ${hoursRemaining} saat içinde` : `Next bonus in: ${hoursRemaining} hours`}
            </p>
            <p className="text-xs text-gray-500">
              {lang === 'tr' ? 'Her gün giriş yaparak seriyi koru!' : 'Keep logging in daily to maintain your streak!'}
            </p>
          </div>
        )}

        <AnimatePresence>
          {showCelebration && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl"
            >
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-center">
                <div className="text-6xl mb-2">🎉</div>
                <div className="text-2xl font-bold text-amber-300 mb-1">
                  {lang === 'tr' ? 'Bonus Alındı!' : 'Bonus Claimed!'}
                </div>
                <div className="text-lg text-white">+{lastClaimAmount.toLocaleString()} 🪙</div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}