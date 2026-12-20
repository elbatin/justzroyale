/**
 * Avrupa ruleti (tek sıfır, 37 sayı: 0..36).
 *
 * Tüm standart bahislerin dönüş oranı aynıdır:
 *   straight    36x toplam dönüş (35:1 kazanç + bahis)  -> 1/37 * 36
 *   dozen/column 3x                                    -> 12/37 * 3
 *   kırmızı/siyah, tek/çift, düşük/yüksek 2x            -> 18/37 * 2
 * Hepsi 36/37 = 0.97297... RTP verir. Tek sıfır ev avantajının tek kaynağıdır:
 * 1/37 = %2.70. Sonuç EĞİLMEZ, çark adildir.
 */

import type { RandomSource } from '../fair/rng'

/** Avrupa çarkının fiziksel sırası (cepler 0..36'nın bir permütasyonu). */
export const EUROPEAN_WHEEL_ORDER: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]

export const ROULETTE_POCKETS = 37

/** Tek sıfırlı çarkta tüm bahislerin teorik dönüşü. */
export const ROULETTE_RTP = 36 / 37

export const RED_NUMBERS: readonly number[] = [
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]

export type RouletteBet =
  | { type: 'straight'; number: number }
  | { type: 'red' }
  | { type: 'black' }
  | { type: 'odd' }
  | { type: 'even' }
  | { type: 'low' }
  | { type: 'high' }
  | { type: 'dozen'; dozen: 1 | 2 | 3 }
  | { type: 'column'; column: 1 | 2 | 3 }

/** Çarkı bir kez çevirir; 0..36 arasında bir sayı döner. */
export async function spinWheel(rng: RandomSource): Promise<number> {
  const pocketIndex = await rng.nextInt(ROULETTE_POCKETS)
  return EUROPEAN_WHEEL_ORDER[pocketIndex]
}

export function isRed(number: number): boolean {
  return RED_NUMBERS.includes(number)
}

/**
 * Kazanan sayıya göre toplam dönüş çarpanı (bahis dahil).
 * 0 kaybeder (0 hiçbir dış bahiste kazanmaz).
 */
export function totalReturnMultiplier(
  bet: RouletteBet,
  winningNumber: number,
): number {
  if (
    !Number.isInteger(winningNumber) ||
    winningNumber < 0 ||
    winningNumber > 36
  ) {
    throw new RangeError('rulet sayısı 0..36 olmalı')
  }

  switch (bet.type) {
    case 'straight':
      if (!Number.isInteger(bet.number) || bet.number < 0 || bet.number > 36) {
        throw new RangeError('straight bahis sayısı 0..36 olmalı')
      }
      return bet.number === winningNumber ? 36 : 0
    case 'red':
      return winningNumber !== 0 && isRed(winningNumber) ? 2 : 0
    case 'black':
      return winningNumber !== 0 && !isRed(winningNumber) ? 2 : 0
    case 'odd':
      return winningNumber !== 0 && winningNumber % 2 === 1 ? 2 : 0
    case 'even':
      return winningNumber !== 0 && winningNumber % 2 === 0 ? 2 : 0
    case 'low':
      return winningNumber >= 1 && winningNumber <= 18 ? 2 : 0
    case 'high':
      return winningNumber >= 19 && winningNumber <= 36 ? 2 : 0
    case 'dozen': {
      const hit =
        winningNumber !== 0 &&
        Math.ceil(winningNumber / 12) === bet.dozen
      return hit ? 3 : 0
    }
    case 'column': {
      const hit =
        winningNumber !== 0 &&
        ((winningNumber - 1) % 3) + 1 === bet.column
      return hit ? 3 : 0
    }
  }
}
