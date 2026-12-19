import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import GoogleAuthButton from './GoogleAuthButton';
import VerifyEmailForm from './VerifyEmailForm';
import PasswordResetForm from './PasswordResetForm';

type AuthView = 'login' | 'register' | 'verify' | 'reset';

interface AuthPageProps {
  onAuthSuccess?: () => void;
}

/**
 * AuthPage - Complete authentication flow component
 * 
 * This component manages the authentication flow including:
 * - Login
 * - Registration
 * - Email verification
 * - Password reset
 * - Google OAuth
 * 
 * Usage:
 * ```tsx
 * <AuthPage onAuthSuccess={() => navigate('/dashboard')} />
 * ```
 */
export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [pendingUserId, setPendingUserId] = useState<string | undefined>(undefined);

  const handleRegisterSuccess = (userId: string, userEmail: string) => {
    setPendingUserId(userId);
    setEmail(userEmail);
    setView('verify');
  };

  const handleVerifySuccess = () => {
    onAuthSuccess?.();
  };

  const handleResetSuccess = () => {
    setView('login');
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">
          {view === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <LoginForm
                onSuccess={onAuthSuccess}
                onSwitchToRegister={() => setView('register')}
                onSwitchToReset={() => setView('reset')}
              />

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-gray-900 text-gray-400">veya</span>
                </div>
              </div>

              {/* Google Auth */}
              <GoogleAuthButton onSuccess={onAuthSuccess} mode="signin" />
            </motion.div>
          )}

          {view === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <RegisterForm
                onSuccess={handleRegisterSuccess}
                onSwitchToLogin={() => setView('login')}
              />

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-gray-900 text-gray-400">veya</span>
                </div>
              </div>

              {/* Google Auth */}
              <GoogleAuthButton onSuccess={onAuthSuccess} mode="signup" />
            </motion.div>
          )}

          {view === 'verify' && (
            <motion.div
              key="verify"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <VerifyEmailForm
                email={email}
                userId={pendingUserId}
                onSuccess={handleVerifySuccess}
              />
            </motion.div>
          )}

          {view === 'reset' && (
            <motion.div
              key="reset"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <PasswordResetForm
                onSuccess={handleResetSuccess}
                onCancel={() => setView('login')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
