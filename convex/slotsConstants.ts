/**
 * Ana oyun (free spin değil) tümleşik kazancı bu oranla çarpılır; bonus turlar tam tutar.
 */
export const SLOTS_BASE_GAME_WIN_SCALE = 0.38;

/** Max slot winnings credited per user per UTC calendar day (soft cap). Geçici: yüksek bakiyeli hesaplar; yarın tekrar sıkılaştırılabilir. */
export const SLOTS_DAILY_WIN_CAP = 100_000_000;

/**
 * Slot turunda grid’de kazanç animasyonu varken cüzdana 0 yazılmasın (şikâyet / “hata” algısı).
 * Ödeme 0 + motor kazancı > 0 ise tur yeniden çevrilir (doğal kayıp veya gerçek ödeme çıkana kadar).
 */
export const SLOT_PAYOUT_VISUAL_RETRY_MAX = 128;
