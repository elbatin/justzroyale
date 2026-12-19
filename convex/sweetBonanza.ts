import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { computeCasinoPayoutFactor } from "./rtpHelper";
import {
  SLOTS_BASE_GAME_WIN_SCALE,
  SLOTS_DAILY_WIN_CAP,
  SLOT_PAYOUT_VISUAL_RETRY_MAX,
} from "./slotsConstants";

// ─── Types ─────────────────────────────────────────────────────────────────────

type PayingSymbol = "banana" | "grape" | "apple" | "plum" | "watermelon" | "blueCandy" | "pinkCandy";
type SpecialSymbol = "scatter" | "multiplier";
type SweetBonanzaSymbol = PayingSymbol | SpecialSymbol;

interface BoardCell {
  kind: SweetBonanzaSymbol;
  multiplier?: number;
}

interface Position {
  col: number;
  row: number;
}

interface WinningCluster {
  symbol: PayingSymbol;
  count: number;
  positions: Position[];
  multiplier: number;
  payout: number;
}

interface CascadeStep {
  board: BoardCell[][];
  clusters: WinningCluster[];
  removedPositions: Position[];
  scatterCount: number;
  multiplierValues: number[];
  tumbleWin: number;
}

interface SpinOutcome {
  initialBoard: BoardCell[][];
  finalBoard: BoardCell[][];
  cascades: CascadeStep[];
  rawWin: number;
  totalWin: number;
  totalMultiplier: number;
  freeSpinsAwarded: number;
  scatterCount: number;
  isFreeSpin: boolean;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const SWEET_COLUMNS = 6;
const SWEET_ROWS = 5;
/** Ana turda bet başına üst sınır (free spin ayrı: bet * 50). */
const SWEET_MAX_WIN_BASE_MULTIPLIER = 320;
const SWEET_MAX_WIN_FREE_MULTIPLIER = 28;
const FREE_SPIN_TRIGGER_SCATTERS = 4;
const FREE_SPIN_AWARD = 10;

const PAYING_SYMBOLS: PayingSymbol[] = [
  "banana", "grape", "apple", "plum", "watermelon", "blueCandy", "pinkCandy",
];

const BASE_SYMBOL_WEIGHTS = [
  { kind: "banana" as SweetBonanzaSymbol, weight: 20 },
  { kind: "grape" as SweetBonanzaSymbol, weight: 18 },
  { kind: "apple" as SweetBonanzaSymbol, weight: 16 },
  { kind: "plum" as SweetBonanzaSymbol, weight: 14 },
  { kind: "watermelon" as SweetBonanzaSymbol, weight: 11 },
  { kind: "blueCandy" as SweetBonanzaSymbol, weight: 8 },
  { kind: "pinkCandy" as SweetBonanzaSymbol, weight: 6 },
  { kind: "scatter" as SweetBonanzaSymbol, weight: 1.35 },
];

const FREE_SPIN_SYMBOL_WEIGHTS = [
  ...BASE_SYMBOL_WEIGHTS,
  { kind: "multiplier" as SweetBonanzaSymbol, weight: 1.3 },
];

const MULTIPLIER_WEIGHTS = [
  { value: 2, weight: 65 },
  { value: 3, weight: 25 },
  { value: 5, weight: 8 },
  { value: 10, weight: 1.5 },
  { value: 15, weight: 0.2 },
  { value: 25, weight: 0.05 },
];

const PAYOUT_TABLE: Record<PayingSymbol, Record<number, number>> = {
  banana:      { 7: 0.05, 8: 0.09, 10: 0.17, 12: 0.40 },
  grape:       { 7: 0.07, 8: 0.13, 10: 0.28, 12: 0.62 },
  apple:       { 7: 0.09, 8: 0.17, 10: 0.39, 12: 0.84 },
  plum:        { 7: 0.14, 8: 0.28, 10: 0.56, 12: 1.24 },
  watermelon:  { 7: 0.20, 8: 0.39, 10: 0.84, 12: 1.68 },
  blueCandy:   { 7: 0.34, 8: 0.67, 10: 1.40, 12: 2.80 },
  pinkCandy:   { 7: 0.45, 8: 0.90, 10: 2.25, 12: 4.50 },
};

// ─── Math helpers ──────────────────────────────────────────────────────────────

function weightedPick<T>(items: Array<{ value: T; weight: number }>): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let cursor = Math.random() * total;
  for (const item of items) {
    cursor -= item.weight;
    if (cursor <= 0) return item.value;
  }
  return items[0].value;
}

function getRandomMultiplierValue(): number {
  return weightedPick(MULTIPLIER_WEIGHTS.map((e) => ({ value: e.value, weight: e.weight })));
}

function getRandomCell(isFreeSpin = false, anteBet = false): BoardCell {
  const weights = (isFreeSpin ? FREE_SPIN_SYMBOL_WEIGHTS : BASE_SYMBOL_WEIGHTS).map((e) => ({
    value: e.kind,
    weight: e.kind === "scatter" && anteBet ? e.weight * 1.28 : e.weight,
  }));
  const kind = weightedPick(weights);
  return kind === "multiplier" ? { kind, multiplier: getRandomMultiplierValue() } : { kind };
}

function createBoard(isFreeSpin = false, anteBet = false): BoardCell[][] {
  const board: BoardCell[][] = [];
  for (let col = 0; col < SWEET_COLUMNS; col++) {
    const column: BoardCell[] = [];
    for (let row = 0; row < SWEET_ROWS; row++) {
      column.push(getRandomCell(isFreeSpin, anteBet));
    }
    board.push(column);
  }
  return board;
}

function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((col) => col.map((cell) => ({ ...cell })));
}

function isPayingSymbol(kind: SweetBonanzaSymbol): kind is PayingSymbol {
  return PAYING_SYMBOLS.includes(kind as PayingSymbol);
}

function getClusterMultiplier(symbol: PayingSymbol, count: number): number {
  const table = PAYOUT_TABLE[symbol];
  if (count >= 12) return table[12];
  if (count >= 10) return table[10];
  if (count >= 8)  return table[8];
  if (count >= 7)  return table[7];
  return 0;
}

function findWinningClusters(board: BoardCell[][], bet: number): WinningCluster[] {
  const bySymbol = new Map<PayingSymbol, Position[]>();
  for (let col = 0; col < board.length; col++) {
    for (let row = 0; row < board[col].length; row++) {
      const cell = board[col][row];
      if (!isPayingSymbol(cell.kind)) continue;
      const bucket = bySymbol.get(cell.kind) ?? [];
      bucket.push({ col, row });
      bySymbol.set(cell.kind, bucket);
    }
  }
  return Array.from(bySymbol.entries())
    .filter(([, pos]) => pos.length >= 7)
    .map(([symbol, positions]) => {
      const mult = getClusterMultiplier(symbol, positions.length);
      return { symbol, count: positions.length, positions, multiplier: mult, payout: Math.floor(bet * mult) };
    })
    .sort((a, b) => b.payout - a.payout || b.count - a.count);
}

function countSymbols(board: BoardCell[][], kind: SweetBonanzaSymbol): number {
  return board.reduce((sum, col) => sum + col.filter((c) => c.kind === kind).length, 0);
}

function collectMultiplierPositions(board: BoardCell[][]): Array<Position & { value: number }> {
  const out: Array<Position & { value: number }> = [];
  for (let col = 0; col < board.length; col++) {
    for (let row = 0; row < board[col].length; row++) {
      const cell = board[col][row];
      if (cell.kind === "multiplier" && typeof cell.multiplier === "number") {
        out.push({ col, row, value: cell.multiplier });
      }
    }
  }
  return out;
}

function uniquePositions(positions: Position[]): Position[] {
  const seen = new Set<string>();
  return positions.filter(({ col, row }) => {
    const key = `${col}-${row}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function tumbleBoard(board: BoardCell[][], removed: Position[], isFreeSpin = false, anteBet = false): BoardCell[][] {
  const removedSet = new Set(removed.map(({ col, row }) => `${col}-${row}`));
  return board.map((column, col) => {
    const kept = column
      .map((cell, row) => ({ cell, row }))
      .filter(({ row }) => !removedSet.has(`${col}-${row}`))
      .map(({ cell }) => ({ ...cell }));
    while (kept.length < SWEET_ROWS) kept.unshift(getRandomCell(isFreeSpin, anteBet));
    return kept;
  });
}

function playSpin(bet: number, isFreeSpin = false, anteBet = false, startingBoard?: BoardCell[][]): SpinOutcome {
  let board = startingBoard ? cloneBoard(startingBoard) : createBoard(isFreeSpin, anteBet);
  const cascades: CascadeStep[] = [];
  let rawWin = 0;
  let totalMultiplier = 0;
  let freeSpinsAwarded = 0;
  let highestScatterCount = countSymbols(board, "scatter");
  let safety = 0;

  while (safety < 16) {
    safety++;
    const clusters = findWinningClusters(board, bet);
    const scatterCount = countSymbols(board, "scatter");
    const multiplierPositions = isFreeSpin && clusters.length > 0 ? collectMultiplierPositions(board) : [];
    const multiplierValues = multiplierPositions.map((e) => e.value);
    const tumbleWin = clusters.reduce((s, c) => s + c.payout, 0);
    const removedPositions = uniquePositions([
      ...clusters.flatMap((c) => c.positions),
      ...multiplierPositions.map(({ col, row }) => ({ col, row })),
    ]);

    highestScatterCount = Math.max(highestScatterCount, scatterCount);
    if (scatterCount >= FREE_SPIN_TRIGGER_SCATTERS) {
      freeSpinsAwarded = Math.max(freeSpinsAwarded, FREE_SPIN_AWARD);
    }

    cascades.push({ board: cloneBoard(board), clusters, removedPositions, scatterCount, multiplierValues, tumbleWin });

    if (clusters.length === 0) break;

    rawWin += tumbleWin;
    totalMultiplier += multiplierValues.reduce((s, v) => s + v, 0);
    board = tumbleBoard(board, removedPositions, isFreeSpin, anteBet);
  }

  const cappedMultiplier = isFreeSpin ? Math.min(totalMultiplier, 35) : totalMultiplier;
  const appliedMultiplier = isFreeSpin && rawWin > 0 ? Math.max(1, cappedMultiplier) : 1;
  const maxWin = isFreeSpin
    ? Math.floor(bet * SWEET_MAX_WIN_FREE_MULTIPLIER)
    : Math.floor(bet * SWEET_MAX_WIN_BASE_MULTIPLIER);
  const totalWin = Math.min(Math.floor(rawWin * appliedMultiplier), maxWin);

  return {
    initialBoard: cascades[0]?.board ?? cloneBoard(board),
    finalBoard: cloneBoard(board),
    cascades,
    rawWin: Math.floor(rawWin),
    totalWin,
    totalMultiplier,
    freeSpinsAwarded,
    scatterCount: highestScatterCount,
    isFreeSpin,
  };
}

// ─── Mutations ─────────────────────────────────────────────────────────────────

export const spin = mutation({
  args: {
    userId: v.id("users"),
    betAmount: v.number(),
    anteBet: v.optional(v.boolean()),
  },
  handler: async (ctx, { userId, betAmount, anteBet = false }) => {
    if (betAmount < 25) throw new Error("Minimum bahis 25 coin");
    if (betAmount > 50000) throw new Error("Maksimum bahis 50.000 coin");

    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");
    if (user.status === "banned") throw new Error("Hesabınız askıya alındı");

    const effectiveBet = anteBet ? Math.ceil(betAmount * 1.25) : betAmount;
    if (user.coins < effectiveBet) throw new Error("Yetersiz bakiye");

    const now = Date.now();
    const coinsBefore = user.coins;

    // Deduct bet
    await ctx.db.patch(userId, {
      coins: coinsBefore - effectiveBet,
      totalSpent: user.totalSpent + effectiveBet,
    });
    await ctx.db.insert("transactions", {
      userId,
      type: "sweet_bonanza_bet",
      amount: -effectiveBet,
      balanceBefore: coinsBefore,
      balanceAfter: coinsBefore - effectiveBet,
      note: `Sweet Bonanza bahis${anteBet ? " (ante)" : ""}`,
      createdAt: now,
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const dailyWinDate = user.dailyWinDate ?? "";
    const dailyWinSoFar = dailyWinDate === todayStr ? (user.dailyWinAmount ?? 0) : 0;

    const coinsAfterBet = coinsBefore - effectiveBet;
    const casinoFactor = computeCasinoPayoutFactor(
      coinsAfterBet,
      user.totalEarned,
      user.totalSpent ?? 0
    );

    let baseOutcome!: SpinOutcome;
    const freeSpinOutcomes: SpinOutcome[] = [];
    let freeSpinWin = 0;
    let rawEngineTotal = 0;
    let rawTotalWin = 0;
    let totalWin = 0;

    for (let attempt = 0; attempt < SLOT_PAYOUT_VISUAL_RETRY_MAX; attempt++) {
      baseOutcome = playSpin(betAmount, false, anteBet);
      freeSpinOutcomes.length = 0;
      if (baseOutcome.freeSpinsAwarded > 0) {
        for (let i = 0; i < baseOutcome.freeSpinsAwarded; i++) {
          freeSpinOutcomes.push(playSpin(betAmount, true, false));
        }
      }
      freeSpinWin = freeSpinOutcomes.reduce((s, o) => s + o.totalWin, 0);
      rawEngineTotal = baseOutcome.totalWin + freeSpinWin;
      const adjustedBase = Math.floor(baseOutcome.totalWin * SLOTS_BASE_GAME_WIN_SCALE);
      rawTotalWin = adjustedBase + freeSpinWin;

      totalWin = Math.floor(rawTotalWin * casinoFactor);
      if (dailyWinSoFar >= SLOTS_DAILY_WIN_CAP) {
        totalWin = 0;
      } else if (dailyWinSoFar + totalWin > SLOTS_DAILY_WIN_CAP) {
        totalWin = SLOTS_DAILY_WIN_CAP - dailyWinSoFar;
      }

      const grossButUnpaid = rawEngineTotal > 0 && totalWin === 0;
      if (!grossButUnpaid) break;
    }

    const payoutScale = rawEngineTotal > 0 ? totalWin / rawEngineTotal : 0;

    const xpEarned = Math.max(1, Math.floor(effectiveBet / 10));
    const coinsAfter = coinsAfterBet + totalWin;
    const isWin = totalWin > 0;

    // Add payout
    await ctx.db.patch(userId, {
      coins: coinsAfter,
      totalEarned: user.totalEarned + totalWin,
      totalGamesPlayed: user.totalGamesPlayed + 1,
      totalWins: user.totalWins + (isWin ? 1 : 0),
      xp: user.xp + xpEarned,
      level: Math.max(1, Math.floor((user.xp + xpEarned) / 1000) + 1),
      dailyWinAmount: dailyWinSoFar + totalWin,
      dailyWinDate: todayStr,
    });
    if (totalWin > 0) {
      await ctx.db.insert("transactions", {
        userId,
        type: "sweet_bonanza_win",
        amount: totalWin,
        balanceBefore: coinsAfterBet,
        balanceAfter: coinsAfter,
        note: `Sweet Bonanza kazanç`,
        createdAt: now,
      });
    }

    // Game session
    await ctx.db.insert("game_sessions", {
      userId,
      gameType: "sweet_bonanza",
      betAmount: effectiveBet,
      result: isWin ? "win" : "loss",
      payout: totalWin,
      coinsBefore,
      coinsAfter,
      xpEarned,
      createdAt: now,
    });

    // Round record
    const totalCascades = baseOutcome.cascades.length + freeSpinOutcomes.reduce((s, o) => s + o.cascades.length, 0);
    await ctx.db.insert("sweet_bonanza_rounds", {
      userId,
      betAmount: effectiveBet,
      anteBet,
      isFreeSpin: false,
      totalWin,
      rawWin: baseOutcome.rawWin + freeSpinOutcomes.reduce((s, o) => s + o.rawWin, 0),
      totalMultiplier: baseOutcome.totalMultiplier + freeSpinOutcomes.reduce((s, o) => s + o.totalMultiplier, 0),
      freeSpinsAwarded: baseOutcome.freeSpinsAwarded,
      cascadeCount: totalCascades,
      createdAt: now,
    });

    return {
      baseOutcome,
      freeSpinOutcomes,
      effectiveBet,
      totalWin,
      coinsAfter,
      xpEarned,
      payoutScale,
    };
  },
});

export const getRecentRounds = query({
  args: { userId: v.id("users"), limit: v.optional(v.number()) },
  handler: async (ctx, { userId, limit = 20 }) => {
    return ctx.db
      .query("sweet_bonanza_rounds")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .order("desc")
      .take(Math.min(limit, 50));
  },
});
