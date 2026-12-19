import React from 'react';
import { motion } from 'framer-motion';

/**
 * QuickGameAccess Component
 *
 * Game selection cards on the dashboard.
 */

interface GameCard {
  id: string;
  name: string;
  icon: string;
  description: string;
  minBet: number;
  color: string;
  onClick: () => void;
}

interface QuickGameAccessProps {
  userCoins: number;
  onGameSelect: (gameId: string) => void;
}

export const QuickGameAccess: React.FC<QuickGameAccessProps> = ({
  userCoins,
  onGameSelect,
}) => {
  const games: GameCard[] = [
    {
      id: 'blackjack',
      name: 'Blackjack',
      icon: '🃏',
      description: 'Klasik kart oyunu',
      minBet: 50,
      color: 'from-green-900/40 to-green-800/20 border-green-700/40',
      onClick: () => onGameSelect('blackjack'),
    },
    {
      id: 'penalty',
      name: 'Penaltı',
      icon: '⚽',
      description: 'Penaltı atış yarışması',
      minBet: 25,
      color: 'from-blue-900/40 to-blue-800/20 border-blue-700/40',
      onClick: () => onGameSelect('penalty'),
    },
    {
      id: 'aviator',
      name: 'Aviator',
      icon: '✈️',
      description: 'Crash multiplayer',
      minBet: 10,
      color: 'from-slate-900/60 to-red-900/30 border-[#C9A84C]/40',
      onClick: () => onGameSelect('aviator'),
    },
  ];

  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
        Hızlı Oyun
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {games.map((game, i) => {
          const canAfford = userCoins >= game.minBet;
          return (
            <motion.button
              key={game.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              whileHover={canAfford ? { scale: 1.03 } : {}}
              whileTap={canAfford ? { scale: 0.97 } : {}}
              onClick={canAfford ? game.onClick : undefined}
              disabled={!canAfford}
              className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border bg-gradient-to-b ${game.color} transition-all ${
                canAfford
                  ? 'cursor-pointer hover:brightness-110'
                  : 'opacity-50 cursor-not-allowed'
              }`}
            >
              <span className="text-3xl">{game.icon}</span>
              <span className="text-white font-semibold text-sm">{game.name}</span>
              <span className="text-xs text-gray-400">{game.description}</span>
              <span className="text-xs text-gray-500">
                Min: {game.minBet.toLocaleString('tr-TR')} 🪙
              </span>
              {!canAfford && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/30">
                  <span className="text-xs text-red-400 font-medium">Yetersiz</span>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
