import { motion, AnimatePresence } from 'framer-motion';

interface LeaderboardEntry {
  _id: string;
  userId: string;
  rank: number;
  score: number;
  username: string;
  displayName: string;
  avatarId: number;
  level: number;
  prizeEarned?: number;
}

interface TournamentLeaderboardProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  scoreType: 'net_earnings' | 'total_earnings' | 'highest_single';
  isLoading?: boolean;
  className?: string;
}

const SCORE_TYPE_LABELS: Record<string, string> = {
  net_earnings: 'Net Kazanç',
  total_earnings: 'Toplam Kazanç',
  highest_single: 'En Yüksek Tek',
};

const RANK_ICONS: Record<number, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
};

/**
 * TournamentLeaderboard Component
 *
 * Realtime tournament leaderboard showing participant rankings.
 * Highlights the current user's row.
 *
 * Requirements: 9.8, 9.9, 9.10
 */
export default function TournamentLeaderboard({
  entries,
  currentUserId,
  scoreType,
  isLoading = false,
  className = '',
}: TournamentLeaderboardProps) {
  if (isLoading) {
    return (
      <div className={`space-y-2 ${className}`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-12 rounded-lg bg-gray-800/40 border border-gray-700 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center text-gray-500 text-sm py-6">
        Henüz katılımcı yok
      </div>
    );
  }

  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex items-center justify-between px-3 mb-2">
        <span className="text-xs text-gray-500">Sıralama</span>
        <span className="text-xs text-gray-500">{SCORE_TYPE_LABELS[scoreType]}</span>
      </div>

      <AnimatePresence>
        {entries.map((entry) => {
          const isCurrentUser = entry.userId === currentUserId;
          const rankIcon = RANK_ICONS[entry.rank];

          return (
            <motion.div
              key={entry._id}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg border transition-colors ${
                isCurrentUser
                  ? 'bg-gold/10 border-gold/40'
                  : 'bg-gray-800/40 border-gray-700'
              }`}
            >
              {/* Rank */}
              <div className="w-8 text-center shrink-0">
                {rankIcon ? (
                  <span className="text-base">{rankIcon}</span>
                ) : (
                  <span className="text-xs text-gray-400 font-mono">{entry.rank}</span>
                )}
              </div>

              {/* Avatar placeholder */}
              <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center shrink-0">
                <span className="text-xs text-gray-400">{entry.avatarId}</span>
              </div>

              {/* User info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span
                    className={`text-sm font-medium truncate ${
                      isCurrentUser ? 'text-gold' : 'text-white'
                    }`}
                  >
                    {entry.displayName}
                  </span>
                  {isCurrentUser && (
                    <span className="text-xs text-gold shrink-0">(Sen)</span>
                  )}
                </div>
                <span className="text-xs text-gray-500">Lv.{entry.level}</span>
              </div>

              {/* Score */}
              <div className="text-right shrink-0">
                <div className="text-sm font-bold text-gold font-mono">
                  {entry.score.toLocaleString('tr-TR')}
                </div>
                {entry.prizeEarned !== undefined && entry.prizeEarned > 0 && (
                  <div className="text-xs text-green-400">
                    +{entry.prizeEarned.toLocaleString('tr-TR')} 🪙
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
