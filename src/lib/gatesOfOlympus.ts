// ─── Gates of Olympus client-side math lib ────────────────────────────────────
// Mirrors convex/gatesOfOlympus.ts — kept in sync manually.

export const OLYMPUS_COLUMNS = 6;
export const OLYMPUS_ROWS = 5;

/** Sunucu convex/gatesOfOlympus.ts ile aynı */
export const OLYMPUS_MAX_WIN_BASE_MULTIPLIER = 320;
export const OLYMPUS_MAX_WIN_FREE_MULTIPLIER = 28;

export type PayingSymbol = "zeus" | "athena" | "poseidon" | "hera" | "ring" | "chalice" | "coin" | "scroll";
export type SpecialSymbol = "scatter";
export type OlympusSymbol = PayingSymbol | SpecialSymbol;

export interface BoardCell {
  kind: OlympusSymbol;
  zeusMultiplier?: number;
}

export interface Position {
  col: number;
  row: number;
}

export interface WinningCluster {
  symbol: PayingSymbol;
  count: number;
  positions: Position[];
  multiplier: number;
  payout: number;
}

export interface CascadeStep {
  board: BoardCell[][];
  clusters: WinningCluster[];
  removedPositions: Position[];
  scatterCount: number;
  zeusMultiplierValue: number;
  tumbleWin: number;
  zeusPositions: Array<Position & { value: number }>;
}

export interface SpinOutcome {
  initialBoard: BoardCell[][];
  finalBoard: BoardCell[][];
  cascades: CascadeStep[];
  rawWin: number;
  totalWin: number;
  accumulatedMultiplier: number;
  freeSpinsAwarded: number;
  scatterCount: number;
  isFreeSpin: boolean;
}

// ─── Display metadata ─────────────────────────────────────────────────────────

export interface SymbolMeta {
  emoji: string;
  label: string;
  color: string;      // Tailwind bg class
  glow: string;       // CSS color for winning glow
  tier: number;       // 1 = highest, 8 = lowest
}

export const SYMBOL_META: Record<OlympusSymbol, SymbolMeta> = {
  zeus:     { emoji: "⚡", label: "Zeus",     color: "bg-yellow-900/80",  glow: "#facc15", tier: 1 },
  athena:   { emoji: "🦉", label: "Athena",   color: "bg-emerald-900/80", glow: "#34d399", tier: 2 },
  poseidon: { emoji: "🔱", label: "Poseidon", color: "bg-blue-900/80",    glow: "#60a5fa", tier: 3 },
  hera:     { emoji: "👑", label: "Hera",     color: "bg-purple-900/80",  glow: "#c084fc", tier: 4 },
  ring:     { emoji: "💍", label: "Yüzük",    color: "bg-teal-900/80",    glow: "#2dd4bf", tier: 5 },
  chalice:  { emoji: "🏆", label: "Kupa",     color: "bg-amber-900/80",   glow: "#fbbf24", tier: 6 },
  coin:     { emoji: "🪙", label: "Altın",    color: "bg-yellow-950/80",  glow: "#d97706", tier: 7 },
  scroll:   { emoji: "📜", label: "Rulo",     color: "bg-stone-800/80",   glow: "#a8a29e", tier: 8 },
  scatter:  { emoji: "🌟", label: "Scatter",  color: "bg-sky-900/80",     glow: "#38bdf8", tier: 0 },
};

export const PAYING_SYMBOLS: PayingSymbol[] = [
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
  { kind: "scatter" as OlympusSymbol,  weight: 0.75 },
];

const ZEUS_MULTIPLIER_WEIGHTS = [
  { value: 2,   weight: 60 },
  { value: 3,   weight: 25 },
  { value: 5,   weight: 10 },
  { value: 8,   weight: 3  },
  { value: 10,  weight: 0.8 },
  { value: 15,  weight: 0.2 },
];

/** Mirrors convex/gatesOfOlympus.ts */
export const PAYOUT_TABLE: Record<PayingSymbol, Record<number, number>> = {
  scroll:   { 7: 0.05, 8: 0.09, 10: 0.17, 12: 0.4 },
  coin:     { 7: 0.07, 8: 0.13, 10: 0.28, 12: 0.62 },
  chalice:  { 7: 0.12, 8: 0.22, 10: 0.44, 12: 1.0 },
  ring:     { 7: 0.17, 8: 0.33, 10: 0.67, 12: 1.45 },
  hera:     { 7: 0.23, 8: 0.44, 10: 0.88, 12: 1.76 },
  poseidon: { 7: 0.34, 8: 0.67, 10: 1.33, 12: 2.67 },
  athena:   { 7: 0.45, 8: 0.88, 10: 1.76, 12: 3.52 },
  zeus:     { 7: 0.68, 8: 1.32, 10: 2.64, 12: 5.28 },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

export function getRandomCell(anteBet = false): BoardCell {
  const weights = BASE_SYMBOL_WEIGHTS.map((e) => ({
    value: e.kind,
    weight: e.kind === "scatter" && anteBet ? e.weight * 1.28 : e.weight,
  }));
  const kind = weightedPick(weights);
  return { kind };
}

export function createBoard(anteBet = false): BoardCell[][] {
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

export function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((col) => col.map((cell) => ({ ...cell })));
}

export function isPayingSymbol(kind: OlympusSymbol): kind is PayingSymbol {
  return PAYING_SYMBOLS.includes(kind as PayingSymbol);
}

function getClusterPayout(symbol: PayingSymbol, count: number): number {
  const table = PAYOUT_TABLE[symbol];
  if (count >= 12) return table[12];
  if (count >= 10) return table[10];
  if (count >= 8) return table[8];
  if (count >= 7) return table[7];
  return 0;
}

export function findWinningClusters(board: BoardCell[][], bet: number): WinningCluster[] {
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
    .sort((a, b) => b.payout - a.payout);
}

export function countSymbols(board: BoardCell[][], kind: OlympusSymbol): number {
  return board.reduce((sum, col) => sum + col.filter((c) => c.kind === kind).length, 0);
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

function applyZeusStrike(
  board: BoardCell[][],
  isFreeSpin: boolean,
): { newBoard: BoardCell[][]; zeusPositions: Array<Position & { value: number }> } {
  const newBoard = cloneBoard(board);
  const minStrikes = isFreeSpin ? 2 : 1;
  const maxStrikes = isFreeSpin ? 5 : 3;
  const strikeCount = minStrikes + Math.floor(Math.random() * (maxStrikes - minStrikes + 1));

  const candidates: Position[] = [];
  for (let col = 0; col < OLYMPUS_COLUMNS; col++) {
    for (let row = 0; row < OLYMPUS_ROWS; row++) {
      if (newBoard[col][row].kind !== "scatter") candidates.push({ col, row });
    }
  }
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

export function playOlympusSpin(bet: number, isFreeSpin = false, anteBet = false): SpinOutcome {
  const scatterAnte = !isFreeSpin && anteBet;
  let board = createBoard(scatterAnte);
  const cascades: CascadeStep[] = [];
  let rawWin = 0;
  let accumulatedMultiplier = 0;
  let freeSpinsAwarded = 0;
  let highestScatterCount = countSymbols(board, "scatter");
  let safety = 0;

  if (isFreeSpin) {
    const { newBoard, zeusPositions } = applyZeusStrike(board, true);
    board = newBoard;
    cascades.push({ board: cloneBoard(board), clusters: [], removedPositions: [], scatterCount: highestScatterCount, zeusMultiplierValue: 0, tumbleWin: 0, zeusPositions });
  }

  while (safety < 16) {
    safety++;
    const clusters = findWinningClusters(board, bet);
    const scatterCount = countSymbols(board, "scatter");
    highestScatterCount = Math.max(highestScatterCount, scatterCount);
    const removedPositions = uniquePositions(clusters.flatMap((c) => c.positions));

    let zeusCollected = 0;
    if (clusters.length > 0) {
      const removedSet = new Set(removedPositions.map(({ col, row }) => `${col}-${row}`));
      for (let col = 0; col < board.length; col++) {
        for (let row = 0; row < board[col].length; row++) {
          if (removedSet.has(`${col}-${row}`) && board[col][row].zeusMultiplier) {
            zeusCollected += board[col][row].zeusMultiplier!;
          }
        }
      }
      if (zeusCollected > 0) {
        accumulatedMultiplier = Math.min(accumulatedMultiplier + zeusCollected, 35);
      }
    }

    const appliedMult = isFreeSpin && accumulatedMultiplier > 0 ? accumulatedMultiplier : 1;
    const tumbleWin = Math.floor(clusters.reduce((s, c) => s + c.payout, 0) * appliedMult);

    if (!isFreeSpin && scatterCount >= 3) {
      const FREE_SPIN_AWARDS: Record<number, number> = { 3: 8, 4: 12, 5: 16, 6: 20 };
      const key = Math.min(scatterCount, 6);
      freeSpinsAwarded = Math.max(freeSpinsAwarded, FREE_SPIN_AWARDS[key] ?? 8);
    }

    const entry: CascadeStep = { board: cloneBoard(board), clusters, removedPositions, scatterCount, zeusMultiplierValue: zeusCollected, tumbleWin, zeusPositions: [] };

    if (isFreeSpin && safety === 1 && cascades.length === 1 && cascades[0].clusters.length === 0) {
      cascades[0] = { ...entry, zeusPositions: cascades[0].zeusPositions };
    } else {
      cascades.push(entry);
    }

    if (clusters.length === 0) break;

    rawWin += tumbleWin;
    board = tumbleBoard(board, removedPositions, scatterAnte);
    const { newBoard, zeusPositions } = applyZeusStrike(board, isFreeSpin);
    board = newBoard;

    if (safety < 16) {
      cascades.push({ board: cloneBoard(board), clusters: [], removedPositions: [], scatterCount, zeusMultiplierValue: 0, tumbleWin: 0, zeusPositions });
    }
  }

  while (cascades.length > 0 && cascades[cascades.length - 1].clusters.length === 0 && cascades[cascades.length - 1].zeusPositions.length === 0) {
    cascades.pop();
  }
  if (cascades.length === 0) {
    cascades.push({ board: cloneBoard(board), clusters: [], removedPositions: [], scatterCount: highestScatterCount, zeusMultiplierValue: 0, tumbleWin: 0, zeusPositions: [] });
  }

  return {
    initialBoard: cascades[0].board,
    finalBoard: cloneBoard(board),
    cascades,
    rawWin: Math.floor(rawWin),
    totalWin: Math.min(
      rawWin,
      Math.floor(
        bet * (isFreeSpin ? OLYMPUS_MAX_WIN_FREE_MULTIPLIER : OLYMPUS_MAX_WIN_BASE_MULTIPLIER),
      ),
    ),
    accumulatedMultiplier,
    freeSpinsAwarded,
    scatterCount: highestScatterCount,
    isFreeSpin,
  };
}
