import { motion } from 'framer-motion';
import TournamentTimer from './TournamentTimer';

interface TournamentCardProps {
  tournament: {
    _id: string;
    name: string;
    description: string;
    type: 'daily' | 'weekly' | 'special' | 'vip' | 'free_spin';
    status: 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled';
    entryFee: number;
    participantCount: number;
    participantLimit: number;
    startAt: number;
    endAt: number;
    prizes: Array<{ rank: number; rankEnd?: number; coins: number; badgeId?: string }>;
    minLevel?: number;
  };
  onJoin?: (tournamentId: string) => void;
  onView?: (tournamentId: string) => void;
  isJoined?: boolean;
  userLevel?: number;
}

const TYPE_LABELS: Record<string, string> = {
  daily: 'Günlük',
  weekly: 'Haftalık',
  special: 'Özel',
  vip: 'VIP',
  free_spin: 'Ücretsiz Spin',
};

const TYPE_COLORS: Record<string, string> = {
  daily: 'bg-blue-900/40 border-blue-700 text-blue-300',
  weekly: 'bg-purple-900/40 border-purple-700 text-purple-300',
  special: 'bg-orange-900/40 border-orange-700 text-orange-300',
  vip: 'bg-yellow-900/40 border-yellow-700 text-yellow-300',
  free_spin: 'bg-green-900/40 border-green-700 text-green-300',
};

const STATUS_LABELS: Record<string, string> = {
  upcoming: 'Yakında',
  active: 'Aktif',
  finished: 'Bitti',
  cancelled: 'İptal',
  draft: 'Taslak',
};

const STATUS_COLORS: Record<string, string> = {
  upcoming: 'text-blue-400',
  active: 'text-green-400',
  finished: 'text-gray-500',
  cancelled: 'text-red-400',
  draft: 'text-gray-500',
};

/**
 * TournamentCard Component
 *
 * Displays a tournament summary card with type, status, timer, entry fee,
 * participant count, and top prize.
 *
 * Requirements: 9.1-9.16
 */
export default function TournamentCard({
  tournament,
  onJoin,
  onView,
  isJoined = false,
  userLevel = 1,
}: TournamentCardProps) {
  const typeStyle = TYPE_COLORS[tournament.type] ?? 'bg-gray-800 border-gray-700 text-gray-300';
  const statusColor = STATUS_COLORS[tournament.status] ?? 'text-gray-400';
  const topPrize = tournament.prizes.find((p) => p.rank === 1);
  const isActive = tournament.status === 'active';
  const isUpcoming = tournament.status === 'upcoming';
  const canJoin = (isActive || isUpcoming) && !isJoined;
  const meetsLevelReq = !tournament.minLevel || userLevel >= tournament.minLevel;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      className="rounded-xl border border-gray-700 bg-gray-800/60 p-4 cursor-pointer"
      onClick={() => onView?.(tournament._id)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2 py-0.5 rounded-full border ${typeStyle}`}>
              {TYPE_LABELS[tournament.type]}
            </span>
            <span className={`text-xs font-medium ${statusColor}`}>
              {STATUS_LABELS[tournament.status]}
            </span>
          </div>
          <h3 className="font-semibold text-white text-sm leading-tight truncate">
            {tournament.name}
          </h3>
          <p className="text-gray-400 text-xs mt-0.5 line-clamp-2">{tournament.description}</p>
        </div>
        {topPrize && (
          <div className="shrink-0 text-right">
            <div className="text-xs text-gray-400">1. Ödül</div>
            <div className="text-gold font-bold text-sm">
              {topPrize.coins.toLocaleString('tr-TR')} 🪙
            </div>
          </div>
        )}
      </div>

      {/* Timer */}
      {(isActive || isUpcoming) && (
        <div className="mb-3">
          <TournamentTimer
            targetTime={isActive ? tournament.endAt : tournament.startAt}
            label={isActive ? 'Bitiş' : 'Başlangıç'}
          />
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs text-gray-400">
          <span>
            👥{' '}
            {tournament.participantLimit > 0
              ? `${tournament.participantCount}/${tournament.participantLimit}`
              : tournament.participantCount}
          </span>
          {tournament.entryFee > 0 && (
            <span className="text-yellow-400">
              🪙 {tournament.entryFee.toLocaleString('tr-TR')} giriş
            </span>
          )}
          {tournament.minLevel && (
            <span className={meetsLevelReq ? 'text-gray-400' : 'text-red-400'}>
              Lv.{tournament.minLevel}+
            </span>
          )}
        </div>

        {isJoined ? (
          <span className="text-xs text-green-400 font-medium">✓ Katıldınız</span>
        ) : canJoin && meetsLevelReq ? (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation();
              onJoin?.(tournament._id);
            }}
            className="px-3 py-1 bg-gold text-gray-900 rounded-lg text-xs font-bold"
          >
            Katıl
          </motion.button>
        ) : canJoin && !meetsLevelReq ? (
          <span className="text-xs text-red-400">Seviye yetersiz</span>
        ) : null}
      </div>
    </motion.div>
  );
}
