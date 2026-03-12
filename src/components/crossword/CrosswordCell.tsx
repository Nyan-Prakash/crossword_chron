/**
 * CrosswordCell — a single cell in the crossword grid.
 *
 * Visual priority order:
 *  1. isBlack   → dark fill, not pressable
 *  2. isSelected → burgundy fill, white letter
 *  3. isInWord   → soft rose fill, dark letter
 *  4. cell.revealed → cream fill + dot indicator
 *  5. cell.isError  → blush fill, red letter + icon
 *  6. default    → cream fill, dark letter
 *
 * Animations (react-native-reanimated v3, UI thread worklets):
 *  - Letter entry: bounce scale 0.7 → 1.15 → 1.0
 *  - Word complete: green shimmer flash overlay on all word cells
 *
 * Wrapped in React.memo with a custom comparator — only re-renders when
 * isSelected, isInWord, cell.userLetter, cell.isError, cell.revealed,
 * fontSize, letterAnimKey, or wordCompleteAnimKey changes.
 *
 * PRD §5.2, §8.2, §13.3
 */
import React, { useEffect } from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import type { PuzzleCell } from '@/types/puzzle';
import type { AppColors } from '@/theme/colors';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CrosswordCellProps {
  cell: PuzzleCell;
  isSelected: boolean;
  isInWord: boolean;
  cellSize: number;
  onPress: () => void;
  fontSize: number;
  colors: AppColors;
  letterAnimKey: number;
  wordCompleteAnimKey: number;
  reduceMotion: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

function CrosswordCellBase({
  cell,
  isSelected,
  isInWord,
  cellSize,
  onPress,
  fontSize: _fontSize,
  colors,
  letterAnimKey,
  wordCompleteAnimKey,
  reduceMotion,
}: CrosswordCellProps): React.ReactElement {
  const letterScale = useSharedValue(1);
  const wordFlashOpacity = useSharedValue(0);

  // Letter bounce animation on new letter entry
  useEffect(() => {
    if (reduceMotion || letterAnimKey === 0 || cell.userLetter === '') return;
    letterScale.value = withSequence(
      withTiming(0.85, { duration: 50, easing: Easing.out(Easing.quad) }),
      withSpring(1.0, { damping: 20, stiffness: 400, mass: 0.5 }),
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letterAnimKey, reduceMotion]);

  // Word complete green shimmer flash
  useEffect(() => {
    if (reduceMotion || wordCompleteAnimKey === 0) return;
    wordFlashOpacity.value = withSequence(
      withTiming(1, { duration: 80, easing: Easing.out(Easing.quad) }),
      withTiming(0.6, { duration: 120 }),
      withTiming(1, { duration: 100 }),
      withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordCompleteAnimKey, reduceMotion]);

  const letterAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: letterScale.value }],
  }));

  const wordFlashStyle = useAnimatedStyle(() => ({
    opacity: wordFlashOpacity.value,
  }));

  // Black cells: non-interactive, just a filled square
  if (cell.isBlack) {
    return (
      <View
        style={[
          styles.cell,
          { width: cellSize, height: cellSize, backgroundColor: colors.blackCell },
        ]}
        accessible={false}
      />
    );
  }

  // Determine background and letter color based on priority order
  let backgroundColor: string = colors.cream;
  let letterColor: string = colors.textPrimary;

  if (isSelected) {
    backgroundColor = colors.selectedCell;
    letterColor = colors.textInverse;
  } else if (isInWord) {
    backgroundColor = colors.activeWord;
    letterColor = colors.textPrimary;
  } else if (cell.isError) {
    backgroundColor = colors.errorBg;
    letterColor = colors.error;
  }
  if (cell.revealed && !isSelected && !isInWord) {
    backgroundColor = colors.cream;
    letterColor = colors.textPrimary;
  }

  const clueNumberSize = Math.max(8, Math.round(cellSize * 0.28));
  const letterSize = Math.max(10, Math.round(cellSize * 0.55));
  const iconSize = Math.max(7, Math.round(cellSize * 0.25));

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
          borderColor: isSelected ? colors.selectedCell : colors.cellBorder,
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

      {/* User letter — centered, with bounce animation */}
      {cell.userLetter !== '' && (
        <Animated.Text
          style={[styles.letter, { fontSize: letterSize, color: letterColor }, letterAnimStyle]}
          allowFontScaling={false}
        >
          {cell.userLetter.toUpperCase()}
        </Animated.Text>
      )}

      {/* ERROR indicator */}
      {cell.isError && !isSelected && (
        <Text
          style={[styles.statusIcon, { fontSize: iconSize, color: colors.error }]}
          allowFontScaling={false}
          accessible={false}
        >
          ✕
        </Text>
      )}

      {/* REVEALED / CORRECT indicator */}
      {cell.revealed && !cell.isError && (
        <>
          <View
            style={[
              styles.revealedDot,
              { backgroundColor: colors.success },
            ]}
          />
          <Text
            style={[styles.statusIcon, { fontSize: iconSize, color: colors.success }]}
            allowFontScaling={false}
            accessible={false}
          >
            ✓
          </Text>
        </>
      )}

      {/* Word-complete green shimmer overlay */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.wordFlash,
          { backgroundColor: colors.success },
          wordFlashStyle,
        ]}
      />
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
    prev.cellSize === next.cellSize &&
    prev.colors === next.colors &&
    prev.letterAnimKey === next.letterAnimKey &&
    prev.wordCompleteAnimKey === next.wordCompleteAnimKey &&
    prev.reduceMotion === next.reduceMotion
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
  wordFlash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 2,
    opacity: 0,
  },
});
