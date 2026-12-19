/**
 * Blackjack UI Component Tests
 * **Validates: Requirements 6.1-8.16**
 * 
 * This test suite covers:
 * - Component rendering
 * - User interactions
 * - Conditional rendering
 * - Disabled states
 * - Edge cases
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BlackjackTable from './BlackjackTable';
import ActionButtons from './ActionButtons';
import BettingPanel from './BettingPanel';
import CardHand from './CardHand';
import GameHistory from './GameHistory';

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, onClick, disabled, ...props }: any) => (
      <button {...props} onClick={onClick} disabled={disabled}>
        {children}
      </button>
    ),
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe('Blackjack UI Components - Validates: Requirements 6.1-8.16', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ActionButtons', () => {
    const mockCallbacks = {
      onHit: vi.fn(),
      onStand: vi.fn(),
      onDoubleDown: vi.fn(),
      onSplit: vi.fn(),
      onInsurance: vi.fn(),
    };

    it('should render all action buttons', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown
          canSplit
          canInsurance
          {...mockCallbacks}
        />
      );

      expect(screen.getByRole('button', { name: /hit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /stand/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /double/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /split/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /insurance/i })).toBeInTheDocument();
    });

    it('should disable buttons when canHit is false', () => {
      render(
        <ActionButtons
          canHit={false}
          canStand
          {...mockCallbacks}
        />
      );

      expect(screen.getByRole('button', { name: /hit/i })).toBeDisabled();
    });

    it('should call onHit when HIT button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ActionButtons
          canHit
          canStand
          {...mockCallbacks}
        />
      );

      await user.click(screen.getByRole('button', { name: /hit/i }));
      expect(mockCallbacks.onHit).toHaveBeenCalledTimes(1);
    });

    it('should call onStand when STAND button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ActionButtons
          canHit
          canStand
          {...mockCallbacks}
        />
      );

      await user.click(screen.getByRole('button', { name: /stand/i }));
      expect(mockCallbacks.onStand).toHaveBeenCalledTimes(1);
    });

    it('should not render split button when canSplit is false', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canSplit={false}
          {...mockCallbacks}
        />
      );

      expect(screen.queryByRole('button', { name: /split/i })).not.toBeInTheDocument();
    });

    it('should disable all buttons when loading', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown
          loading
          {...mockCallbacks}
        />
      );

      // When loading, HIT button shows "Yükleniyor..."
      expect(screen.getByRole('button', { name: /yükleniyor/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /stand/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /double/i })).toBeDisabled();
    });
  });

  describe('BettingPanel', () => {
    const mockOnPlaceBet = vi.fn();

    it('should render betting chips', () => {
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);

      expect(screen.getByText('50')).toBeInTheDocument();
      expect(screen.getByText('100')).toBeInTheDocument();
      expect(screen.getByText('250')).toBeInTheDocument();
    });

    it('should disable chips when balance is insufficient', () => {
      render(<BettingPanel balance={25} onPlaceBet={mockOnPlaceBet} />);

      const chip50 = screen.getByText('50').closest('button');
      expect(chip50).toBeDisabled();
    });

    it('should call onPlaceBet with correct amount', async () => {
      const user = userEvent.setup();
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);

      await user.click(screen.getByText('50'));
      await user.click(screen.getByRole('button', { name: /deal/i }));

      expect(mockOnPlaceBet).toHaveBeenCalledWith(50);
    });

    it('should disable all chips when disabled prop is true', () => {
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} disabled />);

      const chip50 = screen.getByText('50').closest('button');
      expect(chip50).toBeDisabled();
    });

    it('should show VIP chips when isVip is true', () => {
      render(<BettingPanel balance={100000} isVip onPlaceBet={mockOnPlaceBet} />);

      expect(screen.getByText('1K')).toBeInTheDocument();
      expect(screen.getByText('2.5K')).toBeInTheDocument();
    });
  });

  describe('CardHand', () => {
    const mockCards = [
      { suit: 'hearts', rank: 'A', value: 'A' },
      { suit: 'spades', rank: 'K', value: 'K' },
    ];

    it('should render cards', () => {
      render(<CardHand cards={mockCards} label="PLAYER" total={21} />);

      // Cards render with suit symbols and values
      expect(screen.getAllByText('A').length).toBeGreaterThan(0);
      expect(screen.getAllByText('K').length).toBeGreaterThan(0);
    });

    it('should display total', () => {
      render(<CardHand cards={mockCards} label="PLAYER" total={21} />);

      expect(screen.getByText('21')).toBeInTheDocument();
    });

    it('should hide second card when hideSecondCard is true', () => {
      render(<CardHand cards={mockCards} label="DEALER" total={11} isDealer hideSecondCard />);

      // First card visible with value, second card hidden
      expect(screen.getAllByText('A').length).toBeGreaterThan(0);
      expect(screen.getByText('?')).toBeInTheDocument();
    });

    it('should render label', () => {
      render(<CardHand cards={mockCards} label="DEALER" total={21} />);

      expect(screen.getByText('DEALER')).toBeInTheDocument();
    });
  });

  describe('GameHistory', () => {
    const mockHistory = [
      {
        id: '1',
        result: 'win' as const,
        betAmount: 50,
        payout: 100,
        playerTotal: 20,
        dealerTotal: 19,
        createdAt: Date.now(),
      },
      {
        id: '2',
        result: 'loss' as const,
        betAmount: 50,
        payout: 0,
        playerTotal: 18,
        dealerTotal: 21,
        createdAt: Date.now() - 1000,
      },
    ];

    it('should render history entries', () => {
      render(<GameHistory history={mockHistory} />);

      expect(screen.getByText(/kazandi/i)).toBeInTheDocument();
      expect(screen.getByText('KAYBETTİ')).toBeInTheDocument();
    });

    it('should display bet amounts', () => {
      render(<GameHistory history={mockHistory} />);

      const betAmounts = screen.getAllByText(/50/);
      expect(betAmounts.length).toBeGreaterThan(0);
    });

    it('should show empty state when no history', () => {
      render(<GameHistory history={[]} />);

      expect(screen.getByText(/henüz el oynanmadı/i)).toBeInTheDocument();
    });
  });

  describe('BlackjackTable Integration', () => {
    const mockCallbacks = {
      onStartHand: vi.fn(),
      onHit: vi.fn(),
      onStand: vi.fn(),
      onDoubleDown: vi.fn(),
      onSplit: vi.fn(),
      onInsurance: vi.fn(),
    };

    it('should render in betting phase', () => {
      render(
        <BlackjackTable
          userId="user1"
          balance={10000}
          {...mockCallbacks}
        />
      );

      expect(screen.getByText(/bahsinizi seçin/i)).toBeInTheDocument();
    });

    it('should transition to playing phase after bet', async () => {
      const user = userEvent.setup();
      mockCallbacks.onStartHand.mockResolvedValue({
        playerCards: [{ suit: 'hearts', rank: 'A', value: 'A' }, { suit: 'spades', rank: 'K', value: 'K' }],
        dealerCards: [{ suit: 'diamonds', rank: '10', value: '10' }, { suit: 'clubs', rank: '7', value: '7' }],
        playerTotal: 21,
        dealerTotal: 17,
        canHit: false,
        canStand: false,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
        result: 'blackjack',
        payout: 150,
      });

      render(
        <BlackjackTable
          userId="user1"
          balance={10000}
          {...mockCallbacks}
        />
      );

      await user.click(screen.getByText('50'));
      await user.click(screen.getByRole('button', { name: /deal/i }));

      await waitFor(() => {
        expect(screen.getByText(/blackjack/i)).toBeInTheDocument();
      });
    });

    it('should show action buttons during playing phase', async () => {
      const user = userEvent.setup();
      mockCallbacks.onStartHand.mockResolvedValue({
        playerCards: [{ suit: 'hearts', rank: '10', value: '10' }, { suit: 'spades', rank: '6', value: '6' }],
        dealerCards: [{ suit: 'diamonds', rank: '10', value: '10' }, { suit: 'clubs', rank: '7', value: '7' }],
        playerTotal: 16,
        dealerTotal: 17,
        canHit: true,
        canStand: true,
        canDoubleDown: true,
        canSplit: false,
        canInsurance: false,
      });

      render(
        <BlackjackTable
          userId="user1"
          balance={10000}
          {...mockCallbacks}
        />
      );

      await user.click(screen.getByText('50'));
      await user.click(screen.getByRole('button', { name: /deal/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /hit/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /stand/i })).toBeInTheDocument();
      });
    });

    it('should show new hand button after result', async () => {
      const user = userEvent.setup();
      mockCallbacks.onStartHand.mockResolvedValue({
        playerCards: [{ suit: 'hearts', rank: 'A', value: 'A' }, { suit: 'spades', rank: 'K', value: 'K' }],
        dealerCards: [{ suit: 'diamonds', rank: '10', value: '10' }, { suit: 'clubs', rank: '7', value: '7' }],
        playerTotal: 21,
        dealerTotal: 17,
        canHit: false,
        canStand: false,
        canDoubleDown: false,
        canSplit: false,
        canInsurance: false,
        result: 'blackjack',
        payout: 150,
      });

      render(
        <BlackjackTable
          userId="user1"
          balance={10000}
          {...mockCallbacks}
        />
      );

      await user.click(screen.getByText('50'));
      await user.click(screen.getByRole('button', { name: /deal/i }));

      await waitFor(() => {
        expect(screen.getByText('YENİ EL')).toBeInTheDocument();
      });
    });
  });
});
