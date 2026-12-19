import { useState } from 'react';
import BadgeDisplay from './BadgeDisplay';
import BadgeUnlockNotification from './BadgeUnlockNotification';

interface BadgeCollectionProps {
  badges: Array<{
    id: string;
    name: string;
    description: string;
    category: 'game' | 'social' | 'loyalty' | 'hidden';
    iconUrl: string;
    isEarned: boolean;
    earnedAt?: number;
    xpReward: number;
  }>;
  columns?: 3 | 4 | 5 | 6;
}

/**
 * BadgeCollection Component
 * 
 * Displays a grid of badges showing the user's badge collection.
 * Shows earned badges and locked badges with proper visual distinction.
 * 
 * Features:
 * - Responsive grid layout
 * - Category filtering
 * - Earned/locked badge counts
 * - Click to view badge details
 * 
 * Requirements: 5.3, 5.4, 5.10
 */
export default function BadgeCollection({
  badges,
  columns = 4,
}: BadgeCollectionProps) {
  const [selectedBadge, setSelectedBadge] = useState<typeof badges[0] | null>(null);
  const [filter, setFilter] = useState<'all' | 'game' | 'social' | 'loyalty' | 'hidden'>('all');

  const earnedCount = badges.filter((b) => b.isEarned).length;
  const totalCount = badges.length;

  const filteredBadges = filter === 'all' 
    ? badges 
    : badges.filter((b) => b.category === filter);

  const gridCols = {
    3: 'grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5',
    6: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6',
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-heading font-bold text-gold mb-2">
          Rozet Koleksiyonu
        </h2>
        <p className="text-gray-400">
          {earnedCount} / {totalCount} rozet kazanıldı
        </p>
        
        {/* Progress Bar */}
        <div className="mt-3 w-full bg-gray-800 rounded-full h-2 overflow-hidden">
          <div
            className="bg-gold h-full transition-all duration-500"
            style={{ width: `${(earnedCount / totalCount) * 100}%` }}
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            filter === 'all'
              ? 'bg-gold text-gray-900'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          Tümü ({badges.length})
        </button>
        <button
          onClick={() => setFilter('game')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            filter === 'game'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          Oyun ({badges.filter((b) => b.category === 'game').length})
        </button>
        <button
          onClick={() => setFilter('social')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            filter === 'social'
              ? 'bg-purple-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          Sosyal ({badges.filter((b) => b.category === 'social').length})
        </button>
        <button
          onClick={() => setFilter('loyalty')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            filter === 'loyalty'
              ? 'bg-green-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          Sadakat ({badges.filter((b) => b.category === 'loyalty').length})
        </button>
        <button
          onClick={() => setFilter('hidden')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            filter === 'hidden'
              ? 'bg-gray-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          Gizli ({badges.filter((b) => b.category === 'hidden').length})
        </button>
      </div>

      {/* Badge Grid */}
      <div className={`grid ${gridCols[columns]} gap-6`}>
        {filteredBadges.map((badge) => (
          <div
            key={badge.id}
            onClick={() => setSelectedBadge(badge)}
            className="cursor-pointer"
          >
            <BadgeDisplay badge={badge} size="md" />
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredBadges.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p>Bu kategoride rozet bulunamadı.</p>
        </div>
      )}

      {/* Badge Detail Modal (using BadgeUnlockNotification for display) */}
      {selectedBadge && selectedBadge.isEarned && (
        <BadgeUnlockNotification
          badge={selectedBadge}
          onClose={() => setSelectedBadge(null)}
        />
      )}
    </div>
  );
}
