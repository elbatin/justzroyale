/**
 * Para biçimlendirme yardımcıları.
 *
 * Ekonomi tam sayı "cent" ile çalışır (1 coin = 100 cent); UI yalnızca
 * gösterim için böler. Bahis hesapları her zaman cent üzerinde kalır.
 */

/** Cent cinsinden tam sayı tutarı "1,234.56" biçiminde gösterir. */
export function formatCoins(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const absolute = Math.abs(cents)
  const whole = Math.floor(absolute / 100)
  const fraction = absolute % 100
  return `${sign}${whole.toLocaleString('en-US')}.${String(fraction).padStart(2, '0')}`
}

/** "12.50" gibi coin girdisini cent'e çevirir; geçersizse null döner. */
export function parseBetToCents(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null
  }
  const cents = Math.round(Number(normalized) * 100)
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    return null
  }
  return cents
}

/** Çarpanı okunur biçimde yazar: 3 -> "3×", 0.5009 -> "0.5009×". */
export function formatMultiplier(multiplier: number): string {
  return `${Number(multiplier.toFixed(4))}×`
}

/** Kısa saat damgası (yerel saat). */
export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
