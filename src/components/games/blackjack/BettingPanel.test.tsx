/**
 * BettingPanel Component Tests
 * **Validates: Requirements 6.1-8.16**
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BettingPanel from './BettingPanel';

vi.mock('framer-motion', () => ({
  motion: {
    button: ({ children, onClick, disabled, ...props }: any) => (
      <button {...props} onClick={onClick} disabled={disabled}>
        {children}
      </button>
    ),
  },
}));

describe('BettingPanel', () => {
  const mockOnPlaceBet = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Render Tests', () => {
    it('should render preset bet buttons', () => {
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);
      
      expect(screen.getByText('50')).toBeInTheDocument();
      expect(screen.getByText('100')).toBeInTheDocument();
      expect(screen.getByText('250')).toBeInTheDocument();
    });

    it('should render VIP preset bets', () => {
      render(<BettingPanel balance={50000} isVip onPlaceBet={mockOnPlaceBet} />);
      
      expect(screen.getByText('5K')).toBeInTheDocument();
      expect(screen.getByText('10K')).toBeInTheDocument();
    });

    it('should display balance', () => {
      render(<BettingPanel balance={5000} onPlaceBet={mockOnPlaceBet} />);

      expect(screen.getByText(/Bakiye:\s*5,000/)).toBeInTheDocument();
    });
  });

  describe('User Interaction Tests', () => {
    it('should handle preset bet selection', async () => {
      const user = userEvent.setup();
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);
      
      const bet100Button = screen.getByText('100');
      await user.click(bet100Button);

      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(mockOnPlaceBet).toHaveBeenCalledWith(100);
      });
    });

    it('should handle manual bet input', async () => {
      const user = userEvent.setup();
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '200' } });

      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(mockOnPlaceBet).toHaveBeenCalledWith(200);
      });
    });

    it('should handle increment button', async () => {
      const user = userEvent.setup();
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);
      
      const incrementButton = screen.getByText('+');
      await user.click(incrementButton);

      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(mockOnPlaceBet).toHaveBeenCalledWith(100); // 50 + 50
      });
    });

    it('should handle decrement button', async () => {
      const user = userEvent.setup();
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} />);
      
      const decrementButton = screen.getByText('−');
      await user.click(decrementButton);

      // Should stay at minimum (50)
      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(mockOnPlaceBet).toHaveBeenCalledWith(50);
      });
    });
  });

  describe('Disabled States', () => {
    it('should disable bet button when balance is insufficient', () => {
      render(<BettingPanel balance={25} onPlaceBet={mockOnPlaceBet} />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      expect(dealButton).toBeDisabled();
    });

    it('should disable preset buttons when balance is insufficient', () => {
      render(<BettingPanel balance={75} onPlaceBet={mockOnPlaceBet} />);
      
      const bet100Button = screen.getByText('100');
      expect(bet100Button).toBeDisabled();
    });

    it('should disable all controls when disabled prop is true', () => {
      render(<BettingPanel balance={10000} onPlaceBet={mockOnPlaceBet} disabled />);
      
      const dealButton = screen.getByRole('button', { name: /deal/i });
      expect(dealButton).toBeDisabled();
    });
  });

  describe('Edge Cases', () => {
    it('should clamp bet to max limit', async () => {
      const user = userEvent.setup();
      render(<BettingPanel balance={100000} onPlaceBet={mockOnPlaceBet} />);
      
      const input = screen.getByRole('spinbutton');
      await user.clear(input);
      await user.type(input, '99999');

      const dealButton = screen.getByRole('button', { name: /deal/i });
      await user.click(dealButton);

      await waitFor(() => {
        expect(mockOnPlaceBet).toHaveBeenCalledWith(5000); // Max for non-VIP
      });
    });
  });
});
