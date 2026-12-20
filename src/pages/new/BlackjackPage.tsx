/**
 * Blackjack masası: bahis seç, kart dağıt, hit/stand/double, sonuç.
 *
 * Kart dağıtımı, el değeri ve ödeme core/blackjack'ten gelir; burada
 * yalnızca tur akışı ve gösterim var. Klavye: H hit, S stand, D double,
 * Enter/Space dağıt.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Shoe,
  handValue,
  isBlackjack,
  playDealer,
  settlementPayout,
} from '../../core/games/blackjack'
import type { Card, RoundOutcome } from '../../core/games/blackjack'
import { ProvablyFairRng } from '../../core/fair/rng'
import { Button, BetControls, Panel, Tag } from '../../ui/components'
import { useUi } from '../../ui/context'
import { formatCoins } from '../../ui/format'
import { PlayingCard } from '../../ui/PlayingCard'
import { PageHeader } from '../../ui/Layout'
import { Link } from 'react-router-dom'

type Phase = 'idle' | 'player' | 'done'

interface TableState {
  phase: Phase
  playerCards: Card[]
  dealerCards: Card[]
  /** Turda riske giren toplam bahis (double ile iki katı). */
  bet: number
  doubled: boolean
  outcome: RoundOutcome | null
  payout: number
  busy: boolean
  message: string
}

const EMPTY_TABLE: TableState = {
  phase: 'idle',
  playerCards: [],
  dealerCards: [],
  bet: 0,
  doubled: false,
  outcome: null,
  payout: 0,
  busy: false,
  message: '',
}

const OUTCOME_LABELS: Record<RoundOutcome, string> = {
  blackjack: 'Blackjack',
  win: 'You win',
  lose: 'Dealer wins',
  push: 'Push',
  bust: 'Bust',
}

export function BlackjackPage() {
  const {
    balance,
    serverSeed,
    clientSeed,
    nonce,
    setNonce,
    placeBet,
    creditWin,
  } = useUi()

  const [betCents, setBetCents] = useState(1000)
  const [table, setTable] = useState<TableState>(EMPTY_TABLE)
  const shoeRef = useRef<Shoe | null>(null)
  const rngRef = useRef<ProvablyFairRng | null>(null)
  // Async turlarda çift tıklama/tuş yarışını engelleyen kilit.
  const busyRef = useRef(false)

  const dealerHidden =
    table.phase !== 'done' && table.dealerCards.length === 2

  const playerTotal = useMemo(
    () => (table.playerCards.length > 0 ? handValue(table.playerCards) : null),
    [table.playerCards],
  )

  const dealerVisibleTotal = useMemo(() => {
    if (table.dealerCards.length === 0) return null
    if (dealerHidden) return handValue(table.dealerCards.slice(0, 1))
    return handValue(table.dealerCards)
  }, [table.dealerCards, dealerHidden])

  /** Turu kapat: ödemeyi deftere yaz, nonce'u kaydet, kartları aç. */
  const finishRound = useCallback(
    (outcome: RoundOutcome, bet: number, dealerCards: Card[], playerCards: Card[]) => {
      const payout = settlementPayout(outcome, bet)
      if (payout > 0) {
        creditWin(payout, 'Blackjack')
      }
      const consumed = rngRef.current?.consumedNonce
      if (consumed !== undefined) {
        // Sonraki tur tüketilmiş digest'i tekrar kullanmasın.
        setNonce(consumed + 1)
      }
      busyRef.current = false
      setTable((current) => ({
        ...current,
        phase: 'done',
        busy: false,
        dealerCards,
        playerCards,
        outcome,
        payout,
        message:
          payout > 0
            ? `Returned ${formatCoins(payout)} coins.`
            : 'No return this hand.',
      }))
    },
    [creditWin, setNonce],
  )

  const deal = useCallback(async () => {
    if (busyRef.current || table.phase !== 'idle') return
    if (betCents <= 0) {
      setTable((current) => ({ ...current, message: 'Set a bet first.' }))
      return
    }
    if (betCents > balance) {
      setTable((current) => ({ ...current, message: 'Insufficient balance.' }))
      return
    }
    busyRef.current = true

    const rng = new ProvablyFairRng(serverSeed, clientSeed, nonce)
    rngRef.current = rng
    const shoe = new Shoe(rng)
    shoeRef.current = shoe

    try {
      placeBet(betCents, 'Blackjack')
    } catch {
      busyRef.current = false
      setTable((current) => ({ ...current, message: 'Insufficient balance.' }))
      return
    }

    const playerCards = [await shoe.draw(), await shoe.draw()]
    const dealerCards = [await shoe.draw(), await shoe.draw()]

    setTable({
      phase: 'player',
      playerCards,
      dealerCards,
      bet: betCents,
      doubled: false,
      outcome: null,
      payout: 0,
      busy: false,
      message: '',
    })

    // Doğal blackjack: tur hemen kapanır.
    const playerNatural = isBlackjack(playerCards)
    const dealerNatural = isBlackjack(dealerCards)
    if (playerNatural || dealerNatural) {
      let outcome: RoundOutcome
      if (playerNatural && dealerNatural) outcome = 'push'
      else if (playerNatural) outcome = 'blackjack'
      else outcome = 'lose'
      finishRound(outcome, betCents, dealerCards, playerCards)
    }
  }, [table.busy, table.phase, betCents, balance, serverSeed, clientSeed, nonce, placeBet, finishRound])

  const hit = useCallback(async () => {
    const shoe = shoeRef.current
    if (!shoe || table.phase !== 'player' || busyRef.current) return
    busyRef.current = true
    setTable((current) => ({ ...current, busy: true }))
    const playerCards = [...table.playerCards, await shoe.draw()]
    if (handValue(playerCards) > 21) {
      finishRound('bust', table.bet, table.dealerCards, playerCards)
      return
    }
    busyRef.current = false
    setTable((current) => ({ ...current, playerCards, busy: false }))
  }, [table, finishRound])

  const stand = useCallback(async () => {
    const shoe = shoeRef.current
    if (!shoe || table.phase !== 'player' || busyRef.current) return
    busyRef.current = true
    setTable((current) => ({ ...current, busy: true }))
    const dealerCards = await playDealer(shoe, [...table.dealerCards])
    const playerTotal = handValue(table.playerCards)
    const dealerTotal = handValue(dealerCards)
    let outcome: RoundOutcome
    if (dealerTotal > 21 || playerTotal > dealerTotal) outcome = 'win'
    else if (playerTotal === dealerTotal) outcome = 'push'
    else outcome = 'lose'
    finishRound(outcome, table.bet, dealerCards, table.playerCards)
  }, [table, finishRound])

  const canDouble =
    table.phase === 'player' &&
    table.playerCards.length === 2 &&
    !table.busy &&
    balance >= table.bet

  const double = useCallback(async () => {
    const shoe = shoeRef.current
    if (!shoe || !canDouble || busyRef.current) return
    busyRef.current = true
    setTable((current) => ({ ...current, busy: true }))
    try {
      placeBet(table.bet, 'Blackjack')
    } catch {
      busyRef.current = false
      setTable((current) => ({ ...current, busy: false, message: 'Insufficient balance.' }))
      return
    }
    const doubledBet = table.bet * 2
    const playerCards = [...table.playerCards, await shoe.draw()]
    if (handValue(playerCards) > 21) {
      finishRound('bust', doubledBet, table.dealerCards, playerCards)
      return
    }
    const dealerCards = await playDealer(shoe, [...table.dealerCards])
    const playerTotal = handValue(playerCards)
    const dealerTotal = handValue(dealerCards)
    let outcome: RoundOutcome
    if (dealerTotal > 21 || playerTotal > dealerTotal) outcome = 'win'
    else if (playerTotal === dealerTotal) outcome = 'push'
    else outcome = 'lose'
    setTable((current) => ({ ...current, doubled: true }))
    finishRound(outcome, doubledBet, dealerCards, playerCards)
  }, [canDouble, table, placeBet, finishRound])

  const nextHand = useCallback(() => {
    setTable(EMPTY_TABLE)
  }, [])

  // Klavye kısayolları (input alanına odaklanmışken devre dışı).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return
      }
      const key = event.key.toLowerCase()
      if (table.phase === 'idle' && (key === 'enter' || key === ' ')) {
        event.preventDefault()
        void deal()
      } else if (table.phase === 'done' && key === 'n') {
        nextHand()
      } else if (table.phase === 'player') {
        if (key === 'h') void hit()
        else if (key === 's') void stand()
        else if (key === 'd' && canDouble) void double()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [table.phase, deal, hit, stand, double, canDouble, nextHand])

  const inHand = table.phase === 'player'

  return (
    <div className="u-enter">
      <PageHeader
        title="Blackjack"
        eyebrow="Six decks · dealer stands on 17 · blackjack pays 3:2"
        actions={<Tag>Single seat</Tag>}
      />

      <div className="game-layout">
        <section className="table-surface" aria-label="Blackjack table">
          <div className="hand-zone">
            <div className="hand-label">
              Dealer
              {dealerVisibleTotal !== null ? (
                <span className="total">{dealerVisibleTotal}</span>
              ) : null}
            </div>
            <div className="hand-cards">
              {table.dealerCards.length === 0 ? (
                <>
                  <div className="card-slot" />
                  <div className="card-slot" />
                </>
              ) : (
                table.dealerCards.map((card, index) => (
                  <PlayingCard
                    key={`dealer-${index}`}
                    card={card}
                    hidden={dealerHidden && index === 1}
                  />
                ))
              )}
            </div>
          </div>

          <div className="hand-zone">
            <div className="hand-label">
              You
              {playerTotal !== null ? <span className="total">{playerTotal}</span> : null}
            </div>
            <div className="hand-cards">
              {table.playerCards.length === 0 ? (
                <>
                  <div className="card-slot" />
                  <div className="card-slot" />
                </>
              ) : (
                table.playerCards.map((card, index) => (
                  <PlayingCard key={`player-${index}`} card={card} />
                ))
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="result-line" aria-live="polite">
              {table.outcome ? (
                <>
                  <strong>{OUTCOME_LABELS[table.outcome]}</strong>
                  <span className={table.payout > 0 ? '' : 'loss'}>
                    {table.payout > 0
                      ? `+${formatCoins(table.payout - table.bet)} net`
                      : `-${formatCoins(table.bet)}`}
                  </span>
                </>
              ) : (
                <span className="u-muted">
                  {table.phase === 'player'
                    ? 'Your move.'
                    : 'Place a bet and deal.'}
                </span>
              )}
            </div>

            {inHand ? (
              <div className="action-row">
                <Button onClick={() => void hit()} disabled={table.busy}>
                  Hit <kbd>H</kbd>
                </Button>
                <Button variant="outline" onClick={() => void stand()} disabled={table.busy}>
                  Stand <kbd>S</kbd>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void double()}
                  disabled={!canDouble}
                >
                  Double <kbd>D</kbd>
                </Button>
              </div>
            ) : (
              <div className="action-row">
                {table.phase === 'done' ? (
                  <Button onClick={nextHand}>
                    Next hand <kbd>N</kbd>
                  </Button>
                ) : (
                  <Button onClick={() => void deal()} disabled={table.busy}>
                    Deal <kbd>⏎</kbd>
                  </Button>
                )}
              </div>
            )}

            <p className="status-note" role="status">
              {table.message}
            </p>
          </div>
        </section>

        <aside className="game-side" aria-label="Bet and rules">
          <Panel>
            <h2 className="side-title">Your bet</h2>
            <div style={{ paddingBottom: 16 }}>
              <BetControls
                betCents={betCents}
                onBetChange={setBetCents}
                disabled={inHand || table.busy}
                canMax={balance > 0}
                maxCents={balance}
              />
            </div>
            <hr className="hairline" style={{ margin: '4px 0 16px' }} />
            <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="bet-line">
                <dt>Balance</dt>
                <dd style={{ margin: 0 }}>
                  <strong>{formatCoins(balance)}</strong>
                </dd>
              </div>
              <div className="bet-line">
                <dt>In play</dt>
                <dd style={{ margin: 0 }}>
                  <strong>{formatCoins(table.bet)}</strong>
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel>
            <h2 className="side-title">Rules</h2>
            <ul
              className="u-small u-muted"
              style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <li>Six-deck shoe, reshuffled when empty.</li>
              <li>Dealer stands on all 17s.</li>
              <li>Blackjack pays 3:2. Push returns your bet.</li>
              <li>Double is available on your first two cards only.</li>
            </ul>
            <p style={{ margin: '14px 0 0' }}>
              <Link to="/new/fairness" className="u-small" style={{ color: 'var(--accent)' }}>
                How cards are shuffled
              </Link>
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
