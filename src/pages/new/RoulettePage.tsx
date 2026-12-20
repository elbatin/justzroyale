/**
 * Rulet: masaya bahis koy, çark sonucu.
 *
 * Kazanan sayı core/roulette'ten (spinWheel), ödeme çarpanı da
 * totalReturnMultiplier'dan gelir. Bahisler deftere tek toplam olarak yazılır;
 * kazanç animasyon bitince bir kez eklenir.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  EUROPEAN_WHEEL_ORDER,
  isRed,
  spinWheel,
  totalReturnMultiplier,
} from '../../core/games/roulette'
import type { RouletteBet } from '../../core/games/roulette'
import { ProvablyFairRng } from '../../core/fair/rng'
import { BET_CHIPS_CENTS, Button, Panel } from '../../ui/components'
import { useUi } from '../../ui/context'
import { formatCoins } from '../../ui/format'
import { PageHeader } from '../../ui/Layout'

interface PlacedBet {
  key: string
  bet: RouletteBet
  amount: number
  label: string
}

interface SpinResult {
  winning: number
  payout: number
  staked: number
}

const POCKET_COUNT = EUROPEAN_WHEEL_ORDER.length
const SLICE_DEGREES = 360 / POCKET_COUNT
const SPIN_MS = 2850

function pocketColor(number: number): 'zero' | 'red' | 'black' {
  if (number === 0) return 'zero'
  return isRed(number) ? 'red' : 'black'
}

function slicePath(index: number): string {
  const center = 100
  const radius = 94
  const start = ((index * SLICE_DEGREES - 90) * Math.PI) / 180
  const end = (((index + 1) * SLICE_DEGREES - 90) * Math.PI) / 180
  const x1 = center + radius * Math.cos(start)
  const y1 = center + radius * Math.sin(start)
  const x2 = center + radius * Math.cos(end)
  const y2 = center + radius * Math.sin(end)
  return `M${center},${center} L${x1.toFixed(2)},${y1.toFixed(2)} A${radius},${radius} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)} Z`
}

const SLICE_FILL: Record<'zero' | 'red' | 'black', string> = {
  zero: 'var(--accent)',
  red: 'rgba(163, 59, 46, 0.8)',
  black: '#232326',
}

export function RoulettePage() {
  const { balance, serverSeed, clientSeed, nonce, setNonce, placeBet, creditWin } =
    useUi()

  const [chipCents, setChipCents] = useState(500)
  const [bets, setBets] = useState<PlacedBet[]>([])
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winning, setWinning] = useState<number | null>(null)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [message, setMessage] = useState('')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const staked = bets.reduce((sum, placed) => sum + placed.amount, 0)

  const addBet = useCallback(
    (bet: RouletteBet, label: string) => {
      if (spinning) return
      if (chipCents > balance - staked) {
        setMessage('Not enough balance for that chip.')
        return
      }
      setMessage('')
      setResult(null)
      const key = JSON.stringify(bet)
      setBets((current) => {
        const existing = current.find((placed) => placed.key === key)
        if (existing) {
          return current.map((placed) =>
            placed.key === key
              ? { ...placed, amount: placed.amount + chipCents }
              : placed,
          )
        }
        return [...current, { key, bet, amount: chipCents, label }]
      })
    },
    [spinning, chipCents, balance, staked],
  )

  const clearBets = useCallback(() => {
    if (!spinning) setBets([])
  }, [spinning])

  const spin = useCallback(async () => {
    if (spinning || bets.length === 0) {
      if (!spinning) setMessage('Place at least one bet.')
      return
    }
    try {
      placeBet(staked, 'Roulette')
    } catch {
      setMessage('Insufficient balance.')
      return
    }

    const rng = new ProvablyFairRng(serverSeed, clientSeed, nonce)
    const pocketIndex = EUROPEAN_WHEEL_ORDER.indexOf(await spinWheel(rng))
    const winningNumber = EUROPEAN_WHEEL_ORDER[pocketIndex]

    // Çarkı kazanan dilimin merkezine, en az dört tam tur atarak döndür.
    setSpinning(true)
    setResult(null)
    setWinning(null)
    setMessage('')
    setRotation((current) => {
      const target = -(pocketIndex * SLICE_DEGREES + SLICE_DEGREES / 2)
      const delta = ((target - current) % 360 + 360) % 360
      return current + 360 * 4 + delta
    })

    const payout = bets.reduce(
      (sum, placed) =>
        sum + placed.amount * totalReturnMultiplier(placed.bet, winningNumber),
      0,
    )

    timerRef.current = window.setTimeout(() => {
      setWinning(winningNumber)
      setResult({ winning: winningNumber, payout, staked })
      setBets([])
      setSpinning(false)
      setNonce(rng.consumedNonce + 1)
      if (payout > 0) {
        creditWin(payout, 'Roulette')
      }
      setMessage(
        payout > 0
          ? `Returned ${formatCoins(payout)} coins.`
          : 'No win this spin.',
      )
      timerRef.current = null
    }, SPIN_MS)
  }, [
    spinning,
    bets,
    staked,
    placeBet,
    serverSeed,
    clientSeed,
    nonce,
    setNonce,
    creditWin,
  ])

  const amountFor = (bet: RouletteBet): number | undefined =>
    bets.find((placed) => placed.key === JSON.stringify(bet))?.amount

  const cell = (bet: RouletteBet, label: string, className = '') => {
    const amount = amountFor(bet)
    return (
      <button
        type="button"
        className={`roulette-cell ${className}`}
        onClick={() => addBet(bet, label)}
        disabled={spinning}
        aria-label={
          amount ? `Bet on ${label}, ${formatCoins(amount)} placed` : `Bet on ${label}`
        }
        data-has-bet={amount ? 'true' : undefined}
      >
        {label}
      </button>
    )
  }

  return (
    <div className="u-enter">
      <PageHeader
        title="Roulette"
        eyebrow="European wheel · single zero · 37 pockets"
        actions={<span className="tag">36/37 return</span>}
      />

      <div className="roulette-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <Panel>
            <div className="wheel-wrap">
              <span className="wheel-pointer" aria-hidden="true" />
              <svg
                className="wheel-rotor"
                viewBox="0 0 200 200"
                style={{ transform: `rotate(${rotation}deg)` }}
                role="img"
                aria-label="European roulette wheel"
              >
                <circle cx="100" cy="100" r="97" fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
                {EUROPEAN_WHEEL_ORDER.map((number, index) => (
                  <path
                    key={number}
                    d={slicePath(index)}
                    fill={SLICE_FILL[pocketColor(number)]}
                    stroke="var(--bg)"
                    strokeWidth="0.6"
                  />
                ))}
                <circle cx="100" cy="100" r="10" fill="var(--bg)" stroke="var(--line-strong)" strokeWidth="1" />
              </svg>
              <div className="wheel-center">
                <span className="value">{spinning ? '·' : winning ?? '–'}</span>
                <span className="caption">{spinning ? 'Spinning' : 'Last result'}</span>
              </div>
            </div>
          </Panel>

          <div className="roulette-surface">
            <div className="roulette-grid-wrap">
              <div className="roulette-grid">
                <button
                  type="button"
                  className="roulette-cell roulette-cell--zero"
                  style={{ gridColumn: '1', gridRow: '1 / span 3' }}
                  onClick={() => addBet({ type: 'straight', number: 0 }, '0')}
                  disabled={spinning}
                  aria-label="Bet on 0"
                  data-has-bet={
                    amountFor({ type: 'straight', number: 0 }) ? 'true' : undefined
                  }
                >
                  0
                </button>
                {[0, 1, 2].map((rowIndex) =>
                  Array.from({ length: 12 }, (_, column) => {
                    const number = column * 3 + (3 - rowIndex)
                    const bet: RouletteBet = { type: 'straight', number }
                    const amount = amountFor(bet)
                    const color = pocketColor(number)
                    return (
                      <button
                        key={number}
                        type="button"
                        className={
                          color === 'red'
                            ? 'roulette-cell roulette-cell--red'
                            : 'roulette-cell roulette-cell--black'
                        }
                        onClick={() => addBet(bet, String(number))}
                        disabled={spinning}
                        aria-label={
                          amount
                            ? `Bet on ${number}, ${formatCoins(amount)} placed`
                            : `Bet on ${number}`
                        }
                        data-has-bet={amount ? 'true' : undefined}
                      >
                        {number}
                      </button>
                    )
                  }),
                )}
              </div>
            </div>

            <div className="roulette-dozens">
              {cell({ type: 'dozen', dozen: 1 }, '1st 12')}
              {cell({ type: 'dozen', dozen: 2 }, '2nd 12')}
              {cell({ type: 'dozen', dozen: 3 }, '3rd 12')}
            </div>

            <div className="roulette-outside">
              {cell({ type: 'low' }, '1–18')}
              {cell({ type: 'even' }, 'Even')}
              {cell({ type: 'red' }, 'Red', 'roulette-cell--red')}
              {cell({ type: 'black' }, 'Black', 'roulette-cell--black')}
              {cell({ type: 'odd' }, 'Odd')}
              {cell({ type: 'high' }, '19–36')}
            </div>

            <div className="roulette-dozens">
              {cell({ type: 'column', column: 1 }, '2:1')}
              {cell({ type: 'column', column: 2 }, '2:1')}
              {cell({ type: 'column', column: 3 }, '2:1')}
            </div>
          </div>
        </div>

        <aside className="game-side" aria-label="Chips and bets">
          <Panel>
            <h2 className="side-title">Chip</h2>
            <div className="chip-row">
              {BET_CHIPS_CENTS.map((cents) => (
                <button
                  key={cents}
                  type="button"
                  className="chip"
                  aria-pressed={chipCents === cents}
                  onClick={() => setChipCents(cents)}
                  disabled={spinning}
                >
                  {formatCoins(cents)}
                </button>
              ))}
            </div>

            <hr className="hairline" style={{ margin: '18px 0' }} />

            <h2 className="side-title">On the table</h2>
            {bets.length === 0 ? (
              <p className="u-muted u-small" style={{ margin: '4px 0 12px' }}>
                Tap the board to place chips.
              </p>
            ) : (
              <div className="bet-list">
                {bets.map((placed) => (
                  <div key={placed.key} className="bet-list-row">
                    <span>{placed.label}</span>
                    <span style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                      <span className="amount">{formatCoins(placed.amount)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBets((current) =>
                            current.filter((entry) => entry.key !== placed.key),
                          )
                        }
                        disabled={spinning}
                        aria-label={`Remove bet on ${placed.label}`}
                      >
                        Remove
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="bet-line" style={{ margin: '14px 0 16px' }}>
              <span>Total staked</span>
              <strong>{formatCoins(staked)}</strong>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <Button onClick={() => void spin()} disabled={spinning || bets.length === 0} size="lg">
                {spinning ? 'Spinning…' : 'Spin'}
              </Button>
              <Button variant="ghost" onClick={clearBets} disabled={spinning || bets.length === 0}>
                Clear
              </Button>
            </div>

            <p className="status-note" role="status" style={{ marginTop: 12 }}>
              {message}
            </p>
          </Panel>

          <Panel>
            <h2 className="side-title">Last spin</h2>
            <div className="bet-line">
              <span>Winning number</span>
              <strong>{result ? result.winning : '–'}</strong>
            </div>
            <div className="bet-line" style={{ marginTop: 8 }}>
              <span>Staked</span>
              <strong>{result ? formatCoins(result.staked) : '–'}</strong>
            </div>
            <div className="bet-line" style={{ marginTop: 8 }}>
              <span>Returned</span>
              <strong>{result ? formatCoins(result.payout) : '–'}</strong>
            </div>
            <div className="bet-line" style={{ marginTop: 8 }}>
              <span>Balance</span>
              <strong>{formatCoins(balance)}</strong>
            </div>
            <p className="u-small u-muted" style={{ margin: '14px 0 0' }}>
              Straight bets pay 35:1. Dozens and columns pay 2:1. Even-money bets
              pay 1:1. Zero loses every outside bet.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
