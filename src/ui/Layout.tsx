/**
 * Yeni arayüzün kabuğu: üst başlık + navigasyon (mobilde alt bar) + içerik.
 */

import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { NavItem } from './components'
import { formatCoins } from './format'
import { useUi } from './context'

function BalanceChip() {
  const { balance } = useUi()
  return (
    <div className="balance-chip" aria-label="Balance">
      <strong>{formatCoins(balance)}</strong>
      <span>coins</span>
    </div>
  )
}

export function Layout() {
  return (
    <div className="royale">
      <header className="royale-header">
        <div className="royale-header-inner">
          <NavItem to="/new" end>
            <span className="royale-brand">Justz Royale</span>
          </NavItem>
          <nav className="royale-nav" aria-label="Primary">
            <NavItem to="/new" end>
              Lobby
            </NavItem>
            <NavItem to="/new/blackjack">Blackjack</NavItem>
            <NavItem to="/new/plinko">Plinko</NavItem>
            <NavItem to="/new/roulette">Roulette</NavItem>
            <NavItem to="/new/fairness">Fairness</NavItem>
          </nav>
          <BalanceChip />
        </div>
      </header>
      <main className="royale-main">
        <Outlet />
      </main>
    </div>
  )
}

/** Sayfa üstü başlık: tek satır başlık + sağda aksiyon alanı. */
export function PageHeader({
  title,
  eyebrow,
  actions,
  children,
}: {
  title: string
  eyebrow?: string
  actions?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="game-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {eyebrow ? <p className="u-eyebrow">{eyebrow}</p> : null}
        <h1 className="u-display">{title}</h1>
        {children}
      </div>
      {actions}
    </div>
  )
}
