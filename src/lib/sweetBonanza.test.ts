import { describe, expect, it } from 'vitest';
import {
  createCell,
  findWinningClusters,
  playSweetBonanzaSpin,
  SWEET_MAX_WIN_FREE_MULTIPLIER,
  type BoardCell,
} from './sweetBonanza';

function createBoardFromRows(rows: BoardCell[][]): BoardCell[][] {
  return rows[0].map((_, colIndex) => rows.map((row) => row[colIndex]));
}

describe('sweetBonanza engine', () => {
  it('finds clusters when 7 or more matching symbols exist anywhere on the board', () => {
    const board = createBoardFromRows([
      [createCell('banana'), createCell('banana'), createCell('banana'), createCell('apple'), createCell('apple'), createCell('apple')],
      [createCell('banana'), createCell('banana'), createCell('banana'), createCell('apple'), createCell('apple'), createCell('apple')],
      [createCell('banana'), createCell('banana'), createCell('grape'), createCell('grape'), createCell('grape'), createCell('grape')],
      [createCell('grape'), createCell('grape'), createCell('grape'), createCell('watermelon'), createCell('watermelon'), createCell('watermelon')],
      [createCell('blueCandy'), createCell('pinkCandy'), createCell('scatter'), createCell('apple'), createCell('plum'), createCell('watermelon')],
    ]);

    const clusters = findWinningClusters(board, 100);

    expect(clusters.map((cluster) => cluster.symbol)).toContain('banana');
    expect(clusters.find((cluster) => cluster.symbol === 'banana')?.count).toBe(8);
    expect(clusters.find((cluster) => cluster.symbol === 'banana')?.payout).toBe(9); // 0.09 * 100 (8 symbols → tier 8)
  });

  it('awards 10 free spins when 4 scatters appear in the base game', () => {
    const board = createBoardFromRows([
      [createCell('scatter'), createCell('banana'), createCell('banana'), createCell('apple'), createCell('apple'), createCell('apple')],
      [createCell('scatter'), createCell('banana'), createCell('banana'), createCell('apple'), createCell('apple'), createCell('apple')],
      [createCell('scatter'), createCell('banana'), createCell('banana'), createCell('grape'), createCell('grape'), createCell('grape')],
      [createCell('scatter'), createCell('banana'), createCell('banana'), createCell('grape'), createCell('grape'), createCell('grape')],
      [createCell('plum'), createCell('watermelon'), createCell('blueCandy'), createCell('pinkCandy'), createCell('apple'), createCell('grape')],
    ]);

    const outcome = playSweetBonanzaSpin({ bet: 100, startingBoard: board });

    expect(outcome.scatterCount).toBeGreaterThanOrEqual(4);
    expect(outcome.freeSpinsAwarded).toBe(10);
  });

  it('applies accumulated multipliers at the end of a winning free spin tumble', () => {
    const board = createBoardFromRows([
      [createCell('banana'), createCell('banana'), createCell('banana'), createCell('apple'), createCell('apple'), createCell('scatter')],
      [createCell('banana'), createCell('banana'), createCell('banana'), createCell('grape'), createCell('grape'), createCell('scatter')],
      [createCell('banana'), createCell('banana'), createCell('multiplier', 10), createCell('grape'), createCell('grape'), createCell('scatter')],
      [createCell('multiplier', 5), createCell('plum'), createCell('plum'), createCell('watermelon'), createCell('watermelon'), createCell('scatter')],
      [createCell('blueCandy'), createCell('pinkCandy'), createCell('apple'), createCell('plum'), createCell('watermelon'), createCell('grape')],
    ]);

    const randomCellFactory = () => createCell('apple');
    const outcome = playSweetBonanzaSpin({
      bet: 100,
      isFreeSpin: true,
      startingBoard: board,
      randomCellFactory,
    });

    expect(outcome.rawWin).toBeGreaterThan(0);
    expect(outcome.totalMultiplier).toBe(15);
    const uncapped = Math.floor(outcome.rawWin * 15);
    const maxFree = 100 * SWEET_MAX_WIN_FREE_MULTIPLIER;
    expect(outcome.totalWin).toBe(Math.min(uncapped, maxFree));
    expect(outcome.freeSpinsAwarded).toBe(10);
  });
});
