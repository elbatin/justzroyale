import { motion } from 'framer-motion';

interface JoinTournamentButtonProps {
  tournament: {
    _id: string;
    status: 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled';
    entryFee: number;
    participantCount: number;
    participantLimit: number;
    minLevel?: number;
    type: string;
  };
  userCoins: number;
  userLevel: number;
  isJoined: boolean;
  isLoading?: boolean;
  onJoin: (tournamentId: string) => void;
  onLeave?: (tournamentId: string) => void;
  className?: string;
}

/**
 * JoinTournamentButton Component
 *
 * Smart join/leave button that validates entry conditions:
 * - Tournament must be upcoming or active
 * - User must have enough coins for entry fee
 * - User must meet level requirement
 * - Participant limit must not be reached
 *
 * Requirements: 9.4, 9.5, 9.6, 9.7
 */
export default function JoinTournamentButton({
  tournament,
  userCoins,
  userLevel,
  isJoined,
  isLoading = false,
  onJoin,
  onLeave,
  className = '',
}: JoinTournamentButtonProps) {
  const canParticipate =
    tournament.status === 'upcoming' || tournament.status === 'active';

  const meetsLevelReq = !tournament.minLevel || userLevel >= tournament.minLevel;
  const hasEnoughCoins = userCoins >= tournament.entryFee;
  const hasCapacity =
    tournament.participantLimit === 0 ||
    tournament.participantCount < tournament.participantLimit;

  const canJoin = canParticipate && meetsLevelReq && hasEnoughCoins && hasCapacity && !isJoined;

  let disabledReason = '';
  if (!canParticipate) {
    disabledReason =
      tournament.status === 'finished'
        ? 'Turnuva bitti'
        : tournament.status === 'cancelled'
        ? 'Turnuva iptal edildi'
        : 'Katılım mümkün değil';
  } else if (!meetsLevelReq) {
    disabledReason = `Lv.${tournament.minLevel}+ gerekli`;
  } else if (!hasEnoughCoins) {
    disabledReason = `${tournament.entryFee} coin gerekli`;
  } else if (!hasCapacity) {
    disabledReason = 'Kapasite dolu';
  }

  if (isJoined) {
    return (
      <div className={`flex flex-col items-center gap-1 ${className}`}>
        <span className="text-sm text-green-400 font-medium">✓ Katıldınız</span>
        {onLeave && canParticipate && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onLeave(tournament._id)}
            disabled={isLoading}
            className="text-xs text-gray-500 hover:text-red-400 transition-colors disabled:opacity-50"
          >
            Ayrıl
          </motion.button>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <motion.button
        whileHover={{ scale: canJoin ? 1.03 : 1 }}
        whileTap={{ scale: canJoin ? 0.97 : 1 }}
        onClick={() => canJoin && onJoin(tournament._id)}
        disabled={!canJoin || isLoading}
        className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
          canJoin
            ? 'bg-gold text-gray-900 hover:bg-yellow-400'
            : 'bg-gray-700 text-gray-500 cursor-not-allowed'
        } disabled:opacity-60`}
      >
        {isLoading
          ? 'Yükleniyor...'
          : tournament.entryFee > 0
          ? `Katıl (${tournament.entryFee.toLocaleString('tr-TR')} 🪙)`
          : 'Ücretsiz Katıl'}
      </motion.button>
      {disabledReason && (
        <span className="text-xs text-red-400">{disabledReason}</span>
      )}
    </div>
  );
}
