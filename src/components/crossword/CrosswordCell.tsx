/**
 * CrosswordCell — a single cell in the crossword grid.
 *
 * Visual priority order:
 *  1. isBlack   → dark fill, not pressable
 *  2. isSelected → blue fill, white letter
 *  3. isInWord   → light-blue fill, dark letter
 *  4. cell.revealed → white fill + dot indicator + ✓ icon (color independence)
 *  5. cell.isError  → light-red fill, red letter + ✕ icon (color independence)
 *  6. default    → white fill, dark letter
 *
 * Wrapped in React.memo with a custom comparator — only re-renders when
 * isSelected, isInWord, cell.userLetter, cell.isError, cell.revealed, or
 * fontSize changes.
 *
 * PRD §5.2, §8.2, §13.3
 */
import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import { LightColors } from '@/theme/colors';
import type { PuzzleCell } from '@/types/puzzle';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CrosswordCellProps {
  cell: PuzzleCell;
  isSelected: boolean;
  isInWord: boolean;
  cellSize: number;
  onPress: () => void;
  fontSize: number;
}

// ─── Component ────────────────────────────────────────────────────────────────

function CrosswordCellBase({
  cell,
  isSelected,
  isInWord,
  cellSize,
  onPress,
  fontSize,
}: CrosswordCellProps): React.ReactElement {
  // Black cells: non-interactive, just a filled square
  if (cell.isBlack) {
    return (
      <View
        style={[
          styles.cell,
          { width: cellSize, height: cellSize, backgroundColor: LightColors.blackCell },
        ]}
        accessible={false}
      />
    );
  }

  // Determine background and letter color based on priority order
  let backgroundColor: string = LightColors.white;
  let letterColor: string = LightColors.textPrimary;

  if (isSelected) {
    backgroundColor = LightColors.primary;
    letterColor = LightColors.white;
  } else if (isInWord) {
    backgroundColor = LightColors.primaryLight;
    letterColor = LightColors.textPrimary;
  } else if (cell.isError) {
    backgroundColor = '#FFEBE9';
    letterColor = LightColors.error;
  }
  // cell.revealed overrides background to white (stays white) but adds dot
  // So we reset backgroundColor if revealed and not selected/inWord
  if (cell.revealed && !isSelected && !isInWord) {
    backgroundColor = LightColors.white;
    letterColor = LightColors.textPrimary;
  }

  const clueNumberSize = Math.max(8, Math.round(cellSize * 0.28));
  const letterSize = Math.max(10, Math.round(cellSize * 0.55));
  const iconSize = Math.max(7, Math.round(cellSize * 0.25));

  // Build rich accessibility label (PRD §8.2)
  // Prefer the direction that matches the active word, fall back to either
  const activeClue =
    cell.acrossWordId
      ? `across clue ${cell.acrossWordId.replace('across-', '')}`
      : cell.downWordId
      ? `down clue ${cell.downWordId.replace('down-', '')}`
      : '';
  const stateDesc = cell.isError
    ? ', incorrect'
    : cell.revealed
    ? ', revealed'
    : '';
  const a11yLabel =
    `Row ${cell.row + 1}, Column ${cell.col + 1}, ` +
    `${cell.userLetter ? cell.userLetter.toUpperCase() : 'empty'}` +
    `${activeClue ? `, ${activeClue}` : ''}` +
    stateDesc;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      hitSlop={2}
      style={[
        styles.cell,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor,
          borderColor: isSelected ? LightColors.primary : LightColors.border,
          borderWidth: isSelected ? 2 : 1,
        },
      ]}
    >
      {/* Clue number top-left */}
      {cell.number != null && (
        <Text
          style={[styles.clueNumber, { fontSize: clueNumberSize, color: letterColor }]}
          allowFontScaling={false}
        >
          {cell.number}
        </Text>
      )}

      {/* User letter — centered */}
      {cell.userLetter !== '' && (
        <Text
          style={[styles.letter, { fontSize: letterSize, color: letterColor }]}
          allowFontScaling={false}
        >
          {cell.userLetter.toUpperCase()}
        </Text>
      )}

      {/* ERROR indicator — top-right ✕ icon (color independence: red AND icon) */}
      {cell.isError && !isSelected && (
        <Text
          style={[styles.statusIcon, { fontSize: iconSize, color: LightColors.error }]}
          allowFontScaling={false}
          accessible={false}
        >
          ✕
        </Text>
      )}

      {/* REVEALED / CORRECT indicator — top-right ✓ icon + dot (color independence) */}
      {cell.revealed && !cell.isError && (
        <>
          <View
            style={[
              styles.revealedDot,
              { backgroundColor: LightColors.success },
            ]}
          />
          <Text
            style={[styles.statusIcon, { fontSize: iconSize, color: LightColors.success }]}
            allowFontScaling={false}
            accessible={false}
          >
            ✓
          </Text>
        </>
      )}
    </Pressable>
  );
}

// ─── Custom memo comparator ───────────────────────────────────────────────────

export const CrosswordCell = React.memo(CrosswordCellBase, (prev, next) => {
  return (
    prev.isSelected === next.isSelected &&
    prev.isInWord === next.isInWord &&
    prev.cell.userLetter === next.cell.userLetter &&
    prev.cell.isError === next.cell.isError &&
    prev.cell.revealed === next.cell.revealed &&
    prev.fontSize === next.fontSize &&
    prev.cellSize === next.cellSize
  );
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  clueNumber: {
    position: 'absolute',
    top: 1,
    left: 2,
    fontFamily: 'System',
    lineHeight: undefined,
  },
  letter: {
    fontFamily: 'PlayfairDisplay-Bold',
    textAlign: 'center',
    includeFontPadding: false,
  },
  revealedDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusIcon: {
    position: 'absolute',
    top: 1,
    right: 2,
    fontFamily: 'System',
    lineHeight: undefined,
  },
});
