import { useState } from 'react';
import { motion } from 'framer-motion';

interface PasswordResetFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function PasswordResetForm({ onSuccess, onCancel }: PasswordResetFormProps) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setSent(true);
    setLoading(false);
    onSuccess?.();
  };

  if (sent) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <div className="text-5xl mb-4">📬</div>
        <h3 className="text-xl font-bold text-white mb-2">E-posta Gönderildi</h3>
        <p className="text-gray-400 text-sm">
          <span className="text-[#C9A84C]">{email}</span> adresine şifre sıfırlama bağlantısı gönderildi.
        </p>
        <p className="text-xs text-gray-600 mt-2">(Demo mod: gerçek e-posta gönderilmez)</p>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm text-gray-400 mb-1">E-posta Adresi</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="ornek@email.com"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#C9A84C]"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-[#C9A84C] hover:bg-[#E5C76B] text-gray-900 font-bold rounded-xl transition-colors disabled:opacity-50"
      >
        {loading ? 'Gönderiliyor...' : 'Şifre Sıfırlama Linki Gönder'}
      </button>
    </form>
  );
}