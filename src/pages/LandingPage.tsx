import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { useLang } from '../lib/i18n';
import { PLATFORM_STATS, TOP_PLAYERS_LANDING } from '../lib/mockData';

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
}

/* ─── Animated Counter ─── */
const AnimatedCounter: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 1500;
    const step = (timestamp: number) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(ease * value));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [inView, value]);

  return <span ref={ref}>{display.toLocaleString('tr-TR')}{suffix}</span>;
};

/* ─── Floating Particle ─── */
const Particle: React.FC<{ delay: number; x: number; size: number; color: string }> = ({ delay, x, size, color }) => (
  <motion.div
    className="absolute rounded-full pointer-events-none"
    style={{ width: size, height: size, left: `${x}%`, background: color, bottom: -size }}
    animate={{ y: [0, -900], opacity: [0, 0.7, 0] }}
    transition={{ duration: 8 + Math.random() * 4, delay, repeat: Infinity, ease: 'linear' }}
  />
);

/* ─── Feature Card ─── */
const FeatureCard: React.FC<{ icon: string; title: string; desc: string; gradient: string; delay: number }> = ({ icon, title, desc, gradient, delay }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
      whileHover={{ y: -6, scale: 1.02 }}
      className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-sm p-6 cursor-default"
    >
      <div className={`absolute inset-0 opacity-10 ${gradient}`} />
      <div className="relative z-10">
        <div className="text-4xl mb-4">{icon}</div>
        <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
        <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
      </div>
    </motion.div>
  );
};

/* ─── Step Card ─── */
const StepCard: React.FC<{ step: number; title: string; desc: string; icon: string; delay: number }> = ({ step, title, desc, icon, delay }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -30 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.5, delay }}
      className="flex gap-5 items-start"
    >
      <div className="flex-shrink-0 relative">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center text-2xl shadow-lg shadow-amber-900/40">
          {icon}
        </div>
        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gray-900 border border-amber-500 flex items-center justify-center text-xs font-bold text-amber-400">
          {step}
        </div>
      </div>
      <div className="pt-1">
        <h4 className="font-bold text-white text-base">{title}</h4>
        <p className="text-sm text-gray-400 mt-1 leading-relaxed">{desc}</p>
      </div>
    </motion.div>
  );
};

/* ─── Glow Orb ─── */
const GlowOrb: React.FC<{ cx: string; cy: string; color: string; size: string }> = ({ cx, cy, color, size }) => (
  <div
    className="absolute rounded-full pointer-events-none blur-3xl"
    style={{ left: cx, top: cy, width: size, height: size, background: color, transform: 'translate(-50%,-50%)', opacity: 0.15 }}
  />
);

/* ─── Navbar ─── */
const Navbar: React.FC<{ onLogin: () => void; onRegister: () => void }> = ({ onLogin, onRegister }) => {
  const [scrolled, setScrolled] = useState(false);
  const { t, lang, setLang } = useLang();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const navLinks = lang === 'tr'
    ? [{ label: 'Oyunlar', href: '#oyunlar' }, { label: 'Özellikler', href: '#ozellikler' }, { label: 'Liderlik', href: '#liderlik' }]
    : [{ label: 'Games', href: '#oyunlar' }, { label: 'Features', href: '#ozellikler' }, { label: 'Leaderboard', href: '#liderlik' }];

  return (
    <motion.nav
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-gray-950/90 backdrop-blur-xl shadow-2xl border-b border-white/5' : 'bg-transparent'}`}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <motion.div whileHover={{ scale: 1.04 }} className="flex items-center gap-2 cursor-pointer select-none">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-900/40">
            <span className="text-lg">✨</span>
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">
            JustzRoyale
          </span>
        </motion.div>

        <div className="hidden md:flex items-center gap-6 text-sm text-gray-400">
          {navLinks.map((item) => (
            <a key={item.label} href={item.href} className="hover:text-white transition-colors duration-200">{item.label}</a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Language switcher */}
          <button
            type="button"
            onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
            className="px-3 py-1.5 text-xs text-gray-400 border border-white/10 rounded-lg hover:border-amber-500/30 hover:text-amber-400 transition-colors"
          >
            {lang === 'tr' ? '🇬🇧 EN' : '🇹🇷 TR'}
          </button>
          <button onClick={onLogin} className="hidden sm:block px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors">
            {t('login')}
          </button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onRegister}
            className="px-5 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-gray-900 font-bold text-sm rounded-xl transition-all shadow-lg shadow-amber-900/30"
          >
            {lang === 'tr' ? 'Ücretsiz Başla' : 'Start Free'}
          </motion.button>
        </div>
      </div>
    </motion.nav>
  );
};

/* ─── Main Component ─── */
export const LandingPage: React.FC<LandingPageProps> = ({ onLogin, onRegister }) => {
  const { t, lang } = useLang();

  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i, delay: i * 0.4, x: Math.random() * 100,
    size: 4 + Math.random() * 6,
    color: i % 3 === 0 ? '#F59E0B44' : i % 3 === 1 ? '#8B5CF644' : '#06B6D444',
  }));

  const games = [
    { icon: '🃏', title: lang === 'tr' ? 'Kart Oyunları' : 'Card Games', desc: lang === 'tr' ? 'Klasik kart oyunlarında stratejini test et.' : 'Test your strategy in classic card games.', gradient: 'bg-gradient-to-br from-green-500 to-emerald-700', delay: 0 },
    { icon: '⚽', title: lang === 'tr' ? 'Penaltı Atışı' : 'Penalty Shootout', desc: lang === 'tr' ? 'Kaleciye karşı penaltı at ya da kurtarıcı ol.' : 'Score penalties or be the goalkeeper.', gradient: 'bg-gradient-to-br from-blue-500 to-cyan-700', delay: 0.1 },
    { icon: '🎯', title: lang === 'tr' ? 'Şans Çarkı' : 'Lucky Wheel', desc: lang === 'tr' ? 'Çarkı çevir, sürpriz ödüller kazan.' : 'Spin the wheel and win surprise prizes.', gradient: 'bg-gradient-to-br from-purple-500 to-violet-700', delay: 0.2 },
    { icon: '🏇', title: lang === 'tr' ? 'At Yarışı' : 'Horse Racing', desc: lang === 'tr' ? 'Favorini seç ve at yarışının heyecanını yaşa.' : 'Pick your favorite and feel the thrill.', gradient: 'bg-gradient-to-br from-orange-500 to-red-600', delay: 0.3 },
    { icon: '✈️', title: 'Aviator', desc: lang === 'tr' ? 'Ne kadar yükseleceğini tahmin et, zamanında çekil!' : 'Predict how high it flies, cash out in time!', gradient: 'bg-gradient-to-br from-sky-500 to-blue-700', delay: 0.4 },
    { icon: '🪩', title: 'Plinko', desc: lang === 'tr' ? 'Topu bırak ve nereye gideceğini izle.' : 'Drop the ball and watch where it lands.', gradient: 'bg-gradient-to-br from-pink-500 to-rose-700', delay: 0.5 },
  ];

  const features = [
    { icon: '🎁', title: t('f1title'), desc: t('f1desc'), gradient: 'bg-gradient-to-br from-amber-400 to-yellow-600', delay: 0 },
    { icon: '🏆', title: t('f2title'), desc: t('f2desc'), gradient: 'bg-gradient-to-br from-purple-400 to-violet-600', delay: 0.1 },
    { icon: '👥', title: t('f3title'), desc: t('f3desc'), gradient: 'bg-gradient-to-br from-blue-400 to-cyan-600', delay: 0.2 },
    { icon: '📈', title: t('f4title'), desc: t('f4desc'), gradient: 'bg-gradient-to-br from-green-400 to-emerald-600', delay: 0.3 },
    { icon: '🔔', title: t('f5title'), desc: t('f5desc'), gradient: 'bg-gradient-to-br from-rose-400 to-pink-600', delay: 0.4 },
    { icon: '🛡️', title: t('f6title'), desc: t('f6desc'), gradient: 'bg-gradient-to-br from-teal-400 to-cyan-600', delay: 0.5 },
  ];

  const steps = [
    { icon: '🚀', title: t('s1title'), desc: t('s1desc') },
    { icon: '🎁', title: t('s2title'), desc: t('s2desc') },
    { icon: '🏆', title: t('s3title'), desc: t('s3desc') },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <GlowOrb cx="15%" cy="20%" color="#F59E0B" size="600px" />
        <GlowOrb cx="85%" cy="60%" color="#8B5CF6" size="500px" />
        <GlowOrb cx="50%" cy="90%" color="#06B6D4" size="400px" />
      </div>
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {particles.map((p) => <Particle key={p.id} delay={p.delay} x={p.x} size={p.size} color={p.color} />)}
      </div>

      <Navbar onLogin={onLogin} onRegister={onRegister} />

      {/* ─── HERO ─── */}
      <section className="relative z-10 min-h-screen flex flex-col items-center justify-center text-center px-6 pt-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-6 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-semibold tracking-widest uppercase"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          {t('digitalBadge')}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold leading-tight max-w-4xl"
        >
          {lang === 'tr' ? (
            <>Eğlencenin Yeni{' '}<span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent">Adresi</span></>
          ) : (
            <>The New Address of{' '}<span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent">Entertainment</span></>
          )}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="mt-6 text-lg md:text-xl text-gray-400 max-w-2xl leading-relaxed"
        >
          {t('heroDesc')}
        </motion.p>

        {/* Demo banner */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold"
        >
          <span>🔧</span>
          <span>{lang === 'tr' ? 'Portfolyo Projesi — Tüm veriler simüle edilmiştir' : 'Portfolio Project — All data is simulated'}</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="mt-8 flex flex-col sm:flex-row gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(245,158,11,0.4)' }}
            whileTap={{ scale: 0.95 }}
            onClick={onRegister}
            className="relative px-10 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-900 font-extrabold text-base rounded-2xl shadow-xl shadow-amber-900/30 overflow-hidden"
          >
            <motion.div className="absolute inset-0 bg-white/20" initial={{ x: '-100%' }} whileHover={{ x: '100%' }} transition={{ duration: 0.4 }} />
            {lang === 'tr' ? '🎁 Ücretsiz Başla — 1.000 Puan Kazan' : '🎁 Start Free — Earn 1,000 Points'}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onLogin}
            className="px-10 py-4 border border-white/10 bg-white/5 backdrop-blur-sm text-white font-semibold text-base rounded-2xl hover:bg-white/10 transition-colors"
          >
            {t('login')}
          </motion.button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-gray-500"
        >
          {[t('noCreditCard'), t('noRealMoney'), t('totallyFree')].map((b) => <span key={b}>{b}</span>)}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-16 grid grid-cols-3 gap-4 md:gap-8 max-w-2xl w-full"
        >
          {[
            { label: t('activePlayers'), value: PLATFORM_STATS.totalPlayers, icon: '👥', suffix: '+' },
            { label: t('todayGames'), value: PLATFORM_STATS.gamesToday, icon: '🎮', suffix: '' },
            { label: t('pointsDistributed'), value: PLATFORM_STATS.jackpotPool, icon: '🏅', suffix: '' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 text-center">
              <div className="text-2xl mb-2">{stat.icon}</div>
              <div className="text-2xl font-extrabold text-amber-400">
                <AnimatedCounter value={stat.value} suffix={stat.suffix} />
              </div>
              <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-16 flex flex-col items-center gap-2 text-gray-600 text-xs"
        >
          <span>{t('scrollDown')}</span>
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.5, repeat: Infinity }} className="w-5 h-8 rounded-full border border-gray-700 flex items-start justify-center pt-1">
            <div className="w-1 h-2 rounded-full bg-gray-600" />
          </motion.div>
        </motion.div>
      </section>

      {/* ─── GAMES ─── */}
      <section id="oyunlar" className="relative z-10 py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-3">
              {t('gameWorldTitle')}
            </motion.p>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-4xl md:text-5xl font-extrabold">
              {t('manyGames')}{' '}
              <span className="bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">{t('miniGames')}</span>
            </motion.h2>
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 }} className="mt-4 text-gray-400 max-w-xl mx-auto">
              {t('gamesDesc')}
            </motion.p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {games.map((g) => <FeatureCard key={g.title} {...g} />)}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section id="ozellikler" className="relative z-10 py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-purple-400 text-sm font-semibold tracking-widest uppercase mb-3">
              {t('featuresTitle')}
            </motion.p>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-4xl md:text-5xl font-extrabold">
              {t('whyUs')}{' '}
              <span className="bg-gradient-to-r from-purple-400 to-violet-300 bg-clip-text text-transparent">JustzRoyale?</span>
            </motion.h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => <FeatureCard key={f.title} {...f} />)}
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="relative z-10 py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-cyan-400 text-sm font-semibold tracking-widest uppercase mb-3">
              {t('howItWorks')}
            </motion.p>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-4xl md:text-5xl font-extrabold">
              {t('stepsTitle')}{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-blue-300 bg-clip-text text-transparent">{t('stepsHighlight')}</span>
            </motion.h2>
          </div>
          <div className="relative space-y-10">
            <div className="absolute left-7 top-14 bottom-14 w-0.5 bg-gradient-to-b from-amber-500/40 via-purple-500/40 to-cyan-500/40 hidden md:block" />
            {steps.map((s, i) => (
              <StepCard key={s.title} step={i + 1} icon={i === 0 ? '🚀' : i === 1 ? '🎁' : '🏆'} title={s.title} desc={s.desc} delay={i * 0.15} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── LEADERBOARD ─── */}
      <section id="liderlik" className="relative z-10 py-24 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-amber-400 text-sm font-semibold tracking-widest uppercase mb-3">
              {t('leaderboardTitle')}
            </motion.p>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-4xl font-extrabold">
              {t('champions')}{' '}
              <span className="bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">{t('championsHighlight')}</span>
            </motion.h2>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl overflow-hidden"
          >
            {TOP_PLAYERS_LANDING.map((player, i) => (
              <motion.div
                key={player.rank}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className={`flex items-center gap-4 px-6 py-4 border-b border-white/5 last:border-0 ${i === 0 ? 'bg-amber-500/10' : i === 1 ? 'bg-gray-400/5' : i === 2 ? 'bg-orange-400/5' : ''}`}
              >
                <span className="w-8 text-center text-lg font-bold">
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${player.rank}`}
                </span>
                <span className="flex-1 font-semibold text-white">{player.username}</span>
                <span className="font-bold text-amber-400 tabular-nums">
                  {player.score.toLocaleString('tr-TR')} {lang === 'tr' ? 'puan' : 'pts'}
                </span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="relative z-10 py-24 px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto relative overflow-hidden rounded-3xl border border-white/10"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-amber-600/20 via-purple-600/20 to-cyan-600/20" />
          <div className="absolute inset-0 bg-[#0a0a0f]/60 backdrop-blur-sm" />
          <div className="relative z-10 text-center py-20 px-8">
            <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 3, repeat: Infinity }} className="text-6xl mb-6">🎉</motion.div>
            <h2 className="text-4xl md:text-5xl font-extrabold mb-4">{t('joinFun')}</h2>
            <p className="text-gray-400 max-w-lg mx-auto mb-8 text-lg">{t('joinDesc')}</p>
            <motion.button
              whileHover={{ scale: 1.06, boxShadow: '0 0 50px rgba(245,158,11,0.5)' }}
              whileTap={{ scale: 0.96 }}
              onClick={onRegister}
              className="px-12 py-5 bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-900 font-extrabold text-lg rounded-2xl shadow-2xl shadow-amber-900/40"
            >
              {t('startNow')}
            </motion.button>
          </div>
        </motion.div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="relative z-10 border-t border-white/5 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center text-sm">✨</div>
            <span className="font-bold text-gray-400">JustzRoyale</span>
            <span className="text-gray-600">{t('digitalCenter')}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            <a href="/privacy" className="hover:text-[#C9A84C] transition-colors">{t('privacyPolicy')}</a>
            <a href="/terms" className="hover:text-[#C9A84C] transition-colors">{t('terms')}</a>
            <a href="#" className="hover:text-[#C9A84C] transition-colors">{t('contact')}</a>
          </div>
          <div>{t('copyright')}</div>
        </div>
      </footer>
    </div>
  );
};