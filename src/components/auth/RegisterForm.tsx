import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { validateEmail, validatePassword, validateUsername, getPasswordStrength } from '../../lib/validators';
import { useAuthStore } from '../../stores/authStore';

interface RegisterFormProps {
  onSuccess?: (userId: string, email: string) => void;
  onSwitchToLogin?: () => void;
}

export default function RegisterForm({ onSuccess, onSwitchToLogin }: RegisterFormProps) {
  const { register } = useAuthStore();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [consentAge, setConsentAge] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);
  const [consentVirtual, setConsentVirtual] = useState(false);
  const [consentSubmitAttempted, setConsentSubmitAttempted] = useState(false);

  const allConsents = consentAge && consentTerms && consentVirtual;
  const passwordStrength = password ? getPasswordStrength(password) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) { setError(emailValidation.error ?? 'Geçersiz email'); return; }

    const usernameValidation = validateUsername(username);
    if (!usernameValidation.isValid) { setError(usernameValidation.error ?? 'Geçersiz kullanıcı adı'); return; }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) { setError(passwordValidation.error ?? 'Geçersiz şifre'); return; }

    if (password !== confirmPassword) { setError('Şifreler eşleşmiyor'); return; }
    if (!allConsents) { setConsentSubmitAttempted(true); return; }

    setLoading(true);
    try {
      const result = await register(email, username, password, {
        referralCode: referralCode.trim().toUpperCase() || undefined,
        consentAge: true, consentTerms: true, consentVirtual: true,
      });
      if (!result.success) { setError(result.error ?? 'Kayıt başarısız'); return; }
      onSuccess?.(result.userId ?? 'demo-user-001', email);
    } catch (err: any) {
      setError(err.message ?? 'Kayıt başarısız. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const getStrengthColor = () => {
    if (!passwordStrength) return 'bg-gray-600';
    return passwordStrength === 'weak' ? 'bg-red-500' : passwordStrength === 'medium' ? 'bg-yellow-500' : 'bg-green-500';
  };
  const getStrengthWidth = () => {
    if (!passwordStrength) return '0%';
    return passwordStrength === 'weak' ? '33%' : passwordStrength === 'medium' ? '66%' : '100%';
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto">
      <div className="bg-gray-800 rounded-lg p-8 shadow-xl">
        <h2 className="text-3xl font-heading text-gold mb-6 text-center">Kayıt Ol</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors" placeholder="ornek@email.com" required />
          </div>
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-2">Kullanıcı Adı</label>
            <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors" placeholder="kullaniciadi" required minLength={3} maxLength={20} />
            <p className="mt-1 text-xs text-gray-400">3-20 karakter</p>
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">Şifre</label>
            <div className="relative">
              <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors" placeholder="••••••••" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300">
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {password && (
              <div className="mt-2">
                <div className="h-1 bg-gray-600 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: getStrengthWidth() }} className={`h-full ${getStrengthColor()} transition-all duration-300`} />
                </div>
                <p className="mt-1 text-xs text-gray-400">Şifre gücü: {passwordStrength === 'weak' ? 'Zayıf' : passwordStrength === 'medium' ? 'Orta' : 'Güçlü'}</p>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">Şifre Tekrar</label>
            <input id="confirmPassword" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors" placeholder="••••••••" required />
          </div>
          <div>
            <label htmlFor="referralCode" className="block text-sm font-medium text-gray-300 mb-2">Referans Kodu <span className="text-gray-500 font-normal">(isteğe bağlı)</span></label>
            <input id="referralCode" type="text" value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors uppercase tracking-widest" placeholder="XXXXXXXX" maxLength={8} />
          </div>

          <div className="space-y-3 pt-2 border-t border-gray-700">
            <p className="text-xs text-gray-500">Kayıt için tüm onayları işaretleyin.</p>
            {[
              { id: 'reg-consent-age', checked: consentAge, set: setConsentAge, label: '18 yaşında veya daha büyük olduğumu beyan ederim.' },
              { id: 'reg-consent-virtual', checked: consentVirtual, set: setConsentVirtual, label: 'Bu platformun yalnızca eğlence amaçlı olduğunu, sanal coinlerin gerçek para değeri taşımadığını anlıyorum.' },
            ].map((item) => (
              <div key={item.id}>
                <label htmlFor={item.id} className="flex items-start gap-3 cursor-pointer text-sm text-gray-300">
                  <input id={item.id} type="checkbox" checked={item.checked} onChange={(e) => { item.set(e.target.checked); if (e.target.checked) setConsentSubmitAttempted(false); }} className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700" />
                  <span>{item.label}</span>
                </label>
                {consentSubmitAttempted && !item.checked && <p className="text-red-400 text-xs mt-1 ml-7">Bu onay zorunludur.</p>}
              </div>
            ))}
            <div>
              <label htmlFor="reg-consent-terms" className="flex items-start gap-3 cursor-pointer text-sm text-gray-300">
                <input id="reg-consent-terms" type="checkbox" checked={consentTerms} onChange={(e) => { setConsentTerms(e.target.checked); if (e.target.checked) setConsentSubmitAttempted(false); }} className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700" />
                <span>
                  <Link to="/terms" className="text-[#C9A84C] hover:underline" onClick={(ev) => ev.stopPropagation()}>Kullanım Şartları</Link>{' '}ve{' '}
                  <Link to="/privacy" className="text-[#C9A84C] hover:underline" onClick={(ev) => ev.stopPropagation()}>Gizlilik Politikası</Link>&apos;nı okudum.
                </span>
              </label>
              {consentSubmitAttempted && !consentTerms && <p className="text-red-400 text-xs mt-1 ml-7">Bu onay zorunludur.</p>}
            </div>
          </div>

          {error && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-200 text-sm">
              {error}
            </motion.div>
          )}

          <Button variant="primary" size="lg" loading={loading} disabled={loading || !allConsents} className="w-full">
            Kayıt Ol — 🎁 1,000 Coin
          </Button>
        </form>

        {onSwitchToLogin && (
          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Zaten hesabın var mı?{' '}
              <button onClick={onSwitchToLogin} className="text-[#C9A84C] hover:text-yellow-300 font-semibold transition-colors">Giriş yap</button>
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}