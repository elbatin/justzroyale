import { motion } from 'framer-motion';

interface Prize {
  rank: number;
  rankEnd?: number;
  coins: number;
  badgeId?: string;
}

interface TournamentPrizeTableProps {
  prizes: Prize[];
  className?: string;
}

function formatRank(prize: Prize): string {
  if (prize.rankEnd !== undefined) {
    return `${prize.rank}-${prize.rankEnd}. Sıra`;
  }
  return `${prize.rank}. Sıra`;
}

const RANK_COLORS: Record<number, string> = {
  1: 'text-yellow-400',
  2: 'text-gray-300',
  3: 'text-amber-600',
};

const RANK_ICONS: Record<number, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
};

/**
 * TournamentPrizeTable Component
 *
 * Displays the prize distribution table for a tournament.
 *
 * Requirements: 9.11, 9.12
 */
export default function TournamentPrizeTable({ prizes, className = '' }: TournamentPrizeTableProps) {
  if (prizes.length === 0) {
    return (
      <div className="text-center text-gray-500 text-sm py-4">
        Ödül bilgisi mevcut değil
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <h3 className="text-sm font-semibold text-gray-300 mb-3">Ödül Dağılımı</h3>
      {prizes.map((prize, index) => {
        const rankColor = RANK_COLORS[prize.rank] ?? 'text-gray-400';
        const icon = RANK_ICONS[prize.rank] ?? '🏅';

        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">{icon}</span>
              <span className={`text-sm font-semibold ${rankColor}`}>
                {formatRank(prize)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {prize.badgeId && (
                <span className="text-xs text-purple-400 bg-purple-900/40 px-2 py-0.5 rounded-full">
                  Rozet
                </span>
              )}
              <span className="text-gold font-bold text-sm">
                {prize.coins.toLocaleString('tr-TR')} 🪙
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
