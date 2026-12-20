/**
 * Plinko motoru.
 *
 * Top üstten düşer; her sırada 50/50 sol ya da sağ çarpar. Son durak
 * k = sağa çarpma sayısıdır ve k ~ Binomial(rows, 0.5) dağılır:
 *   P(k) = C(rows, k) / 2^rows
 *
 * Ödeme tablosu simetrik ve hedef RTP'ye göre tasarlanmıştır:
 *   sum_k P(k) * multiplier(k) = PLINKO_TARGET_RTP
 * Yani ev avantajı ödeme tablosundan gelir; top yolu veya çarpan EĞİLMEZ.
 */

import type { RandomSource } from '../fair/rng'

export type PlinkoRows = 12 | 16

/** Tasarım hedefi: %99 dönüş. */
export const PLINKO_TARGET_RTP = 0.99

/**
 * Çarpan tabloları (her biri rows + 1 eleman, simetrik).
 * Merkeze yakın slotlar yüksek olasılıklı olduğu için 1'in altında,
 * kenarlar düşük olasılıklı olduğu için yüksektir.
 * RTP hesabı ve testleri bu tabloların tutarlılığını doğrular.
 */
export const PLINKO_PAYOUTS: Record<PlinkoRows, readonly number[]> = {
  // Merkez çarpan (0.5009) RTP tam %99 olsun diye çözüldü.
  12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5009, 1, 1.1, 1.4, 1.6, 3, 10],
  // Merkez çarpan (0.5001) RTP tam %99 olsun diye çözüldü.
  16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5001, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
}

export function binomialCoefficient(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  const smaller = Math.min(k, n - k)
  let result = 1
  for (let step = 1; step <= smaller; step += 1) {
    result = (result * (n - smaller + step)) / step
  }
  return Math.round(result)
}

/** [C(rows,0), ..., C(rows,rows)] / 2^rows; toplamı tam 1. */
export function binomialProbabilities(rows: number): number[] {
  if (!Number.isSafeInteger(rows) || rows <= 0 || rows > 30) {
    throw new RangeError('rows 1..30 arasında tam sayı olmalı')
  }
  const total = 2 ** rows
  const probabilities: number[] = []
  for (let slot = 0; slot <= rows; slot += 1) {
    probabilities.push(binomialCoefficient(rows, slot) / total)
  }
  return probabilities
}

/** Ödeme tablosunun beklenen değeri = teorik RTP. */
export function plinkoExpectedValue(rows: PlinkoRows): number {
  const probabilities = binomialProbabilities(rows)
  const payouts = PLINKO_PAYOUTS[rows]
  let expected = 0
  for (let slot = 0; slot <= rows; slot += 1) {
    expected += probabilities[slot] * payouts[slot]
  }
  return expected
}

export interface PlinkoDrop {
  path: Array<'L' | 'R'>
  slot: number
  multiplier: number
}

export async function dropBall(
  rng: RandomSource,
  rows: PlinkoRows,
): Promise<PlinkoDrop> {
  const path: Array<'L' | 'R'> = []
  let slot = 0
  for (let row = 0; row < rows; row += 1) {
    const direction = (await rng.nextInt(2)) === 0 ? 'L' : 'R'
    path.push(direction)
    if (direction === 'R') slot += 1
  }
  return { path, slot, multiplier: PLINKO_PAYOUTS[rows][slot] }
}
