import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { useAuthStore } from '../stores/authStore';
import { useLang } from '../lib/i18n';
import { MOCK_MATCHES, MOCK_MY_BETS, type MockMatch } from '../lib/mockData';

type TabId = 'matches' | 'mybets';
type MatchTab = 'all' | 'live' | 'upcoming';
type Selection = 'home' | 'draw' | 'away';

interface PendingBet {
  match: MockMatch;
  selection: Selection;
  odds: number;
}

const selectionLabel = (s: Selection, match: MockMatch, lang: string) => {
  if (s === 'home') return match.homeTeam;
  if (s === 'away') return match.awayTeam;
  return lang === 'tr' ? 'Beraberlik' : 'Draw';
};

const statusBadge = (status: MockMatch['status'], minute?: number) => {
  if (status === 'live') return (
    <span className="flex items-center gap-1 text-[10px] font-bold text-red-400">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
      {minute ? `${minute}'` : 'LIVE'}
    </span>
  );
  if (status === 'finished') return <span className="text-[10px] text-gray-500">MS</span>;
  return null;
};

function MatchCard({ match, onSelect }: { match: MockMatch; onSelect: (m: MockMatch, s: Selection, odds: number) => void }) {
  const { lang } = useLang();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/10 bg-gray-900/60 p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500">{match.league}</span>
        <div className="flex items-center gap-2">
          {statusBadge(match.status, match.minute)}
          {match.status === 'upcoming' && (
            <span className="text-xs text-gray-500">
              {new Date(match.startTime).toLocaleTimeString(lang === 'tr' ? 'tr-TR' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 flex-1">
          <span className="text-2xl">{match.homeFlag}</span>
          <span className="font-semibold text-white text-sm truncate">{match.homeTeam}</span>
        </div>
        {match.status === 'live' || match.status === 'finished' ? (
          <div className="flex items-center gap-2 mx-4">
            <span className={`text-2xl font-bold ${match.status === 'live' ? 'text-emerald-400' : 'text-gray-300'}`}>
              {match.homeScore} - {match.awayScore}
            </span>
          </div>
        ) : (
          <span className="text-gray-600 font-bold mx-4">vs</span>
        )}
        <div className="flex items-center gap-2 flex-1 justify-end">
          <span className="font-semibold text-white text-sm truncate text-right">{match.awayTeam}</span>
          <span className="text-2xl">{match.awayFlag}</span>
        </div>
      </div>

      {match.status !== 'finished' && (
        <div className="grid grid-cols-3 gap-2">
          {([
            { key: 'home' as Selection, label: match.homeTeam, odds: match.homeOdds },
            { key: 'draw' as Selection, label: lang === 'tr' ? 'Beraberlik' : 'Draw', odds: match.drawOdds },
            { key: 'away' as Selection, label: match.awayTeam, odds: match.awayOdds },
          ]).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelect(match, opt.key, opt.odds)}
              className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-black/30 px-2 py-2.5 text-center hover:border-[#C9A84C]/40 hover:bg-[#C9A84C]/5 transition-colors"
            >
              <span className="text-[10px] text-gray-400 truncate max-w-full">{opt.label}</span>
              <span className="text-sm font-bold text-emerald-400">{opt.odds.toFixed(2)}</span>
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function BetModal({ bet, onClose }: { bet: PendingBet; onClose: () => void }) {
  const { user, updateCoins } = useAuthStore();
  const { lang } = useLang();
  const [amount, setAmount] = useState(100);
  const [placed, setPlaced] = useState(false);

  const potentialWin = Math.floor(amount * bet.odds);
  const canAfford = (user?.coins ?? 0) >= amount;

  const handlePlace = () => {
    if (!canAfford || !user) return;
    updateCoins(-amount);
    setPlaced(true);
    setTimeout(onClose, 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#111827] p-6"
      >
        {placed ? (
          <div className="text-center py-4">
            <div className="text-5xl mb-3">✅</div>
            <div className="text-xl font-bold text-white">{lang === 'tr' ? 'Bahis Yapıldı!' : 'Bet Placed!'}</div>
            <div className="text-gray-400 text-sm mt-1">+{potentialWin} 🪙 {lang === 'tr' ? 'potansiyel kazanç' : 'potential win'}</div>
          </div>
        ) : (
          <>
            <h3 className="text-lg font-bold text-white mb-1">
              {lang === 'tr' ? 'Bahis Yap' : 'Place Bet'}
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              {bet.match.homeTeam} vs {bet.match.awayTeam}
            </p>

            <div className="bg-[#C9A84C]/10 border border-[#C9A84C]/20 rounded-xl p-3 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{lang === 'tr' ? 'Seçim' : 'Selection'}</span>
                <span className="text-white font-semibold">{selectionLabel(bet.selection, bet.match, lang)}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-gray-400">{lang === 'tr' ? 'Oran' : 'Odds'}</span>
                <span className="text-emerald-400 font-bold">{bet.odds.toFixed(2)}</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="text-sm text-gray-400 mb-1 block">
                {lang === 'tr' ? 'Miktar' : 'Amount'} ({lang === 'tr' ? 'Bakiye' : 'Balance'}: {(user?.coins ?? 0).toLocaleString()} 🪙)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={10}
                  max={user?.coins ?? 100}
                  value={amount}
                  onChange={(e) => setAmount(Math.max(10, Math.min(Number(e.target.value), user?.coins ?? 0)))}
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#C9A84C]"
                />
                {[100, 250, 500].map((v) => (
                  <button key={v} type="button" onClick={() => setAmount(Math.min(v, user?.coins ?? 0))}
                    className="text-xs px-2 py-1 rounded-lg bg-gray-800 border border-gray-700 text-gray-400 hover:text-white transition-colors">
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between text-sm mb-4">
              <span className="text-gray-400">{lang === 'tr' ? 'Potansiyel Kazanç' : 'Potential Win'}</span>
              <span className="text-emerald-400 font-bold">{potentialWin.toLocaleString()} 🪙</span>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white transition-colors text-sm font-semibold">
                {lang === 'tr' ? 'İptal' : 'Cancel'}
              </button>
              <button type="button" onClick={handlePlace} disabled={!canAfford}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                  canAfford ? 'bg-[#C9A84C] text-gray-900 hover:bg-[#E5C76B]' : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}>
                {canAfford ? (lang === 'tr' ? 'Onayla' : 'Confirm') : (lang === 'tr' ? 'Yetersiz Bakiye' : 'Insufficient Balance')}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

export default function SportsPage() {
  const location = useLocation();
  const { lang } = useLang();
  const [mainTab, setMainTab] = useState<TabId>(location.pathname.includes('my-bets') ? 'mybets' : 'matches');
  const [matchTab, setMatchTab] = useState<MatchTab>('all');
  const [pendingBet, setPendingBet] = useState<PendingBet | null>(null);

  const filtered = MOCK_MATCHES.filter((m) => {
    if (matchTab === 'live') return m.status === 'live';
    if (matchTab === 'upcoming') return m.status === 'upcoming';
    return true;
  });

  const handleSelect = (match: MockMatch, selection: Selection, odds: number) => {
    setPendingBet({ match, selection, odds });
  };

  const betStatusColor = (status: string) => {
    if (status === 'won') return 'text-emerald-400';
    if (status === 'lost') return 'text-red-400';
    return 'text-yellow-400';
  };

  const betStatusLabel = (status: string) => {
    const map: Record<string, { tr: string; en: string }> = {
      pending: { tr: 'Bekliyor', en: 'Pending' },
      won: { tr: 'Kazandı', en: 'Won' },
      lost: { tr: 'Kaybetti', en: 'Lost' },
    };
    return lang === 'tr' ? (map[status]?.tr ?? status) : (map[status]?.en ?? status);
  };

  const matchTabItems: Array<{ key: MatchTab; label: string }> = [
    { key: 'all', label: lang === 'tr' ? 'Tümü' : 'All' },
    { key: 'live', label: lang === 'tr' ? '🔴 Canlı' : '🔴 Live' },
    { key: 'upcoming', label: lang === 'tr' ? 'Yaklaşan' : 'Upcoming' },
  ];

  return (
    <AppShell title={lang === 'tr' ? 'Spor Bahisleri' : 'Sports Betting'}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-1">⚽ {lang === 'tr' ? 'Spor Bahisleri' : 'Sports Betting'}</h1>
          <p className="text-gray-400 text-sm">
            {lang === 'tr' ? 'Maçlara coin ile bahis yap, kazan!' : 'Bet on matches with coins and win!'}
          </p>
        </div>

        {/* Main tabs */}
        <div className="flex rounded-xl overflow-hidden border border-gray-700 mb-6">
          <button type="button" onClick={() => setMainTab('matches')}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${mainTab === 'matches' ? 'bg-[#C9A84C] text-gray-900' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
            ⚽ {lang === 'tr' ? 'Maçlar' : 'Matches'}
          </button>
          <button type="button" onClick={() => setMainTab('mybets')}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${mainTab === 'mybets' ? 'bg-[#C9A84C] text-gray-900' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
            🎯 {lang === 'tr' ? 'Bahislerim' : 'My Bets'}
          </button>
        </div>

        {mainTab === 'matches' && (
          <>
            <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
              {matchTabItems.map((tb) => (
                <button key={tb.key} type="button" onClick={() => setMatchTab(tb.key)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                    matchTab === tb.key ? 'bg-[#C9A84C] text-gray-900 border-[#C9A84C]' : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white'
                  }`}>
                  {tb.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filtered.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  {lang === 'tr' ? 'Bu kategoride maç yok.' : 'No matches in this category.'}
                </div>
              ) : (
                filtered.map((match) => (
                  <MatchCard key={match.id} match={match} onSelect={handleSelect} />
                ))
              )}
            </div>
          </>
        )}

        {mainTab === 'mybets' && (
          <div className="space-y-3">
            {MOCK_MY_BETS.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                {lang === 'tr' ? 'Henüz bahis yapmadınız.' : "You haven't placed any bets yet."}
              </div>
            ) : (
              MOCK_MY_BETS.map((bet) => {
                const match = MOCK_MATCHES.find((m) => m.id === bet.matchId);
                if (!match) return null;
                return (
                  <motion.div
                    key={bet.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-white/10 bg-gray-900/60 p-4"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-semibold text-white text-sm">{match.homeTeam} vs {match.awayTeam}</div>
                        <div className="text-xs text-gray-500">{match.league}</div>
                      </div>
                      <span className={`text-sm font-bold ${betStatusColor(bet.status)}`}>
                        {betStatusLabel(bet.status)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>{selectionLabel(bet.selection, match, lang)} @ {bet.odds.toFixed(2)}</span>
                      <span className="font-semibold text-[#C9A84C]">
                        {bet.amount} → {Math.floor(bet.amount * bet.odds)} 🪙
                      </span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {pendingBet && <BetModal bet={pendingBet} onClose={() => setPendingBet(null)} />}
      </AnimatePresence>
    </AppShell>
  );
}