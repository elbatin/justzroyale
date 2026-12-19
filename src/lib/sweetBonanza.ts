export const SWEET_COLUMNS = 6;
export const SWEET_ROWS = 5;
/** Sunucu convex/sweetBonanza.ts ile aynı (ana tur / free spin üst sınırı). */
export const SWEET_MAX_WIN_BASE_MULTIPLIER = 320;
export const SWEET_MAX_WIN_FREE_MULTIPLIER = 28;

const FREE_SPIN_TRIGGER_SCATTERS = 4;
const FREE_SPIN_AWARD = 10;

export type PayingSymbol =
  | 'banana'
  | 'grape'
  | 'apple'
  | 'plum'
  | 'watermelon'
  | 'blueCandy'
  | 'pinkCandy';

export type SpecialSymbol = 'scatter' | 'multiplier';
export type SweetBonanzaSymbol = PayingSymbol | SpecialSymbol;

export interface BoardCell {
  kind: SweetBonanzaSymbol;
  multiplier?: number;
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
  multiplierValues: number[];
  tumbleWin: number;
}

export interface SpinOutcome {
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

interface SpinOptions {
  bet: number;
  isFreeSpin?: boolean;
  anteBet?: boolean;
  startingBoard?: BoardCell[][];
  randomCellFactory?: () => BoardCell;
}

const BASE_SYMBOL_WEIGHTS: Array<{ kind: SweetBonanzaSymbol; weight: number }> = [
  { kind: 'banana', weight: 20 },
  { kind: 'grape', weight: 18 },
  { kind: 'apple', weight: 16 },
  { kind: 'plum', weight: 14 },
  { kind: 'watermelon', weight: 11 },
  { kind: 'blueCandy', weight: 8 },
  { kind: 'pinkCandy', weight: 6 },
  { kind: 'scatter', weight: 1.5 },
];

const FREE_SPIN_SYMBOL_WEIGHTS: Array<{ kind: SweetBonanzaSymbol; weight: number }> = [
  ...BASE_SYMBOL_WEIGHTS,
  { kind: 'multiplier', weight: 1.0 },
];

const MULTIPLIER_WEIGHTS: Array<{ value: number; weight: number }> = [
  { value: 2, weight: 50 },
  { value: 3, weight: 25 },
  { value: 5, weight: 15 },
  { value: 10, weight: 8 },
  { value: 15, weight: 1.5 },
  { value: 25, weight: 0.5 },
];

/** Mirrors convex/sweetBonanza.ts */
const PAYOUT_TABLE: Record<PayingSymbol, Record<number, number>> = {
  banana: { 7: 0.05, 8: 0.09, 10: 0.17, 12: 0.4 },
  grape: { 7: 0.07, 8: 0.13, 10: 0.28, 12: 0.62 },
  apple: { 7: 0.09, 8: 0.17, 10: 0.39, 12: 0.84 },
  plum: { 7: 0.14, 8: 0.28, 10: 0.56, 12: 1.24 },
  watermelon: { 7: 0.2, 8: 0.39, 10: 0.84, 12: 1.68 },
  blueCandy: { 7: 0.34, 8: 0.67, 10: 1.4, 12: 2.8 },
  pinkCandy: { 7: 0.45, 8: 0.9, 10: 2.25, 12: 4.5 },
};

const PAYING_SYMBOLS: PayingSymbol[] = [
  'banana',
  'grape',
  'apple',
  'plum',
  'watermelon',
  'blueCandy',
  'pinkCandy',
];

export function createCell(kind: SweetBonanzaSymbol, multiplier?: number): BoardCell {
  return kind === 'multiplier' ? { kind, multiplier: multiplier ?? 2 } : { kind };
}

export function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((column) => column.map((cell) => ({ ...cell })));
}

export function isPayingSymbol(kind: SweetBonanzaSymbol): kind is PayingSymbol {
  return PAYING_SYMBOLS.includes(kind as PayingSymbol);
}

function weightedPick<T>(items: Array<{ value: T; weight: number }>): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let cursor = Math.random() * totalWeight;

  for (const item of items) {
    cursor -= item.weight;
    if (cursor <= 0) {
      return item.value;
    }
  }

  return items[0].value;
}

function getRandomMultiplierValue(): number {
  return weightedPick(MULTIPLIER_WEIGHTS.map((entry) => ({ value: entry.value, weight: entry.weight })));
}

export function getRandomCell(isFreeSpin = false, anteBet = false): BoardCell {
  const selectedWeights = (isFreeSpin ? FREE_SPIN_SYMBOL_WEIGHTS : BASE_SYMBOL_WEIGHTS).map((entry) => {
    if (entry.kind === 'scatter') {
      return {
        kind: entry.kind,
        weight: anteBet ? entry.weight * 1.28 : entry.weight,
      };
    }

    return entry;
  });

  const kind = weightedPick(selectedWeights.map((entry) => ({ value: entry.kind, weight: entry.weight })));
  return kind === 'multiplier' ? createCell(kind, getRandomMultiplierValue()) : createCell(kind);
}

export function createBoard(isFreeSpin = false, anteBet = false, randomCellFactory?: () => BoardCell): BoardCell[][] {
  const board: BoardCell[][] = [];

  for (let col = 0; col < SWEET_COLUMNS; col += 1) {
    const column: BoardCell[] = [];

    for (let row = 0; row < SWEET_ROWS; row += 1) {
      column.push(randomCellFactory ? randomCellFactory() : getRandomCell(isFreeSpin, anteBet));
    }

    board.push(column);
  }

  return board;
}

function getClusterMultiplier(symbol: PayingSymbol, count: number): number {
  const table = PAYOUT_TABLE[symbol];

  if (count >= 12) {
    return table[12];
  }

  if (count >= 10) {
    return table[10];
  }

  if (count >= 8) {
    return table[8];
  }

  if (count >= 7) {
    return table[7];
  }

  return 0;
}

export function findWinningClusters(board: BoardCell[][], bet: number): WinningCluster[] {
  const positionsBySymbol = new Map<PayingSymbol, Position[]>();

  for (let col = 0; col < board.length; col += 1) {
    for (let row = 0; row < board[col].length; row += 1) {
      const cell = board[col][row];
      if (!isPayingSymbol(cell.kind)) {
        continue;
      }

      const bucket = positionsBySymbol.get(cell.kind) ?? [];
      bucket.push({ col, row });
      positionsBySymbol.set(cell.kind, bucket);
    }
  }

  return Array.from(positionsBySymbol.entries())
    .filter(([, positions]) => positions.length >= 7)
    .map(([symbol, positions]) => {
      const multiplier = getClusterMultiplier(symbol, positions.length);
      return {
        symbol,
        count: positions.length,
        positions,
        multiplier,
        payout: Math.floor(bet * multiplier),
      };
    })
    .sort((left, right) => right.payout - left.payout || right.count - left.count);
}

export function countSymbols(board: BoardCell[][], kind: SweetBonanzaSymbol): number {
  return board.reduce(
    (sum, column) => sum + column.filter((cell) => cell.kind === kind).length,
    0,
  );
}

function collectMultiplierPositions(board: BoardCell[][]): Array<Position & { value: number }> {
  const multipliers: Array<Position & { value: number }> = [];

  for (let col = 0; col < board.length; col += 1) {
    for (let row = 0; row < board[col].length; row += 1) {
      const cell = board[col][row];
      if (cell.kind === 'multiplier' && typeof cell.multiplier === 'number') {
        multipliers.push({ col, row, value: cell.multiplier });
      }
    }
  }

  return multipliers;
}

function uniquePositions(positions: Position[]): Position[] {
  const seen = new Set<string>();
  return positions.filter((position) => {
    const key = `${position.col}-${position.row}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function tumbleBoard(
  board: BoardCell[][],
  removedPositions: Position[],
  isFreeSpin = false,
  anteBet = false,
  randomCellFactory?: () => BoardCell,
): BoardCell[][] {
  const removed = new Set(removedPositions.map((position) => `${position.col}-${position.row}`));

  return board.map((column, col) => {
    const kept = column
      .map((cell, row) => ({ cell, row }))
      .filter(({ row }) => !removed.has(`${col}-${row}`))
      .map(({ cell }) => ({ ...cell }));

    while (kept.length < SWEET_ROWS) {
      kept.unshift(randomCellFactory ? randomCellFactory() : getRandomCell(isFreeSpin, anteBet));
    }

    return kept;
  });
}

export function playSweetBonanzaSpin({
  bet,
  isFreeSpin = false,
  anteBet = false,
  startingBoard,
  randomCellFactory,
}: SpinOptions): SpinOutcome {
  let board = startingBoard ? cloneBoard(startingBoard) : createBoard(isFreeSpin, anteBet, randomCellFactory);
  const cascades: CascadeStep[] = [];
  let rawWin = 0;
  let totalMultiplier = 0;
  let freeSpinsAwarded = 0;
  let highestScatterCount = countSymbols(board, 'scatter');
  let safety = 0;

  while (safety < 16) {
    safety += 1;
    const clusters = findWinningClusters(board, bet);
    const scatterCount = countSymbols(board, 'scatter');
    const multiplierPositions = isFreeSpin && clusters.length > 0 ? collectMultiplierPositions(board) : [];
    const multiplierValues = multiplierPositions.map((entry) => entry.value);
    const tumbleWin = clusters.reduce((sum, cluster) => sum + cluster.payout, 0);
    const removedPositions = uniquePositions([
      ...clusters.flatMap((cluster) => cluster.positions),
      ...multiplierPositions.map(({ col, row }) => ({ col, row })),
    ]);

    highestScatterCount = Math.max(highestScatterCount, scatterCount);
    if (scatterCount >= FREE_SPIN_TRIGGER_SCATTERS) {
      freeSpinsAwarded = Math.max(freeSpinsAwarded, FREE_SPIN_AWARD);
    }

    cascades.push({
      board: cloneBoard(board),
      clusters,
      removedPositions,
      scatterCount,
      multiplierValues,
      tumbleWin,
    });

    if (clusters.length === 0) {
      break;
    }

    rawWin += tumbleWin;
    totalMultiplier += multiplierValues.reduce((sum, value) => sum + value, 0);
    board = tumbleBoard(board, removedPositions, isFreeSpin, anteBet, randomCellFactory);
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
