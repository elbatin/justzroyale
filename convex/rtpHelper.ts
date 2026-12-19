/**
 * Progressive house edge (Aviator hariç): bakiye ve ömür boyu net (totalEarned − totalSpent)
 * arttıkça ödeme çarpanı düşer. Hedef: ~1M coin organik birikim pratikte imkansıza yakın.
 */

/** Gross kazanç üzerine uygulanan taban çarpanın altına inilmez. */
export const MIN_CASINO_PAYOUT_FACTOR = 0.04;

function netProfitFactor(net: number): number {
  if (net < 0) return 1;
  if (net < 4_000) return 1;
  if (net < 18_000) return 0.72;
  if (net < 55_000) return 0.48;
  if (net < 130_000) return 0.3;
  if (net < 280_000) return 0.18;
  if (net < 520_000) return 0.11;
  return 0.07;
}

function bankrollFactor(coins: number): number {
  const c = Math.max(0, coins);
  if (c < 18_000) return 1;
  if (c < 55_000) return 0.72;
  if (c < 130_000) return 0.48;
  if (c < 280_000) return 0.3;
  if (c < 520_000) return 0.18;
  if (c < 850_000) return 0.12;
  return 0.08;
}

/**
 * Ödeme = Math.floor(grossPayout * computeCasinoPayoutFactor(...))
 *
 * @param coins — Bahis sonrası bakiye (veya kazanç eklenmeden önceki güncel coin)
 */
export function computeCasinoPayoutFactor(
  coins: number,
  totalEarned: number,
  totalSpent: number
): number {
  const net = (totalEarned ?? 0) - (totalSpent ?? 0);
  const combined = netProfitFactor(net) * bankrollFactor(Math.max(0, coins));
  return Math.max(MIN_CASINO_PAYOUT_FACTOR, Math.min(1, combined));
}
