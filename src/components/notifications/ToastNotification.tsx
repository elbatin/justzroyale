import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * ToastNotification Component
 *
 * Slide-in toast notifications displayed at bottom-right.
 * Auto-dismisses after 4 seconds.
 *
 * Requirements: 11.3
 */

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
}

interface ToastNotificationProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

function getToastStyles(type: ToastType) {
  switch (type) {
    case 'success':
      return { border: 'border-green-500', icon: '✅', iconBg: 'bg-green-500/20' };
    case 'error':
      return { border: 'border-red-500', icon: '❌', iconBg: 'bg-red-500/20' };
    case 'warning':
      return { border: 'border-yellow-500', icon: '⚠️', iconBg: 'bg-yellow-500/20' };
    case 'info':
    default:
      return { border: 'border-[#C9A84C]', icon: '🔔', iconBg: 'bg-[#C9A84C]/20' };
  }
}

const SingleToast: React.FC<{ toast: Toast; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  const duration = toast.duration ?? 4000;
  const styles = getToastStyles(toast.type);

  useEffect(() => {
    if (duration <= 0) return;
    const timer = setTimeout(() => onDismiss(toast.id), duration);
    return () => clearTimeout(timer);
  }, [toast.id, duration, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className={`flex items-start gap-3 bg-gray-900 border ${styles.border} rounded-xl p-4 shadow-2xl max-w-sm w-full`}
    >
      <div className={`${styles.iconBg} rounded-lg p-2 flex-shrink-0`}>
        <span className="text-lg">{styles.icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-white text-sm">{toast.title}</div>
        <div className="text-xs text-gray-400 mt-0.5">{toast.message}</div>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-gray-600 hover:text-gray-400 transition-colors flex-shrink-0"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </motion.div>
  );
};

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  toasts,
  onDismiss,
}) => {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <SingleToast key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
};
