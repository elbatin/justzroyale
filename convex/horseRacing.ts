import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { computeCasinoPayoutFactor } from "./rtpHelper";

const HORSE_COLORS = [
  "red",
  "blue",
  "green",
  "yellow",
  "purple",
  "orange"
];

const HORSE_NAMES = [
  "Şimşek",
  "Rüzgar",
  "Fırtına",
  "Gölge",
  "Ateş",
  "Poyraz",
  "Lodos",
  "Yıldırım",
  "Kasırga",
  "Karayel",
  "Boran",
  "Tayfun"
];

function getRandomHorses(count: number) {
  const shuffledNames = [...HORSE_NAMES].sort(() => 0.5 - Math.random());
  const shuffledColors = [...HORSE_COLORS].sort(() => 0.5 - Math.random());
  
  return Array.from({ length: count }).map((_, i) => ({
    id: `horse_${i}`,
    name: shuffledNames[i],
    color: shuffledColors[i],
    odds: Math.max(2.0, Math.round((2 + Math.random() * 6) * 10) / 10), // 2.0 to 8.0
    position: 0,
    lane: i
  }));
}

export const getActiveRace = query({
  handler: async (ctx) => {
    // Check for running or waiting races
    const activeRaces = await ctx.db
      .query("horse_races")
      .withIndex("by_status")
      .filter((q) => q.or(
        q.eq(q.field("status"), "waiting"),
        q.eq(q.field("status"), "running")
      ))
      .collect();

    if (activeRaces.length > 0) {
      return activeRaces[0];
    }

    return null;
  }
});

export const createRace = mutation({
  handler: async (ctx) => {
    const horses = getRandomHorses(6);
    
    const raceId = await ctx.db.insert("horse_races", {
      status: "waiting",
      horses,
      createdAt: Date.now()
    });

    return raceId;
  }
});

export const placeBet = mutation({
  args: {
    raceId: v.id("horse_races"),
    horseId: v.string(),
    amount: v.number(),
    email: v.string()
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    if (!user) throw new Error("User not found");

    if (user.coins < args.amount) {
      throw new Error("Yetersiz bakiye");
    }

    if (args.amount < 50) throw new Error("Minimum bahis 50 coindir");
    if (args.amount > 5000) throw new Error("Maksimum bahis 5000 coindir");

    const race = await ctx.db.get(args.raceId);
    if (!race || race.status !== "waiting") {
      throw new Error("Bu yarışa bahis yapılamaz");
    }

    const horse = race.horses.find(h => h.id === args.horseId);
    if (!horse) throw new Error("At bulunamadı");

    // Check if user already bet on this horse
    const existingBet = await ctx.db
      .query("horse_bets")
      .withIndex("by_user_race", (q) => q.eq("userId", user._id).eq("raceId", race._id))
      .filter((q) => q.eq(q.field("horseId"), args.horseId))
      .first();

    if (existingBet) {
      throw new Error("Bu ata zaten bahis yaptınız");
    }

    // Deduct coins
    await ctx.db.patch(user._id, {
      coins: user.coins - args.amount
    });

    // Create bet
    const betId = await ctx.db.insert("horse_bets", {
      userId: user._id,
      raceId: race._id,
      horseId: args.horseId,
      amount: args.amount,
      odds: horse.odds,
      status: "pending",
      createdAt: Date.now()
    });

    // Record transaction
    await ctx.db.insert("transactions", {
      userId: user._id,
      type: "game_loss", // Initial bet is a loss, will be reverted if win
      amount: -args.amount,
      balanceBefore: user.coins,
      balanceAfter: user.coins - args.amount,
      note: `At Yarışı Bahsi - ${horse.name}`,
      createdAt: Date.now()
    });

    return betId;
  }
});

export const startRace = mutation({
  args: {
    raceId: v.id("horse_races")
  },
  handler: async (ctx, args) => {
    const race = await ctx.db.get(args.raceId);
    if (!race || race.status !== "waiting") return;

    await ctx.db.patch(args.raceId, {
      status: "running",
      startedAt: Date.now()
    });
  }
});

export const updateRacePositions = mutation({
  args: {
    raceId: v.id("horse_races"),
    horses: v.array(v.object({
      id: v.string(),
      position: v.number()
    }))
  },
  handler: async (ctx, args) => {
    const race = await ctx.db.get(args.raceId);
    if (!race || race.status !== "running") return;

    const updatedHorses = race.horses.map(h => {
      const update = args.horses.find(uh => uh.id === h.id);
      if (update) {
        return { ...h, position: update.position };
      }
      return h;
    });

    await ctx.db.patch(args.raceId, {
      horses: updatedHorses
    });
  }
});

export const finishRace = mutation({
  args: {
    raceId: v.id("horse_races"),
    winnerId: v.string()
  },
  handler: async (ctx, args) => {
    const race = await ctx.db.get(args.raceId);
    if (!race || race.status !== "running") return;

    await ctx.db.patch(args.raceId, {
      status: "finished",
      finishedAt: Date.now(),
      winnerId: args.winnerId
    });

    // Process bets
    const bets = await ctx.db
      .query("horse_bets")
      .withIndex("by_race", (q) => q.eq("raceId", race._id))
      .collect();

    for (const bet of bets) {
      if (bet.horseId === args.winnerId) {
        // Add coins to user
        const user = await ctx.db.get(bet.userId);
        if (user) {
          const rtpFactor = computeCasinoPayoutFactor(
            user.coins,
            user.totalEarned,
            user.totalSpent ?? 0
          );
          const payout = Math.floor(bet.amount * bet.odds * rtpFactor);

          // Update bet status
          await ctx.db.patch(bet._id, {
            status: "won",
            payout
          });

          await ctx.db.patch(user._id, {
            coins: user.coins + payout,
            xp: user.xp + 35, // 10 base + 25 win bonus
            totalEarned: user.totalEarned + payout,
            totalWins: user.totalWins + 1
          });

          // Record transaction
          await ctx.db.insert("transactions", {
            userId: user._id,
            type: "game_win",
            amount: payout,
            balanceBefore: user.coins,
            balanceAfter: user.coins + payout,
            note: "At Yarışı Kazancı",
            createdAt: Date.now()
          });
        }
      } else {
        // Update losing bet status
        await ctx.db.patch(bet._id, {
          status: "lost"
        });

        // Just add base XP
        const user = await ctx.db.get(bet.userId);
        if (user) {
          await ctx.db.patch(user._id, {
            xp: user.xp + 10
          });
        }
      }
    }
  }
});

export const getUserBets = query({
  args: {
    raceId: v.id("horse_races"),
    email: v.string()
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();
    if (!user) return [];

    return await ctx.db
      .query("horse_bets")
      .withIndex("by_user_race", (q) => q.eq("userId", user._id).eq("raceId", args.raceId))
      .collect();
  }
});

export const getAllBets = query({
  args: {
    raceId: v.id("horse_races")
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("horse_bets")
      .withIndex("by_race", (q) => q.eq("raceId", args.raceId))
      .collect();
  }
});
