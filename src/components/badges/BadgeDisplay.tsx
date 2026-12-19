import { motion } from 'framer-motion';

interface BadgeDisplayProps {
  badge: {
    id: string;
    name: string;
    description: string;
    category: 'game' | 'social' | 'loyalty' | 'hidden';
    iconUrl: string;
    isEarned: boolean;
    earnedAt?: number;
  };
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

/**
 * BadgeDisplay Component
 * 
 * Displays a single badge with earned/locked states.
 * 
 * Features:
 * - Shows earned badges in full color
 * - Shows locked badges in grayscale with lock icon
 * - Supports multiple sizes (sm, md, lg)
 * - Optional details view with description
 * - Hover animation for earned badges
 * 
 * Requirements: 5.4, 5.10, 5.11
 */
export default function BadgeDisplay({
  badge,
  size = 'md',
  showDetails = false,
}: BadgeDisplayProps) {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-20 h-20',
    lg: 'w-32 h-32',
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <motion.div
      className={`relative flex flex-col items-center ${showDetails ? 'gap-2' : 'gap-1'}`}
      whileHover={badge.isEarned ? { scale: 1.05 } : {}}
      transition={{ duration: 0.2 }}
    >
      {/* Badge Icon */}
      <div
        className={`${sizeClasses[size]} relative rounded-full border-2 ${
          badge.isEarned
            ? 'border-gold bg-gray-800'
            : 'border-gray-600 bg-gray-900'
        } flex items-center justify-center overflow-hidden`}
      >
        {/* Badge Image/Icon */}
        <div
          className={`w-full h-full flex items-center justify-center ${
            badge.isEarned ? '' : 'grayscale opacity-40'
          }`}
        >
          {/* Placeholder icon - in production, use actual badge images */}
          <svg
            className={`${size === 'sm' ? 'w-6 h-6' : size === 'md' ? 'w-10 h-10' : 'w-16 h-16'} ${
              badge.isEarned ? 'text-gold' : 'text-gray-600'
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </div>

        {/* Lock Icon for Locked Badges */}
        {!badge.isEarned && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-60">
            <svg
              className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-8 h-8'} text-gray-400`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
        )}

        {/* Shine Effect for Earned Badges */}
        {badge.isEarned && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0"
            animate={{
              opacity: [0, 0.3, 0],
              x: ['-100%', '100%'],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatDelay: 3,
            }}
          />
        )}
      </div>

      {/* Badge Name */}
      <div className={`${textSizeClasses[size]} font-semibold text-center ${
        badge.isEarned ? 'text-gold' : 'text-gray-500'
      }`}>
        {badge.name}
      </div>

      {/* Badge Details (Optional) */}
      {showDetails && (
        <div className="text-center">
          <p className={`${textSizeClasses[size]} text-gray-400 max-w-xs`}>
            {badge.description}
          </p>
          {badge.isEarned && badge.earnedAt && (
            <p className="text-xs text-gray-500 mt-1">
              Kazanıldı: {new Date(badge.earnedAt).toLocaleDateString('tr-TR')}
            </p>
          )}
        </div>
      )}

      {/* Category Badge */}
      {showDetails && (
        <div className={`px-2 py-0.5 rounded-full text-xs ${
          badge.category === 'game' ? 'bg-blue-900 text-blue-300' :
          badge.category === 'social' ? 'bg-purple-900 text-purple-300' :
          badge.category === 'loyalty' ? 'bg-green-900 text-green-300' :
          'bg-gray-800 text-gray-400'
        }`}>
          {badge.category === 'game' ? 'Oyun' :
           badge.category === 'social' ? 'Sosyal' :
           badge.category === 'loyalty' ? 'Sadakat' :
           'Gizli'}
        </div>
      )}
    </motion.div>
  );
}
