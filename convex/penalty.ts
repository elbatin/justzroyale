/**
 * Penalty Game Core Logic
 * Soccer penalty kick game with Provably Fair system
 * 5 direction choices for both shooter and goalkeeper
 * Hash-based verification for fairness
 */

// Direction choices (0-4)
export type PenaltyDirection = 0 | 1 | 2 | 3 | 4;
// 0: top-left, 1: top-center, 2: top-right, 3: bottom-left, 4: bottom-right

export type PenaltyMode = 'shooter' | 'keeper';

/**
 * Generate a penalty round with Provably Fair hash system (Requirements 8.5, 8.6, 8.16)
 * System choice is determined before player action and hashed for verification
 */
export function generatePenaltyRound(mode: PenaltyMode): {
  systemChoice: PenaltyDirection;
  serverSeed: string;
  serverHash: string;
} {
  // Generate system choice (0-4)
  const systemChoice = Math.floor(Math.random() * 5) as PenaltyDirection;
  
  // Generate random server seed for hash
  const serverSeed = generateRandomSeed();
  
  // Create hash of server seed + system choice (Requirements 8.5, 8.6)
  const serverHash = sha256Hash(serverSeed + systemChoice.toString());
  
  return {
    systemChoice,
    serverSeed,
    serverHash,
  };
}

/**
 * Verify penalty result using hash validation (Requirements 8.6, 8.16)
 * Allows players to verify the system choice was determined before their action
 */
export function verifyPenaltyResult(
  serverSeed: string,
  systemChoice: PenaltyDirection,
  serverHash: string
): boolean {
  // Recalculate hash from revealed seed and choice
  const calculatedHash = sha256Hash(serverSeed + systemChoice.toString());
  
  // Verify it matches the original hash
  return calculatedHash === serverHash;
}

/**
 * Determine if penalty results in a goal (Requirements 8.7, 8.8)
 * Goal occurs when shooter and keeper choose different directions
 */
export function isPenaltyGoal(
  shooterChoice: PenaltyDirection,
  keeperChoice: PenaltyDirection
): boolean {
  return shooterChoice !== keeperChoice;
}

/**
 * Calculate penalty payout multiplier based on combo count (Requirements 8.9, 8.10, 8.11)
 * First win: 1.9x
 * 2nd consecutive: 2.0x
 * 3rd consecutive: 2.2x
 * 4th consecutive: 2.5x
 * 5th consecutive: 3.0x
 * 6+ consecutive: 3.5x (capped)
 */
export function calculatePenaltyMultiplier(comboCount: number): number {
  if (comboCount <= 0) return 1.9;
  if (comboCount === 1) return 2.0;
  if (comboCount === 2) return 2.2;
  if (comboCount === 3) return 2.5;
  if (comboCount === 4) return 3.0;
  return 3.5; // 5+ capped at 3.5x
}

/**
 * Calculate penalty payout amount
 */
export function calculatePenaltyPayout(
  betAmount: number,
  comboCount: number,
  isGoal: boolean
): number {
  if (!isGoal) return 0;
  
  const multiplier = calculatePenaltyMultiplier(comboCount);
  return Math.floor(betAmount * multiplier);
}

/**
 * Generate random seed for hash (cryptographically secure)
 */
function generateRandomSeed(): string {
  // Generate 32 random bytes and convert to hex string
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * SHA-256 hash implementation (Requirements 8.5, 8.6, 8.16)
 * Uses Web Crypto API for secure hashing
 */
async function sha256HashAsync(message: string): Promise<string> {
  // Encode message as UTF-8
  const msgBuffer = new TextEncoder().encode(message);
  
  // Hash the message
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  
  // Convert to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return hashHex;
}

/**
 * SHA-256 hash implementation for Convex environment
 * Pure JavaScript implementation that works in Convex runtime
 */
export function sha256Hash(message: string): string {
  // Convert string to bytes
  const msgBytes: number[] = [];
  for (let i = 0; i < message.length; i++) {
    const code = message.charCodeAt(i);
    if (code < 128) {
      msgBytes.push(code);
    } else if (code < 2048) {
      msgBytes.push(192 | (code >> 6));
      msgBytes.push(128 | (code & 63));
    } else if (code < 65536) {
      msgBytes.push(224 | (code >> 12));
      msgBytes.push(128 | ((code >> 6) & 63));
      msgBytes.push(128 | (code & 63));
    } else {
      msgBytes.push(240 | (code >> 18));
      msgBytes.push(128 | ((code >> 12) & 63));
      msgBytes.push(128 | ((code >> 6) & 63));
      msgBytes.push(128 | (code & 63));
    }
  }

  // SHA-256 constants
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  // Initial hash values
  let H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  // Pre-processing
  const msgLen = msgBytes.length;
  const bitLen = msgLen * 8;
  msgBytes.push(0x80);
  
  // Pad to 448 bits (56 bytes) mod 512
  while ((msgBytes.length % 64) !== 56) {
    msgBytes.push(0);
  }
  
  // Append length as 64-bit big-endian
  for (let i = 7; i >= 0; i--) {
    msgBytes.push((bitLen >>> (i * 8)) & 0xff);
  }

  // Process message in 512-bit chunks
  for (let chunk = 0; chunk < msgBytes.length; chunk += 64) {
    const W: number[] = new Array(64);
    
    // Copy chunk into first 16 words
    for (let i = 0; i < 16; i++) {
      W[i] = (msgBytes[chunk + i * 4] << 24) |
             (msgBytes[chunk + i * 4 + 1] << 16) |
             (msgBytes[chunk + i * 4 + 2] << 8) |
             msgBytes[chunk + i * 4 + 3];
    }
    
    // Extend the first 16 words into the remaining 48 words
    for (let i = 16; i < 64; i++) {
      const s0 = rightRotate(W[i - 15], 7) ^ rightRotate(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rightRotate(W[i - 2], 17) ^ rightRotate(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    
    // Initialize working variables
    let [a, b, c, d, e, f, g, h] = H;
    
    // Main loop
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    
    // Add compressed chunk to current hash value
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  // Produce final hash value
  return H.map(h => h.toString(16).padStart(8, '0')).join('');
}

/**
 * Right rotate helper function for SHA-256
 */
function rightRotate(n: number, bits: number): number {
  return ((n >>> bits) | (n << (32 - bits))) >>> 0;
}

/**
 * Validate penalty direction is within valid range (0-4)
 */
export function isValidDirection(direction: number): direction is PenaltyDirection {
  return Number.isInteger(direction) && direction >= 0 && direction <= 4;
}

/**
 * Validate bet amount is within limits (Requirements 8.3, 8.4)
 * Min: 25 coins, Max: 2,000 coins
 */
export function isValidPenaltyBet(betAmount: number): boolean {
  return betAmount >= 25 && betAmount <= 2000;
}
