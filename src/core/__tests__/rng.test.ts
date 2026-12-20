// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  ProvablyFairRng,
  commitServerSeed,
  generateServerSeed,
  hexToBytes,
  bytesToHex,
  hmacSha256,
} from '../fair/rng'

// Sabit vektör girdileri (testlerde asla gerçek oyuncu seed'i kullanılmaz).
const SERVER_SEED = '0123456789abcdef'.repeat(4)
const CLIENT_SEED = 'player-42'

// Node crypto ile bağımsız olarak hesaplanmış beklenen değerler:
// HMAC-SHA256(serverSeed, "player-42:0") = 13b5bc6d...3eb45d
const EXPECTED_DIGEST_HEX =
  '13b5bc6ddf87fc9b69038fabb2fa445760c1eaab9fdc12e4f30060f3d33eb45d'
const EXPECTED_WORDS = [
  330677357, 3750231195, 1761841067, 3002745943, 1623321259, 2682000100,
  4076888307, 3544101981,
]
// HMAC-SHA256(serverSeed, "player-42:1") ilk uint32
const EXPECTED_NONCE_1_WORD = 645920168
const EXPECTED_COMMITMENT =
  'a8ae6e6ee929abea3afcfc5258c8ccd6f85273e0d4626d26c7279f3250f77c8e'

describe('provably-fair RNG', () => {
  it('commitment = sha256(serverSeed) ve bilinen vektörle eşleşir', async () => {
    const commitment = await commitServerSeed(SERVER_SEED)
    expect(commitment).toBe(EXPECTED_COMMITMENT)
    // Bağımsız kontrol: node:crypto aynı hash'i üretmeli.
    expect(commitment).toBe(
      createHash('sha256').update(SERVER_SEED).digest('hex'),
    )
  })

  it('HMAC çıktısı node:crypto referansıyla birebir aynı (bilinen vektör)', async () => {
    const digest = await hmacSha256(SERVER_SEED, `${CLIENT_SEED}:0`)
    expect(bytesToHex(digest)).toBe(EXPECTED_DIGEST_HEX)
    expect(Array.from(hexToBytes(EXPECTED_DIGEST_HEX))).toEqual(
      Array.from(digest),
    )
  })

  it('ilk digest 8 uint32 üretir, sonra nonce artar', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const words: number[] = []
    for (let index = 0; index < 8; index += 1) {
      words.push(await rng.nextUint32())
    }
    expect(words).toEqual(EXPECTED_WORDS)
    expect(rng.consumedNonce).toBe(0)

    // 9. çekiliş yeni digest'e (nonce 1) geçer.
    expect(await rng.nextUint32()).toBe(EXPECTED_NONCE_1_WORD)
    expect(rng.consumedNonce).toBe(1)
  })

  it('float [0,1) aralığında ve uint32 / 2^32', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const first = await rng.nextFloat()
    expect(first).toBeCloseTo(EXPECTED_WORDS[0] / 2 ** 32, 12)
    expect(first).toBeGreaterThanOrEqual(0)
    expect(first).toBeLessThan(1)
  })

  it('deterministik: aynı seed + nonce aynı diziyi üretir', async () => {
    const first = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 5)
    const second = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 5)
    const firstSequence: number[] = []
    const secondSequence: number[] = []
    for (let index = 0; index < 100; index += 1) {
      firstSequence.push(await first.nextFloat())
      secondSequence.push(await second.nextFloat())
    }
    expect(firstSequence).toEqual(secondSequence)
  })

  it('farklı seed veya nonce farklı dizi üretir', async () => {
    const baseline = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const otherClient = new ProvablyFairRng(SERVER_SEED, 'baska-oyuncu', 0)
    const otherNonce = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 1)
    const baselineValue = await baseline.nextFloat()
    expect(await otherClient.nextFloat()).not.toBe(baselineValue)
    expect(await otherNonce.nextFloat()).not.toBe(baselineValue)
  })

  it('nextInt(n) [0,n) aralığında ve nextInt(1) her zaman 0', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    for (const max of [1, 2, 3, 6, 37, 52, 312, 2 ** 31]) {
      for (let index = 0; index < 200; index += 1) {
        const value = await rng.nextInt(max)
        expect(Number.isInteger(value)).toBe(true)
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThan(max)
      }
    }
    expect(await rng.nextInt(1)).toBe(0)
  })

  it('geçersiz nextInt argümanları RangeError fırlatır', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    await expect(rng.nextInt(0)).rejects.toThrow(RangeError)
    await expect(rng.nextInt(-3)).rejects.toThrow(RangeError)
    await expect(rng.nextInt(1.5)).rejects.toThrow(RangeError)
  })

  it('nextInt dağılımı düzgün (rejection sampling, modulo bias yok)', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const faces = 3
    const draws = 60_000
    const counts = new Array<number>(faces).fill(0)
    for (let index = 0; index < draws; index += 1) {
      counts[await rng.nextInt(faces)] += 1
    }
    const expected = draws / faces
    // 5% sapma yaklaşık 8.7 sigma; rastgele bir aşım pratikte imkansız.
    for (const count of counts) {
      expect(Math.abs(count - expected)).toBeLessThan(expected * 0.05)
    }
  })

  it('float dağılımı [0,1) içinde düzgün', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const draws = 40_000
    const buckets = new Array<number>(20).fill(0)
    let sum = 0
    for (let index = 0; index < draws; index += 1) {
      const value = await rng.nextFloat()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
      sum += value
      buckets[Math.floor(value * 20)] += 1
    }
    expect(Math.abs(sum / draws - 0.5)).toBeLessThan(0.01)
    const expectedPerBucket = draws / 20
    for (const count of buckets) {
      expect(Math.abs(count - expectedPerBucket)).toBeLessThan(
        expectedPerBucket * 0.2,
      )
    }
  })

  it('shuffle permütasyondur, girdiyi değiştirmez ve deterministiktir', async () => {
    const source = Array.from({ length: 52 }, (_, index) => index)
    const frozen = [...source]
    const first = await new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0).shuffle(
      source,
    )
    const second = await new ProvablyFairRng(
      SERVER_SEED,
      CLIENT_SEED,
      0,
    ).shuffle(source)
    expect(source).toEqual(frozen)
    expect(first).toEqual(second)
    expect([...first].sort((a, b) => a - b)).toEqual(frozen)
  })

  it('shuffle her konuma eşit olasılıkla dağıtır', async () => {
    const rng = new ProvablyFairRng(SERVER_SEED, CLIENT_SEED, 0)
    const items = [0, 1, 2, 3, 4, 5]
    const rounds = 12_000
    const positionCounts = items.map(() => new Array<number>(items.length).fill(0))
    for (let round = 0; round < rounds; round += 1) {
      const shuffled = await rng.shuffle(items)
      shuffled.forEach((item, position) => {
        positionCounts[item][position] += 1
      })
    }
    const expected = rounds / items.length
    for (const counts of positionCounts) {
      for (const count of counts) {
        expect(Math.abs(count - expected)).toBeLessThan(expected * 0.1)
      }
    }
  })

  it('generateServerSeed 32 byte hex üretir ve her çağrıda farklıdır', () => {
    const seeds = new Set<string>()
    for (let index = 0; index < 100; index += 1) {
      const seed = generateServerSeed()
      expect(seed).toMatch(/^[0-9a-f]{64}$/)
      seeds.add(seed)
    }
    expect(seeds.size).toBe(100)
  })
})
