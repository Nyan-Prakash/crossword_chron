/**
 * Test fixtures — shared mock data for all test suites.
 */
import type { Puzzle, PuzzleCell, PuzzleClue, DeviceProgress } from '../../src/types/puzzle';

export const mockCell = (overrides: Partial<PuzzleCell> = {}): PuzzleCell => ({
  id: 'r0c0',
  row: 0,
  col: 0,
  isBlack: false,
  letter: 'A',
  userLetter: '',
  revealed: false,
  isError: false,
  ...overrides,
});

export const mockClue = (overrides: Partial<PuzzleClue> = {}): PuzzleClue => ({
  id: 'across-1',
  direction: 'across',
  number: 1,
  text: 'Test clue',
  answer: 'CAT',
  startRow: 0,
  startCol: 0,
  length: 3,
  ...overrides,
});

export const mockProgress = (overrides: Partial<DeviceProgress> = {}): DeviceProgress => ({
  filledCells: {},
  hintsUsed: 0,
  isComplete: false,
  completedAt: null,
  timeSeconds: null,
  ...overrides,
});

export const mockPuzzle = (overrides: Partial<Puzzle> = {}): Puzzle => ({
  id: 'puzzle_2026_03_04',
  date: '2026-03-04',
  theme: 'Classic Hollywood',
  themeDescription: 'The golden age of cinema',
  themeArtUrl: 'https://cdn.example.com/classic-hollywood.jpg',
  gridSize: 11,
  cells: [],
  acrossClues: [mockClue()],
  downClues: [mockClue({ id: 'down-1', direction: 'down' })],
  difficulty: 'gentle',
  publishedAt: '2026-03-04T06:00:00Z',
  ...overrides,
});
