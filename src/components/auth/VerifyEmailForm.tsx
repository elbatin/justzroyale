import { useState } from 'react';
import { motion } from 'framer-motion';

interface VerifyEmailFormProps {
  userId?: string;
  email: string;
  onSuccess: () => void;
}

export default function VerifyEmailForm({ email, onSuccess }: VerifyEmailFormProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    // Demo: any 6-digit code works
    if (code.length === 6) {
      onSuccess();
    } else {
      setError('Geçersiz kod. Lütfen 6 haneli kodu girin.');
    }
    setLoading(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900 border border-gray-800 rounded-2xl p-6"
    >
      <div className="text-center mb-6">
        <div className="text-4xl mb-2">📧</div>
        <h2 className="text-xl font-bold text-white">E-posta Doğrulama</h2>
        <p className="text-sm text-gray-400 mt-1">
          <span className="text-[#C9A84C]">{email}</span> adresine kod gönderildi
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Doğrulama Kodu</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            maxLength={6}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white text-center text-2xl tracking-[0.4em] font-mono placeholder-gray-600 focus:outline-none focus:border-[#C9A84C]"
          />
          <p className="text-xs text-gray-600 mt-1">Demo: herhangi 6 haneli sayı girin</p>
        </div>

        {error && (
          <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="w-full py-3 bg-[#C9A84C] hover:bg-[#E5C76B] text-gray-900 font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Doğrulanıyor...' : 'Doğrula'}
        </button>
      </form>
    </motion.div>
  );
}