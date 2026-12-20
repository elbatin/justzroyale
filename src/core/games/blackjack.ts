/**
 * Blackjack motoru (tek oyuncu, split yok).
 *
 * Masa kuralları:
 *   - 6 desteli shoe (312 kart), karıştırma provably-fair RNG ile (Fisher-Yates).
 *   - Shoe bitince yeniden karıştırılır (cut card davranışı: 0 kart kalınca).
 *   - Dealer 17'de durur (S17: soft 17 dahil tüm 17'lerde durur).
 *   - Blackjack 3:2 öder (bahis 2 ise toplam dönüş 5).
 *   - Oyuncu aksiyonları: hit, stand, double (yalnızca ilk iki kartta),
 *     split yoktur.
 *   - Push (beraberlik) bahsi geri öder; kayıp 0 döner.
 *
 * Ev avantajı kural ve ödeme tablosundan gelir; kartlar veya sonuç EĞİLMEZ.
 */

import type { RandomSource } from '../fair/rng'

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs'

export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K'

export interface Card {
  rank: Rank
  suit: Suit
}

export const DECKS_PER_SHOE = 6
export const CARDS_PER_DECK = 52

const RANKS: readonly Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
]

const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs']

/** Tek desteden 52 kart; her rank 4 kez, her suit 13 kez. */
export function buildDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit })
    }
  }
  return deck
}

/** 6 deste = 312 kart (A..9 her biri 24, 10-değerleri 96). */
export function buildShoe(decks = DECKS_PER_SHOE): Card[] {
  const shoe: Card[] = []
  for (let deckIndex = 0; deckIndex < decks; deckIndex += 1) {
    shoe.push(...buildDeck())
  }
  return shoe
}

export class Shoe implements CardSource {
  private readonly rng: RandomSource
  private readonly decks: number
  private cards: Card[] = []

  constructor(rng: RandomSource, decks = DECKS_PER_SHOE) {
    this.rng = rng
    this.decks = decks
  }

  get remaining(): number {
    return this.cards.length
  }

  /** Shoe boşsa yeniden karıştırır ve üstten bir kart verir. */
  async draw(): Promise<Card> {
    if (this.cards.length === 0) {
      await this.reshuffle()
    }
    return this.cards.pop() as Card
  }

  async reshuffle(): Promise<void> {
    this.cards = await this.rng.shuffle(buildShoe(this.decks))
  }
}

/** Kart kaynağı; Shoe ve testlerdeki scripted kaynak bunu uygular. */
export interface CardSource {
  draw(): Promise<Card>
}

function rankPoints(rank: Rank): number {
  if (rank === 'A') {
    return 1 // as başta 1 sayılır; yumuşak toplam aşağıda hesaplanır
  }
  if (rank === 'K' || rank === 'Q' || rank === 'J' || rank === '10') {
    return 10
  }
  return Number(rank)
}

/**
 * Elin en iyi değeri (21'i aşmıyorsa as 11 sayılır, yoksa 1).
 * Örn: A,A,9 -> 21 (11+9+1), A,6,K -> 17.
 */
export function handValue(cards: readonly Card[]): number {
  let hardTotal = 0
  let aces = 0
  for (const card of cards) {
    if (card.rank === 'A') {
      aces += 1
      hardTotal += 1
    } else {
      hardTotal += rankPoints(card.rank)
    }
  }
  if (aces > 0 && hardTotal + 10 <= 21) {
    return hardTotal + 10
  }
  return hardTotal
}

/** As hâlâ 11 olarak sayılıyorsa el "soft"tur. */
export function isSoftHand(cards: readonly Card[]): boolean {
  let hardTotal = 0
  let aces = 0
  for (const card of cards) {
    if (card.rank === 'A') {
      aces += 1
      hardTotal += 1
    } else {
      hardTotal += rankPoints(card.rank)
    }
  }
  return aces > 0 && hardTotal + 10 <= 21
}

/** İlk iki kart 21 ise blackjack (soft 21 dahil, örn A,K). */
export function isBlackjack(cards: readonly Card[]): boolean {
  return cards.length === 2 && handValue(cards) === 21
}

function upcardValue(card: Card): number {
  return card.rank === 'A' ? 11 : rankPoints(card.rank)
}

// --- Oyuncu stratejisi ---

export type PlayerAction = 'hit' | 'stand' | 'double'

export interface PlayerState {
  playerCards: readonly Card[]
  dealerUpcard: Card
  canDouble: boolean
}

/**
 * Temel strateji (6 deste, S17, double her iki kartta serbest, split yok).
 * Yalnızca simülasyon RTP'sini gerçekçi ölçmek için referanstır; oyun
 * istemci tarafında oyuncunun kendi kararını kullanır.
 */
export function basicStrategy(state: PlayerState): PlayerAction {
  const { playerCards, dealerUpcard, canDouble } = state
  const total = handValue(playerCards)
  const soft = isSoftHand(playerCards)
  const dealer = upcardValue(dealerUpcard)

  if (soft) {
    if (total >= 19) return 'stand'
    if (total === 18) return dealer >= 9 ? 'hit' : 'stand'
    if (total === 17) {
      return canDouble && dealer >= 3 && dealer <= 6 ? 'double' : 'hit'
    }
    if (total === 15 || total === 16) {
      return canDouble && dealer >= 4 && dealer <= 6 ? 'double' : 'hit'
    }
    if (total === 13 || total === 14) {
      return canDouble && dealer >= 5 && dealer <= 6 ? 'double' : 'hit'
    }
    return 'hit'
  }

  if (total >= 17) return 'stand'
  if (total >= 13) return dealer >= 2 && dealer <= 6 ? 'stand' : 'hit'
  if (total === 12) return dealer >= 4 && dealer <= 6 ? 'stand' : 'hit'
  if (total === 11) {
    if (canDouble && dealer >= 2 && dealer <= 10) return 'double'
    return 'hit'
  }
  if (total === 10) {
    return canDouble && dealer >= 2 && dealer <= 9 ? 'double' : 'hit'
  }
  if (total === 9) {
    return canDouble && dealer >= 3 && dealer <= 6 ? 'double' : 'hit'
  }
  return 'hit'
}

// --- Tur ---

export type RoundOutcome = 'blackjack' | 'win' | 'lose' | 'push' | 'bust'

export interface BlackjackRound {
  /** Tur sonunda gerçekten riske giren toplam bahis (double ile iki katı). */
  bet: number
  playerCards: Card[]
  dealerCards: Card[]
  actions: PlayerAction[]
  outcome: RoundOutcome
  /** Oyuncuya geri dönen toplam (bahis dahil), tam sayı. */
  payout: number
}

/**
 * Toplam dönüş (bahis dahil), tam sayı coin:
 *   - blackjack kazancı: bet + floor(bet * 3 / 2)
 *   - normal kazanç:    2 * bet
 *   - push:             bet
 *   - kayıp / bust:     0
 */
export function settlementPayout(
  outcome: RoundOutcome,
  bet: number,
): number {
  switch (outcome) {
    case 'blackjack':
      return bet + Math.floor((bet * 3) / 2)
    case 'win':
      return bet * 2
    case 'push':
      return bet
    case 'lose':
    case 'bust':
      return 0
  }
}

/**
 * Dealer elini oynatır: 17'de durur (soft 17 dahil her 17'de durur).
 * Kartları yerinde büyütür ve elle geri döner.
 */
export async function playDealer(
  source: CardSource,
  dealerCards: Card[],
): Promise<Card[]> {
  while (handValue(dealerCards) < 17) {
    dealerCards.push(await source.draw())
  }
  return dealerCards
}

export async function playRound(
  shoe: CardSource,
  bet: number,
  decide: (state: PlayerState) => PlayerAction = basicStrategy,
): Promise<BlackjackRound> {
  if (!Number.isSafeInteger(bet) || bet <= 0) {
    throw new RangeError('bahis pozitif tam sayı olmalı')
  }

  const playerCards: Card[] = [await shoe.draw(), await shoe.draw()]
  const dealerCards: Card[] = [await shoe.draw(), await shoe.draw()]
  const actions: PlayerAction[] = []

  let totalBet = bet
  let outcome: RoundOutcome

  const playerNatural = isBlackjack(playerCards)
  const dealerNatural = isBlackjack(dealerCards)

  if (playerNatural || dealerNatural) {
    if (playerNatural && dealerNatural) outcome = 'push'
    else if (playerNatural) outcome = 'blackjack'
    else outcome = 'lose'
    return {
      bet: totalBet,
      playerCards,
      dealerCards,
      actions,
      outcome,
      payout: settlementPayout(outcome, totalBet),
    }
  }

  let stood = false
  while (!stood) {
    const action = decide({
      playerCards,
      dealerUpcard: dealerCards[0],
      canDouble: playerCards.length === 2,
    })
    actions.push(action)

    if (action === 'hit') {
      playerCards.push(await shoe.draw())
      if (handValue(playerCards) > 21) {
        outcome = 'bust'
        return {
          bet: totalBet,
          playerCards,
          dealerCards,
          actions,
          outcome,
          payout: settlementPayout(outcome, totalBet),
        }
      }
      continue
    }

    if (action === 'double') {
      if (playerCards.length !== 2) {
        throw new Error('double yalnızca ilk iki kartta yapılabilir')
      }
      totalBet *= 2
      playerCards.push(await shoe.draw())
      stood = true
      if (handValue(playerCards) > 21) {
        outcome = 'bust'
        return {
          bet: totalBet,
          playerCards,
          dealerCards,
          actions,
          outcome,
          payout: settlementPayout(outcome, totalBet),
        }
      }
      continue
    }

    stood = true
  }

  // Dealer 17'de durur (soft 17 dahil).
  await playDealer(shoe, dealerCards)

  const playerTotal = handValue(playerCards)
  const dealerTotal = handValue(dealerCards)

  if (dealerTotal > 21 || playerTotal > dealerTotal) outcome = 'win'
  else if (playerTotal === dealerTotal) outcome = 'push'
  else outcome = 'lose'

  return {
    bet: totalBet,
    playerCards,
    dealerCards,
    actions,
    outcome,
    payout: settlementPayout(outcome, totalBet),
  }
}
