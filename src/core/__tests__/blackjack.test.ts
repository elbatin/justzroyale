// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { ProvablyFairRng } from '../fair/rng'
import {
  DECKS_PER_SHOE,
  Shoe,
  basicStrategy,
  buildShoe,
  handValue,
  isBlackjack,
  isSoftHand,
  playDealer,
  playRound,
  settlementPayout,
  type Card,
  type CardSource,
} from '../games/blackjack'

const SERVER_SEED = 'blackjack-test-server-seed'
const CLIENT_SEED = 'blackjack-client'

function card(rank: Card['rank'], suit: Card['suit'] = 'spades'): Card {
  return { rank, suit }
}

/** Verilen kart sırasını birebir dağıtan test kaynağı. */
function scriptedSource(cards: Card[]): CardSource {
  const queue = [...cards]
  return {
    async draw(): Promise<Card> {
      const next = queue.shift()
      if (!next) throw new Error('scripted kaynak tükendi')
      return next
    },
  }
}

describe('blackjack el değeri', () => {
  it('as 11 veya 1 olarak en iyi toplamı verir', () => {
    expect(handValue([card('A'), card('K')])).toBe(21)
    expect(handValue([card('A', 'hearts'), card('A', 'diamonds'), card('9')])).toBe(21)
    expect(handValue([card('A'), card('A'), card('A')])).toBe(13)
    expect(handValue([card('A'), card('6'), card('K')])).toBe(17)
    expect(handValue([card('K'), card('Q'), card('J')])).toBe(30)
    expect(handValue([])).toBe(0)
  })

  it('soft el yalnız as hâlâ 11 sayılırken true', () => {
    expect(isSoftHand([card('A'), card('6')])).toBe(true)
    expect(isSoftHand([card('A'), card('6'), card('K')])).toBe(false)
    expect(isSoftHand([card('10'), card('6')])).toBe(false)
  })

  it('blackjack yalnız ilk iki kart 21 ise', () => {
    expect(isBlackjack([card('A'), card('K')])).toBe(true)
    expect(isBlackjack([card('A'), card('A'), card('9')])).toBe(false)
    expect(isBlackjack([card('10'), card('10')])).toBe(false)
  })
})

describe('blackjack shoe', () => {
  it(`6 deste = ${DECKS_PER_SHOE * 52} kart, doğru kompozisyon`, () => {
    const shoe = buildShoe()
    expect(shoe).toHaveLength(312)
    const counts = new Map<string, number>()
    for (const current of shoe) {
      counts.set(current.rank, (counts.get(current.rank) ?? 0) + 1)
    }
    for (const rank of ['A', '2', '3', '4', '5', '6', '7', '8', '9']) {
      expect(counts.get(rank)).toBe(24)
    }
    for (const rank of ['10', 'J', 'Q', 'K']) {
      expect(counts.get(rank)).toBe(24)
    }
    const tenValues = shoe.filter((current) =>
      ['10', 'J', 'Q', 'K'].includes(current.rank),
    ).length
    expect(tenValues).toBe(96)
  })

  it('aynı seed aynı shoe sırasını üretir (gerçek karıştırma)', async () => {
    const first = new Shoe(new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0))
    const second = new Shoe(new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0))
    const firstCards: Card[] = []
    const secondCards: Card[] = []
    for (let index = 0; index < 20; index += 1) {
      firstCards.push(await first.draw())
      secondCards.push(await second.draw())
    }
    expect(firstCards).toEqual(secondCards)
  })

  it('shoe bitince yeniden karıştırır', async () => {
    const shoe = new Shoe(new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0))
    for (let index = 0; index < 312; index += 1) {
      await shoe.draw()
    }
    expect(shoe.remaining).toBe(0)
    await shoe.draw()
    expect(shoe.remaining).toBe(311)
  })
})

describe('blackjack dealer kuralları', () => {
  it("17'de durur, soft 17 dahil", async () => {
    const dealerCards = [card('A'), card('6')] // soft 17
    await playDealer(scriptedSource([card('5')]), dealerCards)
    expect(dealerCards).toHaveLength(2)
    expect(handValue(dealerCards)).toBe(17)
  })

  it("16'da kart çeker, 21'i aşarsa yine durur", async () => {
    const dealerCards = [card('10'), card('6')] // 16
    await playDealer(scriptedSource([card('K')]), dealerCards)
    expect(dealerCards).toHaveLength(3)
    expect(handValue(dealerCards)).toBe(26)
  })

  it('gerçek shoe ile oynanan turlarda dealer finali 17..21 veya bust', async () => {
    const shoe = new Shoe(new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0))
    for (let round = 0; round < 2_000; round += 1) {
      const result = await playRound(shoe, 10)
      // Dealer yalnız blackjack yoksa ve oyuncu bust olmadıysa oynar.
      if (result.outcome === 'bust') continue
      if (isBlackjack(result.playerCards) || isBlackjack(result.dealerCards)) {
        continue
      }
      const dealerTotal = handValue(result.dealerCards)
      expect(dealerTotal).toBeGreaterThanOrEqual(17)
      if (dealerTotal <= 21) {
        expect(dealerTotal).toBeLessThanOrEqual(21)
      }
    }
  })
})

describe('blackjack ödeme tablosu', () => {
  it('blackjack 3:2, kazanç 2x, push 1x, kayıp 0', () => {
    expect(settlementPayout('blackjack', 100)).toBe(250)
    expect(settlementPayout('win', 100)).toBe(200)
    expect(settlementPayout('push', 100)).toBe(100)
    expect(settlementPayout('lose', 100)).toBe(0)
    expect(settlementPayout('bust', 100)).toBe(0)
  })

  it('oyuncu blackjack kazanınca bahis + 1.5x döner', async () => {
    const source = scriptedSource([
      card('A'),
      card('K'),
      card('9'),
      card('7'),
    ])
    const result = await playRound(source, 100)
    expect(result.outcome).toBe('blackjack')
    expect(result.payout).toBe(250)
    expect(result.bet).toBe(100)
  })

  it('çift blackjack push olur', async () => {
    const source = scriptedSource([
      card('A'),
      card('Q'),
      card('A'),
      card('J'),
    ])
    const result = await playRound(source, 100)
    expect(result.outcome).toBe('push')
    expect(result.payout).toBe(100)
  })

  it('double bahsi ikiye katlar ve toplam dönüş 2x olur', async () => {
    const source = scriptedSource([
      card('5'),
      card('6'),
      card('10'),
      card('7'),
      card('10'), // double ile çekilen kart: 21
    ])
    const result = await playRound(source, 100, () => 'double')
    expect(result.bet).toBe(200)
    expect(result.outcome).toBe('win')
    expect(result.payout).toBe(400)
  })

  it('bust olunca bahis kaybedilir', async () => {
    const source = scriptedSource([
      card('10'),
      card('6'),
      card('9'),
      card('7'),
      card('K'), // 26 -> bust
    ])
    const result = await playRound(source, 50, () => 'hit')
    expect(result.outcome).toBe('bust')
    expect(result.payout).toBe(0)
  })

  it('geçersiz bahis reddedilir', async () => {
    const source = scriptedSource([])
    await expect(playRound(source, 0)).rejects.toThrow(RangeError)
    await expect(playRound(source, 1.5)).rejects.toThrow(RangeError)
    await expect(playRound(source, -5)).rejects.toThrow(RangeError)
  })
})

describe('blackjack RTP simülasyonu (temel strateji)', () => {
  it('100.000 tur: ölçülen RTP teorik beklentiye yakın (~%99.5)', async () => {
    const shoe = new Shoe(new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0))
    const rounds = 100_000
    const bet = 100
    let totalBet = 0
    let totalPayout = 0
    const outcomes = { blackjack: 0, win: 0, lose: 0, push: 0, bust: 0 }

    for (let round = 0; round < rounds; round += 1) {
      const result = await playRound(shoe, bet, basicStrategy)
      totalBet += result.bet
      totalPayout += result.payout
      outcomes[result.outcome] += 1
    }

    const rtp = totalPayout / totalBet
    // 6 deste, S17, split yok: teorik RTP ~%99.4. 100k turda SE ~0.004;
    // ±0.02 bant 5+ sigma genişliğinde, flake riski pratikte yok.
    expect(rtp).toBeGreaterThan(0.97)
    expect(rtp).toBeLessThan(1.01)
    expect(outcomes.blackjack).toBeGreaterThan(3_000)
    expect(outcomes.bust).toBeGreaterThan(10_000)
    expect(outcomes.push).toBeGreaterThan(5_000)
  }, 240_000)
})
