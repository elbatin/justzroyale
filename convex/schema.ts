import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const cardSchema = v.object({
  suit: v.union(
    v.literal("hearts"),
    v.literal("diamonds"),
    v.literal("clubs"),
    v.literal("spades")
  ),
  value: v.union(
    v.literal("2"), v.literal("3"), v.literal("4"), v.literal("5"),
    v.literal("6"), v.literal("7"), v.literal("8"), v.literal("9"),
    v.literal("10"), v.literal("J"), v.literal("Q"), v.literal("K"), v.literal("A")
  ),
});

const tournamentPrizeSchema = v.object({
  rank: v.number(),
  rankEnd: v.optional(v.number()),
  coins: v.number(),
  badgeId: v.optional(v.string()),
});

export default defineSchema({
  users: defineTable({
    email: v.string(),
    username: v.string(),
    displayName: v.string(),
    avatarId: v.number(),
    avatar: v.optional(v.string()),
    passwordHash: v.optional(v.string()),
    
    role: v.union(
      v.literal("user"),
      v.literal("vip"),
      v.literal("moderator"),
      v.literal("admin"),
      v.literal("super_admin")
    ),
    status: v.union(
      v.literal("active"),
      v.literal("banned"),
      v.literal("suspended")
    ),
    banExpiresAt: v.optional(v.number()),
    banReason: v.optional(v.string()),
    
    coins: v.number(),
    totalEarned: v.number(),
    totalSpent: v.number(),
    
    level: v.number(),
    xp: v.number(),
    
    loginStreak: v.number(),
    lastLoginDate: v.optional(v.string()),
    lastBonusClaimedAt: v.optional(v.number()),
    lastFreeSpinAt: v.optional(v.number()),
    lastAutoSpinAt: v.optional(v.number()),
    lastPowerUpRefreshAt: v.optional(v.number()),
    
    totalGamesPlayed: v.number(),
    totalWins: v.number(),
    
    emailVerified: v.boolean(),
    lastSeenAt: v.number(),
    lastIp: v.optional(v.string()),

    // Referral system
    referralCode: v.optional(v.string()),
    referredBy: v.optional(v.id("users")),
    referralCount: v.optional(v.number()),

    /** Kayıt sırasında alınan açık rızalar (yeni kullanıcılar) */
    consentAge: v.optional(v.boolean()),
    consentTerms: v.optional(v.boolean()),
    consentVirtual: v.optional(v.boolean()),
    consentDate: v.optional(v.number()),

    // Daily win cap tracking
    dailyWinAmount: v.optional(v.number()),
    dailyWinDate: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_username", ["username"])
    .index("by_status", ["status"])
    .index("by_level", ["level"])
    .index("by_coins", ["coins"])
    .index("by_referral_code", ["referralCode"]),

  transactions: defineTable({
    userId: v.id("users"),
    type: v.union(
      v.literal("signup_bonus"),
      v.literal("daily_bonus"),
      v.literal("free_spin"),
      v.literal("task_reward"),
      v.literal("achievement_reward"),
      v.literal("tournament_prize"),
      v.literal("leaderboard_prize"),
      v.literal("referral_bonus"),
      v.literal("game_win"),
      v.literal("game_loss"),
      v.literal("tournament_entry"),
      v.literal("shop_purchase"),
      v.literal("wheel_spin"),
      v.literal("admin_add"),
      v.literal("admin_remove"),
      v.literal("aviator_bet"),
      v.literal("aviator_cashout"),
      v.literal("aviator_crash"),
      v.literal("plinko_bet"),
      v.literal("plinko_win"),
      v.literal("chicken_bet"),
      v.literal("chicken_cashout"),
      v.literal("chicken_death"),
      v.literal("sweet_bonanza_bet"),
      v.literal("sweet_bonanza_win"),
      v.literal("olympus_bet"),
      v.literal("olympus_win"),
      v.literal("mines_bet"),
      v.literal("mines_win"),
      v.literal("sports_bet"),
      v.literal("sports_bet_win"),
      v.literal("sports_bet_loss"),
      v.literal("sports_bet_cancel"),
      /** Eski reklam ödülü satırları (artık oluşturulmaz) */
      v.literal("ad_reward"),
    ),
    amount: v.number(),
    balanceBefore: v.number(),
    balanceAfter: v.number(),
    gameSessionId: v.optional(v.id("game_sessions")),
    tournamentId: v.optional(v.id("tournaments")),
    note: v.optional(v.string()),
    adminId: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_created", ["createdAt"]),

  shop_items: defineTable({
    id: v.string(),
    name: v.string(),
    category: v.union(
      v.literal("frame"),
      v.literal("username"),
      v.literal("effect"),
      v.literal("card"),
      v.literal("field"),
      v.literal("plane"),
      v.literal("chicken"),
      v.literal("aviator_theme"),
      v.literal("chicken_map")
    ),
    price: v.number(),
    rarity: v.union(
      v.literal("common"),
      v.literal("rare"),
      v.literal("epic"),
      v.literal("legendary")
    ),
    previewData: v.any(),
    isLimited: v.boolean(),
    stock: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_item_id", ["id"])
    .index("by_category", ["category"]),

  user_inventory: defineTable({
    userId: v.id("users"),
    itemId: v.string(),
    purchasedAt: v.number(),
    isEquipped: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_item", ["userId", "itemId"]),

  wheel_spins: defineTable({
    userId: v.id("users"),
    spinType: v.union(
      v.literal("free"),
      v.literal("premium"),
      v.literal("bonus")
    ),
    result: v.any(),
    coinsWon: v.number(),
    itemWon: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),

  user_wheel_state: defineTable({
    userId: v.id("users"),
    lastFreeSpinAt: v.optional(v.number()),
    premiumSpinsAvailable: v.number(),
  })
    .index("by_user", ["userId"]),

  plinko_rounds: defineTable({
    userId: v.id("users"),
    betAmount: v.number(),
    risk: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    rows: v.number(),
    path: v.array(v.number()),
    slot: v.number(),
    multiplier: v.number(),
    payout: v.number(),
    profit: v.number(),
    serverSeed: v.string(),
    serverSeedHash: v.string(),
    clientSeed: v.string(),
    nonce: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_created", ["createdAt"]),

  game_sessions: defineTable({
    userId: v.id("users"),
    gameType: v.union(
      v.literal("blackjack"),
      v.literal("penalty"),
      v.literal("horse_racing"),
      v.literal("roulette"),
      v.literal("aviator"),
      v.literal("plinko"),
      v.literal("chicken_road"),
      v.literal("sweet_bonanza"),
      v.literal("gates_of_olympus"),
      v.literal("mines")
    ),
    betAmount: v.number(),
    result: v.union(
      v.literal("win"),
      v.literal("loss"),
      v.literal("push")
    ),
    payout: v.number(),
    coinsBefore: v.number(),
    coinsAfter: v.number(),
    xpEarned: v.number(),
    tournamentId: v.optional(v.id("tournaments")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_tournament", ["tournamentId"])
    .index("by_created", ["createdAt"]),

  blackjack_hands: defineTable({
    sessionId: v.id("game_sessions"),
    userId: v.id("users"),
    playerCards: v.array(cardSchema),
    dealerCards: v.array(cardSchema),
    playerTotal: v.number(),
    dealerTotal: v.number(),
    actions: v.array(v.string()),
    isBlackjack: v.boolean(),
    isBust: v.boolean(),
    result: v.string(),
    createdAt: v.number(),
  })
    .index("by_session", ["sessionId"])
    .index("by_user", ["userId"])
    .index("by_created", ["createdAt"]),


  penalty_rounds: defineTable({
    sessionId: v.id("game_sessions"),
    userId: v.id("users"),
    mode: v.union(
      v.literal("shooter"),
      v.literal("keeper")
    ),
    playerChoice: v.number(),
    systemChoice: v.number(),
    isGoal: v.boolean(),
    comboCount: v.number(),
    powerUpUsed: v.optional(v.string()),
    serverHash: v.string(),
    createdAt: v.number(),
  })
    .index("by_session", ["sessionId"])
    .index("by_user", ["userId"])
    .index("by_created", ["createdAt"]),

  horse_races: defineTable({
    status: v.union(
      v.literal("waiting"),
      v.literal("running"),
      v.literal("finished")
    ),
    horses: v.array(v.object({
      id: v.string(),
      name: v.string(),
      color: v.string(),
      odds: v.number(),
      position: v.number(),
      lane: v.number()
    })),
    startedAt: v.optional(v.number()),
    finishedAt: v.optional(v.number()),
    winnerId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"]),

  horse_bets: defineTable({
    userId: v.id("users"),
    raceId: v.id("horse_races"),
    horseId: v.string(),
    amount: v.number(),
    odds: v.number(),
    payout: v.optional(v.number()),
    status: v.union(
      v.literal("pending"),
      v.literal("won"),
      v.literal("lost")
    ),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_race", ["raceId"])
    .index("by_user_race", ["userId", "raceId"]),


  roulette_rounds: defineTable({
    userId: v.id("users"),
    bets: v.array(v.object({
      type: v.string(),
      numbers: v.array(v.number()),
      amount: v.number()
    })),
    result: v.optional(v.object({
      number: v.number(),
      color: v.string()
    })),
    totalBet: v.number(),
    totalPayout: v.optional(v.number()),
    status: v.union(
      v.literal("betting"),
      v.literal("spinning"),
      v.literal("finished")
    ),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),


  tournaments: defineTable({
    name: v.string(),
    description: v.string(),
    bannerUrl: v.optional(v.string()),
    type: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("special"),
      v.literal("vip"),
      v.literal("free_spin")
    ),
    status: v.union(
      v.literal("draft"),
      v.literal("upcoming"),
      v.literal("active"),
      v.literal("finished"),
      v.literal("cancelled")
    ),
    eligibleGames: v.array(v.string()),
    scoreType: v.union(
      v.literal("net_earnings"),
      v.literal("total_earnings"),
      v.literal("highest_single")
    ),
    entryFee: v.number(),
    minLevel: v.optional(v.number()),
    participantLimit: v.number(),
    participantCount: v.number(),
    prizes: v.array(tournamentPrizeSchema),
    startAt: v.number(),
    endAt: v.number(),
    createdBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_type", ["type"])
    .index("by_start", ["startAt"])
    .index("by_created", ["createdAt"]),

  tournament_participants: defineTable({
    tournamentId: v.id("tournaments"),
    userId: v.id("users"),
    score: v.number(),
    rank: v.optional(v.number()),
    prizeEarned: v.optional(v.number()),
    joinedAt: v.number(),
  })
    .index("by_tournament", ["tournamentId"])
    .index("by_user", ["userId"])
    .index("by_tournament_score", ["tournamentId", "score"]),

  leaderboard_weekly: defineTable({
    userId: v.id("users"),
    weekStart: v.string(),
    score: v.number(),
    rank: v.optional(v.number()),
    isVisible: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_week", ["weekStart"])
    .index("by_week_score", ["weekStart", "score"])
    .index("by_user_week", ["userId", "weekStart"]),

  leaderboard_monthly: defineTable({
    userId: v.id("users"),
    monthStart: v.string(),
    score: v.number(),
    rank: v.optional(v.number()),
    isVisible: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_month", ["monthStart"])
    .index("by_month_score", ["monthStart", "score"])
    .index("by_user_month", ["userId", "monthStart"]),

  leaderboard_alltime: defineTable({
    userId: v.id("users"),
    score: v.number(),
    rank: v.optional(v.number()),
    isVisible: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_score", ["score"]),

  tasks: defineTable({
    title: v.string(),
    description: v.string(),
    type: v.union(
      v.literal("daily"),
      v.literal("weekly")
    ),
    difficulty: v.union(
      v.literal("easy"),
      v.literal("medium"),
      v.literal("hard")
    ),
    gameType: v.optional(v.string()),
    condition: v.string(),
    targetCount: v.number(),
    reward: v.number(),
    isActive: v.boolean(),
  })
    .index("by_type", ["type"])
    .index("by_active", ["isActive"]),

  user_tasks: defineTable({
    userId: v.id("users"),
    taskId: v.id("tasks"),
    progress: v.number(),
    completed: v.boolean(),
    completedAt: v.optional(v.number()),
    assignedDate: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_user_date", ["userId", "assignedDate"])
    .index("by_task", ["taskId"])
    .index("by_completed", ["completed"]),

  notifications: defineTable({
    userId: v.id("users"),
    type: v.string(),
    title: v.string(),
    message: v.string(),
    isRead: v.boolean(),
    data: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_read", ["userId", "isRead"])
    .index("by_created", ["createdAt"]),

  sports_matches: defineTable({
    matchId: v.number(),
    leagueId: v.number(),
    leagueName: v.string(),
    leagueLogo: v.optional(v.string()),
    homeTeam: v.string(),
    homeLogo: v.optional(v.string()),
    awayTeam: v.string(),
    awayLogo: v.optional(v.string()),
    homeOdds: v.number(),
    drawOdds: v.number(),
    awayOdds: v.number(),
    bttsYesOdds: v.optional(v.number()),
    bttsNoOdds: v.optional(v.number()),
    status: v.string(),
    homeScore: v.number(),
    awayScore: v.number(),
    htHomeScore: v.optional(v.number()),
    htAwayScore: v.optional(v.number()),
    minute: v.optional(v.number()),
    startTime: v.number(),
    lastUpdated: v.number(),
  })
    .index("by_matchId", ["matchId"])
    .index("by_status", ["status"])
    .index("by_league", ["leagueId"]),

  sports_bets: defineTable({
    userId: v.id("users"),
    matchId: v.number(),
    homeTeam: v.string(),
    awayTeam: v.string(),
    leagueName: v.string(),
    betType: v.union(
      v.literal("home"), v.literal("draw"), v.literal("away"),
      v.literal("btts_yes"), v.literal("btts_no"),
      v.literal("dc_1x"), v.literal("dc_12"), v.literal("dc_x2"),
      v.literal("over25"), v.literal("under25"),
      v.literal("over35"), v.literal("under35"),
      v.literal("ht_over05"), v.literal("ht_under05"),
      v.literal("ht_over15"), v.literal("ht_under15"),
      v.literal("hcp1_home"), v.literal("hcp1_draw"), v.literal("hcp1_away"),
      v.literal("hcp2_home"), v.literal("hcp2_draw"), v.literal("hcp2_away"),
      v.literal("hcp0a_home"), v.literal("hcp0a_draw"), v.literal("hcp0a_away"),
      v.literal("htft_hh"), v.literal("htft_hd"), v.literal("htft_ha"),
      v.literal("htft_dh"), v.literal("htft_dd"), v.literal("htft_da"),
      v.literal("htft_ah"), v.literal("htft_ad"), v.literal("htft_aa"),
      v.literal("ms_home_over15"), v.literal("ms_draw_over15"), v.literal("ms_away_over15"),
      v.literal("ms_home_under15"), v.literal("ms_draw_under15"), v.literal("ms_away_under15")
    ),
    odds: v.number(),
    amount: v.number(),
    potentialWin: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("won"),
      v.literal("lost"),
      v.literal("cancelled")
    ),
    settledAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_match", ["matchId"])
    .index("by_user_and_status", ["userId", "status"]),

  api_request_log: defineTable({
    date: v.string(),
    count: v.number(),
    lastRequestAt: v.number(),
  })
    .index("by_date", ["date"]),

  user_badges: defineTable({
    userId: v.id("users"),
    badgeId: v.string(),
    earnedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_badge", ["badgeId"]),

  admin_logs: defineTable({
    adminId: v.id("users"),
    action: v.string(),
    targetUserId: v.optional(v.id("users")),
    targetTournamentId: v.optional(v.id("tournaments")),
    details: v.object({
      before: v.optional(v.any()),
      after: v.optional(v.any()),
      note: v.optional(v.string()),
    }),
    createdAt: v.number(),
  })
    .index("by_admin", ["adminId"])
    .index("by_target_user", ["targetUserId"])
    .index("by_created", ["createdAt"]),

  site_settings: defineTable({
    key: v.string(),
    value: v.any(),
    updatedBy: v.id("users"),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"]),

  // Aviator (Crash Game)
  aviator_rounds: defineTable({
    status: v.union(
      v.literal("waiting"),
      v.literal("starting"),
      v.literal("flying"),
      v.literal("crashed")
    ),
    crashPoint: v.number(),
    serverSeed: v.string(),
    serverSeedHash: v.string(),
    startedAt: v.optional(v.number()),
    crashedAt: v.optional(v.number()),
    participantCount: v.number(),
    totalBetAmount: v.number(),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"]),

  aviator_bets: defineTable({
    userId: v.id("users"),
    roundId: v.id("aviator_rounds"),
    betSlot: v.union(v.literal(1), v.literal(2)),
    amount: v.number(),
    autoCashOutAt: v.optional(v.number()),
    cashedOutAt: v.optional(v.number()),
    payout: v.number(),
    status: v.union(
      v.literal("active"),
      v.literal("won"),
      v.literal("lost")
    ),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_round", ["roundId"])
    .index("by_user_round", ["userId", "roundId"])
    .index("by_round_status", ["roundId", "status"])
    .index("by_round_user_slot", ["roundId", "userId", "betSlot"]),

  aviator_player_activity: defineTable({
    roundId: v.id("aviator_rounds"),
    userId: v.id("users"),
    username: v.string(),
    equippedFrame: v.optional(v.string()),
    equippedUsernameColor: v.optional(v.string()),
    betSlot: v.union(v.literal(1), v.literal(2)),
    amount: v.number(),
    cashedOutAt: v.optional(v.number()),
    status: v.union(
      v.literal("betting"),
      v.literal("flying"),
      v.literal("won"),
      v.literal("lost")
    ),
    avatar: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_round", ["roundId"])
    .index("by_user_round", ["userId", "roundId"])
    .index("by_round_user_slot", ["roundId", "userId", "betSlot"]),

  aviator_leaderboard_weekly: defineTable({
    weekStart: v.string(),
    userId: v.id("users"),
    bestMultiplier: v.number(),
    updatedAt: v.number(),
  })
    .index("by_week_multiplier", ["weekStart", "bestMultiplier"])
    .index("by_week_user", ["weekStart", "userId"]),

  /** Global Aviator odası canlı sohbet (Convex gerçek zamanlı abonelik) */
  aviator_chat_messages: defineTable({
    userId: v.id("users"),
    username: v.string(),
    avatar: v.optional(v.string()),
    equippedUsernameColor: v.optional(v.string()),
    body: v.string(),
    createdAt: v.number(),
  })
    .index("by_created", ["createdAt"])
    .index("by_user_created", ["userId", "createdAt"]),

  email_verification_codes: defineTable({
    userId: v.id("users"),
    code: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
    attemptCount: v.optional(v.number()),
  })
    .index("by_user", ["userId"]),

  sessions: defineTable({
    userId: v.id("users"),
    token: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_user", ["userId"]),

  password_reset_codes: defineTable({
    userId: v.id("users"),
    email: v.string(),
    code: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
    used: v.boolean(),
  })
    .index("by_email", ["email"])
    .index("by_user", ["userId"]),

  chicken_games: defineTable({
    userId: v.id("users"),
    betAmount: v.number(),
    serverSeed: v.string(),
    serverSeedHash: v.string(),
    fatalLane: v.number(),
    currentLane: v.number(),
    status: v.union(
      v.literal("active"),
      v.literal("cashed_out"),
      v.literal("dead")
    ),
    cashOutLane: v.optional(v.number()),
    cashOutMultiplier: v.optional(v.number()),
    autoCashOutAt: v.optional(v.number()),
    payout: v.number(),
    lastMoveAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"])
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"]),

  sweet_bonanza_rounds: defineTable({
    userId: v.id("users"),
    betAmount: v.number(),
    anteBet: v.boolean(),
    isFreeSpin: v.boolean(),
    totalWin: v.number(),
    rawWin: v.number(),
    totalMultiplier: v.number(),
    freeSpinsAwarded: v.number(),
    cascadeCount: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),

  olympus_rounds: defineTable({
    userId: v.id("users"),
    betAmount: v.number(),
    anteBet: v.optional(v.boolean()),
    isFreeSpin: v.boolean(),
    totalWin: v.number(),
    rawWin: v.number(),
    totalMultiplier: v.number(),
    freeSpinsAwarded: v.number(),
    cascadeCount: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),

  mines_games: defineTable({
    userId: v.id("users"),
    betAmount: v.number(),
    mineCount: v.number(),
    minePositions: v.array(v.number()),
    revealedCells: v.array(v.number()),
    status: v.union(v.literal("active"), v.literal("won"), v.literal("lost")),
    currentMultiplier: v.number(),
    payout: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_status", ["userId", "status"])
    .index("by_created", ["createdAt"]),

  reports: defineTable({
    reporterId: v.id("users"),
    targetUserId: v.id("users"),
    type: v.union(
      v.literal("cheating"),
      v.literal("bot"),
      v.literal("harassment"),
      v.literal("spam"),
      v.literal("inappropriate"),
      v.literal("other")
    ),
    description: v.string(),
    status: v.union(v.literal("pending"), v.literal("resolved"), v.literal("dismissed")),
    priority: v.number(),
    gameSessionId: v.optional(v.id("game_sessions")),
    reviewedBy: v.optional(v.id("users")),
    reviewedAt: v.optional(v.number()),
    resolution: v.optional(v.union(v.literal("dismiss"), v.literal("warn"), v.literal("ban"))),
    resolutionNote: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_reporter", ["reporterId"])
    .index("by_target", ["targetUserId"])
    .index("by_status", ["status"])
    .index("by_created", ["createdAt"]),
});
