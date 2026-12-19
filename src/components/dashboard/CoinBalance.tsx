import React, { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

/**
 * CoinBalance Component
 *
 * Animated coin balance display with spring animation on change.
 * Requirements: 3.1
 */

interface CoinBalanceProps {
  coins: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const CoinBalance: React.FC<CoinBalanceProps> = ({
  coins,
  size = 'md',
  showLabel = true,
}) => {
  const spring = useSpring(coins, { stiffness: 120, damping: 20 });
  const display = useTransform(spring, (v) =>
    Math.round(v).toLocaleString('tr-TR')
  );

  useEffect(() => {
    spring.set(coins);
  }, [coins, spring]);

  const sizeClasses = {
    sm: 'text-lg gap-1',
    md: 'text-2xl gap-2',
    lg: 'text-4xl gap-3',
  };

  const iconSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  return (
    <div className={`flex items-center ${sizeClasses[size]}`}>
      <span className={iconSizes[size]}>🪙</span>
      <motion.span className="font-bold text-[#C9A84C] tabular-nums">
        {display}
      </motion.span>
      {showLabel && (
        <span className="text-gray-400 text-sm font-normal">coin</span>
      )}
    </div>
  );
};
