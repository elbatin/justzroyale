import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { computeCasinoPayoutFactor } from "./rtpHelper";

// European Roulette wheel order
const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const TARGET_PROFITABLE_SPIN_RATE = 0.1;

// Red and black numbers
const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const BLACK_NUMBERS = [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35];

// Bet types and payouts
const BET_PAYOUTS = {
  straight: 35,      // Single number
  split: 17,        // 2 numbers
  street: 11,       // 3 numbers (row)
  corner: 8,        // 4 numbers
  sixline: 5,       // 6 numbers (2 rows)
  dozen: 2,         // 12 numbers (1st/2nd/3rd)
  column: 2,        // 12 numbers (column)
  red: 1,           // Red/Black
  black: 1,
  odd: 1,           // Odd/Even
  even: 1,
  low: 1,           // 1-18/19-36
  high: 1
};

function getNumberColor(number: number): "red" | "black" | "green" {
  if (number === 0) return "green";
  return RED_NUMBERS.includes(number) ? "red" : "black";
}

function validateBet(bet: any): boolean {
  const { type, numbers, amount } = bet;
  
  // Validate amount
  if (amount < 10 || amount > 10000) return false;
  
  // Validate bet type and numbers
  switch (type) {
    case "straight":
      return numbers.length === 1 && numbers[0] >= 0 && numbers[0] <= 36;
    
    case "split":
      return numbers.length === 2 && numbers.every((n: number) => n >= 0 && n <= 36);
    
    case "street":
      return numbers.length === 3 && numbers.every((n: number) => n >= 1 && n <= 36) &&
             numbers[0] % 3 === 1 && numbers[1] === numbers[0] + 1 && numbers[2] === numbers[0] + 2;
    
    case "corner":
      return numbers.length === 4 && numbers.every((n: number) => n >= 1 && n <= 36) &&
             numbers[0] % 3 !== 0 && numbers[1] === numbers[0] + 1 &&
             numbers[2] === numbers[0] + 3 && numbers[3] === numbers[0] + 4;
    
    case "sixline":
      return numbers.length === 6 && numbers.every((n: number) => n >= 1 && n <= 36) &&
             numbers[0] % 3 === 1 && numbers[0] <= 31 &&
             numbers.every((n: number, i: number) => n === numbers[0] + i);
    
    case "dozen":
      // numbers[0] must be 1, 2, or 3 (which dozen)
      return numbers.length === 1 && [1, 2, 3].includes(numbers[0]) && amount >= 10;
    
    case "column":
      // numbers[0] must be 1, 2, or 3 (which column)
      return numbers.length === 1 && [1, 2, 3].includes(numbers[0]) && amount >= 10;
    
    case "red":
    case "black":
    case "odd":
    case "even":
    case "low":
    case "high":
      return numbers.length === 0 && (amount >= 10); // Outside bets don't need specific numbers
    
    default:
      return false;
  }
}

function calculateWinningBets(bets: any[], winningNumber: number): any[] {
  const winningColor = getNumberColor(winningNumber);
  const winningBets: any[] = [];
  
  for (const bet of bets) {
    let won = false;
    let payout = 0;
    
    switch (bet.type) {
      case "straight":
        won = bet.numbers.includes(winningNumber);
        if (won) payout = bet.amount * (BET_PAYOUTS.straight + 1);
        break;
      
      case "split":
        won = bet.numbers.includes(winningNumber);
        if (won) payout = bet.amount * (BET_PAYOUTS.split + 1);
        break;
      
      case "street":
        won = bet.numbers.includes(winningNumber);
        if (won) payout = bet.amount * (BET_PAYOUTS.street + 1);
        break;
      
      case "corner":
        won = bet.numbers.includes(winningNumber);
        if (won) payout = bet.amount * (BET_PAYOUTS.corner + 1);
        break;
      
      case "sixline":
        won = bet.numbers.includes(winningNumber);
        if (won) payout = bet.amount * (BET_PAYOUTS.sixline + 1);
        break;
      
      case "dozen":
        const dozen = Math.floor((winningNumber - 1) / 12) + 1;
        won = dozen === bet.numbers[0]; // Assuming dozen is stored in numbers[0]
        if (won) payout = bet.amount * (BET_PAYOUTS.dozen + 1);
        break;
      
      case "column":
        const column = winningNumber % 3 === 0 ? 3 : winningNumber % 3;
        won = column === bet.numbers[0]; // Assuming column is stored in numbers[0]
        if (won) payout = bet.amount * (BET_PAYOUTS.column + 1);
        break;
      
      case "red":
        won = winningColor === "red";
        if (won) payout = bet.amount * (BET_PAYOUTS.red + 1);
        break;
      
      case "black":
        won = winningColor === "black";
        if (won) payout = bet.amount * (BET_PAYOUTS.black + 1);
        break;
      
      case "odd":
        won = winningNumber % 2 === 1 && winningNumber !== 0;
        if (won) payout = bet.amount * (BET_PAYOUTS.odd + 1);
        break;
      
      case "even":
        won = winningNumber % 2 === 0 && winningNumber !== 0;
        if (won) payout = bet.amount * (BET_PAYOUTS.even + 1);
        break;
      
      case "low":
        won = winningNumber >= 1 && winningNumber <= 18;
        if (won) payout = bet.amount * (BET_PAYOUTS.low + 1);
        break;
      
      case "high":
        won = winningNumber >= 19 && winningNumber <= 36;
        if (won) payout = bet.amount * (BET_PAYOUTS.high + 1);
        break;
    }
    
    if (won) {
      winningBets.push({
        ...bet,
        payout,
        winningNumber,
        winningColor
      });
    }
  }
  
  return winningBets;
}

function pickWeightedWinningNumber(bets: any[]): number {
  const totalBet = bets.reduce((sum, bet) => sum + bet.amount, 0);
  const profitableNumbers: number[] = [];
  const nonProfitableNumbers: number[] = [];

  for (const number of WHEEL_ORDER) {
    const winningBets = calculateWinningBets(bets, number);
    const payout = winningBets.reduce((sum, bet) => sum + bet.payout, 0);

    if (payout > totalBet) {
      profitableNumbers.push(number);
    } else {
      nonProfitableNumbers.push(number);
    }
  }

  let pool = WHEEL_ORDER;

  if (profitableNumbers.length > 0 && nonProfitableNumbers.length > 0) {
    pool = Math.random() < TARGET_PROFITABLE_SPIN_RATE ? profitableNumbers : nonProfitableNumbers;
  } else if (profitableNumbers.length > 0) {
    pool = profitableNumbers;
  } else if (nonProfitableNumbers.length > 0) {
    pool = nonProfitableNumbers;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

export const createRouletteRound = mutation({
  args: {
    userId: v.string(),
    bets: v.array(v.object({
      type: v.string(),
      numbers: v.array(v.number()),
      amount: v.number()
    }))
  },
  handler: async (ctx, args) => {
    // Find user by custom ID (from auth store)
    let user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("_id"), args.userId))
      .first();

    // Create user if not found (sync from auth store)
    if (!user) {
      // This is a fallback - in production, users should be properly synced
      // For now, create a minimal user record to allow the game to work
      const userId = await ctx.db.insert("users", {
        email: "user@example.com", // Placeholder
        username: "player", // Placeholder
        displayName: "Player",
        avatarId: 1,
        role: "user",
        status: "active",
        coins: 1000, // Starting coins
        totalEarned: 1000,
        totalSpent: 0,
        level: 1,
        xp: 0,
        loginStreak: 1,
        totalGamesPlayed: 0,
        totalWins: 0,
        emailVerified: false,
        lastSeenAt: Date.now(),
      });

      user = await ctx.db.get(userId);
      if (!user) throw new Error("Failed to create user");
    }

    // Validate all bets
    const totalBet = args.bets.reduce((sum, bet) => sum + bet.amount, 0);
    if (user.coins < totalBet) {
      throw new Error("Yetersiz bakiye");
    }

    for (const bet of args.bets) {
      if (!validateBet(bet)) {
        throw new Error(`Geçersiz bahis: ${bet.type}`);
      }
    }

    if (totalBet > 10000) {
      throw new Error("Maksimum toplam bahis 10,000 coindir");
    }

    // Deduct coins
    await ctx.db.patch(user._id, {
      coins: user.coins - totalBet
    });

    // Create roulette round
    const roundId = await ctx.db.insert("roulette_rounds", {
      userId: user._id,
      bets: args.bets,
      totalBet,
      status: "spinning",
      createdAt: Date.now()
    });

    // Record transaction
    await ctx.db.insert("transactions", {
      userId: user._id,
      type: "game_loss", // Initial bet is a loss, will be reverted if win
      amount: -totalBet,
      balanceBefore: user.coins,
      balanceAfter: user.coins - totalBet,
      note: "Rulet Bahisleri",
      createdAt: Date.now()
    });

    return roundId;
  }
});

export const spinWheel = mutation({
  args: {
    roundId: v.id("roulette_rounds")
  },
  handler: async (ctx, args) => {
    const round = await ctx.db.get(args.roundId);
    if (!round) throw new Error("Round bulunamadı");
    if (round.status !== "spinning") throw new Error("Round zaten tamamlandı");

    // Bias outcomes so profitable rounds stay around the target rate.
    const winningNumber = pickWeightedWinningNumber(round.bets);
    const winningColor = getNumberColor(winningNumber);

    // Calculate winning bets
    const winningBets = calculateWinningBets(round.bets, winningNumber);
    const totalPayout = winningBets.reduce((sum, bet) => sum + bet.payout, 0);

    // Update round
    await ctx.db.patch(args.roundId, {
      result: {
        number: winningNumber,
        color: winningColor
      },
      totalPayout,
      status: "finished"
    });

    // Process winnings
    if (totalPayout > 0) {
      const user = await ctx.db.get(round.userId);
      if (user) {
        const rtpFactor = computeCasinoPayoutFactor(
          user.coins,
          user.totalEarned,
          user.totalSpent ?? 0
        );
        const adjustedPayout = Math.floor(totalPayout * rtpFactor);
        await ctx.db.patch(user._id, {
          coins: user.coins + adjustedPayout,
          xp: user.xp + 20,
          totalEarned: user.totalEarned + adjustedPayout,
          totalWins: user.totalWins + 1
        });

        // Record transaction
        await ctx.db.insert("transactions", {
          userId: user._id,
          type: "game_win",
          amount: adjustedPayout,
          balanceBefore: user.coins,
          balanceAfter: user.coins + adjustedPayout,
          note: "Rulet Kazancı",
          createdAt: Date.now()
        });
      }
    } else {
      // Just add base XP for losing
      const user = await ctx.db.get(round.userId);
      if (user) {
        await ctx.db.patch(user._id, {
          xp: user.xp + 10
        });
      }
    }

    return {
      winningNumber,
      winningColor,
      totalPayout,
      winningBets
    };
  }
});

export const getRouletteHistory = query({
  args: {
    userId: v.string(),
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    // Find user by custom ID
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("_id"), args.userId))
      .first();

    if (!user) return [];

    const rounds = await ctx.db
      .query("roulette_rounds")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("status"), "finished"))
      .order("desc")
      .take(args.limit || 10);

    return rounds.map(round => ({
      id: round._id,
      result: round.result,
      totalBet: round.totalBet,
      totalPayout: round.totalPayout,
      profit: (round.totalPayout || 0) - round.totalBet,
      createdAt: round.createdAt
    }));
  }
});

export const getStatistics = query({
  args: {
    userId: v.string()
  },
  handler: async (ctx, args) => {
    // Find user by custom ID
    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("_id"), args.userId))
      .first();

    if (!user) return null;

    const rounds = await ctx.db
      .query("roulette_rounds")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("status"), "finished"))
      .collect();

    const totalRounds = rounds.length;
    const totalBet = rounds.reduce((sum, r) => sum + r.totalBet, 0);
    const totalWon = rounds.reduce((sum, r) => sum + (r.totalPayout || 0), 0);
    const netProfit = totalWon - totalBet;

    // Number frequency
    const numberFrequency: Record<number, number> = {};
    const colorFrequency = { red: 0, black: 0, green: 0 };
    
    for (const round of rounds) {
      if (round.result) {
        const num = round.result.number;
        numberFrequency[num] = (numberFrequency[num] || 0) + 1;
        colorFrequency[round.result.color as keyof typeof colorFrequency]++;
      }
    }

    return {
      totalRounds,
      totalBet,
      totalWon,
      netProfit,
      rtp: totalBet > 0 ? (totalWon / totalBet * 100).toFixed(2) : "0",
      numberFrequency,
      colorFrequency
    };
  }
});
