import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import AppShell from '../components/layout/AppShell';
import DailyBonus from '../components/tasks/DailyBonus';
import DailyTasksList from '../components/tasks/DailyTasksList';
import TodaysMatchesWidget from '../components/sports/TodaysMatchesWidget';

const GAMES = [
  { id: 'blackjack', name: 'Blackjack', icon: '🃏', desc: 'Klasik 21 kart oyunu', color: 'from-green-900/60 to-green-800/30 border-green-600/40', minBet: 50, path: '/game/blackjack' },
  { id: 'penalty', name: 'Penaltı', icon: '⚽', desc: 'Penaltı atış yarışması', color: 'from-blue-900/60 to-blue-800/30 border-blue-600/40', minBet: 25, path: '/game/penalty' },
  { id: 'horse-racing', name: 'At Yarışı', icon: '🐴', desc: '6 atlı yarışta bahis yap!', color: 'from-amber-900/60 to-amber-800/30 border-amber-600/40', minBet: 50, path: '/game/horse-racing' },
  { id: 'roulette', name: 'Rulet', icon: '🎡', desc: 'Klasik casino rulet oyunu', color: 'from-indigo-900/60 to-indigo-800/30 border-indigo-600/40', minBet: 10, path: '/game/roulette' },
  { id: 'aviator', name: 'Aviator', icon: '✈️', desc: 'Uçak uçmadan çekil ve kazan', color: 'from-slate-900/70 to-red-900/30 border-[#C9A84C]/40', minBet: 10, path: '/game/aviator' },
  { id: 'plinko', name: 'Plinko', icon: '🪩', desc: 'Topu düşür, çarpanı yakala!', color: 'from-purple-900/60 to-violet-800/30 border-purple-600/40', minBet: 10, path: '/game/plinko' },
  { id: 'chicken-road', name: 'Chicken Road', icon: '🐔', desc: 'Tavuk yolu geç, çarpanı katla!', color: 'from-yellow-900/60 to-orange-800/30 border-yellow-600/40', minBet: 25, path: '/game/chicken-road' },
  { id: 'sweet-bonanza', name: 'Sweet Bonanza', icon: '🍬', desc: 'Şeker kümelerini patla, ücretsiz spin kazan!', color: 'from-pink-900/60 to-purple-800/30 border-pink-600/40', minBet: 25, path: '/game/sweet-bonanza' },
  { id: 'gates-of-olympus', name: 'Gates of Olympus', icon: '⚡', desc: "Zeus'un çarpanlarıyla kazancını katla!", color: 'from-yellow-900/60 to-amber-800/30 border-yellow-600/40', minBet: 25, path: '/game/gates-of-olympus' },
  { id: 'mines', name: 'Mines', icon: '💣', desc: 'Gemler bul, mayınlardan kaç, cashout yap!', color: 'from-red-900/60 to-slate-800/30 border-red-600/40', minBet: 10, path: '/game/mines' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  if (!user) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-[#C9A84C] text-4xl animate-pulse">🎰</div>
    </div>
  );

  const xpInLevel = user.xp % 1000;
  const xpNeeded = 1000;
  const xpPct = Math.round((xpInLevel / xpNeeded) * 100);

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6">
        {/* Welcome & Stats Row */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Welcome Card */}
          <div className="md:col-span-2 bg-gradient-to-r from-gray-800 to-gray-900 rounded-2xl p-5 border border-gray-700">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-4xl">{user.avatar}</span>
              <div>
                <div className="text-xl font-bold">{user.displayName}</div>
                <div className="text-sm text-gray-400">@{user.username}</div>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1 text-orange-400">
                <span>🔥</span><span className="font-bold">{user.loginStreak}</span><span className="text-gray-500">gün streak</span>
              </div>
              <div className="flex items-center gap-1 text-purple-400">
                <span>⭐</span><span className="font-bold">Seviye {user.level}</span>
              </div>
            </div>
            {/* XP Bar */}
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>XP: {xpInLevel}/{xpNeeded}</span>
                <span>Seviye {user.level + 1}'e {xpNeeded - xpInLevel} XP</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPct}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-gradient-to-r from-[#C9A84C] to-yellow-300 rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800 flex flex-col items-center justify-center">
            <div className="text-3xl font-bold text-white" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{user.totalGamesPlayed}</div>
            <div className="text-xs text-gray-500 mt-1">Toplam Oyun</div>
          </div>
        </motion.div>

        {/* Daily Bonus and Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DailyBonus />
          <DailyTasksList />
        </div>

        <TodaysMatchesWidget />

        {/* Games Section */}
        <div>
          <h2 className="text-lg font-semibold text-gray-300 mb-4" style={{ fontFamily: 'Cinzel, serif' }}>🎮 Oyunlar</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {GAMES.map((game, i) => {
              const canAfford = user.coins >= game.minBet;
              return (
                <motion.button
                  key={game.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={canAfford ? { scale: 1.03, y: -3 } : {}}
                  whileTap={canAfford ? { scale: 0.97 } : {}}
                  onClick={() => canAfford && navigate(game.path)}
                  disabled={!canAfford}
                  className={`relative flex flex-col items-center gap-3 p-6 rounded-2xl border bg-gradient-to-b ${game.color} transition-all text-left ${
                    canAfford ? 'cursor-pointer hover:shadow-lg hover:shadow-black/30' : 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  <span className="text-5xl">{game.icon}</span>
                  <span className="text-white font-bold text-lg">{game.name}</span>
                  {game.id === 'blackjack' && (
                    <span className="text-xs text-gray-500 -mt-2">by BYZ</span>
                  )}
                  <span className="text-sm text-gray-400 text-center">{game.desc}</span>
                  <span className="text-xs text-gray-500 mt-1">Min bahis: {game.minBet} 🪙</span>
                  {!canAfford && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/40">
                      <span className="text-sm text-red-400 font-medium bg-gray-900/80 px-3 py-1 rounded-lg">Yetersiz Bakiye</span>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Quick Info Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 text-center">
            <div className="text-2xl mb-1">🪙</div>
            <div className="text-lg font-bold text-[#C9A84C]" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{user.coins.toLocaleString('tr-TR')}</div>
            <div className="text-xs text-gray-500">Bakiye</div>
          </div>
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 text-center">
            <div className="text-2xl mb-1">⭐</div>
            <div className="text-lg font-bold text-purple-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{user.level}</div>
            <div className="text-xs text-gray-500">Seviye</div>
          </div>
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 text-center">
            <div className="text-2xl mb-1">🔥</div>
            <div className="text-lg font-bold text-orange-400" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{user.loginStreak}</div>
            <div className="text-xs text-gray-500">Streak</div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
