/**
 * Faz 2 smoke testi: her yeni sayfa hatasız render oluyor mu.
 * Oyun kurallarını değil, UI ağacının açıldığını doğrular.
 */

import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { NewApp } from '../NewApp'

function renderAt(path: string) {
  // NewApp kendi Routes ağacını "/" köküne göre kurar (gerçekte "/new/*").
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NewApp />
    </MemoryRouter>,
  )
}

describe('new interface', () => {
  it('renders the lobby with balance, games and ledger', async () => {
    renderAt('/')
    expect(
      await screen.findByRole('heading', { name: /three games/i }),
    ).toBeInTheDocument()
    // Oyun adları hem navigasyonda hem oyun kartlarında geçer.
    expect(screen.getAllByRole('link', { name: /blackjack/i }).length).toBeGreaterThan(1)
    expect(screen.getAllByRole('link', { name: /plinko/i }).length).toBeGreaterThan(1)
    expect(screen.getAllByRole('link', { name: /roulette/i }).length).toBeGreaterThan(1)
    expect(screen.getByText(/recent activity/i)).toBeInTheDocument()
  })

  it('renders the blackjack table', async () => {
    renderAt('/blackjack')
    expect(
      await screen.findByRole('heading', { name: 'Blackjack', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /deal/i })).toBeInTheDocument()
  })

  it('renders the plinko board', async () => {
    renderAt('/plinko')
    expect(
      await screen.findByRole('heading', { name: 'Plinko', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /drop ball/i })).toBeInTheDocument()
  })

  it('renders the roulette table', async () => {
    renderAt('/roulette')
    expect(
      await screen.findByRole('heading', { name: 'Roulette', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /bet on 17/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /spin/i })).toBeInTheDocument()
  })

  it('renders the fairness panel', async () => {
    renderAt('/fairness')
    expect(
      await screen.findByRole('heading', { name: 'Fairness', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/client seed/i)).toBeInTheDocument()
    expect(screen.getByText(/server seed commitment/i)).toBeInTheDocument()
  })
})
