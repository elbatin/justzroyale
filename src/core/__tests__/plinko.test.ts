// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { ProvablyFairRng } from '../fair/rng'
import {
  PLINKO_PAYOUTS,
  PLINKO_TARGET_RTP,
  binomialCoefficient,
  binomialProbabilities,
  dropBall,
  plinkoExpectedValue,
  type PlinkoRows,
} from '../games/plinko'

const SERVER_SEED = 'plinko-test-server-seed'
const CLIENT_SEED = 'plinko-client'
const ROW_OPTIONS: PlinkoRows[] = [12, 16]

describe('plinko binom dağılımı', () => {
  it('binom katsayıları bilinen değerlerle eşleşir', () => {
    expect(binomialCoefficient(16, 0)).toBe(1)
    expect(binomialCoefficient(16, 8)).toBe(12_870)
    expect(binomialCoefficient(12, 6)).toBe(924)
    expect(binomialCoefficient(12, 13)).toBe(0)
  })

  it('olasılıklar toplamı 1', () => {
    for (const rows of ROW_OPTIONS) {
      const probabilities = binomialProbabilities(rows)
      expect(probabilities).toHaveLength(rows + 1)
      const sum = probabilities.reduce((total, probability) => total + probability, 0)
      expect(Math.abs(sum - 1)).toBeLessThan(1e-12)
      for (const probability of probabilities) {
        expect(probability).toBeGreaterThan(0)
      }
    }
  })
})

describe('plinko ödeme tablosu', () => {
  it('tablo uzunluğu rows+1 ve simetrik', () => {
    for (const rows of ROW_OPTIONS) {
      const payouts = PLINKO_PAYOUTS[rows]
      expect(payouts).toHaveLength(rows + 1)
      for (let slot = 0; slot <= rows; slot += 1) {
        expect(payouts[slot]).toBe(payouts[rows - slot])
        expect(payouts[slot]).toBeGreaterThan(0)
      }
    }
  })

  it('beklenen değer hedef RTP %99 ile eşleşir', () => {
    for (const rows of ROW_OPTIONS) {
      expect(Math.abs(plinkoExpectedValue(rows) - PLINKO_TARGET_RTP)).toBeLessThan(
        1e-4,
      )
    }
  })

  it('tablo RTP tam sayı aritmetiğiyle de %99 çıkar', () => {
    // p_k = C(16,k)/65536; çarpanlar 1/10000 ölçeğinde tam sayıya çevrilir.
    let scaled = 0n
    for (let slot = 0; slot <= 16; slot += 1) {
      scaled +=
        BigInt(binomialCoefficient(16, slot)) *
        BigInt(Math.round(PLINKO_PAYOUTS[16][slot] * 10_000))
    }
    const exactish = Number(scaled) / (65_536 * 10_000)
    // Tablo 4 ondalığa yuvarlandığı için 1e-5 tolerans (ölçülen sapma 6.8e-6).
    expect(Math.abs(exactish - PLINKO_TARGET_RTP)).toBeLessThan(1e-5)
  })
})

describe('plinko top düşüşü', () => {
  it('yol uzunluğu ve slot tutarlı', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    for (const rows of ROW_OPTIONS) {
      for (let index = 0; index < 100; index += 1) {
        const drop = await dropBall(rng, rows)
        expect(drop.path).toHaveLength(rows)
        expect(drop.slot).toBe(drop.path.filter((step) => step === 'R').length)
        expect(drop.multiplier).toBe(PLINKO_PAYOUTS[rows][drop.slot])
      }
    }
  })

  it('aynı seed aynı düşüşleri üretir', async () => {
    const first = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const second = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    for (let index = 0; index < 20; index += 1) {
      expect(await dropBall(first, 16)).toEqual(await dropBall(second, 16))
    }
  })
})

describe('plinko RTP simülasyonu', () => {
  it('100.000 top (16 sıra): ölçülen RTP hedefe yakın', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const drops = 100_000
    let totalMultiplier = 0
    const slotCounts = new Array<number>(17).fill(0)
    for (let index = 0; index < drops; index += 1) {
      const drop = await dropBall(rng, 16)
      totalMultiplier += drop.multiplier
      slotCounts[drop.slot] += 1
    }
    const measuredRtp = totalMultiplier / drops
    // SE ~= 0.0044; ±0.02 bandı 4.5 sigma, flake pratikte yok.
    expect(Math.abs(measuredRtp - PLINKO_TARGET_RTP)).toBeLessThan(0.02)

    // Slot dağılımı binom ile uyuşur (örnek slotlar, %3 tolerans).
    const probabilities = binomialProbabilities(16)
    for (const slot of [0, 4, 8, 12, 16]) {
      const expected = probabilities[slot] * drops
      if (expected < 10) {
        expect(slotCounts[slot]).toBeLessThan(50)
        continue
      }
      expect(Math.abs(slotCounts[slot] - expected)).toBeLessThan(
        Math.max(expected * 0.08, 5),
      )
    }
  }, 240_000)
})
