import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface TournamentTimerProps {
  targetTime: number; // Unix timestamp in ms
  label?: string;
  onExpire?: () => void;
  className?: string;
}

function formatDuration(ms: number): { hours: string; minutes: string; seconds: string } {
  if (ms <= 0) return { hours: '00', minutes: '00', seconds: '00' };
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

/**
 * TournamentTimer Component
 *
 * Countdown timer for tournament start/end times.
 * Calls onExpire when countdown reaches zero.
 *
 * Requirements: 9.1-9.16
 */
export default function TournamentTimer({
  targetTime,
  label,
  onExpire,
  className = '',
}: TournamentTimerProps) {
  const [remaining, setRemaining] = useState(() => Math.max(0, targetTime - Date.now()));

  useEffect(() => {
    if (remaining <= 0) {
      onExpire?.();
      return;
    }

    const interval = setInterval(() => {
      const diff = Math.max(0, targetTime - Date.now());
      setRemaining(diff);
      if (diff <= 0) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetTime, onExpire, remaining]);

  const { hours, minutes, seconds } = formatDuration(remaining);
  const isUrgent = remaining > 0 && remaining < 60 * 60 * 1000; // < 1 hour

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      {label && <span className="text-xs text-gray-400">{label}</span>}
      <div className="flex items-center gap-1">
        {[hours, minutes, seconds].map((unit, i) => (
          <span key={i} className="flex items-center gap-1">
            <motion.span
              key={unit}
              initial={{ opacity: 0.6, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`font-mono font-bold text-lg px-1.5 py-0.5 rounded bg-gray-800 ${
                isUrgent ? 'text-red-400' : 'text-gold'
              }`}
            >
              {unit}
            </motion.span>
            {i < 2 && <span className="text-gray-500 font-bold">:</span>}
          </span>
        ))}
      </div>
      {remaining <= 0 && (
        <span className="text-xs text-gray-500">Süre doldu</span>
      )}
    </div>
  );
}
