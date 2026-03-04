/**
 * Crossword Chronicles — Core Puzzle Types
 * Matches the data model defined in the PRD §5.1
 */

export interface PuzzleCell {
  id: string; // 'r0c0', 'r0c1'
  row: number;
  col: number;
  isBlack: boolean;
  letter: string; // correct answer (populated server-side for past puzzles)
  userLetter: string; // player's current entry
  number?: number;
  acrossWordId?: string;
  downWordId?: string;
  revealed: boolean;
  isError: boolean;
}

export interface PuzzleClue {
  id: string; // 'across-1', 'down-4'
  direction: 'across' | 'down';
  number: number;
  text: string;
  answer: string;
  startRow: number;
  startCol: number;
  length: number;
}

export type PuzzleDifficulty = 'gentle' | 'moderate';
export type ClueDirection = 'across' | 'down';

export interface Puzzle {
  id: string;
  date: string; // 'YYYY-MM-DD'
  theme: string;
  themeDescription: string;
  themeArtUrl: string;
  gridSize: number; // 11 weekday, 15 Sunday
  cells: PuzzleCell[][];
  acrossClues: PuzzleClue[];
  downClues: PuzzleClue[];
  difficulty: PuzzleDifficulty;
  publishedAt: string;
}

export interface DeviceProgress {
  filledCells: Record<string, string>; // { 'r0c2': 'B', ... }
  hintsUsed: number;
  isComplete: boolean;
  completedAt: string | null;
  timeSeconds: number | null;
}

export interface PuzzleWithProgress {
  puzzle: Puzzle;
  deviceProgress: DeviceProgress;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  completedDates: string[]; // 'YYYY-MM-DD'[]
}

export interface ValidationResult {
  isComplete: boolean;
  incorrectCells: string[]; // cell ids that are wrong
}
