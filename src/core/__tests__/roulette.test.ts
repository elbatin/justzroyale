// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { ProvablyFairRng } from '../fair/rng'
import {
  EUROPEAN_WHEEL_ORDER,
  RED_NUMBERS,
  ROULETTE_RTP,
  totalReturnMultiplier,
  spinWheel,
  type RouletteBet,
} from '../games/roulette'

const SERVER_SEED = 'roulette-test-server-seed'
const CLIENT_SEED = 'roulette-client'

const ALL_BETS: RouletteBet[] = [
  { type: 'straight', number: 0 },
  { type: 'straight', number: 7 },
  { type: 'straight', number: 17 },
  { type: 'red' },
  { type: 'black' },
  { type: 'odd' },
  { type: 'even' },
  { type: 'low' },
  { type: 'high' },
  { type: 'dozen', dozen: 1 },
  { type: 'dozen', dozen: 2 },
  { type: 'dozen', dozen: 3 },
  { type: 'column', column: 1 },
  { type: 'column', column: 2 },
  { type: 'column', column: 3 },
]

describe('Avrupa ruleti çarkı', () => {
  it('37 cep ve 0..36 tam permütasyon', () => {
    expect(EUROPEAN_WHEEL_ORDER).toHaveLength(37)
    expect([...EUROPEAN_WHEEL_ORDER].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 37 }, (_, index) => index),
    )
  })

  it('kırmızı 18 sayı ve sıfır içermez', () => {
    expect(RED_NUMBERS).toHaveLength(18)
    expect(new Set(RED_NUMBERS).size).toBe(18)
    expect(RED_NUMBERS).not.toContain(0)
    for (const number of RED_NUMBERS) {
      expect(number).toBeGreaterThanOrEqual(1)
      expect(number).toBeLessThanOrEqual(36)
    }
  })
})

describe('rulet ödeme tablosu', () => {
  it('straight 36x, dozen/column 3x, dış bahisler 2x', () => {
    expect(totalReturnMultiplier({ type: 'straight', number: 7 }, 7)).toBe(36)
    expect(totalReturnMultiplier({ type: 'straight', number: 7 }, 8)).toBe(0)
    expect(totalReturnMultiplier({ type: 'dozen', dozen: 1 }, 12)).toBe(3)
    expect(totalReturnMultiplier({ type: 'dozen', dozen: 1 }, 13)).toBe(0)
    expect(totalReturnMultiplier({ type: 'column', column: 3 }, 36)).toBe(3)
    expect(totalReturnMultiplier({ type: 'column', column: 3 }, 35)).toBe(0)
    expect(totalReturnMultiplier({ type: 'red' }, 1)).toBe(2)
    expect(totalReturnMultiplier({ type: 'black' }, 2)).toBe(2)
    expect(totalReturnMultiplier({ type: 'odd' }, 3)).toBe(2)
    expect(totalReturnMultiplier({ type: 'even' }, 4)).toBe(2)
    expect(totalReturnMultiplier({ type: 'low' }, 18)).toBe(2)
    expect(totalReturnMultiplier({ type: 'high' }, 19)).toBe(2)
  })

  it('sıfır tüm dış bahisleri kaybettirir', () => {
    for (const bet of ALL_BETS) {
      if (bet.type === 'straight' && bet.number === 0) {
        expect(totalReturnMultiplier(bet, 0)).toBe(36)
      } else if (bet.type !== 'straight') {
        expect(totalReturnMultiplier(bet, 0)).toBe(0)
      }
    }
  })

  it('her bahis tipinin 37 sayı üzerinden beklenen değeri 36/37', () => {
    for (const bet of ALL_BETS) {
      let expected = 0
      for (let number = 0; number <= 36; number += 1) {
        expected += totalReturnMultiplier(bet, number) / 37
      }
      expect(expected).toBeCloseTo(ROULETTE_RTP, 12)
    }
    expect(ROULETTE_RTP).toBeCloseTo(0.9729729729, 9)
  })

  it('geçersiz bahis/sayı reddedilir', () => {
    expect(() => totalReturnMultiplier({ type: 'straight', number: 37 }, 1)).toThrow()
    expect(() => totalReturnMultiplier({ type: 'red' }, -1)).toThrow()
    expect(() => totalReturnMultiplier({ type: 'red' }, 1.5)).toThrow()
  })
})

describe('rulet RTP simülasyonu', () => {
  it('100.000 çevirme: kırmızı bahsi RTP ≈ 36/37', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const spins = 100_000
    let totalReturn = 0
    const seen = new Set<number>()
    for (let index = 0; index < spins; index += 1) {
      const number = await spinWheel(rng)
      expect(Number.isInteger(number)).toBe(true)
      expect(number).toBeGreaterThanOrEqual(0)
      expect(number).toBeLessThanOrEqual(36)
      seen.add(number)
      totalReturn += totalReturnMultiplier({ type: 'red' }, number)
    }
    const measuredRtp = totalReturn / spins
    // Kırmızı bahis varyansı düşük; SE ~= 0.0032, ±0.02 ~6 sigma.
    expect(Math.abs(measuredRtp - ROULETTE_RTP)).toBeLessThan(0.02)
    expect(seen.size).toBe(37)
  }, 120_000)
})
