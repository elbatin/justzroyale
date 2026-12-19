import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useCosmeticsStore } from '../../stores/cosmeticsStore';
import CosmeticAvatar from '../cosmetics/CosmeticAvatar';
import { getUsernameStyle } from '../../lib/cosmetics';
import { useLang } from '../../lib/i18n';

interface AppShellProps {
  title: string;
  children: React.ReactNode;
}

export function AppShell({ title, children }: AppShellProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const slotRound = useAuthStore((s) => s.slotRound);
  const { equipped } = useCosmeticsStore();
  const { t, lang, setLang } = useLang();

  const navItems = [
    { to: '/home', label: t('home'), icon: '🏠' },
    { to: '/leaderboard', label: t('leaderboard'), icon: '🏆' },
    { to: '/shop', label: t('shop'), icon: '🛍️' },
    { to: '/wheel', label: t('wheel'), icon: '🎡' },
    { to: '/sports', label: t('sports'), icon: '⚽' },
    { to: '/profile/me', label: t('profile'), icon: '👤' },
  ];

  const displayCoins = slotRound != null ? (user?.coins ?? 0) : (user?.coins ?? 0);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0A0E17] flex items-center justify-center">
        <div className="text-[#C9A84C] text-4xl animate-pulse">🎰</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0E17] text-white">
      <nav className="sticky top-0 z-40 border-b border-white/5 bg-[#0A0E17]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate('/home')} className="flex items-center gap-2">
              <span className="text-2xl">🎰</span>
              <span className="font-bold text-[#C9A84C]" style={{ fontFamily: 'Cinzel, serif' }}>JustzRoyale</span>
            </button>
            <div className="hidden md:flex items-center gap-2 rounded-xl border border-[#C9A84C]/20 bg-[#C9A84C]/10 px-3 py-1.5">
              <span className="text-xs uppercase tracking-[0.24em] text-[#C9A84C]/80">{title}</span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to === '/profile/me' ? `/profile/${user.username}` : item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'bg-[#C9A84C] text-[#0A0E17]' : 'text-gray-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {item.icon} {item.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language switcher */}
            <button
              type="button"
              onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
              className="hidden sm:flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1.5 text-xs text-gray-400 hover:border-[#C9A84C]/30 hover:text-[#C9A84C] transition-colors"
              title="Switch language / Dil değiştir"
            >
              {lang === 'tr' ? '🇬🇧 EN' : '🇹🇷 TR'}
            </button>

            <div
              className="flex max-w-[42vw] items-center gap-1.5 rounded-xl border border-[#C9A84C]/20 bg-[#C9A84C]/10 px-2 py-1.5 sm:gap-2 sm:px-3 sm:py-2 sm:max-w-none"
              title={t('balance')}
            >
              <span className="shrink-0 text-sm sm:text-base">🪙</span>
              <span
                className="min-w-0 truncate font-bold text-[#C9A84C] text-xs sm:text-sm"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {displayCoins.toLocaleString('tr-TR')}
              </span>
            </div>

            <button type="button" onClick={() => navigate(`/profile/${user.username}`)} className="flex items-center gap-2">
              <CosmeticAvatar
                avatar={user.avatar ?? '🎰'}
                frame={equipped.frame}
                username={user.displayName}
                usernameColor={equipped.username}
                size="sm"
                showUsername
                usernameClassName="hidden md:block text-sm font-semibold"
              />
            </button>

            <button
              type="button"
              onClick={() => { logout(); navigate('/'); }}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-400 transition-colors hover:border-red-500/30 hover:text-red-400"
            >
              {t('logout')}
            </button>
          </div>
        </div>
      </nav>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 pb-36 lg:pb-6 lg:px-6">
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 rounded-3xl border border-white/5 bg-[#111827] p-4">
            <div className="mb-5 rounded-2xl border border-white/5 bg-[#1C2538] p-4">
              <CosmeticAvatar avatar={user.avatar ?? '🎰'} frame={equipped.frame} size="lg" />
              <div className="mt-3 text-lg font-semibold" style={getUsernameStyle(equipped.username)}>
                {user.displayName}
              </div>
              <div className="text-sm text-gray-400">@{user.username}</div>
              <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                <span>{t('level')} {user.level}</span>
                <span>{user.totalWins} {t('wins')}</span>
              </div>
            </div>
            <div className="space-y-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to === '/profile/me' ? `/profile/${user.username}` : item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive ? 'bg-[#C9A84C] text-[#0A0E17]' : 'text-gray-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
              {/* Lang switcher sidebar */}
              <button
                type="button"
                onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
              >
                <span>{lang === 'tr' ? '🇬🇧' : '🇹🇷'}</span>
                <span>{lang === 'tr' ? 'English' : 'Türkçe'}</span>
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-white/10 bg-[#0A0E17]/95 backdrop-blur-xl">
        <div className="grid grid-cols-2 gap-x-3 border-b border-white/10 px-3 py-2 text-[11px] leading-tight">
          <div>
            <div className="text-gray-500">{t('balance')}</div>
            <div
              className="truncate font-bold tabular-nums text-[#C9A84C]"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              🪙 {displayCoins.toLocaleString('tr-TR')}
            </div>
          </div>
          <div className="text-right">
            <div className="text-gray-500">{t('totalEarned')}</div>
            <div
              className="truncate font-semibold tabular-nums text-emerald-400/95"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              {(user.totalEarned ?? 0).toLocaleString('tr-TR')} 🪙
            </div>
            <div className="mt-0.5 text-[10px] text-gray-600">
              🏆 {user.totalWins.toLocaleString('tr-TR')} {t('wins')}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-around px-2 py-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to === '/profile/me' ? `/profile/${user.username}` : item.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-medium transition-colors min-w-0 ${
                  isActive ? 'text-[#C9A84C]' : 'text-gray-400'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`text-xl leading-none transition-transform ${isActive ? 'scale-110' : ''}`}>
                    {item.icon}
                  </span>
                  <span className="truncate max-w-[48px] text-center leading-tight">{item.label}</span>
                  {isActive && (
                    <span className="absolute -top-px inset-x-2 h-0.5 rounded-full bg-[#C9A84C]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default AppShell;