/**
 * Penalty Game Mutations
 * 
 * Bu modül Penalty oyununun mutation fonksiyonlarını içerir:
 * - playPenaltyRound: Bahis ile penalty round oynama (shooter/keeper mode)
 * 
 * Gereksinimler: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 8.12, 8.16
 */

import { v } from "convex/values";
import { mutation, MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { computeCasinoPayoutFactor } from "./rtpHelper";
import {
  generatePenaltyRound,
  isPenaltyGoal,
  calculatePenaltyPayout,
  isValidDirection,
  isValidPenaltyBet,
  PenaltyDirection,
  PenaltyMode,
} from "./penalty";
import {
  isValidPowerUp,
  applyPowerUpEffect,
  ironFistForcesWin,
  calculatePayoutWithPowerUp,
  shouldRefreshPowerUps,
  PowerUpType,
} from "./powerUp";

/**
 * Helper function to get user by ID
 */
async function getUserById(ctx: MutationCtx, userId: Id<"users">) {
  const user = await ctx.db.get(userId);
  return user;
}

/**
 * Internal helper to deduct coins atomically
 */
async function deductCoinsInternal(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  note: string,
  gameSessionId?: Id<"game_sessions">
) {
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  if (amount <= 0) {
    throw new Error("Miktar pozitif olmalıdır");
  }

  const balanceBefore = user.coins;
  const balanceAfter = balanceBefore - amount;

  if (balanceAfter < 0) {
    throw new Error("Yetersiz bakiye");
  }

  const now = Date.now();

  await ctx.db.patch(userId, {
    coins: balanceAfter,
    totalSpent: user.totalSpent + amount,
  });

  await ctx.db.insert("transactions", {
    userId,
    type: "game_loss",
    amount: -amount,
    balanceBefore,
    balanceAfter,
    gameSessionId,
    note,
    createdAt: now,
  });

  return { balanceBefore, balanceAfter };
}

/**
 * Internal helper to add coins atomically
 */
async function addCoinsInternal(
  ctx: MutationCtx,
  userId: Id<"users">,
  amount: number,
  note: string,
  gameSessionId?: Id<"game_sessions">
) {
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("Kullanıcı bulunamadı");
  }

  if (amount <= 0) {
    throw new Error("Miktar pozitif olmalıdır");
  }

  const balanceBefore = user.coins;
  const balanceAfter = balanceBefore + amount;

  const now = Date.now();

  await ctx.db.patch(userId, {
    coins: balanceAfter,
    totalEarned: user.totalEarned + amount,
  });

  await ctx.db.insert("transactions", {
    userId,
    type: "game_win",
    amount,
    balanceBefore,
    balanceAfter,
    gameSessionId,
    note,
    createdAt: now,
  });

  return { balanceBefore, balanceAfter };
}

/**
 * Get user's current combo count from last penalty round
 * Returns 0 if no previous round or last round was a loss
 */
async function getUserComboCount(
  ctx: MutationCtx,
  userId: Id<"users">
): Promise<number> {
  // Get last penalty round for user
  const lastRound = await ctx.db
    .query("penalty_rounds")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .order("desc")
    .first();

  if (!lastRound) {
    return 0; // No previous rounds
  }

  // If last round was a loss, reset combo
  if (!lastRound.isGoal) {
    return 0;
  }

  // Return previous combo count (will be incremented)
  return lastRound.comboCount;
}

/**
 * playPenaltyRound - Penalty round oynama (shooter/keeper mode)
 * 
 * Validasyonlar:
 * - Kullanıcı kimlik doğrulaması
 * - Mode validasyonu (shooter/keeper)
 * - Direction validasyonu (0-4)
 * - Bahis limitleri (25-2000 coin, Requirements 8.3, 8.4)
 * - Yeterli bakiye kontrolü
 * - Power-up validasyonu (optional)
 * 
 * İşlemler:
 * 1. Bahis miktarını düşür
 * 2. Penalty round üret (Provably Fair hash, Requirements 8.5, 8.6)
 * 3. Gol/kurtarış belirle (Requirements 8.7, 8.8)
 * 4. Combo count güncelle (Requirements 8.9, 8.10, 8.11, 8.12)
 * 5. Ödeme hesapla (combo multiplier)
 * 6. Kazanç varsa coin ekle
 * 7. XP ekle (10 base + 25 win bonus)
 * 8. Game session ve penalty round kaydet
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 8.12, 8.16, 3.11, 3.12, 4.1, 4.2
 */
export const playPenaltyRound = mutation({
  args: {
    userId: v.id("users"),
    mode: v.union(v.literal("shooter"), v.literal("keeper")),
    direction: v.number(),
    betAmount: v.number(),
    powerUp: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Kullanıcı kontrolü
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    // Direction validasyonu
    if (!isValidDirection(args.direction)) {
      throw new Error("Geçersiz yön seçimi. Yön 0-4 arasında olmalıdır.");
    }

    // Bahis limiti kontrolü (Requirements 8.3, 8.4)
    if (!isValidPenaltyBet(args.betAmount)) {
      throw new Error("Bahis miktarı 25-2000 coin arasında olmalıdır");
    }

    // Yeterli bakiye kontrolü
    if (user.coins < args.betAmount) {
      throw new Error("Yetersiz bakiye");
    }

    // Power-up validasyonu (Requirements 8.13)
    if (args.powerUp && !isValidPowerUp(args.powerUp)) {
      throw new Error("Geçersiz power-up tipi");
    }

    // Bahis miktarını düş (Requirement 3.11)
    const { balanceBefore } = await deductCoinsInternal(
      ctx,
      user._id,
      args.betAmount,
      "Penalty bahis"
    );

    const now = Date.now();

    // Penalty round üret (Provably Fair hash, Requirements 8.5, 8.6, 8.16)
    const { systemChoice, serverSeed, serverHash } = generatePenaltyRound(args.mode as PenaltyMode);

    // Apply power-up effect if provided (Requirements 8.13)
    let powerUpEffect;
    let powerUpHint;
    if (args.powerUp) {
      powerUpEffect = applyPowerUpEffect(args.powerUp as PowerUpType, systemChoice);
      
      // For Oracle Eye, provide hint
      if (powerUpEffect.type === "kahin_gozu" && powerUpEffect.hint !== undefined) {
        powerUpHint = powerUpEffect.hint;
      }
    }

    // Gol/kurtarış belirle (Requirements 8.7, 8.8)
    const playerChoice = args.direction as PenaltyDirection;
    let isGoal = isPenaltyGoal(
      args.mode === "shooter" ? playerChoice : systemChoice,
      args.mode === "shooter" ? systemChoice : playerChoice
    );

    // Apply Iron Fist effect: 30% chance to force win (Requirements 8.13)
    if (powerUpEffect?.type === "demir_yumruk" && powerUpEffect.winChanceBoost) {
      if (ironFistForcesWin(powerUpEffect.winChanceBoost)) {
        isGoal = true; // Force win
      }
    }

    // Combo count güncelle (Requirements 8.9, 8.10, 8.11, 8.12)
    let comboCount = 0;
    if (isGoal) {
      const previousCombo = await getUserComboCount(ctx, user._id);
      comboCount = previousCombo + 1;
    }

    // Ödeme hesapla (combo multiplier)
    let payout = calculatePenaltyPayout(args.betAmount, comboCount, isGoal);

    // Apply Lucky Bag multiplier boost (Requirements 8.13)
    if (powerUpEffect) {
      payout = calculatePayoutWithPowerUp(payout, powerUpEffect);
    }

    // Apply progressive house edge (bakiye bahis sonrası)
    if (payout > 0) {
      const coinsAfterBet = balanceBefore - args.betAmount;
      const rtpFactor = computeCasinoPayoutFactor(
        coinsAfterBet,
        user.totalEarned,
        user.totalSpent ?? 0
      );
      payout = Math.floor(payout * rtpFactor);
    }

    // XP hesaplama (Requirements 4.1, 4.2)
    let xpEarned = 10; // Her oyun için 10 XP
    const isWin = isGoal;
    if (isWin) {
      xpEarned += 25; // Kazanç bonusu
    }

    // Game session oluştur
    const sessionId = await ctx.db.insert("game_sessions", {
      userId: user._id,
      gameType: "penalty",
      betAmount: args.betAmount,
      result: isWin ? "win" : "loss",
      payout,
      coinsBefore: balanceBefore,
      coinsAfter: user.coins + payout,
      xpEarned,
      createdAt: now,
    });

    // Kazanç varsa coin ekle (Requirement 3.12)
    if (payout > 0) {
      await addCoinsInternal(
        ctx,
        user._id,
        payout,
        `Penalty kazancı (${comboCount}x combo)`,
        sessionId
      );
    }

    // XP ve istatistikleri güncelle
    const updatedUser = await ctx.db.get(user._id);
    if (updatedUser) {
      await ctx.db.patch(user._id, {
        xp: updatedUser.xp + xpEarned,
        totalGamesPlayed: updatedUser.totalGamesPlayed + 1,
        totalWins: isWin ? updatedUser.totalWins + 1 : updatedUser.totalWins,
      });
    }

    // Penalty round kaydı oluştur
    await ctx.db.insert("penalty_rounds", {
      sessionId,
      userId: user._id,
      mode: args.mode as "shooter" | "keeper",
      playerChoice,
      systemChoice,
      isGoal,
      comboCount,
      powerUpUsed: args.powerUp,
      serverHash,
      createdAt: now,
    });

    // Build response message
    let message = "";
    if (isGoal) {
      message = comboCount > 1
        ? `🎯 GOL! ${comboCount}x COMBO! ${payout} coin kazandınız!`
        : `⚽ GOL! ${payout} coin kazandınız!`;
      
      if (powerUpEffect?.type === "sans_cantasi") {
        message += ` 🎁 Şans Çantası bonusu uygulandı!`;
      }
    } else {
      message = args.mode === "shooter"
        ? "❌ Kaleci kurtardı! Combo sıfırlandı."
        : "✋ Penaltıyı kurtardınız! Combo sıfırlandı.";
    }

    return {
      sessionId,
      mode: args.mode,
      playerChoice,
      systemChoice,
      isGoal,
      comboCount,
      payout,
      xpEarned,
      finalBalance: (updatedUser?.coins || user.coins) + payout,
      serverHash,
      serverSeed, // Revealed after round completes for verification
      powerUpHint, // Oracle Eye hint (if used)
      message,
    };
  },
});

/**
 * checkPowerUpRefresh - Check if power-ups should be refreshed
 * 
 * Power-ups refresh every 12 hours (Requirements 8.14)
 * This mutation checks if 12 hours have passed since last refresh
 * and updates the lastPowerUpRefreshAt timestamp if needed
 * 
 * Requirements: 8.14
 */
export const checkPowerUpRefresh = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await getUserById(ctx, args.userId);
    if (!user) {
      throw new Error("Kullanıcı bulunamadı");
    }

    const shouldRefresh = shouldRefreshPowerUps(user.lastPowerUpRefreshAt);

    if (shouldRefresh) {
      const now = Date.now();
      await ctx.db.patch(user._id, {
        lastPowerUpRefreshAt: now,
      });

      return {
        refreshed: true,
        nextRefreshAt: now + 12 * 60 * 60 * 1000, // 12 hours from now
        message: "Power-up'lar yenilendi! Tekrar kullanabilirsiniz.",
      };
    }

    const nextRefreshAt = (user.lastPowerUpRefreshAt || 0) + 12 * 60 * 60 * 1000;
    const timeUntilRefresh = nextRefreshAt - Date.now();

    return {
      refreshed: false,
      nextRefreshAt,
      timeUntilRefresh,
      message: `Power-up'lar ${Math.ceil(timeUntilRefresh / (60 * 60 * 1000))} saat sonra yenilenecek.`,
    };
  },
});
