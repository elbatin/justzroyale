import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * NotificationPanel Component
 *
 * Bell icon with unread count badge. Opens a dropdown panel
 * with the user's notification list.
 *
 * Requirements: 11.2, 11.14
 */

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: number;
  data?: Record<string, unknown>;
}

interface NotificationPanelProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (days > 0) return `${days}g önce`;
  if (hours > 0) return `${hours}s önce`;
  if (minutes > 0) return `${minutes}d önce`;
  return 'Az önce';
}

function getNotificationIcon(type: string): string {
  const icons: Record<string, string> = {
    daily_bonus: '🎁',
    free_spin: '🎰',
    task_complete: '✅',
    badge_unlock: '🏆',
    level_up: '⬆️',
    tournament_start: '🏁',
    tournament_end: '🏅',
    tournament_prize: '💰',
    leaderboard_top100: '📊',
    leaderboard_prize: '🥇',
    leaderboard_overtaken: '⚠️',
    referral_joined: '👥',
    referral_bonus: '💎',
    welcome: '👋',
    ban: '🚫',
    warning: '⚠️',
  };
  return icons[type] ?? '🔔';
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 text-gray-400 hover:text-white transition-colors"
        aria-label="Bildirimler"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-12 z-50 w-80 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
                <span className="font-semibold text-white">Bildirimler</span>
                {unreadCount > 0 && (
                  <button
                    onClick={onMarkAllAsRead}
                    className="text-xs text-[#C9A84C] hover:text-yellow-300 transition-colors"
                  >
                    Tümünü okundu işaretle
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center text-gray-500">
                    <div className="text-3xl mb-2">🔔</div>
                    <div className="text-sm">Bildirim yok</div>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      onClick={() => !n.isRead && onMarkAsRead(n._id)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-800 transition-colors border-b border-gray-800/50 ${
                        !n.isRead ? 'bg-gray-800/30' : ''
                      }`}
                    >
                      <span className="text-xl flex-shrink-0 mt-0.5">
                        {getNotificationIcon(n.type)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-white truncate">
                            {n.title}
                          </span>
                          {!n.isRead && (
                            <span className="w-2 h-2 bg-[#C9A84C] rounded-full flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                        <span className="text-xs text-gray-600 mt-1 block">
                          {timeAgo(n.createdAt)}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
