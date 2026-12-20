// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { ECONOMY_STORAGE_KEY, Economy } from '../economy'

describe('ekonomi varsayılan localStorage kalıcılığı (jsdom)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('storage verilmezse localStorage kullanılır', () => {
    const economy = new Economy({ initialBalance: 300 })
    economy.placeBet(100, 'roulette')
    expect(localStorage.getItem(ECONOMY_STORAGE_KEY)).not.toBeNull()

    const reloaded = Economy.load()
    expect(reloaded.balance).toBe(200)
    expect(reloaded.entries).toEqual(economy.entries)
  })

  it('localStorage boşsa sıfır bakiyeli defter', () => {
    const economy = Economy.load()
    expect(economy.balance).toBe(0)
    expect(economy.entries).toHaveLength(0)
  })

  it('storage: null verilirse localStorage kullanılmaz', () => {
    const economy = new Economy({ initialBalance: 100, storage: null })
    economy.deposit(10)
    expect(localStorage.getItem(ECONOMY_STORAGE_KEY)).toBeNull()
  })
})
