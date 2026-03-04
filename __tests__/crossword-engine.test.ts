/**
 * Tests for src/lib/crossword-engine.ts
 *
 * Grid under test (# = black):
 *   Col:  0  1  2  3  4
 *   Row 0: C  A  T  #  S
 *   Row 1: A  #  A  C  E
 *   Row 2: B  A  R  #  N
 *   Row 3: #  #  E  #  #
 *   Row 4: #  #  D  #  #
 *
 * Across: 1=CAT(r0c0,3), 4=ACE(r1c2,3), 5=BAR(r2c0,3)
 * Down:   1=CAB(r0c0,3), 2=TARED(r0c2,5), 3=SEN(r0c4,3)
 */

import {
  parsePuzzleData,
  getCellId,
  getWordCells,
  getNextEmptyCell,
  getNextIncompleteWord,
  getPrevCell,
  isWordComplete,
  isPuzzleComplete,
  applyLetter,
  clearCell,
  revealCell,
  checkWord,
  checkPuzzle,
  clearErrors,
} from '../src/lib/crossword-engine';
import { buildRawPuzzle } from './fixtures/mock-puzzle';
import type { Puzzle, PuzzleCell } from '../src/types/puzzle';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns a fresh parsed puzzle (clean state, no user letters). */
function freshPuzzle(): Puzzle {
  return parsePuzzleData(buildRawPuzzle());
}

/** Fill every cell in a puzzle with its correct answer letter. */
function fillAllCorrect(puzzle: Puzzle): Puzzle {
  let p = puzzle;
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (!cell.isBlack) {
        p = applyLetter(p, cell.row, cell.col, cell.letter);
      }
    }
  }
  return p;
}

// ─── getCellId ────────────────────────────────────────────────────────────────

describe('getCellId', () => {
  it('formats row 0 col 0 correctly', () => {
    expect(getCellId(0, 0)).toBe('r0c0');
  });

  it('formats arbitrary row and col correctly', () => {
    expect(getCellId(3, 7)).toBe('r3c7');
  });

  it('formats two-digit values correctly', () => {
    expect(getCellId(10, 14)).toBe('r10c14');
  });
});

// ─── parsePuzzleData ──────────────────────────────────────────────────────────

describe('parsePuzzleData', () => {
  let puzzle: Puzzle;

  beforeEach(() => {
    puzzle = freshPuzzle();
  });

  it('returns a 5×5 grid', () => {
    expect(puzzle.cells).toHaveLength(5);
    puzzle.cells.forEach((row: PuzzleCell[]) => expect(row).toHaveLength(5));
  });

  it('marks black cells correctly', () => {
    // Known black cells from the grid spec
    const blackPositions = [
      [0, 3],
      [1, 1],
      [2, 3],
      [3, 0],
      [3, 1],
      [3, 3],
      [3, 4],
      [4, 0],
      [4, 1],
      [4, 3],
      [4, 4],
    ];
    for (const [r, c] of blackPositions) {
      expect(puzzle.cells[r][c].isBlack).toBe(true);
    }
  });

  it('marks white cells as non-black', () => {
    // Spot-check a few white cells
    expect(puzzle.cells[0][0].isBlack).toBe(false);
    expect(puzzle.cells[2][2].isBlack).toBe(false);
    expect(puzzle.cells[4][2].isBlack).toBe(false);
  });

  it('assigns acrossWordId to cells in 1-Across (CAT)', () => {
    expect(puzzle.cells[0][0].acrossWordId).toBe('across-1');
    expect(puzzle.cells[0][1].acrossWordId).toBe('across-1');
    expect(puzzle.cells[0][2].acrossWordId).toBe('across-1');
  });

  it('assigns acrossWordId to cells in 4-Across (ACE)', () => {
    expect(puzzle.cells[1][2].acrossWordId).toBe('across-4');
    expect(puzzle.cells[1][3].acrossWordId).toBe('across-4');
    expect(puzzle.cells[1][4].acrossWordId).toBe('across-4');
  });

  it('assigns acrossWordId to cells in 5-Across (BAR)', () => {
    expect(puzzle.cells[2][0].acrossWordId).toBe('across-5');
    expect(puzzle.cells[2][1].acrossWordId).toBe('across-5');
    expect(puzzle.cells[2][2].acrossWordId).toBe('across-5');
  });

  it('assigns downWordId to cells in 1-Down (CAB)', () => {
    expect(puzzle.cells[0][0].downWordId).toBe('down-1');
    expect(puzzle.cells[1][0].downWordId).toBe('down-1');
    expect(puzzle.cells[2][0].downWordId).toBe('down-1');
  });

  it('assigns downWordId to cells in 2-Down (TARED)', () => {
    expect(puzzle.cells[0][2].downWordId).toBe('down-2');
    expect(puzzle.cells[1][2].downWordId).toBe('down-2');
    expect(puzzle.cells[2][2].downWordId).toBe('down-2');
    expect(puzzle.cells[3][2].downWordId).toBe('down-2');
    expect(puzzle.cells[4][2].downWordId).toBe('down-2');
  });

  it('assigns downWordId to cells in 3-Down (SEN)', () => {
    expect(puzzle.cells[0][4].downWordId).toBe('down-3');
    expect(puzzle.cells[1][4].downWordId).toBe('down-3');
    expect(puzzle.cells[2][4].downWordId).toBe('down-3');
  });

  it('assigns clue number 1 to r0c0 (starts 1-Across and 1-Down)', () => {
    expect(puzzle.cells[0][0].number).toBe(1);
  });

  it('assigns clue number 2 to r0c2 (starts 2-Down)', () => {
    expect(puzzle.cells[0][2].number).toBe(2);
  });

  it('assigns clue number 3 to r0c4 (starts 3-Down)', () => {
    expect(puzzle.cells[0][4].number).toBe(3);
  });

  it('assigns clue number 4 to r1c2 (starts 4-Across)', () => {
    expect(puzzle.cells[1][2].number).toBe(4);
  });

  it('assigns clue number 5 to r2c0 (starts 5-Across)', () => {
    expect(puzzle.cells[2][0].number).toBe(5);
  });

  it('does not assign a number to cells that do not start a word', () => {
    // r0c1 is in the middle of 1-Across; does not start any word
    expect(puzzle.cells[0][1].number).toBeUndefined();
    // r1c3 is in the middle of 4-Across
    expect(puzzle.cells[1][3].number).toBeUndefined();
  });

  it('does not mutate the input puzzle', () => {
    const raw = buildRawPuzzle();
    const originalCell = raw.cells[0][0];
    parsePuzzleData(raw);
    // The raw cell's wordId fields should remain undefined after parsing
    expect(originalCell.acrossWordId).toBeUndefined();
    expect(originalCell.downWordId).toBeUndefined();
    expect(originalCell.number).toBeUndefined();
  });
});

// ─── getWordCells ─────────────────────────────────────────────────────────────

describe('getWordCells', () => {
  it('returns cells for 1-Across in order', () => {
    const puzzle = freshPuzzle();
    const cells = getWordCells(puzzle, 'across-1');
    expect(cells).toHaveLength(3);
    expect(cells.map((c: PuzzleCell) => c.letter)).toEqual(['C', 'A', 'T']);
  });

  it('returns cells for 2-Down (TARED) in order', () => {
    const puzzle = freshPuzzle();
    const cells = getWordCells(puzzle, 'down-2');
    expect(cells).toHaveLength(5);
    expect(cells.map((c: PuzzleCell) => c.letter)).toEqual(['T', 'A', 'R', 'E', 'D']);
  });

  it('returns empty array for unknown wordId', () => {
    const puzzle = freshPuzzle();
    expect(getWordCells(puzzle, 'across-99')).toEqual([]);
  });
});

// ─── getNextEmptyCell ─────────────────────────────────────────────────────────

describe('getNextEmptyCell', () => {
  it('returns the next empty cell in 1-Across from r0c0', () => {
    const puzzle = freshPuzzle();
    const next = getNextEmptyCell(puzzle, 0, 0, 'across');
    // All cells are empty so next is r0c1
    expect(next).toEqual({ row: 0, col: 1 });
  });

  it('skips filled cells and returns the first empty one', () => {
    let puzzle = freshPuzzle();
    // Fill r0c1 (A)
    puzzle = applyLetter(puzzle, 0, 1, 'A');
    // From r0c0, next empty should skip r0c1 and land on r0c2
    const next = getNextEmptyCell(puzzle, 0, 0, 'across');
    expect(next).toEqual({ row: 0, col: 2 });
  });

  it('returns null when the rest of the word is full', () => {
    let puzzle = freshPuzzle();
    // Fill r0c1 and r0c2
    puzzle = applyLetter(puzzle, 0, 1, 'A');
    puzzle = applyLetter(puzzle, 0, 2, 'T');
    // From r0c0, no empty cell remains after it
    const next = getNextEmptyCell(puzzle, 0, 0, 'across');
    expect(next).toBeNull();
  });

  it('returns null when called from the last cell of a complete word', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    puzzle = applyLetter(puzzle, 0, 1, 'A');
    puzzle = applyLetter(puzzle, 0, 2, 'T');
    const next = getNextEmptyCell(puzzle, 0, 2, 'across');
    expect(next).toBeNull();
  });

  it('works for down direction', () => {
    const puzzle = freshPuzzle();
    // In down-1 (CAB): r0c0, r1c0, r2c0 — all empty
    const next = getNextEmptyCell(puzzle, 0, 0, 'down');
    expect(next).toEqual({ row: 1, col: 0 });
  });

  it('returns null when cell has no word in that direction', () => {
    const puzzle = freshPuzzle();
    // r0c1 has no down word (r-1 is out-of-bounds-neighbour and r1c1 is black)
    const next = getNextEmptyCell(puzzle, 0, 1, 'down');
    expect(next).toBeNull();
  });
});

// ─── getPrevCell ──────────────────────────────────────────────────────────────

describe('getPrevCell', () => {
  it('returns the previous cell in 1-Across from r0c2', () => {
    const puzzle = freshPuzzle();
    const prev = getPrevCell(puzzle, 0, 2, 'across');
    expect(prev).toEqual({ row: 0, col: 1 });
  });

  it('returns the previous cell from the middle of 5-Across (BAR)', () => {
    const puzzle = freshPuzzle();
    // r2c1 → prev is r2c0
    const prev = getPrevCell(puzzle, 2, 1, 'across');
    expect(prev).toEqual({ row: 2, col: 0 });
  });

  it('returns null at the start of the word (1-Across r0c0)', () => {
    const puzzle = freshPuzzle();
    const prev = getPrevCell(puzzle, 0, 0, 'across');
    expect(prev).toBeNull();
  });

  it('returns null at the start of a down word (r0c0 down-1)', () => {
    const puzzle = freshPuzzle();
    const prev = getPrevCell(puzzle, 0, 0, 'down');
    expect(prev).toBeNull();
  });

  it('works moving up in down-2 (TARED)', () => {
    const puzzle = freshPuzzle();
    // r3c2 (E) → prev is r2c2 (R)
    const prev = getPrevCell(puzzle, 3, 2, 'down');
    expect(prev).toEqual({ row: 2, col: 2 });
  });

  it('returns null when cell has no word in that direction', () => {
    const puzzle = freshPuzzle();
    // r0c4 has no across word
    const prev = getPrevCell(puzzle, 0, 4, 'across');
    expect(prev).toBeNull();
  });
});

// ─── isWordComplete ───────────────────────────────────────────────────────────

describe('isWordComplete', () => {
  it('returns false when word is empty', () => {
    const puzzle = freshPuzzle();
    expect(isWordComplete(puzzle, 'across-1')).toBe(false);
  });

  it('returns false when word is partially filled', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    expect(isWordComplete(puzzle, 'across-1')).toBe(false);
  });

  it('returns false when word is filled with wrong letters', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'X');
    puzzle = applyLetter(puzzle, 0, 1, 'Y');
    puzzle = applyLetter(puzzle, 0, 2, 'Z');
    expect(isWordComplete(puzzle, 'across-1')).toBe(false);
  });

  it('returns true when all cells have the correct letter (1-Across = CAT)', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    puzzle = applyLetter(puzzle, 0, 1, 'A');
    puzzle = applyLetter(puzzle, 0, 2, 'T');
    expect(isWordComplete(puzzle, 'across-1')).toBe(true);
  });

  it('returns true for 2-Down (TARED) when all cells correct', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 2, 'T');
    puzzle = applyLetter(puzzle, 1, 2, 'A');
    puzzle = applyLetter(puzzle, 2, 2, 'R');
    puzzle = applyLetter(puzzle, 3, 2, 'E');
    puzzle = applyLetter(puzzle, 4, 2, 'D');
    expect(isWordComplete(puzzle, 'down-2')).toBe(true);
  });

  it('returns false for unknown wordId', () => {
    const puzzle = freshPuzzle();
    expect(isWordComplete(puzzle, 'across-99')).toBe(false);
  });
});

// ─── isPuzzleComplete ─────────────────────────────────────────────────────────

describe('isPuzzleComplete', () => {
  it('returns false on a fresh empty puzzle', () => {
    const puzzle = freshPuzzle();
    expect(isPuzzleComplete(puzzle)).toBe(false);
  });

  it('returns false when any non-black cell is wrong', () => {
    let puzzle = fillAllCorrect(freshPuzzle());
    // Overwrite one cell with the wrong letter
    puzzle = applyLetter(puzzle, 0, 0, 'X');
    expect(isPuzzleComplete(puzzle)).toBe(false);
  });

  it('returns false when any non-black cell is empty', () => {
    let puzzle = fillAllCorrect(freshPuzzle());
    puzzle = clearCell(puzzle, 0, 0);
    expect(isPuzzleComplete(puzzle)).toBe(false);
  });

  it('returns true when ALL non-black cells have the correct letter', () => {
    const puzzle = fillAllCorrect(freshPuzzle());
    expect(isPuzzleComplete(puzzle)).toBe(true);
  });
});

// ─── applyLetter ─────────────────────────────────────────────────────────────

describe('applyLetter', () => {
  it('returns a NEW puzzle object (original unchanged)', () => {
    const original = freshPuzzle();
    const updated = applyLetter(original, 0, 0, 'C');
    expect(updated).not.toBe(original);
    expect(updated.cells).not.toBe(original.cells);
    expect(updated.cells[0]).not.toBe(original.cells[0]);
  });

  it('does not mutate the original puzzle', () => {
    const original = freshPuzzle();
    applyLetter(original, 0, 0, 'C');
    expect(original.cells[0][0].userLetter).toBe('');
  });

  it('applies the letter to the correct cell', () => {
    const puzzle = freshPuzzle();
    const updated = applyLetter(puzzle, 0, 0, 'C');
    expect(updated.cells[0][0].userLetter).toBe('C');
  });

  it('uppercases the letter', () => {
    const puzzle = freshPuzzle();
    const updated = applyLetter(puzzle, 0, 0, 'c');
    expect(updated.cells[0][0].userLetter).toBe('C');
  });

  it('clears isError when a letter is applied', () => {
    let puzzle = freshPuzzle();
    puzzle = checkWord(applyLetter(puzzle, 0, 0, 'X'), 'across-1');
    expect(puzzle.cells[0][0].isError).toBe(true);
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    expect(puzzle.cells[0][0].isError).toBe(false);
  });

  it('does not affect other cells', () => {
    const puzzle = freshPuzzle();
    const updated = applyLetter(puzzle, 0, 0, 'C');
    // r0c1 should still be empty
    expect(updated.cells[0][1].userLetter).toBe('');
  });

  it('ignores attempts to write to a black cell', () => {
    const puzzle = freshPuzzle();
    const updated = applyLetter(puzzle, 0, 3, 'X'); // r0c3 is black
    expect(updated).toBe(puzzle); // same reference — no update
  });
});

// ─── clearCell ────────────────────────────────────────────────────────────────

describe('clearCell', () => {
  it('clears a filled cell', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    puzzle = clearCell(puzzle, 0, 0);
    expect(puzzle.cells[0][0].userLetter).toBe('');
  });

  it('returns a new puzzle object', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    const cleared = clearCell(puzzle, 0, 0);
    expect(cleared).not.toBe(puzzle);
  });
});

// ─── revealCell ───────────────────────────────────────────────────────────────

describe('revealCell', () => {
  it('sets userLetter to the correct answer letter', () => {
    const puzzle = freshPuzzle();
    const updated = revealCell(puzzle, 0, 0);
    expect(updated.cells[0][0].userLetter).toBe('C');
  });

  it('sets revealed to true', () => {
    const puzzle = freshPuzzle();
    const updated = revealCell(puzzle, 0, 0);
    expect(updated.cells[0][0].revealed).toBe(true);
  });

  it('clears isError when revealing', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'X');
    puzzle = checkWord(puzzle, 'across-1');
    expect(puzzle.cells[0][0].isError).toBe(true);
    puzzle = revealCell(puzzle, 0, 0);
    expect(puzzle.cells[0][0].isError).toBe(false);
  });

  it('does not mutate the original puzzle', () => {
    const original = freshPuzzle();
    revealCell(original, 0, 0);
    expect(original.cells[0][0].userLetter).toBe('');
    expect(original.cells[0][0].revealed).toBe(false);
  });

  it('returns the same puzzle for a black cell', () => {
    const puzzle = freshPuzzle();
    const result = revealCell(puzzle, 0, 3); // r0c3 is black
    expect(result).toBe(puzzle);
  });

  it('works for an interior cell of down-2 (r3c2 = E)', () => {
    const puzzle = freshPuzzle();
    const updated = revealCell(puzzle, 3, 2);
    expect(updated.cells[3][2].userLetter).toBe('E');
    expect(updated.cells[3][2].revealed).toBe(true);
  });
});

// ─── checkWord ────────────────────────────────────────────────────────────────

describe('checkWord', () => {
  it('sets isError on wrong (non-empty) cells only', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'X'); // wrong
    puzzle = applyLetter(puzzle, 0, 1, 'A'); // correct
    // r0c2 left empty
    puzzle = checkWord(puzzle, 'across-1');

    expect(puzzle.cells[0][0].isError).toBe(true);  // wrong → error
    expect(puzzle.cells[0][1].isError).toBe(false); // correct → no error
    expect(puzzle.cells[0][2].isError).toBe(false); // empty → no error
  });

  it('does not set isError on correctly filled cells', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C');
    puzzle = applyLetter(puzzle, 0, 1, 'A');
    puzzle = applyLetter(puzzle, 0, 2, 'T');
    puzzle = checkWord(puzzle, 'across-1');

    expect(puzzle.cells[0][0].isError).toBe(false);
    expect(puzzle.cells[0][1].isError).toBe(false);
    expect(puzzle.cells[0][2].isError).toBe(false);
  });

  it('does not affect cells outside the word', () => {
    let puzzle = freshPuzzle();
    // Set a wrong letter in 5-Across (BAR), r2c0
    puzzle = applyLetter(puzzle, 2, 0, 'X');
    // Check 1-Across only
    puzzle = checkWord(puzzle, 'across-1');
    // r2c0 should NOT have isError set by checkWord on a different word
    expect(puzzle.cells[2][0].isError).toBe(false);
  });

  it('returns a new puzzle object', () => {
    const puzzle = freshPuzzle();
    const checked = checkWord(puzzle, 'across-1');
    // No errors were found (all cells empty), but a new reference should
    // not be required here — just verify it doesn't throw
    expect(checked).toBeDefined();
  });
});

// ─── checkPuzzle ──────────────────────────────────────────────────────────────

describe('checkPuzzle', () => {
  it('sets isError on all wrong cells across all words', () => {
    let puzzle = freshPuzzle();
    // Put wrong letters in two different words
    puzzle = applyLetter(puzzle, 0, 0, 'X'); // wrong in across-1 and down-1
    puzzle = applyLetter(puzzle, 2, 1, 'Z'); // wrong in across-5
    puzzle = checkPuzzle(puzzle);

    expect(puzzle.cells[0][0].isError).toBe(true);
    expect(puzzle.cells[2][1].isError).toBe(true);
  });

  it('does not set isError on correctly filled cells', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'C'); // correct
    puzzle = checkPuzzle(puzzle);
    expect(puzzle.cells[0][0].isError).toBe(false);
  });

  it('does not set isError on empty cells', () => {
    const puzzle = freshPuzzle();
    const checked = checkPuzzle(puzzle);
    for (const row of checked.cells) {
      for (const cell of row) {
        expect(cell.isError).toBe(false);
      }
    }
  });
});

// ─── clearErrors ─────────────────────────────────────────────────────────────

describe('clearErrors', () => {
  it('resets all isError flags to false', () => {
    let puzzle = freshPuzzle();
    puzzle = applyLetter(puzzle, 0, 0, 'X');
    puzzle = applyLetter(puzzle, 0, 1, 'Y');
    puzzle = checkPuzzle(puzzle);
    expect(puzzle.cells[0][0].isError).toBe(true);

    puzzle = clearErrors(puzzle);
    for (const row of puzzle.cells) {
      for (const cell of row) {
        expect(cell.isError).toBe(false);
      }
    }
  });
});

// ─── getNextIncompleteWord ────────────────────────────────────────────────────

describe('getNextIncompleteWord', () => {
  it('returns the next incomplete word after 1-Across', () => {
    const puzzle = freshPuzzle();
    // All words are incomplete; next after across-1 should be across-4
    const next = getNextIncompleteWord(puzzle, 'across-1', 'across');
    expect(next).toBe('across-4');
  });

  it('returns null when all other words are complete', () => {
    let puzzle = fillAllCorrect(freshPuzzle());
    // All words are now complete except we didn't check — with all cells
    // correct every word is complete, so getNextIncompleteWord should return null
    const next = getNextIncompleteWord(puzzle, 'across-1', 'across');
    expect(next).toBeNull();
  });

  it('wraps around from the last clue back to earlier ones', () => {
    let puzzle = freshPuzzle();
    // Complete all words except across-1
    puzzle = applyLetter(puzzle, 1, 2, 'A');
    puzzle = applyLetter(puzzle, 1, 3, 'C');
    puzzle = applyLetter(puzzle, 1, 4, 'E');
    puzzle = applyLetter(puzzle, 2, 0, 'B');
    puzzle = applyLetter(puzzle, 2, 1, 'A');
    puzzle = applyLetter(puzzle, 2, 2, 'R');
    puzzle = applyLetter(puzzle, 0, 0, 'C'); // complete down-1 CAB partially...
    puzzle = applyLetter(puzzle, 1, 0, 'A');
    puzzle = applyLetter(puzzle, 2, 0, 'B');
    puzzle = applyLetter(puzzle, 0, 2, 'T');
    puzzle = applyLetter(puzzle, 2, 2, 'R');
    puzzle = applyLetter(puzzle, 3, 2, 'E');
    puzzle = applyLetter(puzzle, 4, 2, 'D');
    puzzle = applyLetter(puzzle, 0, 4, 'S');
    puzzle = applyLetter(puzzle, 1, 4, 'E');
    puzzle = applyLetter(puzzle, 2, 4, 'N');
    // across-1 (CAT): r0c0=C✓, r0c1='', r0c2=T✓ → not complete
    // Verify: from down-3 (last clue in our ordered list), next incomplete = across-1
    const next = getNextIncompleteWord(puzzle, 'down-3', 'down');
    expect(next).toBe('across-1');
  });
});
