/**
 * Power-Up System Core Logic
 * 
 * Implements 4 power-up types for Penalty game:
 * - Kahin Gözü (Oracle Eye): Reveals system choice hint
 * - Demir Yumruk (Iron Fist): Increases win chance
 * - Refleks (Reflex): Faster reaction time bonus
 * - Şans Çantası (Lucky Bag): Random bonus multiplier
 * 
 * Requirements: 8.13, 8.14
 */

export type PowerUpType = 
  | "kahin_gozu"      // Oracle Eye - Reveals hint
  | "demir_yumruk"    // Iron Fist - Increases win chance
  | "refleks"         // Reflex - Reaction time bonus
  | "sans_cantasi";   // Lucky Bag - Random multiplier

export interface PowerUpEffect {
  type: PowerUpType;
  hint?: number;           // For Oracle Eye: system choice hint (adjacent direction)
  winChanceBoost?: number; // For Iron Fist: % chance to force win
  multiplierBoost?: number; // For Lucky Bag: additional multiplier
  // Reflex is UI-only (more time to choose)
}

/**
 * Power-up refresh interval: 12 hours (Requirements 8.14)
 */
export const POWER_UP_REFRESH_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours

/**
 * Check if power-ups should be refreshed (Requirements 8.14)
 */
export function shouldRefreshPowerUps(lastRefreshAt?: number): boolean {
  if (!lastRefreshAt) return true;
  
  const now = Date.now();
  const timeSinceRefresh = now - lastRefreshAt;
  
  return timeSinceRefresh >= POWER_UP_REFRESH_INTERVAL_MS;
}

/**
 * Validate power-up type
 */
export function isValidPowerUp(powerUp: string): powerUp is PowerUpType {
  return [
    "kahin_gozu",
    "demir_yumruk",
    "refleks",
    "sans_cantasi"
  ].includes(powerUp);
}

/**
 * Apply Kahin Gözü (Oracle Eye) effect
 * Reveals a hint about system choice (adjacent direction)
 * Requirements: 8.13
 */
export function applyOracleEye(systemChoice: number): PowerUpEffect {
  // Provide hint: one of the adjacent directions to system choice
  // This gives player information but not exact answer
  const adjacentDirections = getAdjacentDirections(systemChoice);
  const hint = adjacentDirections[Math.floor(Math.random() * adjacentDirections.length)];
  
  return {
    type: "kahin_gozu",
    hint,
  };
}

/**
 * Apply Demir Yumruk (Iron Fist) effect
 * 30% chance to force a win regardless of choices
 * Requirements: 8.13
 */
export function applyIronFist(): PowerUpEffect {
  return {
    type: "demir_yumruk",
    winChanceBoost: 0.30, // 30% chance to force win
  };
}

/**
 * Check if Iron Fist forces a win
 */
export function ironFistForcesWin(winChanceBoost: number): boolean {
  return Math.random() < winChanceBoost;
}

/**
 * Apply Refleks (Reflex) effect
 * UI-only effect: gives player more time to react
 * No backend logic needed
 * Requirements: 8.13
 */
export function applyReflex(): PowerUpEffect {
  return {
    type: "refleks",
    // No backend effect - UI handles extended time
  };
}

/**
 * Apply Şans Çantası (Lucky Bag) effect
 * Random multiplier boost between 1.1x and 1.5x
 * Requirements: 8.13
 */
export function applyLuckyBag(): PowerUpEffect {
  // Random boost between 1.1x and 1.5x
  const boost = 1.1 + Math.random() * 0.4; // 1.1 to 1.5
  
  return {
    type: "sans_cantasi",
    multiplierBoost: boost,
  };
}

/**
 * Get adjacent directions for a given direction (0-4)
 * Used for Oracle Eye hint
 */
function getAdjacentDirections(direction: number): number[] {
  // Direction layout:
  // 0: top-left, 1: top-center, 2: top-right
  // 3: bottom-left, 4: bottom-right
  
  const adjacencyMap: Record<number, number[]> = {
    0: [1, 3],       // top-left adjacent to top-center, bottom-left
    1: [0, 2],       // top-center adjacent to top-left, top-right
    2: [1, 4],       // top-right adjacent to top-center, bottom-right
    3: [0, 4],       // bottom-left adjacent to top-left, bottom-right
    4: [2, 3],       // bottom-right adjacent to top-right, bottom-left
  };
  
  return adjacencyMap[direction] || [];
}

/**
 * Apply power-up effect based on type
 */
export function applyPowerUpEffect(
  powerUpType: PowerUpType,
  systemChoice: number
): PowerUpEffect {
  switch (powerUpType) {
    case "kahin_gozu":
      return applyOracleEye(systemChoice);
    case "demir_yumruk":
      return applyIronFist();
    case "refleks":
      return applyReflex();
    case "sans_cantasi":
      return applyLuckyBag();
    default:
      throw new Error(`Unknown power-up type: ${powerUpType}`);
  }
}

/**
 * Calculate final payout with power-up effects
 */
export function calculatePayoutWithPowerUp(
  basePayout: number,
  powerUpEffect?: PowerUpEffect
): number {
  if (!powerUpEffect) return basePayout;
  
  // Apply Lucky Bag multiplier boost
  if (powerUpEffect.type === "sans_cantasi" && powerUpEffect.multiplierBoost) {
    return Math.floor(basePayout * powerUpEffect.multiplierBoost);
  }
  
  return basePayout;
}
