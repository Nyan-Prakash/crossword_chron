/**
 * Crossword Engine — pure functions, no side effects, immutable updates.
 *
 * All state changes return a NEW Puzzle object. The input is never mutated.
 * Use the spread operator (or structuredClone for deep copies) throughout.
 *
 * PRD §5.2
 */

import type { Puzzle, PuzzleCell, PuzzleClue } from '@/types/puzzle';

// ─── Cell ID helpers ──────────────────────────────────────────────────────────

/**
 * Returns the canonical cell ID for a given row/col.
 * Format: 'rRcC'  e.g. getCellId(0, 2) === 'r0c2'
 */
export function getCellId(row: number, col: number): string {
  return `r${row}c${col}`;
}

// ─── parsePuzzleData ──────────────────────────────────────────────────────────

/**
 * Takes a raw puzzle (cells may lack wordIds and clue numbers) and returns a
 * fully-resolved Puzzle where every white cell has:
 *  - `number`       set if the cell starts an across or down word
 *  - `acrossWordId` set to the clue id of its across word (if any)
 *  - `downWordId`   set to the clue id of its down word (if any)
 *
 * This is the single entry-point for puzzle data coming from the API.
 * It is a pure function — the input puzzle is not mutated.
 */
export function parsePuzzleData(rawData: Puzzle): Puzzle {
  const size = rawData.gridSize;

  // Deep-clone cells so we never mutate the original
  const cells: PuzzleCell[][] = rawData.cells.map((row) =>
    row.map((cell) => ({ ...cell, number: undefined, acrossWordId: undefined, downWordId: undefined })),
  );

  // ── Step 1: assign acrossWordId to every cell in each across clue ──────────
  for (const clue of rawData.acrossClues) {
    for (let i = 0; i < clue.length; i++) {
      const cell = cells[clue.startRow]?.[clue.startCol + i];
      if (cell && !cell.isBlack) {
        cell.acrossWordId = clue.id;
      }
    }
  }

  // ── Step 2: assign downWordId to every cell in each down clue ─────────────
  for (const clue of rawData.downClues) {
    for (let i = 0; i < clue.length; i++) {
      const cell = cells[clue.startRow + i]?.[clue.startCol];
      if (cell && !cell.isBlack) {
        cell.downWordId = clue.id;
      }
    }
  }

  // ── Step 3: assign clue numbers ───────────────────────────────────────────
  // Standard crossword numbering: scan top-left → bottom-right (row-major).
  // A cell gets a number if it is the start of an across word OR a down word.
  // "Starts across" = (col==0 OR left neighbour is black) AND right neighbour exists & is white.
  // "Starts down"   = (row==0 OR above neighbour is black) AND below neighbour exists & is white.

  // Build lookup: startCell → clue number for across/down
  const acrossStartMap = new Map<string, number>(); // cellId → clue number
  const downStartMap = new Map<string, number>();

  for (const clue of rawData.acrossClues) {
    acrossStartMap.set(getCellId(clue.startRow, clue.startCol), clue.number);
  }
  for (const clue of rawData.downClues) {
    downStartMap.set(getCellId(clue.startRow, clue.startCol), clue.number);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = cells[r]?.[c];
      if (!cell || cell.isBlack) continue;

      const id = getCellId(r, c);
      const acrossNumber = acrossStartMap.get(id);
      const downNumber = downStartMap.get(id);

      // A cell's number is whichever clue number starts here (across takes precedence
      // for display, but both are the same number per standard crossword rules).
      if (acrossNumber !== undefined) {
        cell.number = acrossNumber;
      } else if (downNumber !== undefined) {
        cell.number = downNumber;
      }
    }
  }

  return {
    ...rawData,
    cells,
  };
}

// ─── Word cell retrieval ──────────────────────────────────────────────────────

/**
 * Returns all PuzzleCell objects in the given word, in order (left→right for
 * across, top→bottom for down).
 * Returns an empty array if the wordId is not found.
 */
export function getWordCells(puzzle: Puzzle, wordId: string): PuzzleCell[] {
  const clue = findClue(puzzle, wordId);
  if (!clue) return [];

  const result: PuzzleCell[] = [];
  for (let i = 0; i < clue.length; i++) {
    const r = clue.direction === 'across' ? clue.startRow : clue.startRow + i;
    const c = clue.direction === 'across' ? clue.startCol + i : clue.startCol;
    const cell = puzzle.cells[r]?.[c];
    if (cell) result.push(cell);
  }
  return result;
}

// ─── Cursor movement ──────────────────────────────────────────────────────────

/**
 * Returns the next empty cell in the active word after (row, col),
 * or null if the word is already full.
 *
 * "Empty" means userLetter === '' AND revealed === false.
 * Searches forward from (row, col) EXCLUSIVE — i.e. it does not consider the
 * current cell itself.
 */
export function getNextEmptyCell(
  puzzle: Puzzle,
  row: number,
  col: number,
  direction: 'across' | 'down',
): { row: number; col: number } | null {
  const cell = puzzle.cells[row]?.[col];
  if (!cell) return null;

  const wordId = direction === 'across' ? cell.acrossWordId : cell.downWordId;
  if (!wordId) return null;

  const wordCells = getWordCells(puzzle, wordId);

  // Find the index of the current cell inside the word
  const currentIdx = wordCells.findIndex((c) => c.row === row && c.col === col);
  if (currentIdx === -1) return null;

  // Search forward from the next cell
  for (let i = currentIdx + 1; i < wordCells.length; i++) {
    const wc = wordCells[i];
    if (isCellEmpty(wc)) {
      return { row: wc.row, col: wc.col };
    }
  }

  return null;
}

/**
 * Returns the next WORD (by wordId) that still has empty cells, starting after
 * `currentWordId`. Searches the combined ordered list of all clues.
 * Returns null if every word is complete.
 */
export function getNextIncompleteWord(
  puzzle: Puzzle,
  currentWordId: string,
  direction: 'across' | 'down',
): string | null {
  // Build the canonical ordering of all clues (across first, then down, each sorted by number).
  const allClues: PuzzleClue[] = [
    ...puzzle.acrossClues.slice().sort((a, b) => a.number - b.number),
    ...puzzle.downClues.slice().sort((a, b) => a.number - b.number),
  ];

  const currentIdx = allClues.findIndex((c) => c.id === currentWordId);
  if (currentIdx === -1) return null;

  // Search from the word AFTER the current one, wrapping around
  const total = allClues.length;
  for (let offset = 1; offset < total; offset++) {
    const candidate = allClues[(currentIdx + offset) % total];
    if (!isWordComplete(puzzle, candidate.id)) {
      return candidate.id;
    }
  }

  return null;
}

/**
 * For backspace: returns the previous cell in the active word before (row, col).
 * Returns null if already at the start of the word.
 */
export function getPrevCell(
  puzzle: Puzzle,
  row: number,
  col: number,
  direction: 'across' | 'down',
): { row: number; col: number } | null {
  const cell = puzzle.cells[row]?.[col];
  if (!cell) return null;

  const wordId = direction === 'across' ? cell.acrossWordId : cell.downWordId;
  if (!wordId) return null;

  const wordCells = getWordCells(puzzle, wordId);
  const currentIdx = wordCells.findIndex((c) => c.row === row && c.col === col);
  if (currentIdx <= 0) return null; // already at start

  const prev = wordCells[currentIdx - 1];
  return { row: prev.row, col: prev.col };
}

// ─── Completion checks ────────────────────────────────────────────────────────

/**
 * Returns true if every cell in the word has a user letter entered.
 * For puzzles with answers (old puzzles), also checks correctness.
 * For active puzzles (letter=''), considers a word "complete" when all cells are filled.
 */
export function isWordComplete(puzzle: Puzzle, wordId: string): boolean {
  const cells = getWordCells(puzzle, wordId);
  if (cells.length === 0) return false;

  const hasAnswers = cells.some((c) => c.letter !== '');
  if (hasAnswers) {
    return cells.every((c) => c.userLetter === c.letter);
  }
  // Active puzzle: word is "complete" when all cells have a letter entered
  return cells.every((c) => c.userLetter !== '' || c.revealed);
}

/**
 * Returns true only when ALL non-black cells have the correct user letter.
 * For active puzzles (letter=''), returns false — completion must be validated server-side.
 */
export function isPuzzleComplete(puzzle: Puzzle): boolean {
  let hasAnswers = false;
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isBlack) continue;
      if (cell.letter !== '') {
        hasAnswers = true;
        break;
      }
    }
    if (hasAnswers) break;
  }

  if (!hasAnswers) {
    // Active puzzle — cannot verify client-side, always return false
    return false;
  }

  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isBlack) continue;
      if (cell.userLetter !== cell.letter) return false;
    }
  }
  return true;
}

// ─── Immutable cell updates ───────────────────────────────────────────────────

/**
 * Returns a new Puzzle with `letter` applied to cell (row, col).
 * Original puzzle is not mutated.
 */
export function applyLetter(puzzle: Puzzle, row: number, col: number, letter: string): Puzzle {
  return updateCell(puzzle, row, col, { userLetter: letter.toUpperCase(), isError: false });
}

/**
 * Returns a new Puzzle with cell (row, col) cleared (userLetter = '').
 */
export function clearCell(puzzle: Puzzle, row: number, col: number): Puzzle {
  return updateCell(puzzle, row, col, { userLetter: '', isError: false });
}

/**
 * Returns a new Puzzle with cell (row, col) revealed:
 * sets `revealed = true` and `userLetter = letter` (the correct answer).
 */
export function revealCell(puzzle: Puzzle, row: number, col: number): Puzzle {
  const cell = puzzle.cells[row]?.[col];
  if (!cell || cell.isBlack) return puzzle;
  return updateCell(puzzle, row, col, {
    userLetter: cell.letter,
    revealed: true,
    isError: false,
  });
}

/**
 * Returns a new Puzzle where every cell in `wordId` that has a wrong (non-empty)
 * userLetter has `isError` set to true. Correct and empty cells are untouched.
 */
export function checkWord(puzzle: Puzzle, wordId: string): Puzzle {
  const wordCells = getWordCells(puzzle, wordId);
  let updated = puzzle;

  for (const cell of wordCells) {
    if (cell.userLetter !== '' && cell.userLetter !== cell.letter) {
      updated = updateCell(updated, cell.row, cell.col, { isError: true });
    }
  }

  return updated;
}

/**
 * Returns a new Puzzle where every non-black cell with a wrong (non-empty)
 * userLetter has `isError` set to true.
 */
export function checkPuzzle(puzzle: Puzzle): Puzzle {
  let updated = puzzle;

  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isBlack) continue;
      if (cell.userLetter !== '' && cell.userLetter !== cell.letter) {
        updated = updateCell(updated, cell.row, cell.col, { isError: true });
      }
    }
  }

  return updated;
}

/**
 * Returns a new Puzzle with `isError` reset to false on all cells.
 */
export function clearErrors(puzzle: Puzzle): Puzzle {
  let updated = puzzle;

  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isError) {
        updated = updateCell(updated, cell.row, cell.col, { isError: false });
      }
    }
  }

  return updated;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Immutably update a single cell's properties. Returns a new Puzzle.
 * Uses spread at every level (puzzle → row → cell).
 */
function updateCell(
  puzzle: Puzzle,
  row: number,
  col: number,
  patch: Partial<PuzzleCell>,
): Puzzle {
  const oldRow = puzzle.cells[row];
  if (!oldRow) return puzzle;

  const oldCell = oldRow[col];
  if (!oldCell || oldCell.isBlack) return puzzle;

  const newCell: PuzzleCell = { ...oldCell, ...patch };
  const newRow: PuzzleCell[] = [
    ...oldRow.slice(0, col),
    newCell,
    ...oldRow.slice(col + 1),
  ];
  const newCells: PuzzleCell[][] = [
    ...puzzle.cells.slice(0, row),
    newRow,
    ...puzzle.cells.slice(row + 1),
  ];

  return { ...puzzle, cells: newCells };
}

/**
 * Find a clue (across or down) by its id.
 */
function findClue(puzzle: Puzzle, wordId: string): PuzzleClue | undefined {
  return (
    puzzle.acrossClues.find((c) => c.id === wordId) ??
    puzzle.downClues.find((c) => c.id === wordId)
  );
}

/**
 * A cell is "empty" if the user has not entered a letter and it has not been
 * revealed.
 */
function isCellEmpty(cell: PuzzleCell): boolean {
  return cell.userLetter === '' && !cell.revealed;
}
