/**
 * UI durum sağlayıcısı: ekonomi defteri + provably-fair oturum tohumları.
 *
 * - Ekonomi localStorage'da yaşar (core/economy.ts snapshot'ı).
 * - Tohumlar sessionStorage'da saklanır: server seed yalnızca reveal
 *   edildikten sonra kalıcı olur; aktif seed cihazda kalmaz.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { Economy } from '../core/economy'
import type { LedgerEntry } from '../core/economy'
import { commitServerSeed, generateServerSeed } from '../core/fair/rng'

/** Açılış bakiyesi: 1,000.00 coin. */
export const OPENING_BALANCE_CENTS = 100_000

const SESSION_STORAGE_KEY = 'justzroyale.ui.session.v1'

export interface RevealedRound {
  at: number
  game: string
  serverSeed: string
  serverSeedHash: string
  clientSeed: string
  nonce: number
  outcome: string
}

interface SessionState {
  serverSeed: string
  serverSeedHash: string
  clientSeed: string
  nonce: number
  lastReveal: RevealedRound | null
}

function loadEconomy(): Economy {
  try {
    return Economy.load({ initialBalance: OPENING_BALANCE_CENTS })
  } catch {
    // Bozuk snapshot: sessizce yutma, temiz bir defterle devam et.
    const fresh = new Economy({ initialBalance: OPENING_BALANCE_CENTS })
    fresh.save()
    return fresh
  }
}

function defaultClientSeed(): string {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return `player-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

async function createSession(): Promise<SessionState> {
  const serverSeed = generateServerSeed()
  return {
    serverSeed,
    serverSeedHash: await commitServerSeed(serverSeed),
    clientSeed: defaultClientSeed(),
    nonce: 0,
    lastReveal: null,
  }
}

function loadSession(): Promise<SessionState> {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SessionState>
      if (
        typeof parsed.serverSeed === 'string' &&
        typeof parsed.serverSeedHash === 'string' &&
        typeof parsed.clientSeed === 'string' &&
        typeof parsed.nonce === 'number'
      ) {
        return Promise.resolve({
          serverSeed: parsed.serverSeed,
          serverSeedHash: parsed.serverSeedHash,
          clientSeed: parsed.clientSeed,
          nonce: parsed.nonce,
          lastReveal: parsed.lastReveal ?? null,
        })
      }
    }
  } catch {
    // Bozuk kayıt: yeni oturum kur.
  }
  return createSession()
}

function persistSession(state: SessionState): void {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage kapalıysa devam et; bu yalnızca kolaylık kaydı.
  }
}

export interface UiContextValue {
  economy: Economy
  balance: number
  /** Defter değişince artan sayaç; tüketiciler buna abone olur. */
  version: number
  serverSeed: string
  clientSeed: string
  serverSeedHash: string
  nonce: number
  lastReveal: RevealedRound | null
  setClientSeed: (seed: string) => void
  /** Oynanan turun tükettiği nonce'u kaydeder. */
  setNonce: (nonce: number) => void
  /** Bahsi deftere yazar; yetersiz bakiyede hata fırlatır. */
  placeBet: (amount: number, game: string) => LedgerEntry
  /** Kazancı deftere yazar (kırpma yok). */
  creditWin: (amount: number, game: string) => LedgerEntry
  /** Tur bitti: server seed açığa çıkar ve yeni oturum kurulur. */
  revealAndRotate: (round: Omit<RevealedRound, 'at' | 'nonce'>) => Promise<void>
}

const UiContext = createContext<UiContextValue | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [economy] = useState(loadEconomy)
  const [version, setVersion] = useState(0)
  const [session, setSession] = useState<SessionState | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadSession().then((loaded) => {
      if (!cancelled) {
        setSession(loaded)
        persistSession(loaded)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const bump = useCallback(() => {
    setVersion((current) => current + 1)
  }, [])

  const updateSession = useCallback(
    (updater: (current: SessionState) => SessionState) => {
      setSession((current) => {
        if (!current) return current
        const next = updater(current)
        persistSession(next)
        return next
      })
    },
    [],
  )

  const setClientSeed = useCallback(
    (seed: string) => {
      const trimmed = seed.trim()
      if (!trimmed) return
      updateSession((current) => ({ ...current, clientSeed: trimmed }))
    },
    [updateSession],
  )

  const setNonce = useCallback(
    (nonce: number) => {
      updateSession((current) => ({ ...current, nonce }))
    },
    [updateSession],
  )

  const placeBet = useCallback(
    (amount: number, game: string) => {
      const entry = economy.placeBet(amount, game)
      bump()
      return entry
    },
    [economy, bump],
  )

  const creditWin = useCallback(
    (amount: number, game: string) => {
      const entry = economy.creditWin(amount, game)
      bump()
      return entry
    },
    [economy, bump],
  )

  const revealAndRotate = useCallback(
    async (round: Omit<RevealedRound, 'at' | 'nonce'>) => {
      // Yeni server seed ve commitment'ı önceden üret; tek yazımla yayınla.
      const nextServerSeed = generateServerSeed()
      const nextHash = await commitServerSeed(nextServerSeed)
      updateSession((current) => ({
        ...current,
        serverSeed: nextServerSeed,
        serverSeedHash: nextHash,
        nonce: 0,
        lastReveal: { ...round, at: Date.now(), nonce: current.nonce },
      }))
    },
    [updateSession],
  )

  const value = useMemo<UiContextValue | null>(() => {
    if (!session) return null
    return {
      economy,
      balance: economy.balance,
      version,
      serverSeed: session.serverSeed,
      clientSeed: session.clientSeed,
      serverSeedHash: session.serverSeedHash,
      nonce: session.nonce,
      lastReveal: session.lastReveal,
      setClientSeed,
      setNonce,
      placeBet,
      creditWin,
      revealAndRotate,
    }
    // version: defter değişimi yeniden render için bağımlılık.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    economy,
    version,
    session,
    setClientSeed,
    setNonce,
    placeBet,
    creditWin,
    revealAndRotate,
  ])

  if (!value) {
    return <div className="royale" aria-busy="true" />
  }

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

export function useUi(): UiContextValue {
  const context = useContext(UiContext)
  if (!context) {
    throw new Error('useUi, UiProvider içinde kullanılmalı')
  }
  return context
}
