import { describe, it, expect, beforeEach } from "vitest";
import { convexTest } from "convex-test";
import schema from "./schema";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const convexModules = {
  ...import.meta.glob("./**/*.ts"),
  ...import.meta.glob("./**/*.js"),
};

function baseUser(overrides: Partial<typeof testUserBase> = {}) {
  return { ...testUserBase, ...overrides };
}

const testUserBase = {
  email: "test@example.com",
  username: "testuser",
  displayName: "Test User",
  avatarId: 0,
  passwordHash: "hashedpassword",
  coins: 10000,
  xp: 0,
  level: 1,
  totalEarned: 0,
  totalSpent: 0,
  totalGamesPlayed: 0,
  totalWins: 0,
  loginStreak: 0,
  lastLoginDate: new Date().toISOString().split("T")[0],
  emailVerified: true,
  lastSeenAt: Date.now(),
  role: "user" as const,
  status: "active" as const,
};

describe("Horse Racing Game", () => {
  let t: ReturnType<typeof convexTest>;

  beforeEach(() => {
    t = convexTest(schema, convexModules);
  });

  it("should create a new race", async () => {
    const raceId = await t.mutation(api.horseRacing.createRace, {});

    expect(raceId).toBeDefined();

    const race = await t.run(async (ctx) => {
      return await ctx.db.get(raceId);
    });

    expect(race?.status).toBe("waiting");
    expect(race?.horses).toHaveLength(6);
  });

  it("should place a bet on a horse", async () => {
    let userId!: Id<"users">;
    await t.run(async (ctx) => {
      userId = await ctx.db.insert(
        "users",
        baseUser({ email: "horse_bettor@test.com", username: "horse_bettor" })
      );
    });

    const raceId = await t.mutation(api.horseRacing.createRace, {});

    const betId = await t.mutation(api.horseRacing.placeBet, {
      raceId,
      horseId: "horse_0",
      amount: 100,
      email: "horse_bettor@test.com",
    });

    expect(betId).toBeDefined();

    const user = await t.run(async (ctx) => {
      return await ctx.db.get(userId);
    });

    expect(user?.coins).toBe(9900);
  });

  it("should not allow bet if insufficient coins", async () => {
    await t.run(async (ctx) => {
      await ctx.db.insert(
        "users",
        baseUser({
          email: "poor@test.com",
          username: "pooruser",
          coins: 25,
        })
      );
    });

    const raceId = await t.mutation(api.horseRacing.createRace, {});

    await expect(
      t.mutation(api.horseRacing.placeBet, {
        raceId,
        horseId: "horse_0",
        amount: 50,
        email: "poor@test.com",
      })
    ).rejects.toThrow("Yetersiz bakiye");
  });
});

describe("Roulette Game", () => {
  let t: ReturnType<typeof convexTest>;

  beforeEach(() => {
    t = convexTest(schema, convexModules);
  });

  it("should create a new roulette round", async () => {
    let userId!: Id<"users">;
    await t.run(async (ctx) => {
      userId = await ctx.db.insert(
        "users",
        baseUser({ email: "roulette_a@test.com", username: "roulette_a" })
      );
    });

    const roundId = await t.mutation(api.roulette.createRouletteRound, {
      userId: userId as unknown as string,
      bets: [
        { type: "straight", numbers: [17], amount: 100 },
        { type: "red", numbers: [], amount: 50 },
      ],
    });

    expect(roundId).toBeDefined();

    const round = await t.run(async (ctx) => {
      return await ctx.db.get(roundId);
    });

    expect(round?.status).toBe("spinning");
    expect(round?.totalBet).toBe(150);
  });

  it("should spin the wheel and calculate results", async () => {
    let userId!: Id<"users">;
    await t.run(async (ctx) => {
      userId = await ctx.db.insert(
        "users",
        baseUser({ email: "roulette_b@test.com", username: "roulette_b" })
      );
    });

    const roundId = await t.mutation(api.roulette.createRouletteRound, {
      userId: userId as unknown as string,
      bets: [
        { type: "straight", numbers: [17], amount: 100 },
        { type: "red", numbers: [], amount: 50 },
      ],
    });

    const result = await t.mutation(api.roulette.spinWheel, { roundId });

    expect(result.winningNumber).toBeGreaterThanOrEqual(0);
    expect(result.winningNumber).toBeLessThanOrEqual(36);
    expect(["red", "black", "green"]).toContain(result.winningColor);
    expect(result.totalPayout).toBeGreaterThanOrEqual(0);
  });

  it("should validate bet amounts", async () => {
    let userId!: Id<"users">;
    await t.run(async (ctx) => {
      userId = await ctx.db.insert(
        "users",
        baseUser({
          email: "roulette_c@test.com",
          username: "roulette_c",
          coins: 20_000,
          totalEarned: 20_000,
        })
      );
    });

    const uid = userId as unknown as string;

    await expect(
      t.mutation(api.roulette.createRouletteRound, {
        userId: uid,
        bets: [{ type: "straight", numbers: [17], amount: 5 }],
      })
    ).rejects.toThrow(/Geçersiz bahis/);

    await expect(
      t.mutation(api.roulette.createRouletteRound, {
        userId: uid,
        bets: [
          { type: "red", numbers: [], amount: 6000 },
          { type: "black", numbers: [], amount: 6000 },
        ],
      })
    ).rejects.toThrow("Maksimum toplam bahis 10,000 coindir");
  });
});

describe("Game Integration Tests", () => {
  let t: ReturnType<typeof convexTest>;

  beforeEach(() => {
    t = convexTest(schema, convexModules);
  });

  it("should handle concurrent games", async () => {
    let userId!: Id<"users">;
    await t.run(async (ctx) => {
      userId = await ctx.db.insert(
        "users",
        baseUser({ email: "concurrent@test.com", username: "concurrent" })
      );
    });

    await t.mutation(api.horseRacing.createRace, {});
    await t.mutation(api.roulette.createRouletteRound, {
      userId: userId as unknown as string,
      bets: [{ type: "red", numbers: [], amount: 25 }],
    });

    const activeRace = await t.query(api.horseRacing.getActiveRace, {});

    expect(activeRace).toBeDefined();
  });

  it("should enforce betting limits across games", async () => {
    await t.run(async (ctx) => {
      await ctx.db.insert(
        "users",
        baseUser({
          email: "limits@test.com",
          username: "limitsuser",
          coins: 1000,
        })
      );
    });

    await t.mutation(api.horseRacing.createRace, {});

    const race = await t.query(api.horseRacing.getActiveRace, {});
    expect(race).toBeDefined();

    await expect(
      t.mutation(api.horseRacing.placeBet, {
        raceId: race!._id,
        horseId: "horse_0",
        amount: 25,
        email: "limits@test.com",
      })
    ).rejects.toThrow("Minimum bahis 50 coindir");

    let uid!: Id<"users">;
    await t.run(async (ctx) => {
      const u = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", "limits@test.com"))
        .first();
      uid = u!._id;
    });

    await expect(
      t.mutation(api.roulette.createRouletteRound, {
        userId: uid as unknown as string,
        bets: [{ type: "straight", numbers: [17], amount: 5 }],
      })
    ).rejects.toThrow(/Geçersiz bahis/);
  });
});
