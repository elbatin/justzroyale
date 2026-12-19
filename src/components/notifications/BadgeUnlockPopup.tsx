import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * BadgeUnlockPopup Component
 *
 * Full-screen popup with animation when user earns a new badge.
 * Auto-dismisses after 4 seconds.
 *
 * Requirements: 11.8
 */

interface BadgeUnlockPopupProps {
  badgeId: string | null;
  badgeName: string;
  badgeDescription: string;
  onDismiss: () => void;
}

export const BadgeUnlockPopup: React.FC<BadgeUnlockPopupProps> = ({
  badgeId,
  badgeName,
  badgeDescription,
  onDismiss,
}) => {
  useEffect(() => {
    if (!badgeId) return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [badgeId, onDismiss]);

  return (
    <AnimatePresence>
      {badgeId && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black"
            onClick={onDismiss}
          />
          {/* Popup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 40 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            <div
              className="pointer-events-auto bg-gradient-to-br from-gray-900 to-gray-800 border-2 border-[#C9A84C] rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl text-center"
              onClick={onDismiss}
            >
              {/* Sparkle rings */}
              <div className="relative w-24 h-24 mx-auto mb-6">
                <motion.div
                  animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="absolute inset-0 rounded-full border-4 border-[#C9A84C]"
                />
                <motion.div
                  animate={{ scale: [1, 1.6, 1], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
                  className="absolute inset-0 rounded-full border-2 border-yellow-400"
                />
                <div className="absolute inset-0 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-5xl">
                  🏆
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="text-xs font-semibold text-[#C9A84C] uppercase tracking-widest mb-1">
                  Yeni Rozet Kazandınız!
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">{badgeName}</h2>
                <p className="text-sm text-gray-400 mb-6">{badgeDescription}</p>
                <div className="text-sm text-[#C9A84C] font-medium">+150 XP</div>
              </motion.div>

              <button
                onClick={onDismiss}
                className="mt-6 px-6 py-2 bg-[#C9A84C] text-gray-900 font-semibold rounded-lg hover:bg-yellow-400 transition-colors"
              >
                Harika!
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
