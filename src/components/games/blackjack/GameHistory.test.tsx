/**
 * GameHistory Component Tests
 * **Validates: Requirements 6.1-8.16**
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import GameHistory from './GameHistory';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

describe('GameHistory', () => {
  describe('Render Tests', () => {
    it('should render empty state', () => {
      render(<GameHistory history={[]} />);
      
      expect(screen.getByText(/henüz el oynanmadı/i)).toBeInTheDocument();
    });

    it('should render history entries', () => {
      const history = [
        {
          id: '1',
          result: 'win' as const,
          betAmount: 100,
          payout: 200,
          playerTotal: 20,
          dealerTotal: 18,
          createdAt: Date.now(),
        },
        {
          id: '2',
          result: 'loss' as const,
          betAmount: 100,
          payout: 0,
          playerTotal: 18,
          dealerTotal: 20,
          createdAt: Date.now(),
        },
      ];

      render(<GameHistory history={history} />);

      expect(screen.getByText('KAZANDI')).toBeInTheDocument();
      expect(screen.getByText('KAYBETTİ')).toBeInTheDocument();
    });

    it('should display player and dealer totals', () => {
      const history = [
        {
          id: '1',
          result: 'win' as const,
          betAmount: 100,
          payout: 200,
          playerTotal: 20,
          dealerTotal: 18,
          createdAt: Date.now(),
        },
      ];

      render(<GameHistory history={history} />);
      
      expect(screen.getByText(/20 vs 18/)).toBeInTheDocument();
    });

    it('should display net result', () => {
      const history = [
        {
          id: '1',
          result: 'win' as const,
          betAmount: 100,
          payout: 200,
          playerTotal: 20,
          dealerTotal: 18,
          createdAt: Date.now(),
        },
      ];

      render(<GameHistory history={history} />);
      
      expect(screen.getByText(/\+100/)).toBeInTheDocument();
    });

    it('should render blackjack result', () => {
      const history = [
        {
          id: '1',
          result: 'blackjack' as const,
          betAmount: 100,
          payout: 250,
          playerTotal: 21,
          dealerTotal: 20,
          createdAt: Date.now(),
        },
      ];

      render(<GameHistory history={history} />);
      
      expect(screen.getByText(/blackjack/i)).toBeInTheDocument();
    });

    it('should limit to 10 most recent entries', () => {
      const history = Array.from({ length: 15 }, (_, i) => ({
        id: `${i}`,
        result: 'win' as const,
        betAmount: 100,
        payout: 200,
        playerTotal: 20,
        dealerTotal: 18,
        createdAt: Date.now() - i * 1000,
      }));

      const { container } = render(<GameHistory history={history} />);
      
      const entries = container.querySelectorAll('.bg-gray-900');
      expect(entries.length).toBe(10);
    });
  });
});
