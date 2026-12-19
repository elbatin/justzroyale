import { motion } from 'framer-motion';

type HandResult = 'win' | 'loss' | 'push' | 'blackjack' | 'bust' | 'five_card_charlie';

interface HistoryEntry {
  id: string;
  result: HandResult;
  betAmount: number;
  payout: number;
  playerTotal: number;
  dealerTotal: number;
  createdAt: number;
}

interface GameHistoryProps {
  history: HistoryEntry[];
}

const resultConfig: Record<HandResult, { label: string; color: string }> = {
  win: { label: 'KAZANDI', color: 'text-green-400' },
  blackjack: { label: 'BLACKJACK', color: 'text-gold' },
  five_card_charlie: { label: '5 KART', color: 'text-purple-400' },
  push: { label: 'BERABERE', color: 'text-yellow-400' },
  loss: { label: 'KAYBETTİ', color: 'text-red-400' },
  bust: { label: 'BUST', color: 'text-red-500' },
};

function netResult(entry: HistoryEntry): number {
  if (entry.result === 'loss' || entry.result === 'bust') return -entry.betAmount;
  if (entry.result === 'push') return 0;
  return entry.payout - entry.betAmount;
}

export default function GameHistory({ history }: GameHistoryProps) {
  const recent = history.slice(0, 10);

  if (recent.length === 0) {
    return (
      <div className="bg-gray-800 rounded-xl p-4">
        <h3 className="text-gold font-heading text-sm font-bold mb-3">SON ELLER</h3>
        <p className="text-gray-500 text-sm text-center py-4">Henüz el oynanmadı</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <h3 className="text-gold font-heading text-sm font-bold mb-3">SON ELLER</h3>
      <div className="flex flex-col gap-1.5">
        {recent.map((entry, i) => {
          const cfg = resultConfig[entry.result] ?? { label: entry.result.toUpperCase(), color: 'text-gray-400' };
          const net = netResult(entry);
          return (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between bg-gray-900 rounded-lg px-3 py-2 text-xs"
            >
              <span className={`font-bold font-heading w-24 ${cfg.color}`}>{cfg.label}</span>
              <span className="text-gray-400 font-mono">
                {entry.playerTotal} vs {entry.dealerTotal}
              </span>
              <span className={`font-mono font-bold ${net > 0 ? 'text-green-400' : net < 0 ? 'text-red-400' : 'text-yellow-400'}`}>
                {net > 0 ? '+' : ''}{net.toLocaleString()} 🪙
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
