/**
 * Ana ekran: bakiye, üç oyun kartı, son işlemler.
 */

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LedgerTable, Panel, SectionTitle, Tag } from '../../ui/components'
import { useUi } from '../../ui/context'
import { formatCoins } from '../../ui/format'
import { ArrowRightIcon, BallIcon, CardsIcon, WheelIcon } from '../../ui/icons'

interface GameCardInfo {
  to: string
  title: string
  blurb: string
  detail: string
  icon: ReactNode
}

const GAMES: GameCardInfo[] = [
  {
    to: '/new/blackjack',
    title: 'Blackjack',
    blurb: 'Chase twenty-one against the house dealer. Hit, stand or double.',
    detail: '3:2 on naturals',
    icon: <CardsIcon />,
  },
  {
    to: '/new/plinko',
    title: 'Plinko',
    blurb: 'Drop a ball and let the rows decide. Twelve or sixteen rows.',
    detail: '99% target RTP',
    icon: <BallIcon />,
  },
  {
    to: '/new/roulette',
    title: 'Roulette',
    blurb: 'Single-zero European wheel. Inside and outside bets.',
    detail: '36/37 return',
    icon: <WheelIcon />,
  },
]

export function LobbyPage() {
  const { balance, economy } = useUi()

  return (
    <div className="u-enter">
      <section className="lobby-hero">
        <Tag tone="accent">Single-player table</Tag>
        <h1 className="u-display">
          Three games.
          <br />
          One honest ledger.
        </h1>
        <p className="u-lede">
          Every round is settled by a provably fair shuffle you can verify. Start
          with a thousand coins on the house.
        </p>
      </section>

      <section className="balance-block" aria-label="Balance">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="u-eyebrow">Balance</p>
          <p className="amount">
            {formatCoins(balance)}
            <small>coins</small>
          </p>
        </div>
        <Link to="/new/fairness" className="btn btn--outline">
          Fairness
          <ArrowRightIcon />
        </Link>
      </section>

      <section className="lobby-section" aria-label="Games">
        <SectionTitle title="Tables" aside="Pick a game" />
        <div className="game-grid">
          {GAMES.map((game) => (
            <Link key={game.to} to={game.to} className="game-card">
              <div className="game-card-art" aria-hidden="true">
                {game.icon}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3>{game.title}</h3>
                <p>{game.blurb}</p>
              </div>
              <div className="game-card-foot">
                <span>{game.detail}</span>
                <span className="go">Play</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="lobby-section" aria-label="Recent transactions">
        <SectionTitle title="Recent activity" aside="From your ledger" />
        <Panel>
          <LedgerTable entries={economy.entries} limit={8} />
        </Panel>
      </section>
    </div>
  )
}
