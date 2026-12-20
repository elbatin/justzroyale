/**
 * Provably-fair RNG.
 *
 * Şema (deterministik, oyuncu tarafından doğrulanabilir):
 *   - Sunucu 32 byte rastgele bir `serverSeed` üretir ve OYUNCUYA ÖNCE
 *     yalnızca commitment'ını gösterir: sha256(serverSeed) hex.
 *   - Oyuncu kendi `clientSeed`'ini seçer.
 *   - Her çekiliş için akış: HMAC-SHA256(serverSeed, `${clientSeed}:${nonce}`).
 *     Digest 8 adet uint32 (big-endian) verir; her uint32 [0, 2^32).
 *   - Float: uint32 / 2^32  ->  her zaman [0, 1).
 *   - Adil tam sayı: rejection sampling. limit = floor(2^32 / n) * n;
 *     değer < limit ise kabul edilir, değilse atılır ve yeniden çekilir.
 *     Böylece modulo bias SIFIR olur.
 *   - Digest tükenince nonce artar ve yeniden HMAC hesaplanır.
 *   - Tur sonunda serverSeed açıklanır; oyuncu commitment ile eşleştiğini
 *     kontrol eder ve tüm sonuçları yeniden üretebilir.
 *
 * Not: WebCrypto `crypto.subtle` hem tarayıcıda hem Node 24'te globaldir.
 */

const UINT32_SPACE = 0x1_0000_0000
const DIGEST_BYTES = 32
const BYTES_PER_UINT32 = 4

export interface RandomSource {
  nextFloat(): Promise<number>
  nextInt(maxExclusive: number): Promise<number>
  shuffle<T>(items: readonly T[]): Promise<T[]>
}

function getCrypto(): Crypto {
  const cryptoObject = globalThis.crypto
  if (!cryptoObject) {
    throw new Error('crypto yok: tarayıcı veya Node 24+ gerekli')
  }
  return cryptoObject
}

function getSubtle(): SubtleCrypto {
  const subtle = getCrypto().subtle
  if (!subtle) {
    throw new Error('crypto.subtle yok: WebCrypto desteği gerekli')
  }
  return subtle
}

// --- Hex yardımcıları ---

export function bytesToHex(bytes: Uint8Array): string {
  let hex = ''
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0')
  }
  return hex
}

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) {
    throw new Error('hex uzunluğu çift olmalı')
  }
  const bytes = new Uint8Array(hex.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    const value = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
    if (Number.isNaN(value)) {
      throw new Error('geçersiz hex')
    }
    bytes[index] = value
  }
  return bytes
}

// --- Seed üretimi ve commitment ---

/** 32 byte kriptografik rastgele server seed, hex (64 karakter). */
export function generateServerSeed(): string {
  const bytes = new Uint8Array(32)
  getCrypto().getRandomValues(bytes)
  return bytesToHex(bytes)
}

/** Oyuncuya gösterilen taahhüt: sha256(serverSeed) hex. */
export async function commitServerSeed(serverSeed: string): Promise<string> {
  return sha256Hex(serverSeed)
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await getSubtle().digest('SHA-256', data)
  return bytesToHex(new Uint8Array(digest))
}

// --- HMAC-SHA256 ---

/**
 * HMAC-SHA256(serverSeed, message). Anahtar olarak serverSeed'in UTF-8
 * baytları kullanılır (hex olarak çözülmez; iki taraf da aynı şekilde
 * uygularsa doğrulanabilir).
 */
export async function hmacSha256(
  serverSeed: string,
  message: string,
): Promise<Uint8Array> {
  const key = await getSubtle().importKey(
    'raw',
    new TextEncoder().encode(serverSeed),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await getSubtle().sign(
    'HMAC',
    key,
    new TextEncoder().encode(message),
  )
  return new Uint8Array(signature)
}

// --- Deterministik akış ---

export class ProvablyFairRng implements RandomSource {
  readonly serverSeed: string
  readonly clientSeed: string

  /** Bir sonraki HMAC digestinde kullanılacak nonce. */
  private nextNonce: number
  private digest: Uint8Array | null = null
  private cursor = 0

  constructor(serverSeed: string, clientSeed: string, nonce = 0) {
    if (!Number.isSafeInteger(nonce) || nonce < 0) {
      throw new RangeError('nonce negatif olmayan tam sayı olmalı')
    }
    this.serverSeed = serverSeed
    this.clientSeed = clientSeed
    this.nextNonce = nonce
  }

  /** Tüketilmiş son digest'in nonce'u (henüz digest yoksa başlangıç - 1). */
  get consumedNonce(): number {
    return this.nextNonce - 1
  }

  async nextUint32(): Promise<number> {
    if (!this.digest || this.cursor + BYTES_PER_UINT32 > DIGEST_BYTES) {
      await this.refill()
    }
    const digest = this.digest as Uint8Array
    const offset = this.cursor
    this.cursor += BYTES_PER_UINT32
    return (
      ((digest[offset] << 24) |
        (digest[offset + 1] << 16) |
        (digest[offset + 2] << 8) |
        digest[offset + 3]) >>>
      0
    )
  }

  async nextFloat(): Promise<number> {
    const value = await this.nextUint32()
    return value / UINT32_SPACE
  }

  /**
   * [0, maxExclusive) aralığında düzgün dağılımlı tam sayı.
   * Rejection sampling: modulo bias yok.
   */
  async nextInt(maxExclusive: number): Promise<number> {
    if (!Number.isSafeInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError('maxExclusive pozitif tam sayı olmalı')
    }
    const acceptanceLimit =
      Math.floor(UINT32_SPACE / maxExclusive) * maxExclusive
    for (;;) {
      const value = await this.nextUint32()
      if (value < acceptanceLimit) {
        return value % maxExclusive
      }
      // Aksi halde değer atılır; dağılım bozulmasın diye yeniden çekilir.
    }
  }

  /** Fisher-Yates; her permütasyon eşit olasılıkta. Girdi değiştirilmez. */
  async shuffle<T>(items: readonly T[]): Promise<T[]> {
    const result = [...items]
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapWith = await this.nextInt(index + 1)
      const temporary = result[index]
      result[index] = result[swapWith]
      result[swapWith] = temporary
    }
    return result
  }

  private async refill(): Promise<void> {
    const nonce = this.nextNonce
    this.nextNonce += 1
    this.digest = await hmacSha256(
      this.serverSeed,
      `${this.clientSeed}:${nonce}`,
    )
    this.cursor = 0
  }
}
