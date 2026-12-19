import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../stores/authStore';
import { useLang } from '../../lib/i18n';
import { MOCK_DAILY_TASKS } from '../../lib/mockData';

interface DailyTasksListProps {
  className?: string;
}

export default function DailyTasksList({ className = '' }: DailyTasksListProps) {
  const { user, updateCoins, addXP } = useAuthStore();
  const { lang } = useLang();
  const [claimed, setClaimed] = useState<Set<string>>(new Set());

  if (!user) return null;

  const tasks = MOCK_DAILY_TASKS.map((task) => {
    const progress = user.dailyTaskProgress[task.id];
    return {
      ...task,
      progress: progress?.progress ?? 0,
      completed: progress?.completed ?? false,
    };
  });

  const completedCount = tasks.filter((t) => t.completed || claimed.has(t.id)).length;
  const totalReward = tasks.filter((t) => t.completed || claimed.has(t.id)).reduce((sum, t) => sum + t.reward, 0);

  const handleClaim = (taskId: string, reward: number, xp: number) => {
    if (claimed.has(taskId)) return;
    setClaimed((prev) => new Set([...prev, taskId]));
    updateCoins(reward);
    addXP(xp);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-300 flex items-center gap-2">
          📋 {lang === 'tr' ? 'Günlük Görevler' : 'Daily Tasks'}
        </h2>
        <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-full">
          {completedCount}/{tasks.length} {lang === 'tr' ? 'tamamlandı' : 'completed'}
        </span>
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-gray-400">
          <span>{lang === 'tr' ? 'Günlük İlerleme' : 'Daily Progress'}</span>
          <span>{Math.round((completedCount / Math.max(tasks.length, 1)) * 100)}%</span>
        </div>
        <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${(completedCount / Math.max(tasks.length, 1)) * 100}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Tasks */}
      <div className="space-y-3">
        {tasks.map((task, index) => {
          const isDone = task.completed || claimed.has(task.id);
          const pct = Math.min((task.progress / task.targetCount) * 100, 100);

          return (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className={`rounded-xl border p-4 transition-colors ${
                isDone
                  ? 'border-amber-700/40 bg-amber-900/10'
                  : 'border-gray-700 bg-gray-800/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{task.icon}</span>
                  <div>
                    <div className={`text-sm font-semibold ${isDone ? 'text-amber-400' : 'text-white'}`}>
                      {lang === 'tr' ? task.title : task.titleEn}
                    </div>
                    <div className="text-xs text-gray-500">
                      {lang === 'tr' ? task.description : task.descriptionEn}
                    </div>
                  </div>
                </div>
                <div className="text-right ml-3 shrink-0">
                  <div className="text-xs font-bold text-amber-400">+{task.reward} 🪙</div>
                  <div className="text-[10px] text-gray-500">+{task.xpReward} XP</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isDone ? 'bg-amber-500' : 'bg-blue-500'}`}
                    style={{ width: `${isDone ? 100 : pct}%` }}
                  />
                </div>
                <span className="text-[10px] text-gray-500 shrink-0 w-12 text-right">
                  {isDone ? task.targetCount : Math.min(task.progress, task.targetCount)}/{task.targetCount}
                </span>
                {isDone && !claimed.has(task.id) && !task.completed && (
                  <button
                    type="button"
                    onClick={() => handleClaim(task.id, task.reward, task.xpReward)}
                    className="text-[10px] font-bold bg-amber-500 text-gray-900 px-2 py-0.5 rounded-full hover:bg-amber-400 transition-colors shrink-0"
                  >
                    {lang === 'tr' ? 'Topla' : 'Claim'}
                  </button>
                )}
                {isDone && (claimed.has(task.id) || task.completed) && (
                  <span className="text-[10px] text-amber-400 shrink-0">✓</span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-gray-700">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{lang === 'tr' ? 'Toplam Ödül' : 'Total Reward'}</span>
          <span className="text-amber-400 font-semibold">+{totalReward} 🪙</span>
        </div>
      </div>
    </div>
  );
}