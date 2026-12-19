import React, { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * CoinAdjustmentForm Component
 *
 * Admin form to manually add or remove coins from a user.
 * Requires a note explaining the reason.
 *
 * Requirements: 12.8, 12.9
 */

interface CoinAdjustmentFormProps {
  targetUsername: string;
  currentCoins: number;
  onSubmit: (amount: number, note: string) => Promise<void>;
  onCancel: () => void;
}

export const CoinAdjustmentForm: React.FC<CoinAdjustmentFormProps> = ({
  targetUsername,
  currentCoins,
  onSubmit,
  onCancel,
}) => {
  const [type, setType] = useState<'add' | 'remove'>('add');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const parsedAmount = parseInt(amount, 10);
  const finalAmount = type === 'add' ? parsedAmount : -parsedAmount;
  const newBalance = currentCoins + (isNaN(finalAmount) ? 0 : finalAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!parsedAmount || parsedAmount <= 0) {
      setError('Geçerli bir miktar girin');
      return;
    }
    if (note.trim().length < 5) {
      setError('Not en az 5 karakter olmalıdır');
      return;
    }
    if (newBalance < 0) {
      setError('İşlem sonrası bakiye negatif olamaz');
      return;
    }

    setLoading(true);
    try {
      await onSubmit(finalAmount, note);
    } catch (err: any) {
      setError(err.message ?? 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
        <span className="text-2xl">👤</span>
        <div>
          <div className="text-white font-medium">{targetUsername}</div>
          <div className="text-sm text-gray-400">
            Mevcut bakiye: <span className="text-yellow-400">{currentCoins.toLocaleString('tr-TR')} coin</span>
          </div>
        </div>
      </div>

      {/* Type selector */}
      <div className="flex rounded-lg overflow-hidden border border-gray-600">
        <button
          type="button"
          onClick={() => setType('add')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            type === 'add'
              ? 'bg-green-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-white'
          }`}
        >
          + Coin Ekle
        </button>
        <button
          type="button"
          onClick={() => setType('remove')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            type === 'remove'
              ? 'bg-red-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-white'
          }`}
        >
          − Coin Çıkar
        </button>
      </div>

      {/* Amount */}
      <div>
        <label className="block text-sm text-gray-400 mb-1">Miktar</label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="1"
          placeholder="0"
          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[#C9A84C]"
        />
      </div>

      {/* Note */}
      <div>
        <label className="block text-sm text-gray-400 mb-1">
          Not <span className="text-gray-600">(min. 5 karakter)</span>
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="İşlem sebebini açıklayın..."
          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white resize-none focus:outline-none focus:border-[#C9A84C] text-sm"
        />
      </div>

      {/* Preview */}
      {parsedAmount > 0 && (
        <div className="flex items-center justify-between text-sm px-3 py-2 bg-gray-800/50 rounded-lg">
          <span className="text-gray-400">Yeni bakiye:</span>
          <span className={newBalance >= 0 ? 'text-yellow-400 font-semibold' : 'text-red-400 font-semibold'}>
            {newBalance.toLocaleString('tr-TR')} coin
          </span>
        </div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2"
        >
          {error}
        </motion.div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors text-sm"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={loading}
          className={`flex-1 py-2.5 font-semibold rounded-lg transition-colors text-sm ${
            type === 'add'
              ? 'bg-green-600 hover:bg-green-500 text-white'
              : 'bg-red-600 hover:bg-red-500 text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {loading ? 'İşleniyor...' : type === 'add' ? 'Ekle' : 'Çıkar'}
        </button>
      </div>
    </form>
  );
};
