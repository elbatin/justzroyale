import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BadgeUnlockNotification from './BadgeUnlockNotification';

describe('BadgeUnlockNotification', () => {
  const badge = {
    id: 'test_badge',
    name: 'Test Badge',
    description: 'Test description',
    iconUrl: '/test.svg',
    xpReward: 150,
  };

  it('renders notification when badge is provided', () => {
    const onClose = vi.fn();
    render(<BadgeUnlockNotification badge={badge} onClose={onClose} />);
    
    expect(screen.getByText('Yeni Rozet!')).toBeInTheDocument();
    expect(screen.getByText('Test Badge')).toBeInTheDocument();
    expect(screen.getByText('+150 XP')).toBeInTheDocument();
  });

  it('does not render when badge is null', () => {
    const onClose = vi.fn();
    render(<BadgeUnlockNotification badge={null} onClose={onClose} />);
    
    expect(screen.queryByText('Yeni Rozet!')).not.toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<BadgeUnlockNotification badge={badge} onClose={onClose} />);
    
    const closeButton = screen.getByText('Harika!');
    await user.click(closeButton);
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
