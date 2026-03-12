/**
 * Puzzle Store — active puzzle state, cursor position, and interaction actions.
 * All cell mutations delegate to crossword-engine (pure, immutable functions).
 * Progress is persisted to AsyncStorage key 'progress:{date}' on every letter change.
 *
 * PRD §14.1
 */
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Puzzle, PuzzleClue, ClueDirection } from '@/types/puzzle';
import * as engine from '@/lib/crossword-engine';
import { apiClient } from '@/api/client';
import { CheckResultSchema, RevealResultSchema, ValidationResultSchema } from '@/api/schemas';

// ─── Private helpers ──────────────────────────────────────────────────────────

function deriveActiveWordId(
  puzzle: Puzzle,
  row: number,
  col: number,
  direction: ClueDirection
): string {
  if (row < 0 || col < 0) return '';
  const cell = puzzle.cells[row]?.[col];
  if (!cell || cell.isBlack) return '';
  return (direction === 'across' ? cell.acrossWordId : cell.downWordId) ?? '';
}

function extractFilledCells(puzzle: Puzzle): Record<string, string> {
  const filled: Record<string, string> = {};
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (!cell.isBlack && cell.userLetter !== '') {
        filled[cell.id] = cell.userLetter;
      }
    }
  }
  return filled;
}

function findClueById(puzzle: Puzzle, wordId: string): PuzzleClue | undefined {
  return (
    puzzle.acrossClues.find((c) => c.id === wordId) ??
    puzzle.downClues.find((c) => c.id === wordId)
  );
}

/**
 * Returns true if every non-black cell has a userLetter entered.
 */
function isAllFilled(puzzle: Puzzle): boolean {
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isBlack) continue;
      if (cell.userLetter === '' && !cell.revealed) return false;
    }
  }
  return true;
}

/**
 * Validates the puzzle server-side and marks isComplete if all correct.
 */
async function validateServerSide(
  puzzle: Puzzle,
  set: (state: { isComplete: boolean }) => void,
): Promise<void> {
  const filledCells: Record<string, string> = {};
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (!cell.isBlack && cell.userLetter !== '') {
        filledCells[`${cell.row}-${cell.col}`] = cell.userLetter;
      }
    }
  }

  try {
    const result = await apiClient.post<{ isComplete: boolean; incorrectCells: string[] }>(
      `/puzzles/${puzzle.date}/validate`,
      { filledCells },
      ValidationResultSchema,
    );
    if (result.isComplete) {
      set({ isComplete: true });
    }
  } catch {
    // Network error — skip validation, user can retry
  }
}

/**
 * Returns true if this puzzle has answers available client-side (old puzzles).
 * Active puzzles have letter='' on all cells.
 */
function hasClientAnswers(puzzle: Puzzle): boolean {
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (!cell.isBlack && cell.letter !== '') return true;
    }
  }
  return false;
}

function getFirstEmptyCellInWord(
  puzzle: Puzzle,
  clue: PuzzleClue
): { row: number; col: number } | null {
  for (let i = 0; i < clue.length; i++) {
    const r = clue.direction === 'across' ? clue.startRow : clue.startRow + i;
    const c = clue.direction === 'across' ? clue.startCol + i : clue.startCol;
    const cell = puzzle.cells[r]?.[c];
    if (cell && cell.userLetter === '' && !cell.revealed) {
      return { row: r, col: c };
    }
  }
  return null;
}

// ─── Store ────────────────────────────────────────────────────────────────────

interface PuzzleState {
  activePuzzle: Puzzle | null;
  selectedRow: number;
  selectedCol: number;
  activeDirection: ClueDirection;
  activeWordId: string;
  isComplete: boolean;
  lastCompletedWordId: string;

  setPuzzle: (puzzle: Puzzle) => void;
  loadProgress: (filledCells: Record<string, string>) => void;
  selectCell: (row: number, col: number) => void;
  applyLetter: (letter: string) => void;
  backspace: () => void;
  revealCell: () => Promise<void>;
  checkWord: () => Promise<void>;
  checkPuzzle: () => Promise<void>;
}

export const usePuzzleStore = create<PuzzleState>((set, get) => ({
  activePuzzle: null,
  selectedRow: -1,
  selectedCol: -1,
  activeDirection: 'across',
  activeWordId: '',
  isComplete: false,
  lastCompletedWordId: '',

  setPuzzle: (puzzle) => {
    const parsed = engine.parsePuzzleData(puzzle);
    set({
      activePuzzle: parsed,
      selectedRow: -1,
      selectedCol: -1,
      activeDirection: 'across',
      activeWordId: '',
      isComplete: false,
      lastCompletedWordId: '',
    });
  },

  loadProgress: (filledCells) => {
    const { activePuzzle } = get();
    if (!activePuzzle) return;

    let puzzle = activePuzzle;
    for (const [cellId, letter] of Object.entries(filledCells)) {
      const cell = puzzle.cells.flat().find((c) => c.id === cellId);
      if (cell && !cell.isBlack) {
        puzzle = engine.applyLetter(puzzle, cell.row, cell.col, letter);
      }
    }
    set({ activePuzzle: puzzle });
  },

  selectCell: (row, col) => {
    const { activePuzzle, selectedRow, selectedCol, activeDirection } = get();
    if (!activePuzzle) return;

    const cell = activePuzzle.cells[row]?.[col];
    if (!cell || cell.isBlack) return;

    if (selectedRow === row && selectedCol === col) {
      const newDirection: ClueDirection = activeDirection === 'across' ? 'down' : 'across';
      const newWordId = deriveActiveWordId(activePuzzle, row, col, newDirection);
      set({ activeDirection: newDirection, activeWordId: newWordId });
    } else {
      const newWordId = deriveActiveWordId(activePuzzle, row, col, activeDirection);
      set({ selectedRow: row, selectedCol: col, activeWordId: newWordId });
    }
  },

  applyLetter: (letter) => {
    const { activePuzzle, selectedRow, selectedCol, activeDirection, activeWordId } = get();
    if (!activePuzzle || selectedRow < 0 || selectedCol < 0) return;

    // 1. Apply letter via engine
    let updatedPuzzle = engine.applyLetter(activePuzzle, selectedRow, selectedCol, letter);

    // 2. Advance cursor
    let newRow = selectedRow;
    let newCol = selectedCol;
    let newDirection = activeDirection;

    const nextEmpty = engine.getNextEmptyCell(updatedPuzzle, selectedRow, selectedCol, activeDirection);
    if (nextEmpty !== null) {
      // Move to next empty cell in same word
      newRow = nextEmpty.row;
      newCol = nextEmpty.col;
    } else if (activeWordId !== '') {
      // Word is full — jump to next incomplete word
      const nextWordId = engine.getNextIncompleteWord(updatedPuzzle, activeWordId, activeDirection);
      if (nextWordId !== null) {
        const clue = findClueById(updatedPuzzle, nextWordId);
        if (clue) {
          newDirection = clue.direction;
          const firstEmpty = getFirstEmptyCellInWord(updatedPuzzle, clue);
          if (firstEmpty) {
            newRow = firstEmpty.row;
            newCol = firstEmpty.col;
          } else {
            newRow = clue.startRow;
            newCol = clue.startCol;
          }
        }
      }
      // If nextWordId is null, puzzle is full — cursor stays
    }

    const newWordId = deriveActiveWordId(updatedPuzzle, newRow, newCol, newDirection);
    const complete = engine.isPuzzleComplete(updatedPuzzle);

    // Fire word-complete animation only when correctness is verifiable client-side
    // and the word transitions from incomplete -> complete.
    const hasAnswers = hasClientAnswers(updatedPuzzle);
    const wasWordComplete =
      activeWordId !== '' && hasAnswers && engine.isWordComplete(activePuzzle, activeWordId);
    const isWordCompleteNow =
      activeWordId !== '' && hasAnswers && engine.isWordComplete(updatedPuzzle, activeWordId);
    const wordJustCompleted = activeWordId !== '' && !wasWordComplete && isWordCompleteNow;
    const completedWordId = wordJustCompleted ? activeWordId : '';

    // 3. Persist to AsyncStorage
    void AsyncStorage.setItem(
      `progress:${updatedPuzzle.date}`,
      JSON.stringify(extractFilledCells(updatedPuzzle))
    );

    set({
      activePuzzle: updatedPuzzle,
      selectedRow: newRow,
      selectedCol: newCol,
      activeDirection: newDirection,
      activeWordId: newWordId,
      isComplete: complete,
      lastCompletedWordId: completedWordId,
    });

    // For active puzzles, check if all cells are filled and validate server-side
    if (!complete && !hasClientAnswers(updatedPuzzle) && isAllFilled(updatedPuzzle)) {
      void validateServerSide(updatedPuzzle, set);
    }
  },

  backspace: () => {
    const { activePuzzle, selectedRow, selectedCol, activeDirection } = get();
    if (!activePuzzle || selectedRow < 0 || selectedCol < 0) return;

    const currentCell = activePuzzle.cells[selectedRow]?.[selectedCol];
    if (!currentCell || currentCell.isBlack) return;

    let updatedPuzzle = activePuzzle;
    let newRow = selectedRow;
    let newCol = selectedCol;

    if (currentCell.userLetter !== '') {
      // Clear current cell, stay here
      updatedPuzzle = engine.clearCell(activePuzzle, selectedRow, selectedCol);
    } else {
      // Move back then clear that cell
      const prev = engine.getPrevCell(activePuzzle, selectedRow, selectedCol, activeDirection);
      if (prev !== null) {
        newRow = prev.row;
        newCol = prev.col;
        updatedPuzzle = engine.clearCell(activePuzzle, newRow, newCol);
      }
    }

    const newWordId = deriveActiveWordId(updatedPuzzle, newRow, newCol, activeDirection);

    void AsyncStorage.setItem(
      `progress:${updatedPuzzle.date}`,
      JSON.stringify(extractFilledCells(updatedPuzzle))
    );

    set({
      activePuzzle: updatedPuzzle,
      selectedRow: newRow,
      selectedCol: newCol,
      activeWordId: newWordId,
      isComplete: false,
    });
  },

  revealCell: async () => {
    const { activePuzzle, selectedRow, selectedCol, activeDirection } = get();
    if (!activePuzzle || selectedRow < 0 || selectedCol < 0) return;

    const cell = activePuzzle.cells[selectedRow]?.[selectedCol];
    if (!cell || cell.isBlack) return;

    if (hasClientAnswers(activePuzzle)) {
      // Old puzzle — answers available client-side
      const updatedPuzzle = engine.revealCell(activePuzzle, selectedRow, selectedCol);
      const complete = engine.isPuzzleComplete(updatedPuzzle);
      const newWordId = deriveActiveWordId(updatedPuzzle, selectedRow, selectedCol, activeDirection);
      set({ activePuzzle: updatedPuzzle, activeWordId: newWordId, isComplete: complete });
    } else {
      // Active puzzle — fetch answer from server
      const result = await apiClient.post<{ letter: string }>(
        `/puzzles/${activePuzzle.date}/reveal-cell`,
        { row: selectedRow, col: selectedCol },
        RevealResultSchema,
      );
      let updatedPuzzle = engine.applyLetter(activePuzzle, selectedRow, selectedCol, result.letter);
      // Mark as revealed
      const updatedRow = [...updatedPuzzle.cells[selectedRow]];
      updatedRow[selectedCol] = { ...updatedRow[selectedCol], revealed: true, isError: false };
      const newCells = [...updatedPuzzle.cells];
      newCells[selectedRow] = updatedRow;
      updatedPuzzle = { ...updatedPuzzle, cells: newCells };

      const newWordId = deriveActiveWordId(updatedPuzzle, selectedRow, selectedCol, activeDirection);

      void AsyncStorage.setItem(
        `progress:${updatedPuzzle.date}`,
        JSON.stringify(extractFilledCells(updatedPuzzle)),
      );

      set({ activePuzzle: updatedPuzzle, activeWordId: newWordId });
    }
  },

  checkWord: async () => {
    const { activePuzzle, activeWordId } = get();
    if (!activePuzzle || activeWordId === '') return;

    if (hasClientAnswers(activePuzzle)) {
      // Old puzzle — check client-side
      const updatedPuzzle = engine.checkWord(activePuzzle, activeWordId);
      set({ activePuzzle: updatedPuzzle });
    } else {
      // Active puzzle — ask server which cells are wrong
      const filledCells = extractFilledCells(activePuzzle);
      const result = await apiClient.post<{ incorrectCells: string[] }>(
        `/puzzles/${activePuzzle.date}/check-word`,
        { wordId: activeWordId, filledCells },
        CheckResultSchema,
      );

      let updatedPuzzle = activePuzzle;
      for (const cellId of result.incorrectCells) {
        const cell = updatedPuzzle.cells.flat().find((c) => c.id === cellId);
        if (cell) {
          const row = [...updatedPuzzle.cells[cell.row]];
          row[cell.col] = { ...row[cell.col], isError: true };
          const newCells = [...updatedPuzzle.cells];
          newCells[cell.row] = row;
          updatedPuzzle = { ...updatedPuzzle, cells: newCells };
        }
      }
      set({ activePuzzle: updatedPuzzle });
    }
  },

  checkPuzzle: async () => {
    const { activePuzzle } = get();
    if (!activePuzzle) return;

    if (hasClientAnswers(activePuzzle)) {
      // Old puzzle — check client-side
      const updatedPuzzle = engine.checkPuzzle(activePuzzle);
      set({ activePuzzle: updatedPuzzle });
    } else {
      // Active puzzle — ask server which cells are wrong
      const filledCells = extractFilledCells(activePuzzle);
      const result = await apiClient.post<{ incorrectCells: string[] }>(
        `/puzzles/${activePuzzle.date}/check-puzzle`,
        { filledCells },
        CheckResultSchema,
      );

      let updatedPuzzle = activePuzzle;
      for (const cellId of result.incorrectCells) {
        const cell = updatedPuzzle.cells.flat().find((c) => c.id === cellId);
        if (cell) {
          const row = [...updatedPuzzle.cells[cell.row]];
          row[cell.col] = { ...row[cell.col], isError: true };
          const newCells = [...updatedPuzzle.cells];
          newCells[cell.row] = row;
          updatedPuzzle = { ...updatedPuzzle, cells: newCells };
        }
      }
      set({ activePuzzle: updatedPuzzle });
    }
  },
}));
