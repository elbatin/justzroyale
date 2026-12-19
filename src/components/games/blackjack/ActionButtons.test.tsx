/**
 * ActionButtons Component Tests
 * **Validates: Requirements 6.1-8.16**
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ActionButtons from './ActionButtons';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, onClick, disabled, ...props }: any) => (
      <button {...props} type="button" onClick={onClick} disabled={disabled}>
        {children}
      </button>
    ),
  },
}));

describe('ActionButtons', () => {
  const mockCallbacks = {
    onHit: vi.fn(),
    onStand: vi.fn(),
    onDoubleDown: vi.fn(),
    onSplit: vi.fn(),
    onInsurance: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Render Tests', () => {
    it('should render enabled hit and stand buttons', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit={false}
          canInsurance={false}
          {...mockCallbacks}
        />
      );
      
      expect(screen.getByRole('button', { name: /hit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /stand/i })).toBeInTheDocument();
    });

    it('should render double down button when available', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown
          canSplit={false}
          canInsurance={false}
          {...mockCallbacks}
        />
      );
      
      expect(screen.getByRole('button', { name: /double/i })).toBeInTheDocument();
    });

    it('should render split button when available', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit
          canInsurance={false}
          {...mockCallbacks}
        />
      );
      
      expect(screen.getByRole('button', { name: /split/i })).toBeInTheDocument();
    });

    it('should render insurance button when available', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit={false}
          canInsurance
          {...mockCallbacks}
        />
      );
      
      expect(screen.getByRole('button', { name: /insurance/i })).toBeInTheDocument();
    });
  });

  describe('User Interaction Tests', () => {
    it('should call onHit when hit button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit={false}
          canInsurance={false}
          {...mockCallbacks}
        />
      );
      
      const hitButton = screen.getByRole('button', { name: /hit/i });
      await user.click(hitButton);

      await waitFor(() => {
        expect(mockCallbacks.onHit).toHaveBeenCalledTimes(1);
      });
    });

    it('should call onStand when stand button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit={false}
          canInsurance={false}
          {...mockCallbacks}
        />
      );
      
      const standButton = screen.getByRole('button', { name: /stand/i });
      await user.click(standButton);

      await waitFor(() => {
        expect(mockCallbacks.onStand).toHaveBeenCalledTimes(1);
      });
    });

    it('should call onDoubleDown when double down button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown
          canSplit={false}
          canInsurance={false}
          {...mockCallbacks}
        />
      );
      
      const doubleButton = screen.getByRole('button', { name: /double/i });
      await user.click(doubleButton);

      await waitFor(() => {
        expect(mockCallbacks.onDoubleDown).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Disabled States', () => {
    it('should disable buttons when loading', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit={false}
          canInsurance={false}
          loading
          {...mockCallbacks}
        />
      );

      const hitButton = screen.getByRole('button', { name: /yükleniyor/i });
      const standButton = screen.getByRole('button', { name: /stand/i });

      expect(hitButton).toBeDisabled();
      expect(standButton).toBeDisabled();
    });

    it('should keep double visible but disabled when unavailable; hide split until allowed', () => {
      render(
        <ActionButtons
          canHit
          canStand
          canDoubleDown={false}
          canSplit={false}
          canInsurance={false}
          {...mockCallbacks}
        />
      );

      expect(screen.getByRole('button', { name: /double/i })).toBeDisabled();
      expect(screen.queryByRole('button', { name: /split/i })).not.toBeInTheDocument();
    });
  });
});
