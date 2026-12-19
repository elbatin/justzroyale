import React from 'react';
import { LeaderboardRow } from './LeaderboardRow';
import type { EquippedCosmetics } from '../../stores/cosmeticsStore';

/**
 * LeaderboardTable Component
 * 
 * Displays the leaderboard table with virtualization for performance.
 * Shows top users with their ranks, avatars, usernames, levels, and scores.
 * 
 * Requirements: 10.1, 10.6, 10.7
 */

interface LeaderboardEntry {
  _id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarId: number;
  avatar?: string;
  level: number;
  score: number;
  rank: number;
  equippedCosmetics?: Partial<Pick<EquippedCosmetics, 'frame' | 'username'>>;
}

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  loading?: boolean;
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries,
  currentUserId,
  loading = false,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C9A84C]"></div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <div className="text-4xl mb-4">🏆</div>
        <div className="text-lg">Henüz liderboard verisi yok</div>
        <div className="text-sm mt-2">İlk sıralamaya girmek için oyun oynayın!</div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <LeaderboardRow
          key={entry._id}
          rank={entry.rank}
          username={entry.username}
          displayName={entry.displayName}
          avatarId={entry.avatarId}
          avatar={entry.avatar}
          level={entry.level}
          score={entry.score}
          equippedCosmetics={entry.equippedCosmetics}
          isCurrentUser={entry.userId === currentUserId}
        />
      ))}
    </div>
  );
};
