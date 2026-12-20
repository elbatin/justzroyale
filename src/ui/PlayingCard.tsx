/**
 * İskambil kartı: açık yüz veya kapalı arka yüz.
 * Kart tipi core/blackjack'ten gelir; burada yalnızca gösterim var.
 */

import type { Card } from '../core/games/blackjack'

const SUIT_SYMBOLS: Record<Card['suit'], string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
}

const SUIT_LABELS: Record<Card['suit'], string> = {
  spades: 'spades',
  hearts: 'hearts',
  diamonds: 'diamonds',
  clubs: 'clubs',
}

interface PlayingCardProps {
  card?: Card
  hidden?: boolean
}

export function PlayingCard({ card, hidden = false }: PlayingCardProps) {
  if (hidden || !card) {
    return (
      <div
        className="playing-card playing-card--back"
        role="img"
        aria-label="Face-down card"
      />
    )
  }

  const red = card.suit === 'hearts' || card.suit === 'diamonds'
  const suit = SUIT_SYMBOLS[card.suit]
  const label = `${card.rank} of ${SUIT_LABELS[card.suit]}`

  return (
    <div
      className={red ? 'playing-card playing-card--red' : 'playing-card'}
      role="img"
      aria-label={label}
    >
      <span className="corner">
        {card.rank}
        <span className="suit">{suit}</span>
      </span>
      <span className="pip" aria-hidden="true">
        {suit}
      </span>
      <span className="corner corner--bottom" aria-hidden="true">
        {card.rank}
        <span className="suit">{suit}</span>
      </span>
    </div>
  )
}
