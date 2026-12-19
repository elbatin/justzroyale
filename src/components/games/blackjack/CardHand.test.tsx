/**
 * CardHand Component Tests
 * **Validates: Requirements 6.1-8.16**
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import CardHand from './CardHand';
import type { Card } from '../../../types';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

const mockCard = (value: string, suit: 'hearts' | 'diamonds' | 'clubs' | 'spades'): Card => ({
  value,
  suit,
  numericValue: value === 'A' ? 11 : ['J', 'Q', 'K'].includes(value) ? 10 : parseInt(value),
});

describe('CardHand', () => {
  describe('Render Tests', () => {
    it('should render cards', () => {
      const cards = [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')];
      render(<CardHand cards={cards} />);

      expect(screen.getAllByText('K').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Q').length).toBeGreaterThanOrEqual(1);
    });

    it('should render label', () => {
      const cards = [mockCard('K', 'hearts')];
      render(<CardHand cards={cards} label="PLAYER" />);
      
      expect(screen.getByText('PLAYER')).toBeInTheDocument();
    });

    it('should render total', () => {
      const cards = [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')];
      render(<CardHand cards={cards} total={20} />);
      
      expect(screen.getByText('20')).toBeInTheDocument();
    });

    it('should hide second card for dealer', () => {
      const cards = [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')];
      const { container } = render(<CardHand cards={cards} isDealer hideSecondCard total={17} />);

      expect(screen.getByText('?')).toBeInTheDocument();
      // Face-down back uses blue ring + diamond pattern (not legacy bg-blue-900)
      expect(container.querySelector('[class*="border-blue-500"]')).toBeInTheDocument();
    });
  });

  describe('Card Styling', () => {
    it('should render red suits correctly', () => {
      const cards = [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')];
      render(<CardHand cards={cards} />);

      expect(screen.getAllByText('♥').length).toBeGreaterThan(0);
      expect(screen.getAllByText('♦').length).toBeGreaterThan(0);
    });

    it('should render black suits correctly', () => {
      const cards = [mockCard('K', 'clubs'), mockCard('Q', 'spades')];
      render(<CardHand cards={cards} />);

      expect(screen.getAllByText('♣').length).toBeGreaterThan(0);
      expect(screen.getAllByText('♠').length).toBeGreaterThan(0);
    });
  });
});
