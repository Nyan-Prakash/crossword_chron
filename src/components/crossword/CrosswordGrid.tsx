/**
 * CrosswordGrid — renders the full puzzle grid using CrosswordCell components.
 *
 * Cell sizing: (screenWidth - GRID_PADDING*2) / puzzle.gridSize, clamped to
 * platform-appropriate minimums.
 *
 * Reads cursor and active-word state from usePuzzleStore so individual cells
 * know whether they are selected / in the active word.
 *
 * The selected cell pulses with a subtle scale animation (UI thread worklet).
 * Animation is skipped when the system reduceMotion setting is enabled.
 *
 * PRD §5.2, §8.2, §13.3
 */
import React, { useCallback } from 'react';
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
import { LightColors } from '@/theme/colors';
import { Layout } from '@/constants/layout';
import type { Puzzle } from '@/types/puzzle';

// ─── Font-size map ────────────────────────────────────────────────────────────

const FONT_SIZE_MAP = { sm: 14, md: 16, lg: 18, xl: 22 } as const;

// ─── Types ────────────────────────────────────────────────────────────────────

interface CrosswordGridProps {
  puzzle: Puzzle;
  onCellPress: (row: number, col: number) => void;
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

function CrosswordGridBase({ puzzle, onCellPress }: CrosswordGridProps): React.ReactElement {
  const { width: screenWidth } = useWindowDimensions();
  const selectedRow = usePuzzleStore((s) => s.selectedRow);
  const selectedCol = usePuzzleStore((s) => s.selectedCol);
  const activeWordId = usePuzzleStore((s) => s.activeWordId);
  const fontSizeKey = useSettingsStore((s) => s.fontSize);
  const fontSize = FONT_SIZE_MAP[fontSizeKey];

  // Compute cell size, clamped to platform minimum
  const minSize = puzzle.gridSize <= 11 ? Layout.MIN_CELL_SIZE_11 : Layout.MIN_CELL_SIZE_15;
  const available = screenWidth - Layout.GRID_PADDING * 2;
  const cellSize = Math.max(minSize, available / puzzle.gridSize);

  const handlePress = useCallback(
    (row: number, col: number) => {
      onCellPress(row, col);
    },
    [onCellPress],
  );

  return (
    <View
      style={[
        styles.grid,
        {
          width: cellSize * puzzle.gridSize,
          height: cellSize * puzzle.gridSize,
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
    borderColor: LightColors.blackCell,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
});
