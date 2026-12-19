import React, { createContext, useContext, useState } from 'react';

export type Lang = 'tr' | 'en';

const translations = {
  tr: {
    // Nav
    home: 'Ana Sayfa',
    leaderboard: 'Liderlik',
    shop: 'Mağaza',
    wheel: 'Çark',
    sports: 'Canlı İddia',
    profile: 'Profil',
    logout: 'Çıkış',
    balance: 'Bakiye',
    totalEarned: 'Toplam kazanç',
    wins: 'galibiyet',

    // Auth
    login: 'Giriş Yap',
    register: 'Kayıt Ol',
    demoLogin: 'Demo Girişi',
    email: 'E-posta',
    password: 'Şifre',
    username: 'Kullanıcı Adı',
    loginBtn: 'Giriş Yap',
    registerBtn: 'Kayıt Ol',
    demoNote: 'Demo hesabıyla tüm özellikleri keşfet',
    noAccount: 'Hesabın yok mu?',
    hasAccount: 'Zaten hesabın var mı?',

    // Games
    games: 'Oyunlar',
    minBet: 'Min bahis',
    insufficientBalance: 'Yetersiz Bakiye',
    level: 'Seviye',
    streak: 'Streak',
    totalGames: 'Toplam Oyun',
    xpToNext: "'e XP",

    // Landing
    heroTitle: 'Eğlencenin Yeni',
    heroHighlight: 'Adresi',
    heroDesc: 'Onlarca mini oyun, haftalık turnuvalar ve canlı liderlik sıralamaları ile arkadaşlarınla rekabet et. Tamamen ücretsiz, tamamen eğlenceli.',
    startFree: 'Ücretsiz Başla — 1.000 Puan Kazan',
    scrollDown: 'Aşağı kaydır',
    noCreditCard: '✅ Kayıt Kartı Gerekmez',
    noRealMoney: '✅ Gerçek Para Yok',
    totallyFree: '✅ Tamamen Ücretsiz',
    activePlayers: 'Aktif Oyuncu',
    todayGames: "Bugünkü Oyun",
    pointsDistributed: 'Dağıtılan Puan',
    digitalBadge: 'Dijital Eğlence Merkezi',
    gameWorldTitle: 'Oyun Dünyası',
    manyGames: 'Onlarca Farklı',
    miniGames: 'Mini Oyun',
    gamesDesc: 'Her zevke uygun oyunlar. Stratejik düşün, hızlı karar ver, liderlik sıralamasında yüksel.',
    featuresTitle: 'Platform Özellikleri',
    whyUs: 'Neden',
    howItWorks: 'Nasıl Çalışır?',
    stepsTitle: '3 Adımda',
    stepsHighlight: 'Başla',
    leaderboardTitle: 'Liderlik Sıralaması',
    champions: "Bu Haftanın",
    championsHighlight: 'Şampiyonları',
    joinFun: 'Eğlenceye Katıl!',
    joinDesc: 'Binlerce oyuncu seni bekliyor. Ücretsiz kaydol, anında oynamaya başla.',
    startNow: 'Hemen Ücretsiz Başla →',
    privacyPolicy: 'Gizlilik Politikası',
    terms: 'Kullanım Şartları',
    contact: 'İletişim',
    copyright: '© 2025 JustzRoyale. Tüm hakları saklıdır.',
    digitalCenter: '— Dijital Eğlence Merkezi',

    // Features
    f1title: 'Başlangıç Hediyesi',
    f1desc: 'Kayıt olunca anında 1.000 puan kazan. Hiçbir ödeme gerekmez.',
    f2title: 'Turnuvalar',
    f2desc: 'Haftalık ve aylık turnuvalara katıl, sıralamalarda yüksel.',
    f3title: 'Arkadaşlarınla Oyna',
    f3desc: 'Arkadaşlarını davet et, birlikte rekabet et ya da ekip kur.',
    f4title: 'Seviye Sistemi',
    f4desc: 'Her oyunda XP kazan, yeni unvanlar ve özel rozetler aç.',
    f5title: 'Günlük Görevler',
    f5desc: 'Her gün yeni görevler ve ödüller seni bekliyor.',
    f6title: 'Güvenli & Ücretsiz',
    f6desc: 'Gerçek para yok, tamamen güvenli. Sadece eğlence odaklı.',

    // Steps
    s1title: 'Ücretsiz Kayıt Ol',
    s1desc: 'Sadece kullanıcı adı ve e-posta ile saniyeler içinde hesap oluştur. Kredi kartı gerekmez, ücret yok.',
    s2title: '1.000 Puan Kazan',
    s2desc: 'Hesabın oluşturulduğu anda 1.000 başlangıç puanı anında hesabına yüklenir. Günlük girişlerle artır.',
    s3title: 'Oyna, Kazan, Yüksel',
    s3desc: 'İstediğin oyunu seç, puanlarını artır, turnuvalara katıl ve liderlik sıralamasında zirvede yerini al.',

    // Game names
    blackjack: 'Blackjack',
    penalty: 'Penaltı',
    horseRacing: 'At Yarışı',
    roulette: 'Rulet',
    aviator: 'Aviator',
    plinko: 'Plinko',
    chickenRoad: 'Chicken Road',
    sweetBonanza: 'Sweet Bonanza',
    gatesOfOlympus: 'Gates of Olympus',
    mines: 'Mines',

    // Leaderboard
    rank: 'Sıra',
    player: 'Oyuncu',
    score: 'Puan',
    weekly: 'Haftalık',
    monthly: 'Aylık',
    allTime: 'Tüm Zamanlar',

    // Shop
    shopTitle: 'Mağaza',
    buy: 'Satın Al',
    equipped: 'Equipped',
    equip: 'Giy',
    frames: 'Çerçeveler',
    effects: 'Efektler',
    usernameStyles: 'Kullanıcı Adı Stilleri',

    // Daily
    dailyBonus: 'Günlük Bonus',
    claim: 'Topla',
    claimed: 'Toplandı',
    tasks: 'Günlük Görevler',
    completed: 'Tamamlandı',

    // Profile
    statistics: 'İstatistikler',
    achievements: 'Başarılar',
    gamesPlayed: 'Oynanan Oyun',
    winRate: 'Kazanma Oranı',
    totalWins: 'Toplam Galibiyet',
  },

  en: {
    // Nav
    home: 'Home',
    leaderboard: 'Leaderboard',
    shop: 'Shop',
    wheel: 'Wheel',
    sports: 'Live Bets',
    profile: 'Profile',
    logout: 'Logout',
    balance: 'Balance',
    totalEarned: 'Total earned',
    wins: 'wins',

    // Auth
    login: 'Login',
    register: 'Register',
    demoLogin: 'Demo Login',
    email: 'Email',
    password: 'Password',
    username: 'Username',
    loginBtn: 'Sign In',
    registerBtn: 'Create Account',
    demoNote: 'Explore all features with a demo account',
    noAccount: "Don't have an account?",
    hasAccount: 'Already have an account?',

    // Games
    games: 'Games',
    minBet: 'Min bet',
    insufficientBalance: 'Insufficient Balance',
    level: 'Level',
    streak: 'Streak',
    totalGames: 'Total Games',
    xpToNext: ' XP to next',

    // Landing
    heroTitle: 'The New Address of',
    heroHighlight: 'Entertainment',
    heroDesc: 'Compete with friends through dozens of mini-games, weekly tournaments, and live leaderboards. Completely free, completely fun.',
    startFree: 'Start Free — Earn 1,000 Points',
    scrollDown: 'Scroll down',
    noCreditCard: '✅ No Credit Card Required',
    noRealMoney: '✅ No Real Money',
    totallyFree: '✅ Completely Free',
    activePlayers: 'Active Players',
    todayGames: "Today's Games",
    pointsDistributed: 'Points Distributed',
    digitalBadge: 'Digital Entertainment Hub',
    gameWorldTitle: 'Game World',
    manyGames: 'Dozens of Different',
    miniGames: 'Mini Games',
    gamesDesc: 'Games for every taste. Think strategically, decide fast, rise in the leaderboard.',
    featuresTitle: 'Platform Features',
    whyUs: 'Why',
    howItWorks: 'How Does It Work?',
    stepsTitle: 'Get Started in',
    stepsHighlight: '3 Steps',
    leaderboardTitle: 'Leaderboard',
    champions: "This Week's",
    championsHighlight: 'Champions',
    joinFun: 'Join the Fun!',
    joinDesc: 'Thousands of players are waiting for you. Sign up for free, start playing instantly.',
    startNow: 'Start Free Now →',
    privacyPolicy: 'Privacy Policy',
    terms: 'Terms of Service',
    contact: 'Contact',
    copyright: '© 2025 JustzRoyale. All rights reserved.',
    digitalCenter: '— Digital Entertainment Hub',

    // Features
    f1title: 'Welcome Gift',
    f1desc: 'Earn 1,000 points instantly when you register. No payment required.',
    f2title: 'Tournaments',
    f2desc: 'Join weekly and monthly tournaments, climb the rankings.',
    f3title: 'Play with Friends',
    f3desc: "Invite your friends, compete together or form a team.",
    f4title: 'Level System',
    f4desc: 'Earn XP in every game, unlock new titles and special badges.',
    f5title: 'Daily Tasks',
    f5desc: 'New tasks and rewards are waiting for you every day.',
    f6title: 'Safe & Free',
    f6desc: 'No real money, completely safe. Entertainment focused only.',

    // Steps
    s1title: 'Register for Free',
    s1desc: 'Create an account in seconds with just a username and email. No credit card, no fees.',
    s2title: 'Earn 1,000 Points',
    s2desc: 'As soon as your account is created, 1,000 starting points are instantly loaded. Increase with daily logins.',
    s3title: 'Play, Win, Rise',
    s3desc: 'Choose your game, increase your points, join tournaments and claim your spot at the top of the leaderboard.',

    // Game names
    blackjack: 'Blackjack',
    penalty: 'Penalty Shootout',
    horseRacing: 'Horse Racing',
    roulette: 'Roulette',
    aviator: 'Aviator',
    plinko: 'Plinko',
    chickenRoad: 'Chicken Road',
    sweetBonanza: 'Sweet Bonanza',
    gatesOfOlympus: 'Gates of Olympus',
    mines: 'Mines',

    // Leaderboard
    rank: 'Rank',
    player: 'Player',
    score: 'Score',
    weekly: 'Weekly',
    monthly: 'Monthly',
    allTime: 'All Time',

    // Shop
    shopTitle: 'Shop',
    buy: 'Buy',
    equipped: 'Equipped',
    equip: 'Equip',
    frames: 'Frames',
    effects: 'Effects',
    usernameStyles: 'Username Styles',

    // Daily
    dailyBonus: 'Daily Bonus',
    claim: 'Claim',
    claimed: 'Claimed',
    tasks: 'Daily Tasks',
    completed: 'Completed',

    // Profile
    statistics: 'Statistics',
    achievements: 'Achievements',
    gamesPlayed: 'Games Played',
    winRate: 'Win Rate',
    totalWins: 'Total Wins',
  },
} as const;

export type TranslationKey = keyof typeof translations.tr;

interface LangContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LangContext = createContext<LangContextType>({
  lang: 'tr',
  setLang: () => undefined,
  t: (key) => key,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const stored = (localStorage.getItem('jzr_lang') as Lang) ?? 'tr';
  const [lang, setLangState] = useState<Lang>(stored);

  const setLang = (l: Lang) => {
    localStorage.setItem('jzr_lang', l);
    setLangState(l);
  };

  const t = (key: TranslationKey): string => translations[lang][key] ?? key;

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}