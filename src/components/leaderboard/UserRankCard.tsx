import React from 'react';

/**
 * UserRankCard Component
 * 
 * Displays current user's rank in a sticky card.
 * Shows rank, score, and position relative to others.
 * 
 * Requirements: 10.1, 10.7
 */

interface UserRankCardProps {
  rank: number | null;
  score: number;
  type: 'weekly' | 'monthly' | 'alltime';
  loading?: boolean;
}

export const UserRankCard: React.FC<UserRankCardProps> = ({
  rank,
  score,
  type,
  loading = false,
}) => {
  const getTypeLabel = () => {
    switch (type) {
      case 'weekly':
        return 'Haftalık';
      case 'monthly':
        return 'Aylık';
      case 'alltime':
        return 'Tüm Zamanlar';
    }
  };

  if (loading) {
    return (
      <div className="sticky top-4 bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-700 rounded w-1/2 mb-4"></div>
          <div className="h-8 bg-gray-700 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (rank === null) {
    return (
      <div className="sticky top-4 bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="text-center">
          <div className="text-4xl mb-2">🎮</div>
          <div className="text-gray-400 text-sm">
            {getTypeLabel()} liderboard'da henüz sıralamanız yok
          </div>
          <div className="text-gray-500 text-xs mt-2">
            Oyun oynayarak sıralamaya girebilirsiniz!
          </div>
        </div>
      </div>
    );
  }

  const getRankColor = () => {
    if (rank === 1) return 'text-yellow-400';
    if (rank === 2) return 'text-gray-300';
    if (rank === 3) return 'text-amber-600';
    if (rank <= 10) return 'text-[#C9A84C]';
    if (rank <= 50) return 'text-green-400';
    return 'text-gray-400';
  };

  const getRankIcon = () => {
    if (rank === 1) return '👑';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    if (rank <= 10) return '⭐';
    if (rank <= 50) return '🔥';
    return '📊';
  };

  return (
    <div className="sticky top-4 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg p-6 border border-[#C9A84C]/30 shadow-lg">
      <div className="text-sm text-gray-400 mb-2">{getTypeLabel()} Sıralamanız</div>
      
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="text-4xl">{getRankIcon()}</div>
          <div>
            <div className={`text-3xl font-bold ${getRankColor()}`}>
              #{rank}
            </div>
            <div className="text-xs text-gray-500">Sıra</div>
          </div>
        </div>
        
        <div className="text-right">
          <div className="text-2xl font-bold text-white">
            {score.toLocaleString('tr-TR')}
          </div>
          <div className="text-xs text-gray-500">Skor</div>
        </div>
      </div>

      {rank <= 50 && (
        <div className="mt-4 pt-4 border-t border-gray-700">
          <div className="text-xs text-gray-400 mb-1">Ödül Bölgesi</div>
          <div className="text-sm text-[#C9A84C]">
            {rank <= 10 && '🎁 Top 10 - Büyük Ödül!'}
            {rank > 10 && rank <= 50 && '🎁 Top 50 - Haftalık Ödül'}
          </div>
        </div>
      )}

      {rank > 50 && rank <= 100 && (
        <div className="mt-4 pt-4 border-t border-gray-700">
          <div className="text-xs text-green-400">
            ✨ Top 100'desiniz! Devam edin!
          </div>
        </div>
      )}
    </div>
  );
};
