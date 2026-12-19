import { useState } from 'react';
import { motion } from 'framer-motion';
import Button from '../../ui/Button';

const PRESET_BETS = [50, 100, 250, 500, 1000];
const VIP_PRESET_BETS = [500, 1000, 2500, 5000, 10000];

interface BettingPanelProps {
  balance: number;
  isVip?: boolean;
  onPlaceBet: (amount: number) => void;
  disabled?: boolean;
}

export default function BettingPanel({ balance, isVip = false, onPlaceBet, disabled = false }: BettingPanelProps) {
  const minBet = 50;
  const maxBet = isVip ? 10000 : 5000;
  const presets = isVip ? VIP_PRESET_BETS : PRESET_BETS;

  const [bet, setBet] = useState(minBet);

  const handlePreset = (amount: number) => {
    const clamped = Math.min(amount, balance, maxBet);
    setBet(clamped);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value) || minBet;
    setBet(Math.min(Math.max(val, minBet), maxBet, balance));
  };

  const canBet = bet >= minBet && bet <= balance && !disabled;

  return (
    <div className="bg-gray-800 rounded-xl p-4 flex flex-col gap-3">
      <h3 className="text-gold font-heading text-sm font-bold text-center">BAHİS</h3>

      {/* Preset chips */}
      <div className="flex gap-2 flex-wrap justify-center">
        {presets.map((amount) => (
          <motion.button
            key={amount}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handlePreset(amount)}
            disabled={disabled || amount > balance}
            className={`w-12 h-12 rounded-full border-2 text-xs font-bold font-mono transition-colors
              ${bet === amount
                ? 'bg-gold border-gold text-gray-900'
                : 'bg-gray-700 border-gray-600 text-white hover:border-gold'
              }
              ${amount > balance ? 'opacity-40 cursor-not-allowed' : ''}
            `}
          >
            {amount >= 1000 ? `${amount / 1000}K` : amount}
          </motion.button>
        ))}
      </div>

      {/* Manual input */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setBet(Math.max(minBet, bet - 50))}
          disabled={disabled || bet <= minBet}
          className="w-8 h-8 rounded-full bg-gray-700 text-white font-bold hover:bg-gray-600 disabled:opacity-40"
        >
          −
        </button>
        <input
          type="number"
          value={bet}
          onChange={handleChange}
          min={minBet}
          max={maxBet}
          disabled={disabled}
          className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-1.5 text-center text-white font-mono text-sm focus:outline-none focus:border-gold"
        />
        <button
          onClick={() => setBet(Math.min(maxBet, balance, bet + 50))}
          disabled={disabled || bet >= maxBet || bet >= balance}
          className="w-8 h-8 rounded-full bg-gray-700 text-white font-bold hover:bg-gray-600 disabled:opacity-40"
        >
          +
        </button>
      </div>

      <div className="flex justify-between text-xs text-gray-400 font-mono">
        <span>Min: {minBet}</span>
        <span>Bakiye: {balance.toLocaleString()}</span>
        <span>Max: {maxBet.toLocaleString()}</span>
      </div>

      <Button
        variant="primary"
        size="lg"
        disabled={!canBet}
        onClick={() => onPlaceBet(bet)}
        className="w-full font-heading"
      >
        DEAL ({bet.toLocaleString()} 🪙)
      </Button>
    </div>
  );
}
