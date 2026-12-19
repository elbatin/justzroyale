import { useState } from 'react';
import { motion } from 'framer-motion';
import AppShell from '../components/layout/AppShell';
import { useAuthStore } from '../stores/authStore';
import CosmeticAvatar from '../components/cosmetics/CosmeticAvatar';
import { getUsernameStyle } from '../lib/cosmetics';
import { useLang } from '../lib/i18n';
import {
  MOCK_LEADERBOARD_WEEKLY,
  MOCK_LEADERBOARD_MONTHLY,
  MOCK_LEADERBOARD_ALLTIME,
  type LeaderboardEntry,
} from '../lib/mockData';

type TabKey = 'weekly' | 'monthly' | 'alltime';

const DATA: Record<TabKey, LeaderboardEntry[]> = {
  weekly: MOCK_LEADERBOARD_WEEKLY,
  monthly: MOCK_LEADERBOARD_MONTHLY,
  alltime: MOCK_LEADERBOARD_ALLTIME,
};

const PODIUM_CONFIGS: Record<number, { icon: string; barH: string; bgBar: string; coinBg: string; coinText: string; scale: string }> = {
  1: { icon: '👑', barH: 'h-20', bgBar: 'bg-[#C9A84C]/25', coinBg: 'bg-[#C9A84C]', coinText: 'text-gray-900', scale: 'scale-110' },
  2: { icon: '🥈', barH: 'h-14', bgBar: 'bg-gray-400/20', coinBg: 'bg-gray-600', coinText: 'text-gray-200', scale: '' },
  3: { icon: '🥉', barH: 'h-10', bgBar: 'bg-amber-700/20', coinBg: 'bg-amber-800/60', coinText: 'text-amber-300', scale: '' },
};

function PodiumSlot({ entry, rank, isCurrentUser }: { entry: LeaderboardEntry; rank: number; isCurrentUser: boolean }) {
  const cfg = PODIUM_CONFIGS[rank]!;
  return (
    <div className={`flex flex-col items-center ${cfg.scale}`}>
      <CosmeticAvatar avatar={entry.avatar} frame={null} size="lg" />
      <div className={`text-sm font-semibold max-w-[90px] truncate text-center mt-1 ${isCurrentUser ? 'text-[#C9A84C]' : 'text-gray-300'}`}
        style={getUsernameStyle(null)}>
        {entry.displayName}
      </div>
      <div className="text-xs text-gray-500 truncate max-w-[90px] text-center">@{entry.username}</div>
      <div className={`mt-2 w-20 ${cfg.bgBar} rounded-t-lg flex items-center justify-center ${cfg.barH} text-2xl`}>
        {cfg.icon}
      </div>
      <div className={`${cfg.coinBg} w-20 rounded-b-sm py-1.5 text-center text-xs font-bold ${cfg.coinText}`}>
        🪙 {entry.score.toLocaleString('tr-TR')}
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  const { user } = useAuthStore();
  const { t, lang } = useLang();
  const [tab, setTab] = useState<TabKey>('weekly');

  const entries = DATA[tab];
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'weekly', label: t('weekly') },
    { key: 'monthly', label: t('monthly') },
    { key: 'alltime', label: t('allTime') },
  ];

  return (
    <AppShell title={lang === 'tr' ? 'Liderlik Tablosu' : 'Leaderboard'}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-1">🏆 {t('leaderboard')}</h1>
          <p className="text-gray-400 text-sm">
            {lang === 'tr' ? 'Coin miktarına göre sıralama' : 'Ranked by coin balance'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl overflow-hidden border border-gray-700 mb-6">
          {tabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              onClick={() => setTab(tb.key)}
              className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${
                tab === tb.key ? 'bg-[#C9A84C] text-gray-900' : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          {/* Podium top 3 */}
          {top3.length === 3 && (
            <div className="flex items-end justify-center gap-6 mb-8 pt-2">
              <PodiumSlot entry={top3[1]!} rank={2} isCurrentUser={top3[1]?.username === user?.username} />
              <PodiumSlot entry={top3[0]!} rank={1} isCurrentUser={top3[0]?.username === user?.username} />
              <PodiumSlot entry={top3[2]!} rank={3} isCurrentUser={top3[2]?.username === user?.username} />
            </div>
          )}

          {/* Rank 4+ */}
          {rest.length > 0 && (
            <div className="space-y-2">
              {rest.map((entry, i) => (
                <motion.div
                  key={entry.rank}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`flex items-center gap-4 px-4 py-3 rounded-xl border transition-colors ${
                    entry.username === user?.username
                      ? 'border-[#C9A84C]/40 bg-[#C9A84C]/5'
                      : 'border-gray-700 bg-gray-900/50'
                  }`}
                >
                  <span className="w-8 text-center text-sm font-bold text-gray-500">#{entry.rank}</span>
                  <CosmeticAvatar avatar={entry.avatar} frame={null} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className={`font-semibold text-sm truncate ${entry.username === user?.username ? 'text-[#C9A84C]' : 'text-white'}`}>
                      {entry.displayName}
                    </div>
                    <div className="text-xs text-gray-500">@{entry.username} · {lang === 'tr' ? 'Seviye' : 'Level'} {entry.level}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#C9A84C] text-sm tabular-nums">
                      🪙 {entry.score.toLocaleString('tr-TR')}
                    </div>
                    <div className="text-xs text-gray-500">{entry.wins} {t('wins')}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Current user highlight if not shown */}
        {user && !entries.find((e) => e.username === user.username) && (
          <div className="mt-4 bg-[#C9A84C]/10 border border-[#C9A84C]/30 rounded-xl p-4 text-center text-sm text-gray-400">
            {lang === 'tr' ? 'Sıralamaya girmek için daha fazla coin topla!' : 'Collect more coins to enter the leaderboard!'}
          </div>
        )}
      </div>
    </AppShell>
  );
}