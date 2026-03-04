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

  setPuzzle: (puzzle: Puzzle) => void;
  loadProgress: (filledCells: Record<string, string>) => void;
  selectCell: (row: number, col: number) => void;
  applyLetter: (letter: string) => void;
  backspace: () => void;
  revealCell: () => void;
  checkWord: () => void;
  checkPuzzle: () => void;
}

export const usePuzzleStore = create<PuzzleState>((set, get) => ({
  activePuzzle: null,
  selectedRow: -1,
  selectedCol: -1,
  activeDirection: 'across',
  activeWordId: '',
  isComplete: false,

  setPuzzle: (puzzle) => {
    const parsed = engine.parsePuzzleData(puzzle);
    set({
      activePuzzle: parsed,
      selectedRow: -1,
      selectedCol: -1,
      activeDirection: 'across',
      activeWordId: '',
      isComplete: false,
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
    });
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

  revealCell: () => {
    const { activePuzzle, selectedRow, selectedCol, activeDirection } = get();
    if (!activePuzzle || selectedRow < 0 || selectedCol < 0) return;

    const updatedPuzzle = engine.revealCell(activePuzzle, selectedRow, selectedCol);
    const complete = engine.isPuzzleComplete(updatedPuzzle);
    const newWordId = deriveActiveWordId(updatedPuzzle, selectedRow, selectedCol, activeDirection);

    set({ activePuzzle: updatedPuzzle, activeWordId: newWordId, isComplete: complete });
  },

  checkWord: () => {
    const { activePuzzle, activeWordId } = get();
    if (!activePuzzle || activeWordId === '') return;

    const updatedPuzzle = engine.checkWord(activePuzzle, activeWordId);
    set({ activePuzzle: updatedPuzzle });
  },

  checkPuzzle: () => {
    const { activePuzzle } = get();
    if (!activePuzzle) return;

    const updatedPuzzle = engine.checkPuzzle(activePuzzle);
    set({ activePuzzle: updatedPuzzle });
  },
}));
