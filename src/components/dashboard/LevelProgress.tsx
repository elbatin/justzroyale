import React from 'react';
import { motion } from 'framer-motion';

/**
 * LevelProgress Component
 *
 * Shows current level and XP progress bar toward next level.
 */

interface LevelProgressProps {
  level: number;
  xp: number;
}

function getXPForLevel(level: number): number {
  return level * 1000;
}

export const LevelProgress: React.FC<LevelProgressProps> = ({ level, xp }) => {
  const currentLevelXP = getXPForLevel(level);
  const nextLevelXP = getXPForLevel(level + 1);
  const progressXP = xp - currentLevelXP;
  const neededXP = nextLevelXP - currentLevelXP;
  const pct = Math.min(100, Math.max(0, (progressXP / neededXP) * 100));

  return (
    <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">⭐</span>
          <span className="text-white font-bold">Seviye {level}</span>
        </div>
        <span className="text-xs text-gray-400">
          {progressXP.toLocaleString('tr-TR')} / {neededXP.toLocaleString('tr-TR')} XP
        </span>
      </div>
      <div className="h-2.5 bg-gray-700 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full bg-gradient-to-r from-[#C9A84C] to-yellow-300 rounded-full"
        />
      </div>
      <div className="text-xs text-gray-500 mt-1 text-right">
        Seviye {level + 1} için {(neededXP - progressXP).toLocaleString('tr-TR')} XP
      </div>
    </div>
  );
};
