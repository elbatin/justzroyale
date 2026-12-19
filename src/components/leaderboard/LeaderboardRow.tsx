import React from 'react';
import CosmeticAvatar from '../cosmetics/CosmeticAvatar';
import { getUsernameStyle } from '../../lib/cosmetics';
import type { EquippedCosmetics } from '../../stores/cosmeticsStore';

/**
 * LeaderboardRow Component
 * 
 * Displays a single user row in the leaderboard table.
 * Shows rank, avatar, username, level, and score.
 * 
 * Requirements: 10.1
 */

interface LeaderboardRowProps {
  rank: number;
  username: string;
  displayName: string;
  avatarId: number;
  avatar?: string;
  level: number;
  score: number;
  equippedCosmetics?: Partial<Pick<EquippedCosmetics, 'frame' | 'username'>>;
  isCurrentUser?: boolean;
}

export const LeaderboardRow: React.FC<LeaderboardRowProps> = ({
  rank,
  username,
  displayName,
  avatarId,
  avatar = '🎰',
  level,
  score,
  equippedCosmetics,
  isCurrentUser = false,
}) => {
  // Medal colors for top 3
  const getMedalColor = (rank: number) => {
    if (rank === 1) return 'text-yellow-400';
    if (rank === 2) return 'text-gray-300';
    if (rank === 3) return 'text-amber-600';
    return 'text-gray-400';
  };

  const getMedalIcon = (rank: number) => {
    if (rank === 1) return '👑';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return rank;
  };

  return (
    <div
      className={`
        flex items-center justify-between p-4 rounded-lg
        ${isCurrentUser ? 'bg-[#C9A84C]/20 border border-[#C9A84C]' : 'bg-gray-800/50'}
        hover:bg-gray-700/50 transition-colors
      `}
    >
      {/* Rank */}
      <div className={`w-16 text-center font-bold text-xl ${getMedalColor(rank)}`}>
        {getMedalIcon(rank)}
      </div>

      {/* Avatar */}
      <CosmeticAvatar
        avatar={typeof avatarId === 'number' ? avatar : '🎰'}
        frame={equippedCosmetics?.frame ?? null}
        size="md"
      />

      {/* User Info */}
      <div className="flex-1 ml-4">
        <div className="font-semibold text-white" style={getUsernameStyle(equippedCosmetics?.username ?? null)}>
          {displayName}
          {isCurrentUser && (
            <span className="ml-2 text-xs text-[#C9A84C] font-normal">(Sen)</span>
          )}
        </div>
        <div className="text-sm text-gray-400">@{username}</div>
      </div>

      {/* Level */}
      <div className="text-center mr-6">
        <div className="text-xs text-gray-400">Seviye</div>
        <div className="font-bold text-[#C9A84C]">{level}</div>
      </div>

      {/* Score */}
      <div className="text-right min-w-[120px]">
        <div className="text-xs text-gray-400">Skor</div>
        <div className="font-bold text-white text-lg">
          {score.toLocaleString('tr-TR')}
        </div>
      </div>
    </div>
  );
};
