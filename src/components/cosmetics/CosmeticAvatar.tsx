import type { CSSProperties } from 'react';
import type { CosmeticItem } from '../../stores/cosmeticsStore';
import { getFrameClasses, getFrameOverlay, getUsernameStyle } from '../../lib/cosmetics';

interface CosmeticAvatarProps {
  avatar: string;
  frame?: CosmeticItem | null;
  username?: string;
  usernameColor?: CosmeticItem | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showUsername?: boolean;
  usernameClassName?: string;
  className?: string;
}

const sizeMap = {
  sm: {
    wrapper: 'w-10 h-10 text-lg',
    frameInset: '-inset-[3px]',
    crown: 'text-sm -top-3',
  },
  md: {
    wrapper: 'w-14 h-14 text-2xl',
    frameInset: '-inset-1',
    crown: 'text-base -top-4',
  },
  lg: {
    wrapper: 'w-20 h-20 text-4xl',
    frameInset: '-inset-1.5',
    crown: 'text-xl -top-5',
  },
  xl: {
    wrapper: 'w-28 h-28 text-6xl',
    frameInset: '-inset-2',
    crown: 'text-2xl -top-6',
  },
} as const;

export function CosmeticAvatar({
  avatar,
  frame = null,
  username,
  usernameColor = null,
  size = 'md',
  showUsername = false,
  usernameClassName = '',
  className = '',
}: CosmeticAvatarProps) {
  const config = sizeMap[size];
  const crownOverlay = getFrameOverlay(frame);
  const usernameStyle = getUsernameStyle(usernameColor) as CSSProperties;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`relative ${config.wrapper} shrink-0`}>
        <div className={`absolute ${config.frameInset} rounded-full ${getFrameClasses(frame)}`} />
        {crownOverlay && (
          <div className={`absolute left-1/2 -translate-x-1/2 ${config.crown} z-20`}>
            {crownOverlay}
          </div>
        )}
        <div className="relative z-10 w-full h-full rounded-full bg-[#111827] border border-white/10 flex items-center justify-center overflow-hidden">
          <span>{avatar}</span>
        </div>
      </div>
      {showUsername && username && (
        <span className={usernameClassName} style={usernameStyle}>
          {username}
        </span>
      )}
    </div>
  );
}

export default CosmeticAvatar;
