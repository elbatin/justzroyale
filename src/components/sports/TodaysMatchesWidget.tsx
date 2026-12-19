import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../../lib/i18n';
import { MOCK_MATCHES } from '../../lib/mockData';

export default function TodaysMatchesWidget() {
  const navigate = useNavigate();
  const { lang } = useLang();

  const upcomingAndLive = MOCK_MATCHES.filter((m) => m.status !== 'finished').slice(0, 4);

  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#111827] to-[#0B1220] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-200" style={{ fontFamily: 'Cinzel, serif' }}>
            ⚽ {lang === 'tr' ? 'Bugünkü Maçlar' : "Today's Matches"}
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            {lang === 'tr' ? 'Maçlara coin ile bahis yap.' : 'Bet on matches with coins.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/sports')}
          className="rounded-xl border border-[#C9A84C]/30 bg-[#C9A84C]/10 px-4 py-2 text-sm font-semibold text-[#C9A84C] transition hover:bg-[#C9A84C]/20"
        >
          {lang === 'tr' ? 'Tüm Maçlara Git →' : 'See All Matches →'}
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {upcomingAndLive.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-4 py-5 text-sm text-gray-400">
            {lang === 'tr' ? 'Bugün aktif maç bulunmuyor.' : 'No active matches today.'}
          </div>
        ) : (
          upcomingAndLive.map((match, index) => (
            <motion.button
              key={match.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              onClick={() => navigate('/sports')}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-left transition hover:border-[#C9A84C]/40 hover:bg-black/30"
            >
              <div className="flex min-w-0 items-center gap-3">
                {match.status === 'live' && (
                  <span className="flex items-center gap-1 shrink-0">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    <span className="text-[10px] font-bold text-red-400">{match.minute}'</span>
                  </span>
                )}
                <div className="min-w-0">
                  <div className="truncate font-semibold text-white text-sm">
                    {match.homeFlag} {match.homeTeam} vs {match.awayTeam} {match.awayFlag}
                  </div>
                  <div className="text-xs text-gray-500">{match.league}</div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                {match.status === 'live' && match.homeScore !== undefined ? (
                  <span className="font-mono text-sm font-bold text-emerald-400">
                    {match.homeScore} - {match.awayScore}
                  </span>
                ) : (
                  <span className="font-mono text-sm font-bold text-emerald-400">
                    {Math.max(match.homeOdds, match.drawOdds, match.awayOdds).toFixed(2)}
                  </span>
                )}
              </div>
            </motion.button>
          ))
        )}
      </div>
    </section>
  );
}