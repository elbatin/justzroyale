import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CardHand from './CardHand';
import BettingPanel from './BettingPanel';
import ActionButtons from './ActionButtons';
import GameHistory from './GameHistory';
import type { Card } from '../../../types';

type GamePhase = 'betting' | 'playing' | 'result';
type HandResult = 'win' | 'loss' | 'push' | 'blackjack' | 'bust' | 'five_card_charlie';

interface HandState {
  playerCards: Card[];
  dealerCards: Card[];
  playerTotal: number;
  dealerTotal: number;
  canHit: boolean;
  canStand: boolean;
  canDoubleDown: boolean;
  canSplit: boolean;
  canInsurance: boolean;
  result?: HandResult;
  payout?: number;
}

interface HistoryEntry {
  id: string;
  result: HandResult;
  betAmount: number;
  payout: number;
  playerTotal: number;
  dealerTotal: number;
  createdAt: number;
}

interface BlackjackTableProps {
  userId: string;
  balance: number;
  isVip?: boolean;
  onStartHand: (betAmount: number) => Promise<HandState>;
  onHit: () => Promise<HandState>;
  onStand: () => Promise<HandState>;
  onDoubleDown: () => Promise<HandState>;
  onSplit: () => Promise<HandState>;
  onInsurance: () => Promise<HandState>;
  history?: HistoryEntry[];
}

const resultMessages: Record<HandResult, { text: string; color: string }> = {
  blackjack: { text: '🃏 BLACKJACK! 3:2 Ödeme', color: 'text-gold' },
  five_card_charlie: { text: '🎉 5 KART! 2:1 Ödeme', color: 'text-purple-400' },
  win: { text: '✅ KAZANDINIZ!', color: 'text-green-400' },
  push: { text: '🤝 BERABERE', color: 'text-yellow-400' },
  loss: { text: '❌ KAYBETTİNİZ', color: 'text-red-400' },
  bust: { text: '💥 BUST!', color: 'text-red-500' },
};

export default function BlackjackTable({
  balance,
  isVip = false,
  onStartHand,
  onHit,
  onStand,
  onDoubleDown,
  onSplit,
  onInsurance,
  history = [],
}: BlackjackTableProps) {
  const [phase, setPhase] = useState<GamePhase>('betting');
  const [hand, setHand] = useState<HandState | null>(null);
  const [betAmount, setBetAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Helper for adding deliberate delays
  // @ts-ignore
  const isTest = typeof process !== 'undefined' ? process.env.NODE_ENV === 'test' : false;
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, isTest ? 0 : ms));

  const handlePlaceBet = async (amount: number) => {
    setLoading(true);
    setBetAmount(amount);
    try {
      const result = await onStartHand(amount);
      setHand(result);
      
      if (result.result) {
        // Wait for initial cards to deal before showing instant blackjack/result
        await delay(1500);
        setPhase('result');
      } else {
        setPhase('playing');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: () => Promise<HandState>) => {
    setLoading(true);
    try {
      const result = await action();
      setHand(result);
      
      if (result.result) {
        // Calculate delay based on how many new cards dealer drew to simulate drawing
        const newDealerCards = Math.max(0, result.dealerCards.length - (hand?.dealerCards.length || 2));
        const waitTime = newDealerCards > 0 ? 1000 + (newDealerCards * 600) : 1200;
        
        await delay(waitTime);
        setPhase('result');
      }
    } finally {
      if (phase !== 'result') {
        setLoading(false);
      }
    }
  };

  const handleNewHand = () => {
    setHand(null);
    setPhase('betting');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 w-full max-w-5xl mx-auto">
      {/* Main table */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Felt area */}
        <div className="bg-green-900 border-4 border-green-700 rounded-2xl p-6 min-h-[320px] flex flex-col justify-between shadow-2xl">
          {/* Dealer area */}
          <div className="flex flex-col items-center">
            {hand ? (
              <CardHand
                cards={hand.dealerCards}
                label="KURPIYER"
                total={hand.dealerTotal}
                isDealer
                hideSecondCard={phase === 'playing'}
              />
            ) : (
              <div className="text-green-700 font-heading text-sm">KURPIYER</div>
            )}
          </div>

          {/* Center message */}
          <AnimatePresence>
            {phase === 'result' && hand?.result && (
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="text-center"
              >
                <p className={`font-heading text-2xl font-bold ${resultMessages[hand.result].color}`}>
                  {resultMessages[hand.result].text}
                </p>
                {hand.payout !== undefined && hand.payout > 0 && (
                  <p className="text-gold font-mono text-lg mt-1">
                    +{hand.payout.toLocaleString()} 🪙
                  </p>
                )}
              </motion.div>
            )}
            {phase === 'betting' && !loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-green-600 font-heading text-sm"
              >
                Bahsinizi seçin ve DEAL'e basın
              </motion.div>
            )}
          </AnimatePresence>

          {/* Player area */}
          <div className="flex flex-col items-center">
            {hand ? (
              <CardHand
                cards={hand.playerCards}
                label="OYUNCU"
                total={hand.playerTotal}
              />
            ) : (
              <div className="text-green-700 font-heading text-sm">OYUNCU</div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        {phase === 'playing' && hand && (
          <ActionButtons
            canHit={hand.canHit}
            canStand={hand.canStand}
            canDoubleDown={hand.canDoubleDown}
            canSplit={hand.canSplit}
            canInsurance={hand.canInsurance}
            onHit={() => handleAction(onHit)}
            onStand={() => handleAction(onStand)}
            onDoubleDown={() => handleAction(onDoubleDown)}
            onSplit={() => handleAction(onSplit)}
            onInsurance={() => handleAction(onInsurance)}
            loading={loading}
          />
        )}

        {/* New hand button */}
        {phase === 'result' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center"
          >
            <button
              onClick={handleNewHand}
              className="bg-gold text-gray-900 font-heading font-bold px-8 py-3 rounded-xl hover:bg-gold-light transition-colors"
            >
              YENİ EL
            </button>
          </motion.div>
        )}

        {/* Betting panel */}
        {phase === 'betting' && (
          <BettingPanel
            balance={balance}
            isVip={isVip}
            onPlaceBet={handlePlaceBet}
            disabled={loading}
          />
        )}

        {/* Current bet indicator */}
        {phase !== 'betting' && betAmount > 0 && (
          <div className="text-center text-sm text-gray-400 font-mono">
            Bahis: <span className="text-gold font-bold">{betAmount.toLocaleString()} 🪙</span>
          </div>
        )}
      </div>

      {/* Sidebar: history */}
      <div className="lg:w-64">
        <GameHistory history={history} />
      </div>
    </div>
  );
}
