import { motion } from 'framer-motion';
import TournamentTimer from './TournamentTimer';
import TournamentLeaderboard from './TournamentLeaderboard';
import TournamentPrizeTable from './TournamentPrizeTable';
import JoinTournamentButton from './JoinTournamentButton';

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

interface TournamentDetailProps {
  tournament: {
    _id: string;
    name: string;
    description: string;
    type: 'daily' | 'weekly' | 'special' | 'vip' | 'free_spin';
    status: 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled';
    eligibleGames: string[];
    scoreType: 'net_earnings' | 'total_earnings' | 'highest_single';
    entryFee: number;
    minLevel?: number;
    participantCount: number;
    participantLimit: number;
    prizes: Array<{ rank: number; rankEnd?: number; coins: number; badgeId?: string }>;
    startAt: number;
    endAt: number;
  };
  leaderboard: LeaderboardEntry[];
  currentUserId?: string;
  userCoins?: number;
  userLevel?: number;
  isJoined?: boolean;
  isJoinLoading?: boolean;
  onJoin?: (tournamentId: string) => void;
  onLeave?: (tournamentId: string) => void;
  onBack?: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  daily: 'Günlük',
  weekly: 'Haftalık',
  special: 'Özel',
  vip: 'VIP',
  free_spin: 'Ücretsiz Spin',
};

const SCORE_TYPE_LABELS: Record<string, string> = {
  net_earnings: 'Net Kazanç',
  total_earnings: 'Toplam Kazanç',
  highest_single: 'En Yüksek Tek Kazanç',
};

const GAME_LABELS: Record<string, string> = {
  blackjack: 'Blackjack',
  penalty: 'Penaltı',
};

/**
 * TournamentDetail Component
 *
 * Full tournament detail view with leaderboard, prize table, timer, and join button.
 *
 * Requirements: 9.1-9.16
 */
export default function TournamentDetail({
  tournament,
  leaderboard,
  currentUserId,
  userCoins = 0,
  userLevel = 1,
  isJoined = false,
  isJoinLoading = false,
  onJoin,
  onLeave,
  onBack,
}: TournamentDetailProps) {
  const isActive = tournament.status === 'active';
  const isUpcoming = tournament.status === 'upcoming';

  return (
    <div className="space-y-4">
      {/* Back button */}
      {onBack && (
        <button
          onClick={onBack}
          className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-1"
        >
          ← Geri
        </button>
      )}

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-gray-700 bg-gray-800/60 p-4"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs text-gray-400 bg-gray-700 px-2 py-0.5 rounded-full">
                {TYPE_LABELS[tournament.type]}
              </span>
              {tournament.minLevel && (
                <span className="text-xs text-yellow-400">Lv.{tournament.minLevel}+</span>
              )}
            </div>
            <h2 className="text-lg font-bold text-white">{tournament.name}</h2>
            <p className="text-sm text-gray-400 mt-1">{tournament.description}</p>
          </div>

          {(isActive || isUpcoming) && (
            <TournamentTimer
              targetTime={isActive ? tournament.endAt : tournament.startAt}
              label={isActive ? 'Bitiş' : 'Başlangıç'}
              className="shrink-0"
            />
          )}
        </div>

        {/* Meta info */}
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 mb-4">
          <div>
            <span className="text-gray-500">Skor Tipi: </span>
            <span className="text-white">{SCORE_TYPE_LABELS[tournament.scoreType]}</span>
          </div>
          <div>
            <span className="text-gray-500">Katılımcı: </span>
            <span className="text-white">
              {tournament.participantLimit > 0
                ? `${tournament.participantCount}/${tournament.participantLimit}`
                : tournament.participantCount}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Giriş Ücreti: </span>
            <span className={tournament.entryFee > 0 ? 'text-yellow-400' : 'text-green-400'}>
              {tournament.entryFee > 0
                ? `${tournament.entryFee.toLocaleString('tr-TR')} 🪙`
                : 'Ücretsiz'}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Oyunlar: </span>
            <span className="text-white">
              {tournament.eligibleGames.map((g) => GAME_LABELS[g] ?? g).join(', ')}
            </span>
          </div>
        </div>

        {/* Join button */}
        {onJoin && (
          <JoinTournamentButton
            tournament={tournament}
            userCoins={userCoins}
            userLevel={userLevel}
            isJoined={isJoined}
            isLoading={isJoinLoading}
            onJoin={onJoin}
            onLeave={onLeave}
          />
        )}
      </motion.div>

      {/* Prize Table */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-xl border border-gray-700 bg-gray-800/60 p-4"
      >
        <TournamentPrizeTable prizes={tournament.prizes} />
      </motion.div>

      {/* Leaderboard */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl border border-gray-700 bg-gray-800/60 p-4"
      >
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Sıralama</h3>
        <TournamentLeaderboard
          entries={leaderboard}
          currentUserId={currentUserId}
          scoreType={tournament.scoreType}
        />
      </motion.div>
    </div>
  );
}
