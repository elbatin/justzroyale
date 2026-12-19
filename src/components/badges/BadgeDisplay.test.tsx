import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import BadgeDisplay from './BadgeDisplay';

describe('BadgeDisplay', () => {
  const earnedBadge = {
    id: 'test_badge',
    name: 'Test Badge',
    description: 'Test description',
    category: 'game' as const,
    iconUrl: '/test.svg',
    isEarned: true,
    earnedAt: Date.now(),
  };

  const lockedBadge = {
    ...earnedBadge,
    isEarned: false,
    earnedAt: undefined,
  };

  it('renders earned badge with full color', () => {
    render(<BadgeDisplay badge={earnedBadge} />);
    expect(screen.getByText('Test Badge')).toBeInTheDocument();
  });

  it('renders locked badge with grayscale', () => {
    render(<BadgeDisplay badge={lockedBadge} />);
    expect(screen.getByText('Test Badge')).toBeInTheDocument();
  });

  it('shows details when showDetails is true', () => {
    render(<BadgeDisplay badge={earnedBadge} showDetails />);
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });

  it('displays earned date for earned badges', () => {
    render(<BadgeDisplay badge={earnedBadge} showDetails />);
    expect(screen.getByText(/Kazanıldı:/)).toBeInTheDocument();
  });
});
