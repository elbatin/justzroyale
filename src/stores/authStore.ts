import { create } from "zustand";
import { DEMO_USER, type MockUser } from "../lib/mockData";

export type User = MockUser;

const LOCAL_USER_KEY = "jzr_user";

function normalizeUser(raw: Partial<User>): User {
  return {
    ...DEMO_USER,
    ...raw,
    avatar: raw.avatar ?? "🎰",
    purchasedItems: raw.purchasedItems ?? [],
    equippedItems: raw.equippedItems ?? {},
    dailyTaskProgress: raw.dailyTaskProgress ?? {},
  };
}

function loadLocalSession(): User | null {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? normalizeUser(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveLocalSession(user: User | null) {
  if (user) localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(LOCAL_USER_KEY);
}

export interface AuthStore {
  slotRound: { committedBet: number } | null;
  user: User | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  sessionToken: string | null;

  beginSlotDeduction: (effectiveBet: number) => boolean;
  finishSlotRound: (coinsAfter: number, opts?: { totalWin?: number }) => void;
  rollbackSlotDeduction: () => void;
  clearSlotRoundSync: () => void;
  syncUserFromLive: (liveProfile: Record<string, unknown>) => void;

  setUser: (user: User | null) => void;
  hydrateUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginDemo: () => void;
  register: (
    email: string,
    username: string,
    password: string,
    opts?: { referralCode?: string; consentAge: boolean; consentTerms: boolean; consentVirtual: boolean }
  ) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; userId?: string }>;

  updateCoins: (delta: number) => void;
  addXP: (amount: number) => void;
  recordGame: (won: boolean) => void;
  purchaseItem: (itemId: string, price: number) => { success: boolean; error?: string };
  equipItem: (itemId: string, category: string) => void;
  updateTaskProgress: (taskId: string, progress: number, targetCount: number) => { completed: boolean; reward: number };
  persist: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  slotRound: null,
  user: null,
  isAuthenticated: false,
  hydrated: false,
  sessionToken: null,

  beginSlotDeduction: (effectiveBet) => {
    const u = get().user;
    if (!u || u.coins < effectiveBet) return false;
    const next = normalizeUser({ ...u, coins: u.coins - effectiveBet });
    saveLocalSession(next);
    set({ slotRound: { committedBet: effectiveBet }, user: next });
    return true;
  },

  finishSlotRound: (coinsAfter, opts) => {
    const u = get().user;
    if (!u) { set({ slotRound: null }); return; }
    let coins = Number(coinsAfter);
    if (!Number.isFinite(coins)) coins = u.coins + (opts?.totalWin ?? 0);
    const next = normalizeUser({ ...u, coins });
    saveLocalSession(next);
    set({ slotRound: null, user: next });
  },

  rollbackSlotDeduction: () => {
    const slot = get().slotRound;
    const u = get().user;
    if (!slot || !u) { set({ slotRound: null }); return; }
    const next = normalizeUser({ ...u, coins: u.coins + slot.committedBet });
    saveLocalSession(next);
    set({ slotRound: null, user: next });
  },

  clearSlotRoundSync: () => set({ slotRound: null }),

  syncUserFromLive: (liveProfile) => {
    const current = get().user;
    if (!current) return;
    const lockingCoins = get().slotRound != null;
    const merged = lockingCoins
      ? normalizeUser({ ...current, ...liveProfile, coins: current.coins })
      : normalizeUser({ ...current, ...liveProfile });
    saveLocalSession(merged);
    set({ user: merged });
  },

  setUser: (user) => {
    if (user) {
      saveLocalSession(user);
      set({ user: normalizeUser(user), isAuthenticated: true, hydrated: true, slotRound: null });
    } else {
      saveLocalSession(null);
      set({ user: null, isAuthenticated: false, hydrated: true, sessionToken: null, slotRound: null });
    }
  },

  hydrateUser: async () => {
    const stored = loadLocalSession();
    if (stored) {
      set({ user: stored, isAuthenticated: true, hydrated: true, slotRound: null });
    } else {
      set({ user: null, isAuthenticated: false, hydrated: true, slotRound: null });
    }
  },

  login: async (email, _password) => {
    if (!email.includes('@')) {
      return { success: false, error: 'Geçerli bir e-posta girin / Please enter a valid email' };
    }
    // demo@justzroyale.com → tam DemoKing profili
    if (email.toLowerCase() === 'demo@justzroyale.com') {
      const mockUser = normalizeUser(DEMO_USER);
      saveLocalSession(mockUser);
      set({ user: mockUser, isAuthenticated: true, hydrated: true, sessionToken: 'demo-token', slotRound: null });
      return { success: true };
    }
    // test@justzroyale.com → yeni oyuncu profili
    if (email.toLowerCase() === 'test@justzroyale.com') {
      const mockUser = normalizeUser({
        ...DEMO_USER,
        _id: 'test-user-001',
        email: 'test@justzroyale.com',
        username: 'TestPlayer',
        displayName: 'Test Player',
        avatar: '🎮',
        role: 'user',
        coins: 5000,
        totalEarned: 5000,
        totalSpent: 0,
        level: 3,
        xp: 2500,
        loginStreak: 1,
        totalGamesPlayed: 12,
        totalWins: 5,
        purchasedItems: [],
        equippedItems: {},
        dailyTaskProgress: {},
      });
      saveLocalSession(mockUser);
      set({ user: mockUser, isAuthenticated: true, hydrated: true, sessionToken: 'mock-token', slotRound: null });
      return { success: true };
    }
    // Diğer geçerli e-postalar için generic profil
    const mockUser = normalizeUser({
      ...DEMO_USER,
      email,
      username: email.split('@')[0] ?? 'Player',
      displayName: email.split('@')[0] ?? 'Player',
    });
    saveLocalSession(mockUser);
    set({ user: mockUser, isAuthenticated: true, hydrated: true, sessionToken: 'mock-token', slotRound: null });
    return { success: true };
  },

  loginDemo: () => {
    const mockUser = normalizeUser(DEMO_USER);
    saveLocalSession(mockUser);
    set({ user: mockUser, isAuthenticated: true, hydrated: true, sessionToken: 'demo-token', slotRound: null });
  },

  register: async (email, username, _password, _opts) => {
    if (!email.includes('@')) return { success: false, error: 'Geçerli e-posta girin' };
    if (username.length < 3) return { success: false, error: 'Kullanıcı adı en az 3 karakter olmalı' };
    const mockUser = normalizeUser({
      ...DEMO_USER,
      email,
      username,
      displayName: username,
      coins: 1000,
      level: 1,
      xp: 0,
    });
    saveLocalSession(mockUser);
    set({ user: mockUser, isAuthenticated: true, hydrated: true, sessionToken: 'mock-token', slotRound: null });
    return { success: true, userId: 'demo-user-001' };
  },

  updateCoins: (delta) => {
    const user = get().user;
    if (!user) return;
    const next = { ...user, coins: Math.max(0, user.coins + delta) };
    saveLocalSession(next);
    set({ user: next });
  },

  addXP: (amount) => {
    const user = get().user;
    if (!user) return;
    const xp = user.xp + amount;
    const next = { ...user, xp, level: Math.max(1, Math.floor(xp / 1000) + 1) };
    saveLocalSession(next);
    set({ user: next });
  },

  recordGame: (won) => {
    const user = get().user;
    if (!user) return;
    const next = {
      ...user,
      totalGamesPlayed: user.totalGamesPlayed + 1,
      totalWins: user.totalWins + (won ? 1 : 0),
    };
    saveLocalSession(next);
    set({ user: next });
  },

  purchaseItem: (itemId, price) => {
    const user = get().user;
    if (!user) return { success: false, error: 'Not logged in' };
    if (user.purchasedItems.includes(itemId)) return { success: false, error: 'Already owned' };
    if (user.coins < price) return { success: false, error: 'Insufficient balance' };
    const next = {
      ...user,
      coins: user.coins - price,
      purchasedItems: [...user.purchasedItems, itemId],
    };
    saveLocalSession(next);
    set({ user: next });
    return { success: true };
  },

  equipItem: (itemId, category) => {
    const user = get().user;
    if (!user) return;
    const next = {
      ...user,
      equippedItems: { ...user.equippedItems, [category]: itemId },
    };
    saveLocalSession(next);
    set({ user: next });
  },

  updateTaskProgress: (taskId, progress, targetCount) => {
    const user = get().user;
    if (!user) return { completed: false, reward: 0 };
    const existing = user.dailyTaskProgress[taskId];
    if (existing?.completed) return { completed: true, reward: 0 };
    const newProgress = (existing?.progress ?? 0) + progress;
    const completed = newProgress >= targetCount;
    const reward = completed ? 150 : 0;
    const next = {
      ...user,
      dailyTaskProgress: {
        ...user.dailyTaskProgress,
        [taskId]: { progress: newProgress, completed },
      },
      coins: completed ? user.coins + reward : user.coins,
    };
    saveLocalSession(next);
    set({ user: next });
    return { completed, reward };
  },

  persist: () => {
    const user = get().user;
    if (user) saveLocalSession(user);
  },

  logout: () => {
    saveLocalSession(null);
    set({ user: null, isAuthenticated: false, hydrated: true, sessionToken: null, slotRound: null });
  },
}));