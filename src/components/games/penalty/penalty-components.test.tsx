/**
 * Penalty UI Component Tests
 * **Validates: Requirements 6.1-8.16**
 * 
 * This test suite covers:
 * - Component rendering
 * - User interactions
 * - Animation states
 * - Conditional rendering
 * - Disabled states
 * - Edge cases
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DirectionSelector from './DirectionSelector';
import ComboDisplay from './ComboDisplay';
import PenaltyField from './PenaltyField';
import PowerUpPanel from './PowerUpPanel';
import ProvablyFairVerifier from './ProvablyFairVerifier';

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, onClick, disabled, ...props }: any) => (
      <button {...props} onClick={onClick} disabled={disabled}>
        {children}
      </button>
    ),
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe('Penalty UI Components - Validates: Requirements 6.1-8.16', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('DirectionSelector', () => {
    const mockOnSelectDirection = vi.fn();

    it('should render all 5 direction buttons', () => {
      render(<DirectionSelector onSelectDirection={mockOnSelectDirection} />);

      expect(screen.getByText(/sol üst/i)).toBeInTheDocument();
      expect(screen.getByText(/orta üst/i)).toBeInTheDocument();
      expect(screen.getByText(/sağ üst/i)).toBeInTheDocument();
      expect(screen.getByText(/sol alt/i)).toBeInTheDocument();
      expect(screen.getByText(/sağ alt/i)).toBeInTheDocument();
    });

    it('should call onSelectDirection when button clicked', async () => {
      const user = userEvent.setup();
      render(<DirectionSelector onSelectDirection={mockOnSelectDirection} />);

      const button = screen.getByText(/sol üst/i).closest('button')!;
      await user.click(button);

      expect(mockOnSelectDirection).toHaveBeenCalledWith(0);
    });

    it('should highlight selected direction', () => {
      const { container } = render(
        <DirectionSelector selectedDirection={1} onSelectDirection={mockOnSelectDirection} />
      );

      const selectedButton = screen.getByText(/orta üst/i).closest('button')!;
      expect(selectedButton.className).toContain('bg-gold');
    });

    it('should disable all buttons when disabled prop is true', () => {
      render(<DirectionSelector disabled onSelectDirection={mockOnSelectDirection} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toBeDisabled();
      });
    });

    it('should show hint when provided', () => {
      render(<DirectionSelector hint={2} onSelectDirection={mockOnSelectDirection} />);

      expect(screen.getByText(/civarında/)).toBeInTheDocument();
    });

    it('should apply hint styling to hinted direction', () => {
      render(<DirectionSelector hint={3} onSelectDirection={mockOnSelectDirection} />);

      const hintedButton = screen
        .getAllByRole('button')
        .find((b) => b.className.includes('ring-purple-400'));
      expect(hintedButton).toBeDefined();
      expect(hintedButton?.textContent).toMatch(/sol alt/i);
    });

    it('should not call onSelectDirection when disabled', async () => {
      const user = userEvent.setup();
      render(<DirectionSelector disabled onSelectDirection={mockOnSelectDirection} />);

      const button = screen.getByText(/sol üst/i).closest('button')!;
      await user.click(button);

      expect(mockOnSelectDirection).not.toHaveBeenCalled();
    });
  });

  describe('ComboDisplay', () => {
    it('should not render when comboCount is 0', () => {
      const { container } = render(<ComboDisplay comboCount={0} multiplier={1.0} />);

      expect(container.firstChild).toBeNull();
    });

    it('should render combo count and multiplier', () => {
      render(<ComboDisplay comboCount={3} multiplier={2.5} />);

      expect(screen.getByText(/3x combo/i)).toBeInTheDocument();
      expect(screen.getByText(/2\.5x/i)).toBeInTheDocument();
    });

    it('should show fire emoji for combo', () => {
      render(<ComboDisplay comboCount={2} multiplier={2.2} />);

      expect(screen.getByText('🔥')).toBeInTheDocument();
    });

    it('should show progress bar for combos less than 5', () => {
      render(<ComboDisplay comboCount={3} multiplier={2.5} />);

      expect(screen.getByText(/sonraki seviye/i)).toBeInTheDocument();
      expect(screen.getByText(/3\.0x/i)).toBeInTheDocument();
    });

    it('should show maximum combo message for combo >= 5', () => {
      render(<ComboDisplay comboCount={5} multiplier={3.5} />);

      expect(screen.getByText(/COMBO!/)).toBeInTheDocument();
    });

    it('should display correct next level multiplier', () => {
      render(<ComboDisplay comboCount={1} multiplier={2.0} />);

      expect(screen.getByText(/2\.2x/i)).toBeInTheDocument();
    });

    it('should handle animation state', () => {
      render(<ComboDisplay comboCount={2} multiplier={2.2} isAnimating />);

      expect(screen.getByText(/2x combo/i)).toBeInTheDocument();
    });
  });

  describe('PenaltyField', () => {
    it('should render penalty field in shooter mode', () => {
      const { container } = render(<PenaltyField mode="shooter" />);

      expect(container.querySelector('.bg-gradient-to-b')).toBeInTheDocument();
    });

    it('should render penalty field in keeper mode', () => {
      const { container } = render(<PenaltyField mode="keeper" />);

      expect(container.querySelector('.bg-gradient-to-b')).toBeInTheDocument();
    });

    it('should show ball emoji', () => {
      render(<PenaltyField mode="shooter" />);

      expect(screen.getByText('⚽')).toBeInTheDocument();
    });

    it('should show goalkeeper emoji', () => {
      render(<PenaltyField mode="shooter" />);

      expect(screen.getByText('🧤')).toBeInTheDocument();
    });

    it('should render with selected direction', () => {
      render(<PenaltyField mode="shooter" selectedDirection={2} />);

      expect(screen.getByText('⚽')).toBeInTheDocument();
    });

    it('should render with system choice', () => {
      render(<PenaltyField mode="keeper" systemChoice={1} />);

      expect(screen.getByText('🧤')).toBeInTheDocument();
    });

    it('should show result when showResult is true', () => {
      render(
        <PenaltyField
          mode="shooter"
          selectedDirection={0}
          systemChoice={1}
          showResult
        />
      );

      expect(screen.getByText('⚽')).toBeInTheDocument();
      expect(screen.getByText('🧤')).toBeInTheDocument();
    });
  });

  describe('PowerUpPanel', () => {
    const mockOnSelectPowerUp = vi.fn();

    it('should render all 4 power-ups', () => {
      render(<PowerUpPanel onSelectPowerUp={mockOnSelectPowerUp} />);

      expect(screen.getByText(/kahin gözü/i)).toBeInTheDocument();
      expect(screen.getByText(/demir yumruk/i)).toBeInTheDocument();
      expect(screen.getByText(/refleks/i)).toBeInTheDocument();
      expect(screen.getByText(/şans çantası/i)).toBeInTheDocument();
    });

    it('should show power-up icons', () => {
      render(<PowerUpPanel onSelectPowerUp={mockOnSelectPowerUp} />);

      expect(screen.getByText('🔮')).toBeInTheDocument();
      expect(screen.getByText('👊')).toBeInTheDocument();
      expect(screen.getByText('⚡')).toBeInTheDocument();
      expect(screen.getByText('🎁')).toBeInTheDocument();
    });

    it('should call onSelectPowerUp when power-up clicked', async () => {
      const user = userEvent.setup();
      render(<PowerUpPanel onSelectPowerUp={mockOnSelectPowerUp} />);

      const powerUpButton = screen.getByText(/kahin gözü/i).closest('button')!;
      await user.click(powerUpButton);

      expect(mockOnSelectPowerUp).toHaveBeenCalledWith('kahin_gozu');
    });

    it('should highlight selected power-up', () => {
      render(
        <PowerUpPanel
          selectedPowerUp="demir_yumruk"
          onSelectPowerUp={mockOnSelectPowerUp}
        />
      );

      const selectedButton = screen.getByRole('button', { name: /demir yumruk/i });
      expect(selectedButton.className).toContain('purple');
    });

    it('should toggle power-up selection', async () => {
      const user = userEvent.setup();
      render(
        <PowerUpPanel
          selectedPowerUp="refleks"
          onSelectPowerUp={mockOnSelectPowerUp}
        />
      );

      const powerUpButton = screen.getByRole('button', { name: /refleks/i });
      await user.click(powerUpButton);

      expect(mockOnSelectPowerUp).toHaveBeenCalledWith(undefined);
    });

    it('should disable all power-ups when disabled prop is true', () => {
      render(<PowerUpPanel disabled onSelectPowerUp={mockOnSelectPowerUp} />);

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toBeDisabled();
      });
    });

    it('should show refresh timer', () => {
      const lastRefreshAt = Date.now() - 6 * 60 * 60 * 1000; // 6 hours ago
      render(
        <PowerUpPanel
          lastRefreshAt={lastRefreshAt}
          onSelectPowerUp={mockOnSelectPowerUp}
        />
      );

      expect(screen.getByText(/\d+s \d+d/)).toBeInTheDocument();
    });

    it('should show selected power-up message', () => {
      render(
        <PowerUpPanel
          selectedPowerUp="kahin_gozu"
          onSelectPowerUp={mockOnSelectPowerUp}
        />
      );

      expect(screen.getByText(/kahin gözü seçildi/i)).toBeInTheDocument();
    });

    it('should show refresh interval message', () => {
      render(<PowerUpPanel onSelectPowerUp={mockOnSelectPowerUp} />);

      expect(screen.getByText(/her 12 saatte bir/i)).toBeInTheDocument();
    });
  });

  describe('ProvablyFairVerifier', () => {
    const mockServerHash = 'abc123def456';

    it('should render provably fair section', () => {
      render(<ProvablyFairVerifier serverHash={mockServerHash} />);

      expect(screen.getByText(/provably fair/i)).toBeInTheDocument();
    });

    it('should show server hash', async () => {
      const user = userEvent.setup();
      render(<ProvablyFairVerifier serverHash={mockServerHash} />);

      await user.click(screen.getByText(/provably fair/i).closest('button')!);
      expect(await screen.findByText(mockServerHash)).toBeInTheDocument();
    });

    it('should expand when clicked', async () => {
      const user = userEvent.setup();
      render(<ProvablyFairVerifier serverHash={mockServerHash} />);

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      await user.click(expandButton);

      await waitFor(() => {
        expect(screen.getByText(/server hash.*önceden oluşturuldu/i)).toBeInTheDocument();
      });
    });

    it('should show server seed when revealed', async () => {
      const user = userEvent.setup();
      render(
        <ProvablyFairVerifier
          serverHash={mockServerHash}
          serverSeed="seed123"
          isRevealed
        />
      );

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      await user.click(expandButton);

      await waitFor(() => {
        expect(screen.getByText(/server seed.*açıklandı/i)).toBeInTheDocument();
        expect(screen.getByText('seed123')).toBeInTheDocument();
      });
    });

    it('should show system choice when revealed', async () => {
      const user = userEvent.setup();
      render(
        <ProvablyFairVerifier
          serverHash={mockServerHash}
          serverSeed="seed123"
          systemChoice={2}
          isRevealed
        />
      );

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      await user.click(expandButton);

      await waitFor(() => {
        expect(screen.getByText(/sistem seçimi/i)).toBeInTheDocument();
        expect(screen.getByText(/yön: 2/i)).toBeInTheDocument();
      });
    });

    it('should show verify button when revealed', async () => {
      const user = userEvent.setup();
      render(
        <ProvablyFairVerifier
          serverHash={mockServerHash}
          serverSeed="seed123"
          systemChoice={1}
          isRevealed
        />
      );

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      await user.click(expandButton);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /doğrula/i })).toBeInTheDocument();
      });
    });

    it('should perform verification when verify button clicked', async () => {
      const user = userEvent.setup();
      render(
        <ProvablyFairVerifier
          serverHash={mockServerHash}
          serverSeed="seed123"
          systemChoice={1}
          isRevealed
        />
      );

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      await user.click(expandButton);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /doğrula/i })).toBeInTheDocument();
      });

      const verifyButton = screen.getByRole('button', { name: /doğrula/i });
      await user.click(verifyButton);

      await waitFor(() => {
        expect(screen.getByText(/doğrulama/i)).toBeInTheDocument();
      });
    });

    it('should show explanation text', async () => {
      const user = userEvent.setup();
      render(<ProvablyFairVerifier serverHash={mockServerHash} />);

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      await user.click(expandButton);

      await waitFor(() => {
        expect(screen.getByText(/oyun sonucunun önceden belirlendiğini/i)).toBeInTheDocument();
      });
    });

    it('should collapse when clicked again', async () => {
      const user = userEvent.setup();
      render(<ProvablyFairVerifier serverHash={mockServerHash} />);

      const expandButton = screen.getByText(/provably fair/i).closest('button')!;
      
      // Expand
      await user.click(expandButton);
      await waitFor(() => {
        expect(screen.getByText(/server hash.*önceden oluşturuldu/i)).toBeInTheDocument();
      });

      // Collapse
      await user.click(expandButton);
      await waitFor(() => {
        expect(screen.queryByText(/server hash.*önceden oluşturuldu/i)).not.toBeInTheDocument();
      });
    });
  });
});
