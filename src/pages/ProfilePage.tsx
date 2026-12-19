import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import AppShell from '../components/layout/AppShell';
import { useAuthStore } from '../stores/authStore';
import { useLang } from '../lib/i18n';
import { getUsernameStyle } from '../lib/cosmetics';
import { MOCK_SHOP_ITEMS } from '../lib/mockData';

export default function ProfilePage() {
  const { username = '' } = useParams();
  const { user } = useAuthStore();
  const { lang } = useLang();

  const effectiveUsername = username === 'me' ? user?.username ?? '' : username;

  if (!user || effectiveUsername !== user.username) {
    return (
      <AppShell title={lang === 'tr' ? 'Profil Bulunamadı' : 'Profile Not Found'}>
        <div className="text-center py-12">
          <p className="text-gray-400">{lang === 'tr' ? 'Profil bulunamadı' : 'Profile not found'}</p>
        </div>
      </AppShell>
    );
  }

  return <OwnProfile />;
}

function OwnProfile() {
  const { user } = useAuthStore();
  const { lang } = useLang();
  const [copied, setCopied] = useState(false);

  if (!user) return null;

  const mockReferralCode = 'DEMO' + user._id.slice(-4).toUpperCase();
  const usernameStyle = getUsernameStyle((user.equippedItems.username ?? null) as any);

  const levelTier =
    user.level >= 30 ? 'Legend' :
    user.level >= 20 ? 'Master' :
    user.level >= 10 ? 'Elite' : 'Rookie';

  const xpInLevel = user.xp % 1000;
  const xpNeeded = 1000;
  const xpPct = Math.round((xpInLevel / xpNeeded) * 100);

  const winRate = user.totalGamesPlayed > 0
    ? Math.round((user.totalWins / user.totalGamesPlayed) * 100)
    : 0;

  const ownedItems = MOCK_SHOP_ITEMS.filter((item) => user.purchasedItems.includes(item.id));

  const copyCode = () => {
    navigator.clipboard.writeText(mockReferralCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const stats = [
    { icon: '🪙', value: user.coins.toLocaleString('tr-TR'), label: lang === 'tr' ? 'Coin' : 'Coins' },
    { icon: '🎮', value: user.totalGamesPlayed, label: lang === 'tr' ? 'Oyun' : 'Games' },
    { icon: '🏆', value: user.totalWins, label: lang === 'tr' ? 'Galibiyet' : 'Wins' },
    { icon: '📊', value: `${winRate}%`, label: lang === 'tr' ? 'Kazanma Oranı' : 'Win Rate' },
    { icon: '🔥', value: user.loginStreak, label: lang === 'tr' ? 'Gün Serisi' : 'Day Streak' },
    { icon: '⭐', value: user.xp.toLocaleString('tr-TR'), label: 'XP' },
  ];

  return (
    <AppShell title={lang === 'tr' ? 'Profil' : 'Profile'}>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 border border-gray-700"
        >
          <div className="flex items-start gap-5">
            <div className="relative shrink-0">
              <div className="text-6xl">{user.avatar}</div>
              <div className="absolute -bottom-1 -right-1 bg-[#C9A84C] text-gray-900 text-xs font-bold px-1.5 py-0.5 rounded-full">
                {user.level}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h1
                className="text-2xl font-bold truncate"
                style={user.equippedItems.username ? usernameStyle : { color: 'white' }}
              >
                {user.displayName}
              </h1>
              <p className="text-gray-400 text-sm">@{user.username}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="bg-[#C9A84C] text-gray-900 px-2 py-1 rounded text-xs font-bold">
                  Level {user.level}
                </span>
                <span className="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs">
                  {levelTier}
                </span>
                <span className="bg-purple-700 text-purple-100 px-2 py-1 rounded text-xs capitalize">
                  {user.role}
                </span>
              </div>
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mt-5">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-gray-900/60 rounded-xl p-3 text-center border border-gray-700/50">
                <div className="text-lg mb-0.5">{stat.icon}</div>
                <div className="text-sm font-bold text-[#C9A84C]" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                  {stat.value}
                </div>
                <div className="text-[10px] text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* XP Progress */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-800 rounded-2xl p-5 border border-gray-700"
        >
          <h2 className="text-lg font-semibold text-white mb-4">
            ⭐ {lang === 'tr' ? 'Deneyim Puanı' : 'Experience Points'}
          </h2>
          <div className="flex justify-between text-sm text-gray-400 mb-2">
            <span>Level {user.level}</span>
            <span>{xpInLevel}/{xpNeeded} XP</span>
          </div>
          <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${xpPct}%` }}
              transition={{ duration: 0.8 }}
              className="h-full bg-gradient-to-r from-[#C9A84C] to-yellow-300 rounded-full"
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {xpNeeded - xpInLevel} XP {lang === 'tr' ? `→ Level ${user.level + 1}` : `→ Level ${user.level + 1}`}
          </p>
        </motion.div>

        {/* Inventory */}
        {ownedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-gray-800 rounded-2xl p-5 border border-gray-700"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                🎒 {lang === 'tr' ? 'Koleksiyon' : 'Collection'}
              </h2>
              <span className="text-sm text-gray-500">{ownedItems.length} {lang === 'tr' ? 'eşya' : 'items'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ownedItems.map((item) => {
                const isEquipped = user.equippedItems[item.category as 'frame' | 'username' | 'effect'] === item.id;
                return (
                  <div
                    key={item.id}
                    className={`bg-gray-700/50 rounded-xl p-3 border flex items-center gap-3 ${
                      isEquipped ? 'border-[#C9A84C]/50' : 'border-gray-600'
                    }`}
                  >
                    <span className="text-2xl">{item.preview}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {lang === 'tr' ? item.name : item.nameEn}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[10px] text-gray-500 capitalize">{item.category}</span>
                        {isEquipped && <span className="text-[10px] text-[#C9A84C] font-semibold">• {lang === 'tr' ? 'Aktif' : 'Active'}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Referral */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-800 rounded-2xl p-5 border border-gray-700"
        >
          <h2 className="text-lg font-semibold text-white mb-2">
            🔗 {lang === 'tr' ? 'Referans Sistemi' : 'Referral System'}
          </h2>
          <p className="text-sm text-gray-400 mb-4">
            {lang === 'tr'
              ? 'Arkadaşlarını davet et, ikisi de 500 coin kazan!'
              : 'Invite friends and both earn 500 coins!'}
          </p>

          <div className="bg-gray-700/50 border border-[#C9A84C]/30 rounded-xl p-4 mb-4">
            <div className="text-xs text-gray-400 mb-2">{lang === 'tr' ? 'Referans Kodun' : 'Your Referral Code'}</div>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-[#C9A84C] tracking-[0.3em] font-mono">
                {mockReferralCode}
              </span>
              <button
                type="button"
                onClick={copyCode}
                className="ml-auto px-3 py-1.5 rounded-lg bg-[#C9A84C]/20 border border-[#C9A84C]/40 text-[#C9A84C] text-sm hover:bg-[#C9A84C]/30 transition-colors"
              >
                {copied ? (lang === 'tr' ? '✓ Kopyalandı' : '✓ Copied') : (lang === 'tr' ? '📋 Kopyala' : '📋 Copy')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-700/40 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-white">3</div>
              <div className="text-xs text-gray-400 mt-1">{lang === 'tr' ? 'Davet Edilen' : 'Invited'}</div>
            </div>
            <div className="bg-gray-700/40 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-[#C9A84C]">1,500</div>
              <div className="text-xs text-gray-400 mt-1">{lang === 'tr' ? 'Kazanılan Coin' : 'Coins Earned'}</div>
            </div>
          </div>
        </motion.div>

      </div>
    </AppShell>
  );
}