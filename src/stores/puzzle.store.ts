/**
 * Puzzle Store — active puzzle state, selected cell, filled letters.
 *
 * PRD §14.1
 */
import { create } from 'zustand';
import type { Puzzle, ClueDirection } from '@/types/puzzle';

interface PuzzleState {
  activePuzzle: Puzzle | null;
  selectedCellId: string | null;
  activeDirection: ClueDirection;
  filledCells: Record<string, string>; // { 'r0c2': 'B', ... }
  isComplete: boolean;

  setActivePuzzle: (puzzle: Puzzle) => void;
  selectCell: (cellId: string) => void;
  toggleDirection: () => void;
  setLetter: (cellId: string, letter: string) => void;
  clearCell: (cellId: string) => void;
  setFilledCells: (cells: Record<string, string>) => void;
  setComplete: (value: boolean) => void;
  resetPuzzle: () => void;
}

export const usePuzzleStore = create<PuzzleState>((set, get) => ({
  activePuzzle: null,
  selectedCellId: null,
  activeDirection: 'across',
  filledCells: {},
  isComplete: false,

  setActivePuzzle: (puzzle) =>
    set({ activePuzzle: puzzle, filledCells: {}, isComplete: false, selectedCellId: null }),

  selectCell: (cellId) => {
    const { selectedCellId } = get();
    if (selectedCellId === cellId) {
      // Tap same cell → toggle direction
      set((s) => ({ activeDirection: s.activeDirection === 'across' ? 'down' : 'across' }));
    } else {
      set({ selectedCellId: cellId });
    }
  },

  toggleDirection: () =>
    set((s) => ({ activeDirection: s.activeDirection === 'across' ? 'down' : 'across' })),

  setLetter: (cellId, letter) =>
    set((s) => ({ filledCells: { ...s.filledCells, [cellId]: letter.toUpperCase() } })),

  clearCell: (cellId) =>
    set((s) => {
      const next = { ...s.filledCells };
      delete next[cellId];
      return { filledCells: next };
    }),

  setFilledCells: (cells) => set({ filledCells: cells }),

  setComplete: (value) => set({ isComplete: value }),

  resetPuzzle: () =>
    set({ selectedCellId: null, activeDirection: 'across', filledCells: {}, isComplete: false }),
}));
