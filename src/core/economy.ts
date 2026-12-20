/**
 * Coin defteri (ledger).
 *
 * Kurallar:
 *   - Bakiye HER ZAMAN defterdeki tüm kayıtların toplamına eşittir
 *     (tek doğruluk kaynağı defterdir; ayrı bir "bakiye" alanı yoktur).
 *   - Bahis negatif, kazanç pozitif kayıt olarak yazılır.
 *   - Kazanç ödemesi ASLA bakiyeye göre kırpılmaz: ne kazanıldıysa
 *     tamamı yazılır.
 *   - Para tam sayı "cent" cinsindendir; float birikimi olmaz.
 *   - Kalıcılık localStorage uyumlu bir StorageLike üzerinden JSON snapshot.
 */

export type LedgerEntryKind = 'deposit' | 'bet' | 'win' | 'adjust'

export interface LedgerEntry {
  id: string
  /** Yerel zaman damgası (ms). */
  at: number
  kind: LedgerEntryKind
  /** İşaretli tutar (cent). Bahis negatif, kazanç pozitif. */
  amount: number
  /** Kayıttan sonraki bakiye. */
  balanceAfter: number
  game?: string
  meta?: Record<string, unknown>
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const ECONOMY_STORAGE_KEY = 'justzroyale.core.economy.v1'

const SNAPSHOT_VERSION = 1

interface EconomySnapshot {
  version: number
  nextEntryId: number
  entries: LedgerEntry[]
}

function isSafeIntegerAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

function isValidEntry(value: unknown): value is LedgerEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.id === 'string' &&
    typeof entry.at === 'number' &&
    (entry.kind === 'deposit' ||
      entry.kind === 'bet' ||
      entry.kind === 'win' ||
      entry.kind === 'adjust') &&
    isSafeIntegerAmount(entry.amount) &&
    isSafeIntegerAmount(entry.balanceAfter)
  )
}

export interface EconomyOptions {
  /** Açılış bakiyesi; sıfırdan farklıysa açılış deposit kaydı yazılır. */
  initialBalance?: number
  /** Verilmezse globalThis.localStorage (varsa) kullanılır. */
  storage?: StorageLike | null
  /** Deterministik saat enjeksiyonu (testler için). */
  now?: () => number
}

export class Economy {
  private readonly entriesList: LedgerEntry[] = []
  private readonly storage: StorageLike | null
  private readonly now: () => number
  private nextEntryId = 1

  constructor(options: EconomyOptions = {}) {
    const initialBalance = options.initialBalance ?? 0
    if (!Number.isSafeInteger(initialBalance) || initialBalance < 0) {
      throw new RangeError('açılış bakiyesi negatif olmayan tam sayı olmalı')
    }
    this.storage = options.storage === undefined ? defaultStorage() : options.storage
    this.now = options.now ?? (() => Date.now())
    if (initialBalance > 0) {
      this.append('deposit', initialBalance, undefined, { opening: true })
    }
  }

  get balance(): number {
    const last = this.entriesList[this.entriesList.length - 1]
    return last ? last.balanceAfter : 0
  }

  get entries(): readonly LedgerEntry[] {
    return this.entriesList
  }

  deposit(amount: number, meta?: Record<string, unknown>): LedgerEntry {
    this.requirePositive(amount)
    return this.append('deposit', amount, undefined, meta)
  }

  /** Bahsi deftere yazar. Yetersiz bakiye reddedilir (bahis kapısı). */
  placeBet(amount: number, game?: string, meta?: Record<string, unknown>): LedgerEntry {
    this.requirePositive(amount)
    if (amount > this.balance) {
      throw new Error(
        `yetersiz bakiye: bahis ${amount}, bakiye ${this.balance}`,
      )
    }
    return this.append('bet', -amount, game, meta)
  }

  /**
   * Kazancı TAM olarak deftere yazar. Bakiyeye göre kırpma yoktur:
   * ödeme neyse o kadar eklenir.
   */
  creditWin(amount: number, game?: string, meta?: Record<string, unknown>): LedgerEntry {
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new RangeError('kazanç negatif olmayan tam sayı olmalı')
    }
    return this.append('win', amount, game, meta)
  }

  /** Tek tur: bahsi düş, ödemeyi (bahis dahil) tam olarak ekle. */
  settleRound(
    game: string,
    betAmount: number,
    payoutAmount: number,
  ): { bet: LedgerEntry; win: LedgerEntry | null; net: number } {
    const bet = this.placeBet(betAmount, game)
    const win = payoutAmount > 0 ? this.creditWin(payoutAmount, game) : null
    return { bet, win, net: payoutAmount - betAmount }
  }

  /** Bakiye düzeltmesi (negatifse bakiyeden düşer). */
  adjust(amount: number, reason?: string): LedgerEntry {
    if (!Number.isSafeInteger(amount) || amount === 0) {
      throw new RangeError('düzeltme sıfırdan farklı tam sayı olmalı')
    }
    if (this.balance + amount < 0) {
      throw new Error('düzeltme bakiyeyi negatife düşüremez')
    }
    return this.append('adjust', amount, undefined, reason ? { reason } : undefined)
  }

  save(): void {
    if (!this.storage) return
    const snapshot: EconomySnapshot = {
      version: SNAPSHOT_VERSION,
      nextEntryId: this.nextEntryId,
      entries: this.entriesList,
    }
    this.storage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(snapshot))
  }

  /**
   * Storage'dan yükler. Veri yoksa açılış bakiyesiyle yeni defter döner.
   * Bozuk/doğrulamadan geçmeyen veri sessizce yutulmaz: hata fırlatır.
   */
  static load(options: EconomyOptions = {}): Economy {
    const economy = new Economy({ ...options, initialBalance: 0 })
    const storage =
      options.storage === undefined ? defaultStorage() : options.storage
    if (!storage) return economy

    const raw = storage.getItem(ECONOMY_STORAGE_KEY)
    if (raw === null) {
      if ((options.initialBalance ?? 0) > 0) {
        return new Economy(options)
      }
      return economy
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new Error('ekonomi snapshot JSON olarak okunamadı')
    }
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('ekonomi snapshot nesne değil')
    }
    const snapshot = parsed as Partial<EconomySnapshot>
    if (snapshot.version !== SNAPSHOT_VERSION) {
      throw new Error(`desteklenmeyen ekonomi snapshot sürümü: ${String(snapshot.version)}`)
    }
    if (
      !Number.isSafeInteger(snapshot.nextEntryId) ||
      (snapshot.nextEntryId as number) < 1 ||
      !Array.isArray(snapshot.entries)
    ) {
      throw new Error('ekonomi snapshot alanları geçersiz')
    }

    const loaded = new Economy({ ...options, initialBalance: 0 })
    loaded.nextEntryId = snapshot.nextEntryId as number
    let runningBalance = 0
    for (const candidate of snapshot.entries) {
      if (!isValidEntry(candidate)) {
        throw new Error('ekonomi snapshot içinde geçersiz kayıt var')
      }
      runningBalance += candidate.amount
      if (runningBalance < 0) {
        throw new Error('ekonomi snapshot bakiyesi negatife düşüyor')
      }
      if (candidate.balanceAfter !== runningBalance) {
        throw new Error('ekonomi snapshot bakiye zinciri tutarsız')
      }
      loaded.entriesList.push({ ...candidate })
    }
    return loaded
  }

  /** Defteri ve kalıcı kaydı temizler. */
  reset(initialBalance = 0): void {
    this.entriesList.length = 0
    this.nextEntryId = 1
    if (initialBalance > 0) {
      this.requirePositive(initialBalance)
      this.append('deposit', initialBalance, undefined, { opening: true })
    } else {
      this.save()
    }
  }

  private requirePositive(amount: number): void {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new RangeError('tutar pozitif tam sayı olmalı')
    }
  }

  private append(
    kind: LedgerEntryKind,
    amount: number,
    game?: string,
    meta?: Record<string, unknown>,
  ): LedgerEntry {
    const balanceAfter = this.balance + amount
    if (balanceAfter < 0) {
      throw new Error('kayıt bakiyeyi negatife düşürür')
    }
    const entry: LedgerEntry = {
      id: `entry-${this.nextEntryId}`,
      at: this.now(),
      kind,
      amount,
      balanceAfter,
    }
    this.nextEntryId += 1
    if (game !== undefined) entry.game = game
    if (meta !== undefined) entry.meta = meta
    this.entriesList.push(entry)
    this.save()
    return entry
  }
}

function defaultStorage(): StorageLike | null {
  try {
    const candidate = (globalThis as { localStorage?: StorageLike }).localStorage
    return candidate ?? null
  } catch {
    return null
  }
}
