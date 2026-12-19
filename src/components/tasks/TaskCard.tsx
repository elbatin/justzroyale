import { motion } from 'framer-motion';

interface TaskCardProps {
  userTask: {
    _id: string;
    progress: number;
    completed: boolean;
    completedAt?: number;
    progressPercent: number;
    task: {
      _id: string;
      title: string;
      description: string;
      type: 'daily' | 'weekly';
      difficulty: 'easy' | 'medium' | 'hard';
      gameType?: string;
      condition: string;
      targetCount: number;
      reward: number;
    };
  };
  onClaim?: (userTaskId: string) => void;
  isClaimLoading?: boolean;
}

const DIFFICULTY_STYLES = {
  easy: {
    label: 'Kolay',
    bg: 'bg-green-900/40',
    border: 'border-green-700',
    text: 'text-green-400',
    badge: 'bg-green-900 text-green-300',
  },
  medium: {
    label: 'Orta',
    bg: 'bg-yellow-900/40',
    border: 'border-yellow-700',
    text: 'text-yellow-400',
    badge: 'bg-yellow-900 text-yellow-300',
  },
  hard: {
    label: 'Zor',
    bg: 'bg-red-900/40',
    border: 'border-red-700',
    text: 'text-red-400',
    badge: 'bg-red-900 text-red-300',
  },
};

const GAME_TYPE_ICONS: Record<string, string> = {
  blackjack: '🃏',
  penalty: '⚽',
  'horse-racing': '🐴',
  horse_racing: '🐴',
  roulette: '🎡',
  aviator: '✈️',
};

/**
 * TaskCard Component
 *
 * Displays a single task with progress bar, difficulty badge, and reward info.
 * Shows a claim button when task is complete but reward not yet claimed.
 *
 * Requirements: 18.12
 */
export default function TaskCard({ userTask, onClaim, isClaimLoading }: TaskCardProps) {
  const { task, progress, completed, progressPercent } = userTask;
  const style = DIFFICULTY_STYLES[task.difficulty];
  const gameIcon = task.gameType ? GAME_TYPE_ICONS[task.gameType] ?? '🎮' : '🎮';
  const xpReward = task.type === 'weekly' ? 300 : 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border p-4 ${style.bg} ${style.border} ${
        completed ? 'opacity-70' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{gameIcon}</span>
          <div>
            <h3 className="font-semibold text-white text-sm leading-tight">{task.title}</h3>
            <p className="text-gray-400 text-xs mt-0.5">{task.description}</p>
          </div>
        </div>
        <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium ${style.badge}`}>
          {style.label}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>İlerleme</span>
          <span>
            {Math.min(progress, task.targetCount)}/{task.targetCount}
          </span>
        </div>
        <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${
              completed ? 'bg-green-500' : style.text.replace('text-', 'bg-')
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Footer: Rewards + Action */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs">
          <span className="text-gold font-semibold">+{task.reward} 🪙</span>
          <span className="text-purple-400">+{xpReward} XP</span>
        </div>

        {completed ? (
          <span className="text-xs text-green-400 font-medium flex items-center gap-1">
            ✓ Tamamlandı
          </span>
        ) : progressPercent >= 100 && onClaim ? (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onClaim(userTask._id)}
            disabled={isClaimLoading}
            className="px-3 py-1 bg-gold text-gray-900 rounded-lg text-xs font-bold disabled:opacity-50"
          >
            {isClaimLoading ? '...' : 'Talep Et'}
          </motion.button>
        ) : null}
      </div>
    </motion.div>
  );
}
