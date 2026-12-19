import { useState } from 'react';
import { motion } from 'framer-motion';
import Button from '../ui/Button';
import { validateEmail } from '../../lib/validators';

interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
  onSwitchToReset?: () => void;
  signIn?: (provider: string, params: { email: string; password: string; flow: string }) => Promise<void>;
}

export default function LoginForm({
  onSuccess,
  onSwitchToRegister,
  onSwitchToReset,
  signIn,
}: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      setError(emailValidation.error || 'Geçersiz email');
      return;
    }

    if (!password) {
      setError('Şifre gerekli');
      return;
    }

    setLoading(true);

    try {
      if (signIn) {
        await signIn('password', { email, password, flow: 'signIn' });
      }
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="bg-gray-800 rounded-lg p-8 shadow-xl">
        <h2 className="text-3xl font-heading text-gold mb-6 text-center">
          Giriş Yap
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Input */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors"
              placeholder="ornek@email.com"
              required
            />
          </div>

          {/* Password Input */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-gold transition-colors"
              placeholder="••••••••"
              required
            />
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-gold bg-gray-700 border-gray-600 rounded focus:ring-gold focus:ring-2"
              />
              <span className="ml-2 text-sm text-gray-300">Beni hatırla</span>
            </label>

            {onSwitchToReset && (
              <button
                type="button"
                onClick={onSwitchToReset}
                className="text-sm text-gold hover:text-gold-light transition-colors"
              >
                Şifremi unuttum
              </button>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-200 text-sm"
            >
              {error}
            </motion.div>
          )}

          {/* Submit Button */}
          <Button
            variant="primary"
            size="lg"
            loading={loading}
            disabled={loading}
            className="w-full"
          >
            Giriş Yap
          </Button>
        </form>

        {/* Switch to Register */}
        {onSwitchToRegister && (
          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Hesabın yok mu?{' '}
              <button
                onClick={onSwitchToRegister}
                className="text-gold hover:text-gold-light font-semibold transition-colors"
              >
                Kayıt ol
              </button>
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
