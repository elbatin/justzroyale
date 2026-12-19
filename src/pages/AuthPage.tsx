import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../stores/authStore';
import { Link, useNavigate } from 'react-router-dom';
import { useLang } from '../lib/i18n';

const PRESET_ACCOUNTS = [
  {
    label: 'Demo King',
    labelEn: 'Demo King',
    email: 'demo@justzroyale.com',
    password: 'demo1234',
    icon: '👑',
    desc: 'VIP · Lv.14 · 12,500 coin',
    color: 'from-amber-500/20 to-yellow-500/10 border-amber-500/40 text-amber-300',
  },
  {
    label: 'Test Oyuncusu',
    labelEn: 'Test Player',
    email: 'test@justzroyale.com',
    password: 'test1234',
    icon: '🎮',
    desc: 'Yeni hesap · 1,000 coin',
    descEn: 'New account · 1,000 coins',
    color: 'from-blue-500/20 to-cyan-500/10 border-blue-500/40 text-blue-300',
  },
];

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [consentAge, setConsentAge] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);
  const [consentVirtual, setConsentVirtual] = useState(false);
  const [consentSubmitAttempted, setConsentSubmitAttempted] = useState(false);
  const [showAccounts, setShowAccounts] = useState(true);
  const navigate = useNavigate();
  const { login, loginDemo, register } = useAuthStore();
  const { t, lang, setLang } = useLang();

  const allRegisterConsents = consentAge && consentTerms && consentVirtual;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!allRegisterConsents) { setConsentSubmitAttempted(true); return; }
    }

    try {
      if (mode === 'login') {
        const result = await login(email, password);
        if (!result.success) { setError(result.error ?? (lang === 'tr' ? 'Giriş başarısız' : 'Login failed')); return; }
        navigate('/home');
        return;
      }

      const result = await register(email, username, password, {
        consentAge: true, consentTerms: true, consentVirtual: true,
      });
      if (!result.success) { setError(result.error ?? (lang === 'tr' ? 'Kayıt başarısız' : 'Registration failed')); return; }
      navigate('/home');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setError(msg ?? (lang === 'tr' ? 'Bir hata oluştu' : 'An error occurred'));
    }
  };

  const handleDemoLogin = () => {
    loginDemo();
    navigate('/home');
  };

  const fillAccount = (acc: typeof PRESET_ACCOUNTS[0]) => {
    setMode('login');
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🎰</div>
          <h1 className="text-3xl font-bold text-[#C9A84C]" style={{ fontFamily: 'Cinzel, serif' }}>
            JustzRoyale
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {lang === 'tr' ? 'Sosyal Casino Platformu' : 'Social Casino Platform'}
          </p>
          <button
            type="button"
            onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
            className="mt-2 text-xs text-gray-500 hover:text-[#C9A84C] transition-colors"
          >
            {lang === 'tr' ? '🇬🇧 Switch to English' : '🇹🇷 Türkçeye geç'}
          </button>
        </div>

        {/* Demo Hesaplar Kutusu */}
        <div className="mb-4 rounded-2xl border border-gray-700/60 bg-gray-900/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAccounts((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-gray-300 hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <span className="text-base">🔑</span>
              {lang === 'tr' ? 'Hazır Demo Hesapları' : 'Ready Demo Accounts'}
            </span>
            <span className="text-gray-500 text-xs">{showAccounts ? '▲' : '▼'}</span>
          </button>

          <AnimatePresence>
            {showAccounts && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="px-3 pb-3 space-y-2 border-t border-gray-800">
                  {/* Tek tıkla demo girişi */}
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleDemoLogin}
                    className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-500/40 text-amber-300 font-bold flex items-center justify-between px-4 hover:border-amber-400/70 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">👑</span>
                      <div className="text-left">
                        <div className="text-sm font-bold">
                          {lang === 'tr' ? 'Demo Girişi (1 Tık)' : 'Demo Login (1 Click)'}
                        </div>
                        <div className="text-xs font-normal text-amber-400/70">
                          {lang === 'tr' ? 'DemoKing · VIP · Lv.14 · 12,500 coin' : 'DemoKing · VIP · Lv.14 · 12,500 coins'}
                        </div>
                      </div>
                    </div>
                    <span className="text-amber-500/60 group-hover:text-amber-400 text-xs font-bold">
                      {lang === 'tr' ? 'Giriş →' : 'Enter →'}
                    </span>
                  </motion.button>

                  {/* Hesap bilgileri — tıkla formu doldur */}
                  <div className="mt-2">
                    <p className="text-[11px] text-gray-600 mb-2 px-1">
                      {lang === 'tr'
                        ? 'Aşağıdaki hesapları kullanarak form ile giriş yapabilirsin:'
                        : 'You can also sign in manually with these accounts:'}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {PRESET_ACCOUNTS.map((acc) => (
                        <motion.button
                          key={acc.email}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          type="button"
                          onClick={() => fillAccount(acc)}
                          className={`rounded-xl bg-gradient-to-br ${acc.color} border py-2 px-3 text-left transition-all hover:border-opacity-80`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-base">{acc.icon}</span>
                            <span className="text-xs font-bold">
                              {lang === 'tr' ? acc.label : acc.labelEn}
                            </span>
                          </div>
                          <div className="text-[10px] opacity-70 font-mono">{acc.email}</div>
                          <div className="text-[10px] opacity-70 font-mono">{acc.password}</div>
                          <div className="text-[10px] opacity-60 mt-1">
                            {lang === 'tr' ? acc.desc : (acc.descEn ?? acc.desc)}
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-gray-800" />
          <span className="text-xs text-gray-600">{lang === 'tr' ? 'veya kendin giriş yap' : 'or sign in yourself'}</span>
          <div className="flex-1 h-px bg-gray-800" />
        </div>

        {/* Tab Switch */}
        <div className="flex rounded-xl overflow-hidden border border-gray-700 mb-4">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setConsentSubmitAttempted(false); }}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#C9A84C] text-gray-900' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {t('login')}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); setConsentSubmitAttempted(false); }}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              mode === 'register' ? 'bg-[#C9A84C] text-gray-900' : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {t('register')}
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: mode === 'login' ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === 'login' ? 20 : -20 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm text-gray-400 mb-1">{t('email')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="demo@justzroyale.com"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#C9A84C] transition-colors"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">{t('username')}</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="player123"
                    minLength={3}
                    maxLength={20}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#C9A84C] transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-400 mb-1">{t('password')}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={6}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#C9A84C] transition-colors"
                />
              </div>

              {mode === 'register' && (
                <div className="space-y-3 pt-2 border-t border-gray-800">
                  <p className="text-xs text-gray-500">
                    {lang === 'tr' ? 'Kayıt için aşağıdakilerin tamamını onaylamanız gerekir.' : 'You must agree to all of the following to register.'}
                  </p>

                  {[
                    {
                      key: 'consentAge',
                      checked: consentAge,
                      set: setConsentAge,
                      label: lang === 'tr' ? '18 yaşında veya daha büyük olduğumu beyan ederim.' : 'I confirm I am 18 years of age or older.',
                    },
                    {
                      key: 'consentTerms',
                      checked: consentTerms,
                      set: setConsentTerms,
                      label: lang === 'tr' ? 'Kullanım Şartları ve Gizlilik Politikasını okudum ve kabul ediyorum.' : 'I have read and accept the Terms of Service and Privacy Policy.',
                    },
                    {
                      key: 'consentVirtual',
                      checked: consentVirtual,
                      set: setConsentVirtual,
                      label: lang === 'tr' ? 'Bu platformun yalnızca eğlence amaçlı olduğunu ve sanal coinlerin gerçek para değeri taşımadığını anlıyorum.' : 'I understand this is a free entertainment platform and virtual coins have no real monetary value.',
                    },
                  ].map((item) => (
                    <div key={item.key}>
                      <label className="flex items-start gap-3 cursor-pointer text-sm text-gray-300">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={(e) => {
                            item.set(e.target.checked);
                            if (e.target.checked) setConsentSubmitAttempted(false);
                          }}
                          className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-[#C9A84C] focus:ring-[#C9A84C] focus:ring-offset-0"
                        />
                        <span>{item.label}</span>
                      </label>
                      {consentSubmitAttempted && !item.checked && (
                        <p className="text-red-400 text-xs mt-1 ml-7">
                          {lang === 'tr' ? 'Bu onay zorunludur.' : 'This consent is required.'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2"
            >
              {error}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={mode === 'register' && !allRegisterConsents}
            className={`w-full py-3 font-bold rounded-xl transition-colors text-base ${
              mode === 'register' && !allRegisterConsents
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-[#C9A84C] hover:bg-[#E5C76B] text-gray-900'
            }`}
          >
            {mode === 'login' ? t('loginBtn') : `${t('registerBtn')} — 🎁 1,000 Coins`}
          </button>
        </form>

        <div className="text-center mt-4 space-y-2">
          <div className="text-xs text-gray-600">
            <Link to="/terms" className="text-[#C9A84C]/90 hover:text-[#C9A84C] transition-colors">{t('terms')}</Link>
            <span className="mx-2 text-gray-700">·</span>
            <Link to="/privacy" className="text-[#C9A84C]/90 hover:text-[#C9A84C] transition-colors">{t('privacyPolicy')}</Link>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
          >
            ← {lang === 'tr' ? 'Ana Sayfaya Dön' : 'Back to Home'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}