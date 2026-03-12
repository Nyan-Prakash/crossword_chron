/**
 * CrosswordGrid — renders the full puzzle grid using CrosswordCell components.
 *
 * Cell sizing: fills available width (screenWidth - GRID_PADDING*2) / gridSize,
 * capped at MAX_CELL_SIZE=64 (so small grids don't have oversized cells) and
 * floored at platform-appropriate minimums (so large grids stay readable).
 *
 * Reads cursor and active-word state from usePuzzleStore so individual cells
 * know whether they are selected / in the active word.
 *
 * Animations (all respect system reduceMotion):
 *  - Selected cell: scale-pulse on cursor move (UI thread worklet overlay)
 *  - Letter entry: per-cell bounce triggered by letterAnimKey
 *  - Word complete: green shimmer flash on all word cells via wordCompleteAnimKey
 *
 * PRD §5.2, §8.2, §13.3
 */
import React, { useCallback, useRef } from 'react';
import { View, StyleSheet, useWindowDimensions, AccessibilityInfo } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { CrosswordCell } from './CrosswordCell';
import { usePuzzleStore } from '@/stores/puzzle.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useColors } from '@/hooks/useColors';
import { Layout, getMinCellSize } from '@/constants/layout';
import type { Puzzle } from '@/types/puzzle';

// ─── Font-size map ────────────────────────────────────────────────────────────

const FONT_SIZE_MAP = { sm: 14, md: 16, lg: 18, xl: 22 } as const;

// ─── Types ────────────────────────────────────────────────────────────────────

interface CrosswordGridProps {
  puzzle: Puzzle;
  onCellPress: (row: number, col: number) => void;
  /** Max available height for the grid — used to cap cell size so nothing overflows. */
  maxHeight?: number;
}

// ─── SelectedCellOverlay ──────────────────────────────────────────────────────
// Renders the scale-pulse animation for the selected cell.

interface SelectedCellOverlayProps {
  cellSize: number;
  row: number;
  col: number;
}

function SelectedCellOverlay({ cellSize, row, col }: SelectedCellOverlayProps): React.ReactElement {
  const scale = useSharedValue(1);
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  React.useEffect(() => {
    if (reduceMotion) return;
    scale.value = withSequence(
      withTiming(1.05, { duration: 80, easing: Easing.out(Easing.quad) }),
      withTiming(1.0, { duration: 80, easing: Easing.in(Easing.quad) }),
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row, col, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFillObject,
        {
          top: row * cellSize,
          left: col * cellSize,
          width: cellSize,
          height: cellSize,
        },
        animatedStyle,
      ]}
    />
  );
}

// ─── CrosswordGrid ────────────────────────────────────────────────────────────

function CrosswordGridBase({ puzzle, onCellPress, maxHeight }: CrosswordGridProps): React.ReactElement {
  const { width: screenWidth } = useWindowDimensions();
  const C = useColors();
  const selectedRow = usePuzzleStore((s) => s.selectedRow);
  const selectedCol = usePuzzleStore((s) => s.selectedCol);
  const activeWordId = usePuzzleStore((s) => s.activeWordId);
  const lastCompletedWordId = usePuzzleStore((s) => s.lastCompletedWordId);
  const fontSizeKey = useSettingsStore((s) => s.fontSize);
  const fontSize = FONT_SIZE_MAP[fontSizeKey];

  const [reduceMotion, setReduceMotion] = React.useState(false);
  React.useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  // Track per-cell letter animation keys (increments each time a letter is placed there)
  const letterAnimKeysRef = useRef<Record<string, number>>({});
  // Track per-cell word-complete animation keys
  const wordCompleteKeysRef = useRef<Record<string, number>>({});
  // Track which words have already fired the complete animation
  const completedWordsRef = useRef<Set<string>>(new Set());

  // Compute cell size: fills available width, then cap so grid fits vertically.
  // For small grids (e.g. 5×5) we cap at a max cell size so the grid doesn't
  // balloon to fill only a fraction of the screen — it should use the full width.
  const MAX_CELL_SIZE = 64;
  const minSize = getMinCellSize(puzzle.gridSize);
  const available = screenWidth - Layout.GRID_PADDING * 2;
  // Fill the full available width, but never exceed MAX_CELL_SIZE
  let cellSize = Math.min(MAX_CELL_SIZE, available / puzzle.gridSize);
  // Always respect the platform minimum (so very large grids stay readable)
  cellSize = Math.max(minSize, cellSize);

  // If we know the container height, cap cell size so the grid fits vertically
  if (maxHeight && maxHeight > 0) {
    const maxCellFromHeight = maxHeight / puzzle.gridSize;
    cellSize = Math.min(cellSize, maxCellFromHeight);
  }

  const handlePress = useCallback(
    (row: number, col: number) => {
      onCellPress(row, col);
    },
    [onCellPress],
  );

  // Update letter anim key for selected cell when a letter changes
  // We track this by watching the puzzle cells directly
  const prevLettersRef = useRef<Record<string, string>>({});

  // Determine which cells just got a letter this render
  const changedCells = new Set<string>();
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isBlack) continue;
      const prev = prevLettersRef.current[cell.id];
      if (prev !== cell.userLetter && cell.userLetter !== '') {
        changedCells.add(cell.id);
        letterAnimKeysRef.current[cell.id] = (letterAnimKeysRef.current[cell.id] ?? 0) + 1;
      }
      prevLettersRef.current[cell.id] = cell.userLetter;
    }
  }

  // Fire word-complete animation for newly completed words
  if (lastCompletedWordId && !completedWordsRef.current.has(lastCompletedWordId)) {
    completedWordsRef.current.add(lastCompletedWordId);
    // Mark all cells in the completed word
    for (const row of puzzle.cells) {
      for (const cell of row) {
        if (
          cell.acrossWordId === lastCompletedWordId ||
          cell.downWordId === lastCompletedWordId
        ) {
          wordCompleteKeysRef.current[cell.id] =
            (wordCompleteKeysRef.current[cell.id] ?? 0) + 1;
        }
      }
    }
  }
  // Reset completed word tracking when store clears it
  if (!lastCompletedWordId && completedWordsRef.current.size > 0) {
    // Only clear when a new puzzle is loaded (puzzle id changes), not between letters
    // The store sets lastCompletedWordId='' between letters naturally — we keep the set
    // to avoid re-firing. The set is cleared in setPuzzle via component remount.
  }

  return (
    <View
      style={[
        styles.grid,
        {
          width: cellSize * puzzle.gridSize,
          height: cellSize * puzzle.gridSize,
          borderColor: C.blackCell,
        },
      ]}
    >
      {puzzle.cells.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((cell, colIndex) => {
            const isSelected = rowIndex === selectedRow && colIndex === selectedCol;
            const isInWord =
              !cell.isBlack &&
              ((cell.acrossWordId != null && cell.acrossWordId === activeWordId) ||
                (cell.downWordId != null && cell.downWordId === activeWordId));

            return (
              <CrosswordCell
                key={cell.id}
                cell={cell}
                isSelected={isSelected}
                isInWord={isInWord}
                cellSize={cellSize}
                onPress={() => handlePress(rowIndex, colIndex)}
                fontSize={fontSize}
                colors={C}
                letterAnimKey={letterAnimKeysRef.current[cell.id] ?? 0}
                wordCompleteAnimKey={wordCompleteKeysRef.current[cell.id] ?? 0}
                reduceMotion={reduceMotion}
              />
            );
          })}
        </View>
      ))}

      {/* Scale-pulse overlay for selected cell (UI thread worklet) */}
      {selectedRow >= 0 && selectedCol >= 0 && (
        <SelectedCellOverlay
          cellSize={cellSize}
          row={selectedRow}
          col={selectedCol}
        />
      )}
    </View>
  );
}

export const CrosswordGrid = React.memo(CrosswordGridBase);

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  grid: {
    borderWidth: 1,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
});
