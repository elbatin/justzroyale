import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

interface BadgeUnlockNotificationProps {
  badge: {
    id: string;
    name: string;
    description: string;
    iconUrl: string;
    xpReward: number;
  } | null;
  onClose: () => void;
}

/**
 * BadgeUnlockNotification Component
 * 
 * Displays a celebratory popup animation when a user earns a new badge.
 * 
 * Features:
 * - Full-screen overlay with backdrop blur
 * - Animated badge reveal with scale and rotation
 * - Particle effects around the badge
 * - XP reward display
 * - Auto-dismiss after 5 seconds or manual close
 * - Sound effect trigger point (can be integrated)
 * 
 * Requirements: 5.11
 */
export default function BadgeUnlockNotification({
  badge,
  onClose,
}: BadgeUnlockNotificationProps) {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  useEffect(() => {
    if (badge) {
      // Generate random particles for celebration effect
      const newParticles = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        x: Math.random() * 100 - 50,
        y: Math.random() * 100 - 50,
      }));
      setParticles(newParticles);

      // Auto-dismiss after 5 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 5000);

      // Play sound effect (placeholder - integrate with audio system)
      // playBadgeUnlockSound();

      return () => clearTimeout(timer);
    }
  }, [badge, onClose]);

  return (
    <AnimatePresence>
      {badge && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          {/* Backdrop with blur */}
          <motion.div
            className="absolute inset-0 bg-black bg-opacity-70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Notification Card */}
          <motion.div
            className="relative bg-gray-900 border-2 border-gold rounded-2xl p-8 max-w-md mx-4 shadow-2xl"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{
              type: 'spring',
              stiffness: 200,
              damping: 20,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Particles */}
            {particles.map((particle) => (
              <motion.div
                key={particle.id}
                className="absolute w-2 h-2 bg-gold rounded-full"
                initial={{
                  x: 0,
                  y: 0,
                  opacity: 1,
                  scale: 0,
                }}
                animate={{
                  x: particle.x * 3,
                  y: particle.y * 3,
                  opacity: 0,
                  scale: [0, 1, 0],
                }}
                transition={{
                  duration: 1.5,
                  delay: particle.id * 0.02,
                  ease: 'easeOut',
                }}
                style={{
                  left: '50%',
                  top: '40%',
                }}
              />
            ))}

            {/* Header */}
            <motion.div
              className="text-center mb-6"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <h2 className="text-3xl font-heading font-bold text-gold mb-2">
                Yeni Rozet!
              </h2>
              <p className="text-gray-400">Tebrikler! Yeni bir başarım kazandın</p>
            </motion.div>

            {/* Badge Display */}
            <motion.div
              className="flex flex-col items-center mb-6"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{
                delay: 0.5,
                type: 'spring',
                stiffness: 150,
                damping: 15,
              }}
            >
              {/* Badge Icon with Glow */}
              <div className="relative mb-4">
                {/* Glow Effect */}
                <motion.div
                  className="absolute inset-0 bg-gold rounded-full blur-2xl opacity-50"
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 0.8, 0.5],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />

                {/* Badge Circle */}
                <div className="relative w-32 h-32 rounded-full border-4 border-gold bg-gray-800 flex items-center justify-center overflow-hidden">
                  {/* Placeholder icon - use actual badge image */}
                  <svg
                    className="w-20 h-20 text-gold"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>

                  {/* Rotating shine effect */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30"
                    animate={{
                      rotate: [0, 360],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                </div>
              </div>

              {/* Badge Name */}
              <motion.h3
                className="text-2xl font-heading font-bold text-gold mb-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
              >
                {badge.name}
              </motion.h3>

              {/* Badge Description */}
              <motion.p
                className="text-gray-300 text-center mb-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
              >
                {badge.description}
              </motion.p>

              {/* XP Reward */}
              <motion.div
                className="flex items-center gap-2 bg-gray-800 px-4 py-2 rounded-full border border-gold"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1.2, type: 'spring' }}
              >
                <svg
                  className="w-5 h-5 text-gold"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="text-gold font-bold">+{badge.xpReward} XP</span>
              </motion.div>
            </motion.div>

            {/* Close Button */}
            <motion.button
              className="w-full bg-gold text-gray-900 font-semibold py-3 rounded-lg hover:bg-gold-light transition-colors"
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Harika!
            </motion.button>

            {/* Auto-dismiss indicator */}
            <motion.div
              className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-xs text-gray-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2 }}
            >
              5 saniye sonra otomatik kapanacak
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
