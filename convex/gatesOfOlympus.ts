import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { computeCasinoPayoutFactor } from "./rtpHelper";
import {
  SLOTS_BASE_GAME_WIN_SCALE,
  SLOTS_DAILY_WIN_CAP,
  SLOT_PAYOUT_VISUAL_RETRY_MAX,
} from "./slotsConstants";

// ─── Types ─────────────────────────────────────────────────────────────────────

type PayingSymbol = "zeus" | "athena" | "poseidon" | "hera" | "ring" | "chalice" | "coin" | "scroll";
type SpecialSymbol = "scatter";
type OlympusSymbol = PayingSymbol | SpecialSymbol;

interface BoardCell {
  kind: OlympusSymbol;
  zeusMultiplier?: number; // overlay multiplier placed by Zeus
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
  zeusMultiplierValue: number; // sum of collected Zeus multipliers
  tumbleWin: number;
  zeusPositions: Array<Position & { value: number }>; // newly placed Zeus multipliers
}

interface SpinOutcome {
  initialBoard: BoardCell[][];
  finalBoard: BoardCell[][];
  cascades: CascadeStep[];
  rawWin: number;
  totalWin: number;
  accumulatedMultiplier: number; // only used in free spins
  freeSpinsAwarded: number;
  scatterCount: number;
  isFreeSpin: boolean;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const OLYMPUS_COLUMNS = 6;
const OLYMPUS_ROWS = 5;
const OLYMPUS_MAX_WIN_BASE_MULTIPLIER = 320;
const OLYMPUS_MAX_WIN_FREE_MULTIPLIER = 28;
const FREE_SPIN_TRIGGER_SCATTERS = 3;
const FREE_SPIN_AWARDS: Record<number, number> = { 3: 8, 4: 12, 5: 16, 6: 20 };

const PAYING_SYMBOLS: PayingSymbol[] = [
  "zeus", "athena", "poseidon", "hera", "ring", "chalice", "coin", "scroll",
];

const BASE_SYMBOL_WEIGHTS = [
  { kind: "scroll" as OlympusSymbol,   weight: 24 },
  { kind: "coin" as OlympusSymbol,     weight: 20 },
  { kind: "chalice" as OlympusSymbol,  weight: 16 },
  { kind: "ring" as OlympusSymbol,     weight: 13 },
  { kind: "hera" as OlympusSymbol,     weight: 10  },
  { kind: "poseidon" as OlympusSymbol, weight: 7  },
  { kind: "athena" as OlympusSymbol,   weight: 4  },
  { kind: "zeus" as OlympusSymbol,     weight: 2  },
  // Scatter-only (3+ scatter = bonus); Ante ile ağırlık ×1.28
  { kind: "scatter" as OlympusSymbol,  weight: 0.75 },
];

const ZEUS_MULTIPLIER_WEIGHTS = [
  { value: 2,   weight: 62 },
  { value: 3,   weight: 25 },
  { value: 5,   weight: 9  },
  { value: 8,   weight: 2  },
  { value: 10,  weight: 0.3 },
  { value: 15,  weight: 0.05 },
];

const PAYOUT_TABLE: Record<PayingSymbol, Record<number, number>> = {
  scroll:   { 7: 0.05, 8: 0.09, 10: 0.17, 12: 0.40 },
  coin:     { 7: 0.07, 8: 0.13, 10: 0.28, 12: 0.62 },
  chalice:  { 7: 0.12, 8: 0.22, 10: 0.44, 12: 1.00 },
  ring:     { 7: 0.17, 8: 0.33, 10: 0.67, 12: 1.45 },
  hera:     { 7: 0.23, 8: 0.44, 10: 0.88, 12: 1.76 },
  poseidon: { 7: 0.34, 8: 0.67, 10: 1.33, 12: 2.67 },
  athena:   { 7: 0.45, 8: 0.88, 10: 1.76, 12: 3.52 },
  zeus:     { 7: 0.68, 8: 1.32, 10: 2.64, 12: 5.28 },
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

function getZeusMultiplierValue(): number {
  return weightedPick(ZEUS_MULTIPLIER_WEIGHTS.map((e) => ({ value: e.value, weight: e.weight })));
}

function getRandomCell(anteBet = false): BoardCell {
  const weights = BASE_SYMBOL_WEIGHTS.map((e) => ({
    value: e.kind,
    weight: e.kind === "scatter" && anteBet ? e.weight * 1.28 : e.weight,
  }));
  const kind = weightedPick(weights);
  return { kind };
}

function createBoard(anteBet = false): BoardCell[][] {
  const board: BoardCell[][] = [];
  for (let col = 0; col < OLYMPUS_COLUMNS; col++) {
    const column: BoardCell[] = [];
    for (let row = 0; row < OLYMPUS_ROWS; row++) {
      column.push(getRandomCell(anteBet));
    }
    board.push(column);
  }
  return board;
}

function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((col) => col.map((cell) => ({ ...cell })));
}

function isPayingSymbol(kind: OlympusSymbol): kind is PayingSymbol {
  return PAYING_SYMBOLS.includes(kind as PayingSymbol);
}

function getClusterPayout(symbol: PayingSymbol, count: number): number {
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
      const mult = getClusterPayout(symbol, positions.length);
      return { symbol, count: positions.length, positions, multiplier: mult, payout: Math.floor(bet * mult) };
    })
    .sort((a, b) => b.payout - a.payout || b.count - a.count);
}

function countSymbols(board: BoardCell[][], kind: OlympusSymbol): number {
  return board.reduce((sum, col) => sum + col.filter((c) => c.kind === kind).length, 0);
}

/** Collect Zeus multipliers from cells that are being removed (as part of winning clusters) */
function collectZeusFromRemoved(board: BoardCell[][], removed: Array<{ col: number; row: number }>): number {
  let total = 0;
  const removedSet = new Set(removed.map(({ col, row }) => `${col}-${row}`));
  for (let col = 0; col < board.length; col++) {
    for (let row = 0; row < board[col].length; row++) {
      if (removedSet.has(`${col}-${row}`) && board[col][row].zeusMultiplier) {
        total += board[col][row].zeusMultiplier!;
      }
    }
  }
  return total;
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

function tumbleBoard(board: BoardCell[][], removed: Position[], anteBet = false): BoardCell[][] {
  const removedSet = new Set(removed.map(({ col, row }) => `${col}-${row}`));
  return board.map((column, col) => {
    const kept = column
      .map((cell, row) => ({ cell, row }))
      .filter(({ row }) => !removedSet.has(`${col}-${row}`))
      .map(({ cell }) => ({ ...cell }));
    while (kept.length < OLYMPUS_ROWS) kept.unshift(getRandomCell(anteBet));
    return kept;
  });
}

/** Zeus strikes: place random multipliers on random cells after a winning tumble */
function applyZeusStrike(
  board: BoardCell[][],
  isFreeSpin: boolean,
): { newBoard: BoardCell[][]; zeusPositions: Array<Position & { value: number }> } {
  const newBoard = cloneBoard(board);
  // Number of Zeus strikes
  const minStrikes = isFreeSpin ? 2 : 1;
  const maxStrikes = isFreeSpin ? 5 : 3;
  const strikeCount = minStrikes + Math.floor(Math.random() * (maxStrikes - minStrikes + 1));

  // Collect all non-scatter positions
  const candidates: Position[] = [];
  for (let col = 0; col < OLYMPUS_COLUMNS; col++) {
    for (let row = 0; row < OLYMPUS_ROWS; row++) {
      if (newBoard[col][row].kind !== "scatter") {
        candidates.push({ col, row });
      }
    }
  }

  // Shuffle candidates and pick strikeCount unique ones
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const zeusPositions: Array<Position & { value: number }> = [];
  for (let i = 0; i < Math.min(strikeCount, candidates.length); i++) {
    const { col, row } = candidates[i];
    const value = getZeusMultiplierValue();
    newBoard[col][row] = { ...newBoard[col][row], zeusMultiplier: value };
    zeusPositions.push({ col, row, value });
  }

  return { newBoard, zeusPositions };
}

function playSpin(
  bet: number,
  isFreeSpin = false,
  anteBet = false,
  startingBoard?: BoardCell[][],
): SpinOutcome {
  const scatterAnte = !isFreeSpin && anteBet;
  let board = startingBoard ? cloneBoard(startingBoard) : createBoard(scatterAnte);
  const cascades: CascadeStep[] = [];
  let rawWin = 0;
  let accumulatedMultiplier = 0; // accumulates across ALL cascades in a free spin
  let freeSpinsAwarded = 0;
  let highestScatterCount = countSymbols(board, "scatter");
  let safety = 0;
  // In free spins, Zeus strikes at the start
  if (isFreeSpin) {
    const { newBoard, zeusPositions } = applyZeusStrike(board, true);
    board = newBoard;
    // Store the initial zeus positions in the first cascade
    cascades.push({
      board: cloneBoard(board),
      clusters: [],
      removedPositions: [],
      scatterCount: highestScatterCount,
      zeusMultiplierValue: 0,
      tumbleWin: 0,
      zeusPositions,
    });
    // We'll overwrite this cascade below when we find clusters
  }

  while (safety < 16) {
    safety++;
    const clusters = findWinningClusters(board, bet);
    const scatterCount = countSymbols(board, "scatter");
    highestScatterCount = Math.max(highestScatterCount, scatterCount);

    const removedPositions = uniquePositions(clusters.flatMap((c) => c.positions));

    // Collect Zeus multipliers from cells being removed
    const zeusCollected = clusters.length > 0 ? collectZeusFromRemoved(board, removedPositions) : 0;
    if (zeusCollected > 0) accumulatedMultiplier = Math.min(accumulatedMultiplier + zeusCollected, 35);

    const appliedMult = isFreeSpin && accumulatedMultiplier > 0 ? accumulatedMultiplier : 1;
    const tumbleWin = Math.floor(clusters.reduce((s, c) => s + c.payout, 0) * appliedMult);

    // Scatter count for free spins award
    if (!isFreeSpin && scatterCount >= FREE_SPIN_TRIGGER_SCATTERS) {
      const key = Math.min(scatterCount, 6);
      freeSpinsAwarded = Math.max(freeSpinsAwarded, FREE_SPIN_AWARDS[key] ?? FREE_SPIN_AWARDS[3]);
    }

    const cascadeEntry: CascadeStep = {
      board: cloneBoard(board),
      clusters,
      removedPositions,
      scatterCount,
      zeusMultiplierValue: zeusCollected,
      tumbleWin,
      zeusPositions: [],
    };

    // If free spins was pre-filled with initial zeus strike, merge into first cascade
    if (isFreeSpin && safety === 1 && cascades.length === 1 && cascades[0].clusters.length === 0) {
      cascades[0] = { ...cascadeEntry, zeusPositions: cascades[0].zeusPositions };
    } else {
      cascades.push(cascadeEntry);
    }

    if (clusters.length === 0) break;

    rawWin += tumbleWin;
    board = tumbleBoard(board, removedPositions, scatterAnte);

    // Zeus strikes after winning tumble
    const { newBoard, zeusPositions } = applyZeusStrike(board, isFreeSpin);
    board = newBoard;

    // Record zeus positions in next cascade preview
    if (safety < 16) {
      // They'll be visible on the next cascade's starting board
      const nextCascadeBoard = cloneBoard(board);
      cascades.push({
        board: nextCascadeBoard,
        clusters: [],
        removedPositions: [],
        scatterCount,
        zeusMultiplierValue: 0,
        tumbleWin: 0,
        zeusPositions,
      });
    }
  }

  // Remove any trailing empty cascades
  while (cascades.length > 0 && cascades[cascades.length - 1].clusters.length === 0 && cascades[cascades.length - 1].zeusPositions.length === 0) {
    cascades.pop();
  }
  if (cascades.length === 0) {
    cascades.push({ board: cloneBoard(board), clusters: [], removedPositions: [], scatterCount: highestScatterCount, zeusMultiplierValue: 0, tumbleWin: 0, zeusPositions: [] });
  }

  const maxWin = isFreeSpin
    ? Math.floor(bet * OLYMPUS_MAX_WIN_FREE_MULTIPLIER)
    : Math.floor(bet * OLYMPUS_MAX_WIN_BASE_MULTIPLIER);
  const totalWin = Math.min(rawWin, maxWin);

  return {
    initialBoard: cascades[0].board,
    finalBoard: cloneBoard(board),
    cascades,
    rawWin: Math.floor(rawWin),
    totalWin,
    accumulatedMultiplier,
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
    const prevSpent = user.totalSpent ?? 0;
    const prevEarned = user.totalEarned ?? 0;
    const prevPlayed = user.totalGamesPlayed ?? 0;
    const prevWins = user.totalWins ?? 0;
    const prevXp = user.xp ?? 0;

    // Deduct bet
    await ctx.db.patch(userId, {
      coins: coinsBefore - effectiveBet,
      totalSpent: prevSpent + effectiveBet,
    });
    await ctx.db.insert("transactions", {
      userId,
      type: "olympus_bet",
      amount: -effectiveBet,
      balanceBefore: coinsBefore,
      balanceAfter: coinsBefore - effectiveBet,
      note: `Gates of Olympus bahis${anteBet ? " (ante)" : ""}`,
      createdAt: now,
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const dailyWinDate = user.dailyWinDate ?? "";
    const dailyWinSoFar = dailyWinDate === todayStr ? (user.dailyWinAmount ?? 0) : 0;

    const coinsAfterBet = coinsBefore - effectiveBet;
    const casinoFactor = computeCasinoPayoutFactor(
      coinsAfterBet,
      prevEarned,
      prevSpent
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

    /** Client animasyonundaki tumble kazançları fiili ödeme ile aynı oranı kullansın (RTP / günlük limit). */
    const payoutScale = rawEngineTotal > 0 ? totalWin / rawEngineTotal : 0;

    const xpEarned = Math.max(1, Math.floor(betAmount / 10));
    const coinsAfter = coinsAfterBet + totalWin;
    const isWin = totalWin > 0;

    // Add payout
    await ctx.db.patch(userId, {
      coins: coinsAfter,
      totalEarned: prevEarned + totalWin,
      totalGamesPlayed: prevPlayed + 1,
      totalWins: prevWins + (isWin ? 1 : 0),
      xp: prevXp + xpEarned,
      level: Math.max(1, Math.floor((prevXp + xpEarned) / 1000) + 1),
      dailyWinAmount: dailyWinSoFar + totalWin,
      dailyWinDate: todayStr,
    });
    if (totalWin > 0) {
      await ctx.db.insert("transactions", {
        userId,
        type: "olympus_win",
        amount: totalWin,
        balanceBefore: coinsAfterBet,
        balanceAfter: coinsAfter,
        note: "Gates of Olympus kazanç",
        createdAt: now,
      });
    }

    await ctx.db.insert("game_sessions", {
      userId,
      gameType: "gates_of_olympus",
      betAmount: effectiveBet,
      result: isWin ? "win" : "loss",
      payout: totalWin,
      coinsBefore,
      coinsAfter,
      xpEarned,
      createdAt: now,
    });

    const totalCascades = baseOutcome.cascades.length + freeSpinOutcomes.reduce((s, o) => s + o.cascades.length, 0);
    await ctx.db.insert("olympus_rounds", {
      userId,
      betAmount: effectiveBet,
      isFreeSpin: false,
      totalWin,
      rawWin: baseOutcome.rawWin + freeSpinOutcomes.reduce((s, o) => s + o.rawWin, 0),
      totalMultiplier: baseOutcome.accumulatedMultiplier + freeSpinOutcomes.reduce((s, o) => s + o.accumulatedMultiplier, 0),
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
      .query("olympus_rounds")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .order("desc")
      .take(Math.min(limit, 50));
  },
});
