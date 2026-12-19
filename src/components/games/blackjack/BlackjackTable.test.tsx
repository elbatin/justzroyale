/**
 * Blackjack Table Component Tests
 * **Validates: Requirements 6.1-8.16**
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BlackjackTable from './BlackjackTable';
import type { Card } from '../../../types';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

const mockCard = (value: string, suit: 'hearts' | 'diamonds' | 'clubs' | 'spades'): Card => ({
  value,
  suit,
  numericValue: value === 'A' ? 11 : ['J', 'Q', 'K'].includes(value) ? 10 : parseInt(value),
});

describe('BlackjackTable', () => {
  const mockProps = {
    userId: 'user123',
    balance: 10000,
    isVip: false,
    onStartHand: vi.fn(),
    onHit: vi.fn(),
    onStand: vi.fn(),
    onDoubleDown: vi.fn(),
    onSplit: vi.fn(),
    onInsurance: vi.fn(),
    history: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Render Tests', () => {
    it('should render betting phase initially', () => {
      render(<BlackjackTable {...mockProps} />);
      
      expect(screen.getByText(/bahsinizi seçin/i)).toBeInTheDocument();
      expect(screen.getByText(/kurpiyer/i)).toBeInTheDocument();
      expect(screen.getByText(/oyuncu/i)).toBeInTheDocument();
    });

    it('should render with VIP status', () => {
      render(<BlackjackTable {...mockProps} isVip={true} />);
      
      expect(screen.getByText(/kurpiyer/i)).toBeInTheDocument();
    });

    it('should display balance', () => {
      render(<BlackjackTable {...mockProps} balance={5000} />);
      
      expect(screen.getAllByText(/5,000/).length).toBeGreaterThan(0);
    });
  });

  describe('User Interaction Tests', () => {
    it('should handle bet placement', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockResolvedValue({
        playerCards: [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('A', 'spades')],
        playerTotal: 20,
        dealerTotal: 18,
        canHit: true,
        canStand: true,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
      });

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(mockProps.onStartHand).toHaveBeenCalled();
      });
    });

    it('should handle hit action', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockResolvedValue({
        playerCards: [mockCard('5', 'hearts'), mockCard('6', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('A', 'spades')],
        playerTotal: 11,
        dealerTotal: 18,
        canHit: true,
        canStand: true,
        canDoubleDown: true,
        canSplit: false,
        canInsurance: false,
      });

      mockProps.onHit.mockResolvedValue({
        playerCards: [mockCard('5', 'hearts'), mockCard('6', 'diamonds'), mockCard('9', 'clubs')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('A', 'spades')],
        playerTotal: 20,
        dealerTotal: 18,
        canHit: false,
        canStand: true,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
      });

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /hit/i })).toBeInTheDocument();
      });

      const hitButton = screen.getByRole('button', { name: /hit/i });
      await user.click(hitButton);

      await waitFor(() => {
        expect(mockProps.onHit).toHaveBeenCalled();
      });
    });

    it('should handle stand action', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockResolvedValue({
        playerCards: [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('A', 'spades')],
        playerTotal: 20,
        dealerTotal: 18,
        canHit: true,
        canStand: true,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
      });

      mockProps.onStand.mockResolvedValue({
        playerCards: [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('A', 'spades'), mockCard('5', 'hearts')],
        playerTotal: 20,
        dealerTotal: 23,
        canHit: false,
        canStand: false,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
        result: 'win',
        payout: 200,
      });

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /stand/i })).toBeInTheDocument();
      });

      const standButton = screen.getByRole('button', { name: /stand/i });
      await user.click(standButton);

      await waitFor(() => {
        expect(mockProps.onStand).toHaveBeenCalled();
      });
    });
  });

  describe('Result Display Tests', () => {
    it('should display win result', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockResolvedValue({
        playerCards: [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('K', 'spades')],
        playerTotal: 20,
        dealerTotal: 17,
        canHit: false,
        canStand: false,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
        result: 'win',
        payout: 200,
      });

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(screen.getByText(/kazandiniz/i)).toBeInTheDocument();
        expect(screen.getByText(/\+200/)).toBeInTheDocument();
      });
    });

    it('should display blackjack result', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockResolvedValue({
        playerCards: [mockCard('A', 'hearts'), mockCard('K', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('K', 'spades')],
        playerTotal: 21,
        dealerTotal: 17,
        canHit: false,
        canStand: false,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
        result: 'blackjack',
        payout: 250,
      });

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(screen.getByText(/blackjack/i)).toBeInTheDocument();
      });
    });

    it('should display new hand button after result', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockResolvedValue({
        playerCards: [mockCard('K', 'hearts'), mockCard('Q', 'diamonds')],
        dealerCards: [mockCard('7', 'clubs'), mockCard('K', 'spades')],
        playerTotal: 20,
        dealerTotal: 17,
        canHit: false,
        canStand: false,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
        result: 'win',
        payout: 200,
      });

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'YENİ EL' })).toBeInTheDocument();
      });
    });
  });

  describe('Disabled States', () => {
    it('should disable actions when loading', async () => {
      const user = userEvent.setup();
      mockProps.onStartHand.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<BlackjackTable {...mockProps} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      // Button should be disabled during loading
      expect(dealButton).toBeDisabled();
    });
  });
});
