import { motion } from 'framer-motion';
import type { Card } from '../../../types';

interface CardProps {
  card: Card;
  index: number;
  faceDown?: boolean;
}

const suitSymbols = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const redSuits = new Set(['hearts', 'diamonds']);

// Face card center art
const faceArt: Record<string, string> = {
  J: '🗡',
  Q: '👑',
  K: '⚔',
  A: '★',
};

function PlayingCard({ card, index, faceDown = false }: CardProps) {
  const isRed = redSuits.has(card.suit);
  const suit = suitSymbols[card.suit];
  const isFace = ['J', 'Q', 'K'].includes(card.value);
  const isAce = card.value === 'A';

  if (faceDown) {
    return (
      <motion.div
        initial={{ x: -50, opacity: 0, rotateY: -90 }}
        animate={{ x: 0, opacity: 1, rotateY: 0 }}
        transition={{ duration: 0.35, delay: index * 0.12 }}
        className="relative w-[68px] h-[96px] rounded-xl flex-shrink-0"
        style={{ perspective: '600px' }}
      >
        {/* Card back */}
        <div className="w-full h-full rounded-xl overflow-hidden shadow-xl relative"
          style={{
            background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2840 50%, #1e3a5f 100%)',
            border: '2px solid #2563eb',
            boxShadow: '0 4px 16px rgba(0,0,0,0.6), 0 0 0 1px rgba(37,99,235,0.3)',
          }}
        >
          {/* Inner border */}
          <div className="absolute inset-1.5 rounded-lg border border-blue-600/40" />
          {/* Diamond pattern */}
          <div className="absolute inset-2.5 rounded-md overflow-hidden opacity-30">
            <div className="w-full h-full" style={{
              backgroundImage: `repeating-linear-gradient(45deg, #3b82f6 0px, #3b82f6 1px, transparent 1px, transparent 8px),
                               repeating-linear-gradient(-45deg, #3b82f6 0px, #3b82f6 1px, transparent 1px, transparent 8px)`,
            }} />
          </div>
          {/* Center logo */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full border-2 border-blue-500/50 flex items-center justify-center">
              <span className="text-blue-400 text-lg font-bold">♠</span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ x: -50, opacity: 0, rotate: -8 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      transition={{ duration: 0.3, delay: index * 0.12, type: 'spring', stiffness: 280, damping: 22 }}
      className="relative w-[68px] h-[96px] rounded-xl flex-shrink-0"
      whileHover={{ y: -4, transition: { duration: 0.15 } }}
    >
      <div
        className="w-full h-full rounded-xl overflow-hidden relative"
        style={{
          background: isRed
            ? 'linear-gradient(145deg, #ffffff 0%, #fff5f5 100%)'
            : 'linear-gradient(145deg, #ffffff 0%, #f8f9ff 100%)',
          border: '1.5px solid rgba(0,0,0,0.12)',
          boxShadow: '0 6px 20px rgba(0,0,0,0.35), 0 2px 4px rgba(0,0,0,0.2)',
        }}
      >
        {/* Top-left corner */}
        <div className="absolute top-1 left-1.5 flex flex-col items-center leading-none">
          <span
            className="text-[15px] font-black leading-none"
            style={{
              color: isRed ? '#dc2626' : '#111827',
              fontFamily: 'Georgia, "Times New Roman", serif',
              textShadow: isRed ? '0 1px 2px rgba(220,38,38,0.2)' : 'none',
            }}
          >
            {card.value}
          </span>
          <span
            className="text-[11px] leading-none mt-[-1px]"
            style={{ color: isRed ? '#dc2626' : '#111827' }}
          >
            {suit}
          </span>
        </div>

        {/* Bottom-right corner (rotated) */}
        <div className="absolute bottom-1 right-1.5 flex flex-col items-center leading-none rotate-180">
          <span
            className="text-[15px] font-black leading-none"
            style={{
              color: isRed ? '#dc2626' : '#111827',
              fontFamily: 'Georgia, "Times New Roman", serif',
            }}
          >
            {card.value}
          </span>
          <span
            className="text-[11px] leading-none mt-[-1px]"
            style={{ color: isRed ? '#dc2626' : '#111827' }}
          >
            {suit}
          </span>
        </div>

        {/* Center */}
        <div className="absolute inset-0 flex items-center justify-center">
          {isFace ? (
            // Face card: ornate center
            <div className="flex flex-col items-center justify-center gap-0.5">
              <span
                className="text-3xl leading-none"
                style={{ filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.25))' }}
              >
                {faceArt[card.value]}
              </span>
              <span
                className="text-[10px] font-bold uppercase tracking-widest"
                style={{
                  color: isRed ? '#dc2626' : '#374151',
                  fontFamily: 'Georgia, serif',
                }}
              >
                {suit}{card.value}{suit}
              </span>
            </div>
          ) : isAce ? (
            // Ace: large suit with glow
            <div className="flex items-center justify-center">
              <span
                className="text-[42px] leading-none"
                style={{
                  color: isRed ? '#dc2626' : '#111827',
                  filter: isRed
                    ? 'drop-shadow(0 0 6px rgba(220,38,38,0.4))'
                    : 'drop-shadow(0 0 4px rgba(0,0,0,0.3))',
                }}
              >
                {suit}
              </span>
            </div>
          ) : (
            // Number cards: suit symbol
            <span
              className="text-[34px] leading-none"
              style={{
                color: isRed ? '#dc2626' : '#111827',
                opacity: 0.85,
              }}
            >
              {suit}
            </span>
          )}
        </div>

        {/* Subtle inner shadow */}
        <div
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8), inset 0 -1px 0 rgba(0,0,0,0.06)',
          }}
        />
      </div>
    </motion.div>
  );
}

interface CardHandProps {
  cards: Card[];
  label?: string;
  total?: number;
  isDealer?: boolean;
  hideSecondCard?: boolean;
}

export default function CardHand({ cards, label, total, isDealer = false, hideSecondCard = false }: CardHandProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      {label && (
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</span>
      )}
      <div className="flex gap-[-8px]" style={{ gap: '-8px' }}>
        {cards.map((card, i) => (
          <PlayingCard
            key={i}
            card={card}
            index={i}
            faceDown={isDealer && hideSecondCard && i === 1}
          />
        ))}
      </div>
      {total !== undefined && (
        <div
          className="px-3 py-1 rounded-lg text-sm font-bold"
          style={{
            background: total > 21
              ? 'rgba(220,38,38,0.15)'
              : total === 21
              ? 'rgba(201,168,76,0.15)'
              : 'rgba(255,255,255,0.08)',
            color: total > 21 ? '#ef4444' : total === 21 ? '#C9A84C' : '#e2e8f0',
            border: `1px solid ${total > 21 ? 'rgba(220,38,38,0.3)' : total === 21 ? 'rgba(201,168,76,0.3)' : 'rgba(255,255,255,0.1)'}`,
          }}
        >
          {hideSecondCard && isDealer ? '?' : total}
        </div>
      )}
    </div>
  );
}
