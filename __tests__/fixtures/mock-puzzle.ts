/**
 * Mock 5×5 puzzle fixture for crossword-engine tests.
 *
 * Grid layout (# = black cell):
 *
 *   Col:  0  1  2  3  4
 *   Row 0: C  A  T  #  S
 *   Row 1: A  #  A  C  E
 *   Row 2: B  A  R  #  N
 *   Row 3: #  #  E  #  #
 *   Row 4: #  #  D  #  #
 *
 * Across clues (3):
 *   1-Across: CAT   — r0c0, len 3
 *   4-Across: ACE   — r1c2, len 3  (r1c1 is black → new across starts here)
 *   5-Across: BAR   — r2c0, len 3
 *
 * Down clues (3):
 *   1-Down:   CAB   — r0c0, len 3  (shares start cell with 1-Across)
 *   2-Down:   TARED — r0c2, len 5
 *   3-Down:   SEN   — r0c4, len 3
 *
 * Intersection consistency (across-letter = down-letter at every shared cell):
 *   r0c0: CAT[0]=C  CAB[0]=C  ✓
 *   r0c2: CAT[2]=T  TARED[0]=T ✓
 *   r1c2: ACE[0]=A  TARED[1]=A ✓
 *   r1c4: ACE[2]=E  SEN[1]=E  ✓
 *   r2c0: BAR[0]=B  CAB[2]=B  ✓
 *   r2c2: BAR[2]=R  TARED[2]=R ✓
 */

import type { Puzzle, PuzzleCell, PuzzleClue } from '../../src/types/puzzle';

// ─── Raw grid ─────────────────────────────────────────────────────────────────

const RAW_GRID: string[][] = [
  ['C', 'A', 'T', '#', 'S'], // row 0
  ['A', '#', 'A', 'C', 'E'], // row 1
  ['B', 'A', 'R', '#', 'N'], // row 2
  ['#', '#', 'E', '#', '#'], // row 3
  ['#', '#', 'D', '#', '#'], // row 4
];

function makeCell(row: number, col: number, letter: string): PuzzleCell {
  const isBlack = letter === '#';
  return {
    id: `r${row}c${col}`,
    row,
    col,
    isBlack,
    letter: isBlack ? '' : letter,
    userLetter: '',
    revealed: false,
    isError: false,
    number: undefined,
    acrossWordId: undefined,
    downWordId: undefined,
  };
}

// ─── Clue definitions ─────────────────────────────────────────────────────────

export const MOCK_ACROSS_CLUES: PuzzleClue[] = [
  {
    id: 'across-1',
    direction: 'across',
    number: 1,
    text: 'Feline pet',
    answer: 'CAT',
    startRow: 0,
    startCol: 0,
    length: 3,
  },
  {
    id: 'across-4',
    direction: 'across',
    number: 4,
    text: 'Top playing card',
    answer: 'ACE',
    startRow: 1,
    startCol: 2,
    length: 3,
  },
  {
    id: 'across-5',
    direction: 'across',
    number: 5,
    text: 'Drinking establishment',
    answer: 'BAR',
    startRow: 2,
    startCol: 0,
    length: 3,
  },
];

export const MOCK_DOWN_CLUES: PuzzleClue[] = [
  {
    id: 'down-1',
    direction: 'down',
    number: 1,
    text: 'Yellow taxi',
    answer: 'CAB',
    startRow: 0,
    startCol: 0,
    length: 3,
  },
  {
    id: 'down-2',
    direction: 'down',
    number: 2,
    text: 'Became worn (archaic)',
    answer: 'TARED',
    startRow: 0,
    startCol: 2,
    length: 5,
  },
  {
    id: 'down-3',
    direction: 'down',
    number: 3,
    text: 'Japanese monetary subunit',
    answer: 'SEN',
    startRow: 0,
    startCol: 4,
    length: 3,
  },
];

// ─── Factory ──────────────────────────────────────────────────────────────────

/**
 * Returns a raw puzzle object whose cells have no word IDs or clue numbers
 * assigned — exactly as it would arrive from the API.
 * Pass this to `parsePuzzleData` to get a fully resolved Puzzle.
 */
export function buildRawPuzzle(): Puzzle {
  const cells: PuzzleCell[][] = RAW_GRID.map((row, r) =>
    row.map((letter, c) => makeCell(r, c, letter)),
  );

  return {
    id: 'mock-puzzle-001',
    date: '2026-03-04',
    theme: 'Test Theme',
    themeDescription: 'A simple test puzzle',
    themeArtUrl: 'https://example.com/art.jpg',
    gridSize: 5,
    cells,
    acrossClues: MOCK_ACROSS_CLUES,
    downClues: MOCK_DOWN_CLUES,
    difficulty: 'gentle',
    publishedAt: '2026-03-04T06:00:00Z',
  };
}
