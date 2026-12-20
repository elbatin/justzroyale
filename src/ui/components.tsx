/**
 * Ortak arayüz bileşenleri.
 * Hepsi kasıtlı olarak küçük: stil sınıfları theme.css'te yaşar.
 */

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { NavLink as RouterNavLink } from 'react-router-dom'
import type { LedgerEntry } from '../core/economy'
import { formatCoins, formatTime } from './format'

// --- Buton ---

type ButtonVariant = 'primary' | 'outline' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'md' | 'lg'
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    `btn--${variant}`,
    size === 'lg' ? 'btn--lg' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return <button type={type} className={classes} {...rest} />
}

// --- Panel ---

interface PanelProps {
  children: ReactNode
  className?: string
  padded?: boolean
  as?: 'div' | 'section' | 'article'
  style?: CSSProperties
}

export function Panel({ children, className, padded = true, as = 'div', style }: PanelProps) {
  const Tag = as
  const classes = ['panel', padded ? 'panel--pad-lg' : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  return (
    <Tag className={classes} style={style}>
      {children}
    </Tag>
  )
}

// --- Etiket ---

interface TagProps {
  children: ReactNode
  tone?: 'default' | 'accent'
}

export function Tag({ children, tone = 'default' }: TagProps) {
  return (
    <span className={tone === 'accent' ? 'tag tag--accent' : 'tag'}>{children}</span>
  )
}

// --- Bölüm başlığı ---

interface SectionTitleProps {
  title: string
  aside?: string
}

export function SectionTitle({ title, aside }: SectionTitleProps) {
  return (
    <div className="u-section-title">
      <h2>{title}</h2>
      {aside ? <span>{aside}</span> : null}
    </div>
  )
}

// --- Segmented ---

interface SegmentedProps<T extends string | number> {
  label: string
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          className="segmented-option"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          disabled={disabled}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

// --- Bet controls ---

export const BET_CHIPS_CENTS: readonly number[] = [100, 500, 1000, 2500, 5000]

interface BetControlsProps {
  betCents: number
  onBetChange: (cents: number) => void
  disabled?: boolean
  canMax?: boolean
  maxCents?: number
}

export function BetControls({
  betCents,
  onBetChange,
  disabled = false,
  canMax = false,
  maxCents = 0,
}: BetControlsProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="bet-row">
        <label className="u-small u-muted" htmlFor="bet-amount">
          Bet
        </label>
        <input
          id="bet-amount"
          className="bet-input"
          inputMode="decimal"
          value={(betCents / 100).toString()}
          onChange={(event) => {
            const parsed = Number(event.target.value)
            if (Number.isFinite(parsed) && parsed >= 0) {
              onBetChange(Math.round(parsed * 100))
            }
          }}
          disabled={disabled}
          aria-describedby="bet-hint"
        />
        <button
          type="button"
          className="chip"
          onClick={() => onBetChange(maxCents)}
          disabled={disabled || !canMax || maxCents <= 0}
          aria-label="Bet maximum balance"
        >
          MAX
        </button>
      </div>
      <div className="chip-row" id="bet-hint">
        {BET_CHIPS_CENTS.map((cents) => (
          <button
            key={cents}
            type="button"
            className="chip"
            aria-pressed={betCents === cents}
            onClick={() => onBetChange(cents)}
            disabled={disabled}
          >
            {formatCoins(cents)}
          </button>
        ))}
      </div>
    </div>
  )
}

// --- Defter tablosu ---

const KIND_LABELS: Record<LedgerEntry['kind'], string> = {
  deposit: 'Deposit',
  bet: 'Bet',
  win: 'Win',
  adjust: 'Adjust',
}

interface LedgerTableProps {
  entries: readonly LedgerEntry[]
  limit?: number
  emptyText?: string
}

export function LedgerTable({
  entries,
  limit = 12,
  emptyText = 'No transactions yet.',
}: LedgerTableProps) {
  // En yeni kayıt en üstte.
  const rows = [...entries].reverse().slice(0, limit)
  if (rows.length === 0) {
    return <p className="u-muted u-small">{emptyText}</p>
  }
  return (
    <div className="table-scroll">
      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Type</th>
            <th scope="col">Game</th>
            <th scope="col" style={{ textAlign: 'right' }}>
              Amount
            </th>
            <th scope="col" style={{ textAlign: 'right' }}>
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => (
            <tr key={entry.id}>
              <td className="num" style={{ textAlign: 'left' }}>
                {formatTime(entry.at)}
              </td>
              <td className="kind">{KIND_LABELS[entry.kind]}</td>
              <td className="u-muted">{entry.game ?? '—'}</td>
              <td className={`num ${entry.amount >= 0 ? 'positive' : 'negative'}`}>
                {entry.amount >= 0 ? '+' : ''}
                {formatCoins(entry.amount)}
              </td>
              <td className="num">{formatCoins(entry.balanceAfter)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// --- Navigasyon bağlantısı ---

interface NavItemProps {
  to: string
  children: ReactNode
  end?: boolean
}

export function NavItem({ to, children, end }: NavItemProps) {
  return (
    <RouterNavLink to={to} end={end} className="nav-link">
      {children}
    </RouterNavLink>
  )
}
