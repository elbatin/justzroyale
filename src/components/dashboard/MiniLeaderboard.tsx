import React from 'react';
import { motion } from 'framer-motion';
import CosmeticAvatar from '../cosmetics/CosmeticAvatar';
import { getUsernameStyle } from '../../lib/cosmetics';
import type { EquippedCosmetics } from '../../stores/cosmeticsStore';

/**
 * MiniLeaderboard Component
 *
 * Displays top 10 players on the dashboard.
 */

interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName?: string;
  avatar?: string;
  score: number;
  equippedCosmetics?: Partial<Pick<EquippedCosmetics, 'frame' | 'username'>>;
  isCurrentUser?: boolean;
}

interface MiniLeaderboardProps {
  entries: LeaderboardEntry[];
  title?: string;
  loading?: boolean;
}

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export const MiniLeaderboard: React.FC<MiniLeaderboardProps> = ({
  entries,
  title = 'Haftalık Liderlik',
  loading,
}) => {
  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
        <span className="text-lg">🏆</span>
        <h3 className="font-semibold text-white text-sm">{title}</h3>
      </div>

      <div className="divide-y divide-gray-700/50">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-2.5 animate-pulse">
                <div className="w-6 h-4 bg-gray-700 rounded" />
                <div className="w-8 h-8 bg-gray-700 rounded-full" />
                <div className="flex-1 h-4 bg-gray-700 rounded" />
                <div className="w-16 h-4 bg-gray-700 rounded" />
              </div>
            ))
          : entries.slice(0, 10).map((entry, i) => (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`flex items-center gap-3 px-4 py-2.5 ${
                  entry.isCurrentUser ? 'bg-[#C9A84C]/10' : ''
                }`}
              >
                <span className="text-sm w-6 text-center font-bold text-gray-500">
                  {MEDAL[entry.rank] ?? entry.rank}
                </span>
                <CosmeticAvatar avatar={entry.avatar ?? '🎰'} frame={entry.equippedCosmetics?.frame ?? null} size="sm" />
                <span
                  className={`flex-1 text-sm truncate ${
                    entry.isCurrentUser ? 'text-[#C9A84C] font-semibold' : 'text-gray-200'
                  }`}
                  style={getUsernameStyle(entry.equippedCosmetics?.username ?? null)}
                >
                  {entry.displayName ?? entry.username}
                  {entry.isCurrentUser && ' (Sen)'}
                </span>
                <span className="text-xs text-gray-400 tabular-nums">
                  {entry.score.toLocaleString('tr-TR')}
                </span>
              </motion.div>
            ))}
      </div>
    </div>
  );
};
