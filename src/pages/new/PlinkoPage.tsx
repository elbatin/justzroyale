/**
 * Plinko: bahis + sıra seçimi, top animasyonu, binom sonuçları.
 *
 * Düşüş yolu ve çarpan core/plinko'dan gelir (dropBall). Buradaki tek
 * hesap, çarpanın cent'e yuvarlanmasıdır; bakiyeye göre kırpma yoktur.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  PLINKO_PAYOUTS,
  binomialProbabilities,
  dropBall,
} from '../../core/games/plinko'
import type { PlinkoRows } from '../../core/games/plinko'
import { ProvablyFairRng } from '../../core/fair/rng'
import { Button, BetControls, Panel, Segmented } from '../../ui/components'
import { useUi } from '../../ui/context'
import { formatCoins, formatMultiplier } from '../../ui/format'
import { PageHeader } from '../../ui/Layout'

interface BallPosition {
  x: number
  y: number
}

interface LastDrop {
  slot: number
  multiplier: number
  payout: number
  bet: number
}

const ROW_OPTIONS: ReadonlyArray<{ value: PlinkoRows; label: string }> = [
  { value: 12, label: '12 rows' },
  { value: 16, label: '16 rows' },
]

/** Peg satırı r'de i. peg'in yatay konumu (yüzde). */
function pegX(rows: number, row: number, index: number): number {
  return (((index + 0.5) + (rows - row) / 2) / (rows + 1)) * 100
}

function pegY(rows: number, row: number): number {
  return 8 + (row * 74) / rows
}

export function PlinkoPage() {
  const { balance, serverSeed, clientSeed, nonce, setNonce, placeBet, creditWin } =
    useUi()

  const [betCents, setBetCents] = useState(500)
  const [rows, setRows] = useState<PlinkoRows>(12)
  const [ball, setBall] = useState<BallPosition | null>(null)
  const [hitSlot, setHitSlot] = useState<number | null>(null)
  const [lastDrop, setLastDrop] = useState<LastDrop | null>(null)
  const [dropping, setDropping] = useState(false)
  const [message, setMessage] = useState('')
  const timersRef = useRef<number[]>([])

  const payouts = PLINKO_PAYOUTS[rows]
  const probabilities = binomialProbabilities(rows)

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer)
    }
  }, [])

  const drop = useCallback(async () => {
    if (dropping) return
    if (betCents <= 0) {
      setMessage('Set a bet first.')
      return
    }
    if (betCents > balance) {
      setMessage('Insufficient balance.')
      return
    }

    const rng = new ProvablyFairRng(serverSeed, clientSeed, nonce)
    const result = await dropBall(rng, rows)

    try {
      placeBet(betCents, 'Plinko')
    } catch {
      setMessage('Insufficient balance.')
      return
    }

    setDropping(true)
    setHitSlot(null)
    setLastDrop(null)
    setMessage('')

    // Animasyon: her satırda topun x'i sağa çarpma sayısına göre kayar.
    let rightCount = 0
    const stepCount = result.path.length
    for (let step = 0; step < stepCount; step += 1) {
      if (result.path[step] === 'R') rightCount += 1
      const x = pegX(rows, step, rightCount)
      const y = pegY(rows, step) + 4
      const timer = window.setTimeout(() => {
        setBall({ x, y })
      }, step * 110)
      timersRef.current.push(timer)
    }

    const finalTimer = window.setTimeout(() => {
      const slotCenter = ((result.slot + 0.5) / (rows + 1)) * 100
      setBall({ x: slotCenter, y: 86 })
      setHitSlot(result.slot)

      // Çarpan uygulanır; cent'e yuvarlama tek kayıp kaynağıdır.
      const payout = Math.round(betCents * result.multiplier)
      if (payout > 0) {
        creditWin(payout, 'Plinko')
      }
      setNonce(rng.consumedNonce + 1)
      setLastDrop({
        slot: result.slot,
        multiplier: result.multiplier,
        payout,
        bet: betCents,
      })
      setDropping(false)
      setMessage(
        payout > 0
          ? `Landed on ${formatMultiplier(result.multiplier)}.`
          : 'No return this drop.',
      )
    }, stepCount * 110 + 160)
    timersRef.current.push(finalTimer)
  }, [
    dropping,
    betCents,
    balance,
    rows,
    serverSeed,
    clientSeed,
    nonce,
    placeBet,
    creditWin,
    setNonce,
  ])

  const pegs: Array<{ x: number; y: number; key: string }> = []
  for (let row = 0; row < rows; row += 1) {
    for (let index = 0; index <= row; index += 1) {
      pegs.push({
        x: pegX(rows, row, index),
        y: pegY(rows, row),
        key: `${row}-${index}`,
      })
    }
  }

  const expectedValue = probabilities.reduce(
    (sum, probability, slot) => sum + probability * payouts[slot],
    0,
  )

  return (
    <div className="u-enter">
      <PageHeader
        title="Plinko"
        eyebrow="Binomial drop · symmetric payouts"
        actions={
          <Segmented
            label="Rows"
            options={ROW_OPTIONS}
            value={rows}
            onChange={(value) => {
              if (!dropping) {
                setRows(value)
                setBall(null)
                setHitSlot(null)
                setLastDrop(null)
              }
            }}
            disabled={dropping}
          />
        }
      />

      <div className="game-layout">
        <Panel>
          <div className="plinko-board" aria-label="Plinko board">
            {pegs.map((peg) => (
              <span
                key={peg.key}
                className="plinko-peg"
                style={{ left: `${peg.x}%`, top: `${peg.y}%` }}
              />
            ))}
            {ball ? (
              <span
                className="plinko-ball"
                style={{ left: `${ball.x}%`, top: `${ball.y}%` }}
              />
            ) : null}
          </div>

          <div className="plinko-slots-scroll">
            <div
              className="plinko-slots"
              style={{ gridTemplateColumns: `repeat(${rows + 1}, minmax(0, 1fr))` }}
            >
              {payouts.map((multiplier, slot) => (
                <div
                  key={slot}
                  className={
                    hitSlot === slot ? 'plinko-slot plinko-slot--hit' : 'plinko-slot'
                  }
                >
                  {formatMultiplier(multiplier)}
                </div>
              ))}
            </div>
          </div>

          <p
            className="status-note"
            role="status"
            style={{ marginTop: 16 }}
            data-tone={lastDrop && lastDrop.payout > 0 ? 'win' : undefined}
          >
            {message}
          </p>
        </Panel>

        <aside className="game-side" aria-label="Bet and odds">
          <Panel>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h2 className="side-title">Your bet</h2>
                <BetControls
                  betCents={betCents}
                  onBetChange={setBetCents}
                  disabled={dropping}
                  canMax={balance > 0}
                  maxCents={balance}
                />
              </div>
              <Button onClick={() => void drop()} disabled={dropping} size="lg">
                {dropping ? 'Dropping…' : 'Drop ball'}
              </Button>
              {lastDrop ? (
                <div className="bet-line">
                  <span>
                    Slot {lastDrop.slot} · {formatMultiplier(lastDrop.multiplier)}
                  </span>
                  <strong>
                    {lastDrop.payout > 0
                      ? `+${formatCoins(lastDrop.payout)}`
                      : `-${formatCoins(lastDrop.bet)}`}
                  </strong>
                </div>
              ) : null}
              <div className="bet-line">
                <span>Balance</span>
                <strong>{formatCoins(balance)}</strong>
              </div>
            </div>
          </Panel>

          <Panel>
            <h2 className="side-title">
              Odds · {rows} rows · EV {formatMultiplier(expectedValue)}
            </h2>
            <table className="odds-table">
              <thead>
                <tr>
                  <th scope="col">Slot</th>
                  <th scope="col" className="right">
                    Chance
                  </th>
                  <th scope="col" className="right">
                    Pays
                  </th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((multiplier, slot) => (
                  <tr key={slot}>
                    <td>{slot}</td>
                    <td className="right">
                      {(probabilities[slot] * 100).toFixed(2)}%
                    </td>
                    <td className="right">{formatMultiplier(multiplier)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
