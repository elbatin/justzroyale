// ============================================================================
// Enum Types
// ============================================================================

export type UserRole = 'user' | 'vip' | 'moderator' | 'admin' | 'super_admin';
export type UserStatus = 'active' | 'banned' | 'suspended';
export type GameType = 'blackjack' | 'penalty';

export type TransactionType =
  | 'signup_bonus'
  | 'daily_bonus'
  | 'free_spin'
  | 'task_reward'
  | 'achievement_reward'
  | 'tournament_prize'
  | 'leaderboard_prize'
  | 'referral_bonus'
  | 'game_win'
  | 'game_loss'
  | 'tournament_entry'
  | 'admin_add'
  | 'admin_remove';

export type TournamentType = 'daily' | 'weekly' | 'special' | 'vip' | 'free_spin';
export type TournamentStatus = 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled';
export type TournamentScoreType = 'net_earnings' | 'total_earnings' | 'highest_single';

export type TaskType = 'daily' | 'weekly';
export type TaskDifficulty = 'easy' | 'medium' | 'hard';

export type GameResult = 'win' | 'loss' | 'push';
export type PenaltyMode = 'shooter' | 'keeper';

export type CardSuit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type CardValue = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export type BadgeCategory = 'game' | 'social' | 'loyalty' | 'hidden';

// ============================================================================
// Core Interfaces
// ============================================================================

export interface User {
  _id: string;
  email: string;
  username: string;
  displayName: string;
  avatarId: number;
  
  role: UserRole;
  status: UserStatus;
  banExpiresAt?: number;
  banReason?: string;
  
  coins: number;
  totalEarned: number;
  totalSpent: number;
  
  level: number;
  xp: number;
  
  loginStreak: number;
  lastLoginDate?: string;
  lastBonusClaimedAt?: number;
  lastFreeSpinAt?: number;
  
  totalGamesPlayed: number;
  totalWins: number;
  
  emailVerified: boolean;
  lastSeenAt: number;
  lastIp?: string;
}

export interface Transaction {
  _id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  gameSessionId?: string;
  tournamentId?: string;
  note?: string;
  adminId?: string;
  createdAt: number;
}

export interface GameSession {
  _id: string;
  userId: string;
  gameType: GameType;
  betAmount: number;
  result: GameResult;
  payout: number;
  coinsBefore: number;
  coinsAfter: number;
  xpEarned: number;
  tournamentId?: string;
  createdAt: number;
}

// ============================================================================
// Game-Specific Interfaces
// ============================================================================

export interface Card {
  suit: CardSuit;
  value: CardValue;
}

export interface BlackjackHand {
  _id: string;
  sessionId: string;
  userId: string;
  playerCards: Card[];
  dealerCards: Card[];
  playerTotal: number;
  dealerTotal: number;
  actions: string[];
  isBlackjack: boolean;
  isBust: boolean;
  result: string;
  createdAt: number;
}

export interface SlotSpin {
  _id: string;
  sessionId: string;
  userId: string;
  reels: string[][];
  winningLines: number[];
  multiplier: number;
  isFreeSpin: boolean;
  isWild: boolean;
  isScatter: boolean;
  isJackpot: boolean;
  serverHash: string;
  createdAt: number;
}

export interface PenaltyRound {
  _id: string;
  sessionId: string;
  userId: string;
  mode: PenaltyMode;
  playerChoice: number;
  systemChoice: number;
  isGoal: boolean;
  comboCount: number;
  powerUpUsed?: string;
  serverHash: string;
  createdAt: number;
}

// ============================================================================
// Tournament Interfaces
// ============================================================================

export interface TournamentPrize {
  rank: number;
  rankEnd?: number;
  coins: number;
  badgeId?: string;
}

export interface Tournament {
  _id: string;
  name: string;
  description: string;
  bannerUrl?: string;
  type: TournamentType;
  status: TournamentStatus;
  eligibleGames: string[];
  scoreType: TournamentScoreType;
  entryFee: number;
  minLevel?: number;
  participantLimit: number;
  participantCount: number;
  prizes: TournamentPrize[];
  startAt: number;
  endAt: number;
  createdBy: string;
  createdAt: number;
}

export interface TournamentParticipant {
  _id: string;
  tournamentId: string;
  userId: string;
  score: number;
  rank?: number;
  prizeEarned?: number;
  joinedAt: number;
}

// ============================================================================
// Leaderboard Interfaces
// ============================================================================

export interface LeaderboardEntry {
  _id: string;
  userId: string;
  weekStart?: string;
  monthStart?: string;
  score: number;
  rank?: number;
  isVisible: boolean;
}

// ============================================================================
// Task Interfaces
// ============================================================================

export interface Task {
  _id: string;
  title: string;
  description: string;
  type: TaskType;
  difficulty: TaskDifficulty;
  gameType?: string;
  condition: string;
  targetCount: number;
  reward: number;
  isActive: boolean;
}

export interface UserTask {
  _id: string;
  userId: string;
  taskId: string;
  progress: number;
  completed: boolean;
  completedAt?: number;
  assignedDate: string;
}

// ============================================================================
// Notification Interface
// ============================================================================

export interface Notification {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  data?: any;
  createdAt: number;
}

// ============================================================================
// Badge Interfaces
// ============================================================================

export interface Badge {
  _id: string;
  name: string;
  description: string;
  category: BadgeCategory;
  iconUrl: string;
  xpReward: number;
}

export interface UserBadge {
  _id: string;
  userId: string;
  badgeId: string;
  earnedAt: number;
}

// ============================================================================
// Admin Interfaces
// ============================================================================

export interface AdminLog {
  _id: string;
  adminId: string;
  action: string;
  targetUserId?: string;
  targetTournamentId?: string;
  details: {
    before?: any;
    after?: any;
    note?: string;
  };
  createdAt: number;
}

export interface SiteSetting {
  _id: string;
  key: string;
  value: any;
  updatedBy: string;
  updatedAt: number;
}

// ============================================================================
// UI/Component Interfaces
// ============================================================================

export interface NotificationSettings {
  inApp: boolean;
  toast: boolean;
  email: boolean;
  dailyBonus: boolean;
  freeSpin: boolean;
  tasks: boolean;
  badges: boolean;
  levelUp: boolean;
  tournaments: boolean;
  leaderboard: boolean;
}

export interface PublicProfile {
  _id: string;
  username: string;
  displayName: string;
  avatarId: number;
  level: number;
  badges: UserBadge[];
  memberSince: number;
}

export interface UserStats {
  totalGamesPlayed: number;
  totalWins: number;
  winRate: number;
  blackjackStats: GameTypeStats;
  penaltyStats: GameTypeStats;
  biggestWin: number;
  currentStreak: number;
  longestStreak: number;
}

export interface GameTypeStats {
  gamesPlayed: number;
  wins: number;
  winRate: number;
  totalWon: number;
  totalLost: number;
  netEarnings: number;
}

// ============================================================================
// Error Interface
// ============================================================================

export interface ErrorResponse {
  code: string;
  message: string;
  details?: any;
  timestamp: number;
}
