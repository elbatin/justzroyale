// ─── Mock Data — tüm Convex bağlantıları kaldırıldı ───────────────────────────
// Bu site tamamen gösterimlik (demo/portfolio) amaçlıdır.

export interface MockUser {
  _id: string;
  email: string;
  username: string;
  displayName: string;
  avatar: string;
  avatarId: number;
  role: 'user' | 'vip' | 'moderator' | 'admin';
  coins: number;
  totalEarned: number;
  totalSpent: number;
  level: number;
  xp: number;
  loginStreak: number;
  totalGamesPlayed: number;
  totalWins: number;
  lastBonusClaimedAt: number | null;
  purchasedItems: string[];
  equippedItems: { frame?: string; username?: string; effect?: string };
  dailyTaskProgress: Record<string, { progress: number; completed: boolean }>;
}

export const DEMO_USER: MockUser = {
  _id: 'demo-user-001',
  email: 'demo@justzroyale.com',
  username: 'DemoKing',
  displayName: 'Demo King',
  avatar: '👑',
  avatarId: 1,
  role: 'vip',
  coins: 12_500,
  totalEarned: 87_400,
  totalSpent: 74_900,
  level: 14,
  xp: 14_320,
  loginStreak: 7,
  totalGamesPlayed: 234,
  totalWins: 98,
  lastBonusClaimedAt: null,
  purchasedItems: ['frame_gold', 'effect_fire'],
  equippedItems: { frame: 'frame_gold' },
  dailyTaskProgress: {
    play_5_games: { progress: 3, completed: false },
    win_blackjack: { progress: 1, completed: true },
    spin_wheel: { progress: 0, completed: false },
  },
};

// ─── Leaderboard ─────────────────────────────────────────────────────────────
export interface LeaderboardEntry {
  rank: number;
  username: string;
  displayName: string;
  avatar: string;
  score: number;
  level: number;
  wins: number;
}

export const MOCK_LEADERBOARD_WEEKLY: LeaderboardEntry[] = [
  { rank: 1, username: 'ProGambler99', displayName: 'ProGambler99', avatar: '🎯', score: 245_800, level: 32, wins: 187 },
  { rank: 2, username: 'LuckyStrike', displayName: 'LuckyStrike', avatar: '⚡', score: 198_450, level: 28, wins: 154 },
  { rank: 3, username: 'AceKing', displayName: 'AceKing', avatar: '🃏', score: 176_200, level: 25, wins: 132 },
  { rank: 4, username: 'SpinMaster', displayName: 'SpinMaster', avatar: '🎡', score: 154_900, level: 22, wins: 119 },
  { rank: 5, username: 'DemoKing', displayName: 'Demo King', avatar: '👑', score: 145_000, level: 14, wins: 98 },
  { rank: 6, username: 'GoldRush', displayName: 'GoldRush', avatar: '🏆', score: 132_400, level: 20, wins: 105 },
  { rank: 7, username: 'BlackJester', displayName: 'BlackJester', avatar: '🃏', score: 121_700, level: 18, wins: 89 },
  { rank: 8, username: 'NightOwl', displayName: 'NightOwl', avatar: '🦉', score: 115_300, level: 17, wins: 76 },
  { rank: 9, username: 'TurboSpin', displayName: 'TurboSpin', avatar: '🌀', score: 108_900, level: 16, wins: 71 },
  { rank: 10, username: 'DiamondHands', displayName: 'DiamondHands', avatar: '💎', score: 99_500, level: 15, wins: 64 },
];

export const MOCK_LEADERBOARD_MONTHLY: LeaderboardEntry[] = [
  { rank: 1, username: 'AceKing', displayName: 'AceKing', avatar: '🃏', score: 892_000, level: 25, wins: 512 },
  { rank: 2, username: 'ProGambler99', displayName: 'ProGambler99', avatar: '🎯', score: 745_000, level: 32, wins: 421 },
  { rank: 3, username: 'LuckyStrike', displayName: 'LuckyStrike', avatar: '⚡', score: 678_000, level: 28, wins: 389 },
  { rank: 4, username: 'GoldRush', displayName: 'GoldRush', avatar: '🏆', score: 612_000, level: 20, wins: 345 },
  { rank: 5, username: 'DemoKing', displayName: 'Demo King', avatar: '👑', score: 580_000, level: 14, wins: 298 },
  { rank: 6, username: 'SpinMaster', displayName: 'SpinMaster', avatar: '🎡', score: 534_000, level: 22, wins: 287 },
  { rank: 7, username: 'DiamondHands', displayName: 'DiamondHands', avatar: '💎', score: 498_000, level: 15, wins: 256 },
  { rank: 8, username: 'TurboSpin', displayName: 'TurboSpin', avatar: '🌀', score: 445_000, level: 16, wins: 231 },
  { rank: 9, username: 'NightOwl', displayName: 'NightOwl', avatar: '🦉', score: 412_000, level: 17, wins: 208 },
  { rank: 10, username: 'BlackJester', displayName: 'BlackJester', avatar: '🃏', score: 378_000, level: 18, wins: 195 },
];

export const MOCK_LEADERBOARD_ALLTIME: LeaderboardEntry[] = [
  { rank: 1, username: 'LegendSlayer', displayName: 'LegendSlayer', avatar: '🔱', score: 4_200_000, level: 55, wins: 2_341 },
  { rank: 2, username: 'AceKing', displayName: 'AceKing', avatar: '🃏', score: 3_850_000, level: 25, wins: 1_987 },
  { rank: 3, username: 'ProGambler99', displayName: 'ProGambler99', avatar: '🎯', score: 3_120_000, level: 32, wins: 1_654 },
  { rank: 4, username: 'GoldRush', displayName: 'GoldRush', avatar: '🏆', score: 2_780_000, level: 20, wins: 1_432 },
  { rank: 5, username: 'DemoKing', displayName: 'Demo King', avatar: '👑', score: 2_450_000, level: 14, wins: 1_298 },
  { rank: 6, username: 'LuckyStrike', displayName: 'LuckyStrike', avatar: '⚡', score: 2_100_000, level: 28, wins: 1_123 },
  { rank: 7, username: 'SpinMaster', displayName: 'SpinMaster', avatar: '🎡', score: 1_890_000, level: 22, wins: 987 },
  { rank: 8, username: 'DiamondHands', displayName: 'DiamondHands', avatar: '💎', score: 1_650_000, level: 15, wins: 876 },
  { rank: 9, username: 'TurboSpin', displayName: 'TurboSpin', avatar: '🌀', score: 1_420_000, level: 16, wins: 765 },
  { rank: 10, username: 'NightOwl', displayName: 'NightOwl', avatar: '🦉', score: 1_230_000, level: 17, wins: 654 },
];

// ─── Sports / Matches ─────────────────────────────────────────────────────────
export interface MockMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeFlag: string;
  awayFlag: string;
  league: string;
  startTime: string;
  status: 'upcoming' | 'live' | 'finished';
  homeScore?: number;
  awayScore?: number;
  minute?: number;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
}

const now = new Date();
const inHours = (h: number) => new Date(now.getTime() + h * 3600_000).toISOString();

export const MOCK_MATCHES: MockMatch[] = [
  {
    id: 'm1', homeTeam: 'Galatasaray', awayTeam: 'Fenerbahçe', homeFlag: '🦁', awayFlag: '🦅',
    league: 'Süper Lig', startTime: inHours(1), status: 'upcoming',
    homeOdds: 2.15, drawOdds: 3.40, awayOdds: 3.10,
  },
  {
    id: 'm2', homeTeam: 'Real Madrid', awayTeam: 'Barcelona', homeFlag: '👑', awayFlag: '🔵',
    league: 'La Liga', startTime: inHours(2), status: 'upcoming',
    homeOdds: 1.85, drawOdds: 3.60, awayOdds: 3.90,
  },
  {
    id: 'm3', homeTeam: 'Manchester City', awayTeam: 'Arsenal', homeFlag: '🔵', awayFlag: '🔴',
    league: 'Premier League', startTime: inHours(-0.5), status: 'live',
    homeScore: 1, awayScore: 0, minute: 67,
    homeOdds: 1.70, drawOdds: 3.80, awayOdds: 4.20,
  },
  {
    id: 'm4', homeTeam: 'Bayern Munich', awayTeam: 'Borussia Dortmund', homeFlag: '🔴', awayFlag: '🟡',
    league: 'Bundesliga', startTime: inHours(3), status: 'upcoming',
    homeOdds: 1.60, drawOdds: 4.10, awayOdds: 5.00,
  },
  {
    id: 'm5', homeTeam: 'PSG', awayTeam: 'Lyon', homeFlag: '🗼', awayFlag: '🔴',
    league: 'Ligue 1', startTime: inHours(4), status: 'upcoming',
    homeOdds: 1.45, drawOdds: 4.50, awayOdds: 6.00,
  },
  {
    id: 'm6', homeTeam: 'Juventus', awayTeam: 'AC Milan', homeFlag: '⚫', awayFlag: '🔴',
    league: 'Serie A', startTime: inHours(5), status: 'upcoming',
    homeOdds: 2.05, drawOdds: 3.30, awayOdds: 3.45,
  },
  {
    id: 'm7', homeTeam: 'Liverpool', awayTeam: 'Chelsea', homeFlag: '🔴', awayFlag: '🔵',
    league: 'Premier League', startTime: inHours(-2), status: 'finished',
    homeScore: 2, awayScore: 1,
    homeOdds: 1.95, drawOdds: 3.50, awayOdds: 3.70,
  },
  {
    id: 'm8', homeTeam: 'Beşiktaş', awayTeam: 'Trabzonspor', homeFlag: '⚫', awayFlag: '🔵',
    league: 'Süper Lig', startTime: inHours(-1), status: 'live',
    homeScore: 0, awayScore: 0, minute: 34,
    homeOdds: 2.30, drawOdds: 3.20, awayOdds: 2.90,
  },
];

export interface MockBet {
  id: string;
  matchId: string;
  selection: 'home' | 'draw' | 'away';
  odds: number;
  amount: number;
  status: 'pending' | 'won' | 'lost';
  placedAt: string;
}

export const MOCK_MY_BETS: MockBet[] = [
  { id: 'b1', matchId: 'm3', selection: 'home', odds: 1.70, amount: 500, status: 'pending', placedAt: new Date(now.getTime() - 3600_000).toISOString() },
  { id: 'b2', matchId: 'm7', selection: 'home', odds: 1.95, amount: 300, status: 'won', placedAt: new Date(now.getTime() - 7_200_000).toISOString() },
  { id: 'b3', matchId: 'm6', selection: 'away', odds: 3.45, amount: 100, status: 'pending', placedAt: new Date(now.getTime() - 1_800_000).toISOString() },
];

// ─── Shop ─────────────────────────────────────────────────────────────────────
export interface ShopItem {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  price: number;
  category: 'frame' | 'effect' | 'username';
  preview: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const MOCK_SHOP_ITEMS: ShopItem[] = [
  { id: 'frame_gold', name: 'Altın Çerçeve', nameEn: 'Gold Frame', description: 'Avatarını altın çerçeve ile süsle', descriptionEn: 'Decorate your avatar with a gold frame', price: 2000, category: 'frame', preview: '🟡', rarity: 'rare' },
  { id: 'frame_diamond', name: 'Elmas Çerçeve', nameEn: 'Diamond Frame', description: 'En nadide çerçeve koleksiyonu', descriptionEn: 'The rarest frame collection', price: 5000, category: 'frame', preview: '💎', rarity: 'legendary' },
  { id: 'frame_fire', name: 'Ateş Çerçeve', nameEn: 'Fire Frame', description: 'Ateşli bir giriş yap', descriptionEn: 'Make a fiery entrance', price: 3000, category: 'frame', preview: '🔥', rarity: 'epic' },
  { id: 'frame_neon', name: 'Neon Çerçeve', nameEn: 'Neon Frame', description: 'Neon ışıklı çerçeve', descriptionEn: 'Neon-lit frame', price: 1500, category: 'frame', preview: '✨', rarity: 'common' },
  { id: 'effect_fire', name: 'Ateş Efekti', nameEn: 'Fire Effect', description: 'Kazanınca ateş efekti göster', descriptionEn: 'Show fire effect when you win', price: 4000, category: 'effect', preview: '🔥', rarity: 'epic' },
  { id: 'effect_stars', name: 'Yıldız Yağmuru', nameEn: 'Star Rain', description: 'Yıldız yağmuru efekti', descriptionEn: 'Star rain effect', price: 2500, category: 'effect', preview: '⭐', rarity: 'rare' },
  { id: 'effect_lightning', name: 'Şimşek Efekti', nameEn: 'Lightning Effect', description: 'Elektrikli kazanç kutlaması', descriptionEn: 'Electric win celebration', price: 6000, category: 'effect', preview: '⚡', rarity: 'legendary' },
  { id: 'username_rainbow', name: 'Gökkuşağı İsim', nameEn: 'Rainbow Name', description: 'İsmini gökkuşağı renkleriyle göster', descriptionEn: 'Show your name in rainbow colors', price: 3500, category: 'username', preview: '🌈', rarity: 'epic' },
  { id: 'username_gold', name: 'Altın İsim', nameEn: 'Gold Name', description: 'Altın renkli kullanıcı adı', descriptionEn: 'Gold colored username', price: 2000, category: 'username', preview: '🥇', rarity: 'rare' },
];

// ─── Tournaments ───────────────────────────────────────────────────────────────
export interface Tournament {
  id: string;
  name: string;
  nameEn: string;
  game: string;
  prizePool: number;
  entryFee: number;
  participants: number;
  maxParticipants: number;
  startTime: string;
  endTime: string;
  status: 'upcoming' | 'active' | 'finished';
}

export const MOCK_TOURNAMENTS: Tournament[] = [
  {
    id: 't1', name: 'Haftalık Blackjack Şampiyonası', nameEn: 'Weekly Blackjack Championship',
    game: 'Blackjack', prizePool: 50_000, entryFee: 500,
    participants: 128, maxParticipants: 256,
    startTime: inHours(12), endTime: inHours(84), status: 'upcoming',
  },
  {
    id: 't2', name: 'Penaltı Kupası', nameEn: 'Penalty Cup',
    game: 'Penalty', prizePool: 25_000, entryFee: 250,
    participants: 64, maxParticipants: 128,
    startTime: inHours(-6), endTime: inHours(18), status: 'active',
  },
  {
    id: 't3', name: 'Aviator Yüksek Uçuş', nameEn: 'Aviator High Flight',
    game: 'Aviator', prizePool: 100_000, entryFee: 1000,
    participants: 200, maxParticipants: 200,
    startTime: inHours(24), endTime: inHours(168), status: 'upcoming',
  },
];

// ─── Daily Tasks ───────────────────────────────────────────────────────────────
export interface DailyTask {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  icon: string;
  targetCount: number;
  reward: number;
  xpReward: number;
}

export const MOCK_DAILY_TASKS: DailyTask[] = [
  { id: 'play_5_games', title: '5 Oyun Oyna', titleEn: 'Play 5 Games', description: 'Herhangi 5 oyun oyna', descriptionEn: 'Play any 5 games', icon: '🎮', targetCount: 5, reward: 200, xpReward: 100 },
  { id: 'win_blackjack', title: 'Blackjack Kazan', titleEn: 'Win at Blackjack', description: 'Blackjackta 1 el kazan', descriptionEn: 'Win 1 hand at Blackjack', icon: '🃏', targetCount: 1, reward: 150, xpReward: 75 },
  { id: 'spin_wheel', title: 'Çarkı Çevir', titleEn: 'Spin the Wheel', description: 'Şans çarkını bir kez çevir', descriptionEn: 'Spin the wheel once', icon: '🎡', targetCount: 1, reward: 100, xpReward: 50 },
  { id: 'penalty_goal', title: 'Penaltı At', titleEn: 'Score a Penalty', description: 'Penaltıda gol at', descriptionEn: 'Score in penalty', icon: '⚽', targetCount: 1, reward: 100, xpReward: 50 },
  { id: 'aviator_x2', title: 'Aviator x2', titleEn: 'Aviator x2', description: 'Aviator\'da x2 çarpanı yakala', descriptionEn: 'Catch x2 multiplier in Aviator', icon: '✈️', targetCount: 1, reward: 300, xpReward: 150 },
];

// ─── Platform Stats (for landing page) ────────────────────────────────────────
export const PLATFORM_STATS = {
  totalPlayers: 47_832,
  gamesToday: 12_450,
  jackpotPool: 2_840_000,
};

export const TOP_PLAYERS_LANDING = MOCK_LEADERBOARD_WEEKLY.slice(0, 5).map((p) => ({
  rank: p.rank,
  username: p.username,
  score: p.score,
}));