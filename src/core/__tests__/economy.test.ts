// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  ECONOMY_STORAGE_KEY,
  Economy,
  type StorageLike,
} from '../economy'

interface MemoryStorage extends StorageLike {
  data: Map<string, string>
}

function memoryStorage(): MemoryStorage {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}

describe('ekonomi defteri temel akış', () => {
  it('açılış bakiyesi deposit kaydı olarak yazılır', () => {
    const economy = new Economy({ initialBalance: 1_000, storage: null })
    expect(economy.balance).toBe(1_000)
    expect(economy.entries).toHaveLength(1)
    expect(economy.entries[0].kind).toBe('deposit')
    expect(economy.entries[0].meta).toEqual({ opening: true })
  })

  it('bahis ve kazanç bakiyeye tam yansır', () => {
    const economy = new Economy({ initialBalance: 1_000, storage: null })
    economy.placeBet(100, 'roulette')
    expect(economy.balance).toBe(900)
    economy.creditWin(3_600, 'roulette')
    expect(economy.balance).toBe(4_500)
  })

  it('kazanç bakiyeye göre KIRPILMAZ: dev ödeme tamamı yazılır', () => {
    const economy = new Economy({ initialBalance: 10, storage: null })
    economy.placeBet(10, 'plinko')
    expect(economy.balance).toBe(0)
    economy.creditWin(1_000_000_000, 'plinko')
    expect(economy.balance).toBe(1_000_000_000)
    // Ödeme öncesi bakiyeyle hiçbir oranda kısılmadı: tam değer.
    expect(economy.entries[economy.entries.length - 1].amount).toBe(1_000_000_000)
  })

  it('settleRound net sonucu döner ve deftere iki kayıt yazar', () => {
    const economy = new Economy({ initialBalance: 500, storage: null })
    const settlement = economy.settleRound('blackjack', 100, 250)
    expect(settlement.net).toBe(150)
    expect(economy.balance).toBe(650)
    expect(settlement.bet.kind).toBe('bet')
    expect(settlement.win?.kind).toBe('win')
  })

  it('push ödemesi bahsi geri verir', () => {
    const economy = new Economy({ initialBalance: 500, storage: null })
    const settlement = economy.settleRound('blackjack', 100, 100)
    expect(settlement.net).toBe(0)
    expect(economy.balance).toBe(500)
  })

  it('yetersiz bakiye bahsi reddedilir ve defter değişmez', () => {
    const economy = new Economy({ initialBalance: 50, storage: null })
    const before = economy.entries.length
    expect(() => economy.placeBet(100, 'roulette')).toThrow(/yetersiz bakiye/)
    expect(economy.balance).toBe(50)
    expect(economy.entries).toHaveLength(before)
  })

  it('geçersiz tutarlar reddedilir', () => {
    const economy = new Economy({ initialBalance: 100, storage: null })
    expect(() => economy.placeBet(0)).toThrow(RangeError)
    expect(() => economy.placeBet(-5)).toThrow(RangeError)
    expect(() => economy.placeBet(1.5)).toThrow(RangeError)
    expect(() => economy.deposit(0)).toThrow(RangeError)
    expect(() => economy.creditWin(-1)).toThrow(RangeError)
    expect(() => economy.adjust(0)).toThrow(RangeError)
  })

  it('bakiye her zaman kayıtların toplamına eşit', () => {
    const economy = new Economy({ initialBalance: 1_000, storage: null })
    economy.placeBet(50, 'roulette')
    economy.creditWin(0, 'roulette')
    economy.placeBet(100, 'plinko')
    economy.creditWin(220, 'plinko')
    const sum = economy.entries.reduce((total, entry) => total + entry.amount, 0)
    expect(economy.balance).toBe(sum)
    // balanceAfter zinciri tutarlı
    let running = 0
    for (const entry of economy.entries) {
      running += entry.amount
      expect(entry.balanceAfter).toBe(running)
    }
  })

  it('adjust bakiyeyi negatife düşüremez', () => {
    const economy = new Economy({ initialBalance: 100, storage: null })
    expect(() => economy.adjust(-150)).toThrow()
    economy.adjust(-100)
    expect(economy.balance).toBe(0)
    economy.adjust(30)
    expect(economy.balance).toBe(30)
  })

  it('kayıt idleri benzersiz ve artan', () => {
    const economy = new Economy({ initialBalance: 100, storage: null })
    economy.deposit(10)
    economy.placeBet(10)
    const ids = economy.entries.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(['entry-1', 'entry-2', 'entry-3'])
  })
})

describe('ekonomi kalıcılığı', () => {
  it('save/load aynı defteri geri getirir', () => {
    const storage = memoryStorage()
    const economy = new Economy({ initialBalance: 1_000, storage })
    economy.placeBet(200, 'roulette')
    economy.creditWin(720, 'roulette')

    const reloaded = Economy.load({ storage })
    expect(reloaded.balance).toBe(economy.balance)
    expect(reloaded.entries).toEqual(economy.entries)
  })

  it('kayıt yoksa açılış bakiyesiyle yeni defter', () => {
    const storage = memoryStorage()
    const economy = Economy.load({ storage, initialBalance: 250 })
    expect(economy.balance).toBe(250)
    expect(economy.entries).toHaveLength(1)
  })

  it('bozuk JSON sessizce yutulmaz, hata fırlatır', () => {
    const storage = memoryStorage()
    storage.setItem(ECONOMY_STORAGE_KEY, '{bozuk')
    expect(() => Economy.load({ storage })).toThrow(/JSON/)
  })

  it('kurcalanmış bakiye zinciri reddedilir', () => {
    const storage = memoryStorage()
    const economy = new Economy({ initialBalance: 100, storage })
    economy.deposit(50)
    const raw = JSON.parse(storage.getItem(ECONOMY_STORAGE_KEY) as string)
    raw.entries[1].balanceAfter = 999
    storage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(raw))
    expect(() => Economy.load({ storage })).toThrow(/tutarsız/)
  })

  it('bilinmeyen snapshot sürümü reddedilir', () => {
    const storage = memoryStorage()
    storage.setItem(
      ECONOMY_STORAGE_KEY,
      JSON.stringify({ version: 99, nextEntryId: 1, entries: [] }),
    )
    expect(() => Economy.load({ storage })).toThrow(/sürüm/)
  })

  it('reset defteri ve kalıcı kaydı temizler', () => {
    const storage = memoryStorage()
    const economy = new Economy({ initialBalance: 100, storage })
    economy.deposit(10)
    economy.reset()
    expect(economy.balance).toBe(0)
    expect(economy.entries).toHaveLength(0)
    expect(Economy.load({ storage }).balance).toBe(0)
  })
})
