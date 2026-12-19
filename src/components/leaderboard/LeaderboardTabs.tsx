import React from 'react';

/**
 * LeaderboardTabs Component
 * 
 * Displays tabs for switching between Weekly, Monthly, and All-time leaderboards.
 * 
 * Requirements: 10.1
 */

type LeaderboardType = 'weekly' | 'monthly' | 'alltime';

interface LeaderboardTabsProps {
  activeTab: LeaderboardType;
  onTabChange: (tab: LeaderboardType) => void;
}

export const LeaderboardTabs: React.FC<LeaderboardTabsProps> = ({
  activeTab,
  onTabChange,
}) => {
  const tabs: { id: LeaderboardType; label: string }[] = [
    { id: 'weekly', label: 'Haftalık' },
    { id: 'monthly', label: 'Aylık' },
    { id: 'alltime', label: 'Tüm Zamanlar' },
  ];

  return (
    <div className="flex space-x-2 border-b border-gray-700 mb-6">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`
            px-6 py-3 font-medium transition-colors relative
            ${
              activeTab === tab.id
                ? 'text-[#C9A84C] border-b-2 border-[#C9A84C]'
                : 'text-gray-400 hover:text-gray-200'
            }
          `}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};
