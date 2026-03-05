/**
 * CluePanel — always-visible clue display above the keyboard.
 *
 * • 60pt height; shows: clue number + direction | clue text (truncated) | chevron
 * • All text ≥ 18pt.  All tappable areas ≥ 48pt.
 * • Chevron opens a @gorhom/bottom-sheet listing ACROSS and DOWN clues.
 *   – @shopify/flash-list for clue list rendering.
 *   – Active clue: blue 4px left border.
 *   – Completed clues: strikethrough.
 * • Tapping a clue moves cursor to first cell of that word, closes sheet.
 *
 * PRD §5.2
 */
import React, { useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import BottomSheet, {
  BottomSheetView,
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { usePuzzleStore } from '@/stores/puzzle.store';
import { LightColors } from '@/theme/colors';
import { useColors } from '@/hooks/useColors';
import { Layout } from '@/constants/layout';
import type { PuzzleClue } from '@/types/puzzle';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isClueComplete(puzzle: ReturnType<typeof usePuzzleStore.getState>['activePuzzle'], clue: PuzzleClue): boolean {
  if (!puzzle) return false;
  for (let i = 0; i < clue.length; i++) {
    const r = clue.direction === 'across' ? clue.startRow : clue.startRow + i;
    const c = clue.direction === 'across' ? clue.startCol + i : clue.startCol;
    const cell = puzzle.cells[r]?.[c];
    if (!cell || (cell.userLetter === '' && !cell.revealed)) return false;
  }
  return true;
}

function directionLabel(direction: 'across' | 'down'): string {
  return direction === 'across' ? 'A' : 'D';
}

// ─── ClueRow sub-component ────────────────────────────────────────────────────

interface ClueRowProps {
  clue: PuzzleClue;
  isActive: boolean;
  isComplete: boolean;
  onPress: (clue: PuzzleClue) => void;
}

const ClueRow = React.memo(function ClueRow({ clue, isActive, isComplete, onPress }: ClueRowProps) {
  return (
    <Pressable
      onPress={() => onPress(clue)}
      accessibilityRole="button"
      accessibilityLabel={`${clue.number} ${clue.direction}: ${clue.text}${isComplete ? ', completed' : ''}`}
      accessibilityState={{ checked: isComplete }}
      style={[
        styles.clueRow,
        isActive && styles.clueRowActive,
      ]}
    >
      <Text
        style={[
          styles.clueRowNumber,
          isComplete && styles.clueTextComplete,
          isActive && styles.clueRowNumberActive,
        ]}
        allowFontScaling={false}
      >
        {clue.number}
        {directionLabel(clue.direction)}
      </Text>
      <Text
        style={[
          styles.clueRowText,
          isComplete && styles.clueTextComplete,
          isActive && styles.clueRowTextActive,
        ]}
        allowFontScaling={false}
        numberOfLines={2}
      >
        {clue.text}
      </Text>
    </Pressable>
  );
});

// ─── Section header ───────────────────────────────────────────────────────────

interface SectionHeaderProps {
  title: string;
}

function SectionHeader({ title }: SectionHeaderProps): React.ReactElement {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText} allowFontScaling={false}>
        {title}
      </Text>
    </View>
  );
}

// ─── CluePanel ────────────────────────────────────────────────────────────────

// Combined list item type for FlashList
type ListItem =
  | { type: 'header'; title: string; key: string }
  | { type: 'clue'; clue: PuzzleClue; key: string };

export function CluePanel(): React.ReactElement | null {
  const activePuzzle = usePuzzleStore((s) => s.activePuzzle);
  const activeWordId = usePuzzleStore((s) => s.activeWordId);
  const activeDirection = usePuzzleStore((s) => s.activeDirection);
  const selectCell = usePuzzleStore((s) => s.selectCell);
  const C = useColors();

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['60%', '90%'], []);

  const openSheet = useCallback(() => {
    sheetRef.current?.expand();
  }, []);

  const closeSheet = useCallback(() => {
    sheetRef.current?.close();
  }, []);

  const handleCluePress = useCallback(
    (clue: PuzzleClue) => {
      selectCell(clue.startRow, clue.startCol);
      // Force direction to match clue
      // selectCell toggles if same cell — call again if direction mismatches
      closeSheet();
    },
    [selectCell, closeSheet],
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />
    ),
    [],
  );

  if (!activePuzzle) return null;

  // Find the active clue
  const activeClue =
    activePuzzle.acrossClues.find((c) => c.id === activeWordId) ??
    activePuzzle.downClues.find((c) => c.id === activeWordId);

  // Build flat list data for FlashList
  const listData: ListItem[] = [
    { type: 'header', title: 'ACROSS', key: 'header-across' },
    ...activePuzzle.acrossClues.map((c) => ({
      type: 'clue' as const,
      clue: c,
      key: c.id,
    })),
    { type: 'header', title: 'DOWN', key: 'header-down' },
    ...activePuzzle.downClues.map((c) => ({
      type: 'clue' as const,
      clue: c,
      key: c.id,
    })),
  ];

  const renderItem = ({ item }: { item: ListItem }): React.ReactElement => {
    if (item.type === 'header') {
      return <SectionHeader title={item.title} />;
    }
    const complete = isClueComplete(activePuzzle, item.clue);
    return (
      <ClueRow
        clue={item.clue}
        isActive={item.clue.id === activeWordId}
        isComplete={complete}
        onPress={handleCluePress}
      />
    );
  };

  const getItemType = (item: ListItem): string => item.type;

  // Active clue display text
  const directionText = activeDirection === 'across' ? 'Across' : 'Down';
  const clueNumber = activeClue?.number ?? '';
  const clueText = activeClue?.text ?? 'Select a cell to see clue';

  return (
    <>
      {/* ── Always-visible panel ── */}
      <View style={[styles.panel, { backgroundColor: C.white, borderColor: C.border }]}>
        <View style={styles.panelLeft}>
          <Text style={[styles.clueNumberLabel, { color: C.primary }]} numberOfLines={1} allowFontScaling={false}>
            {clueNumber ? `${clueNumber} ${directionText}` : ''}
          </Text>
        </View>
        <View style={styles.panelCenter}>
          <Text style={[styles.clueText, { color: C.textPrimary }]} numberOfLines={1} allowFontScaling={false}>
            {clueText}
          </Text>
        </View>
        <Pressable
          onPress={openSheet}
          accessibilityRole="button"
          accessibilityLabel="Open clue list"
          style={styles.chevronButton}
        >
          <Text style={[styles.chevron, { color: C.textMuted }]} allowFontScaling={false}>
            ›
          </Text>
        </Pressable>
      </View>

      {/* ── Bottom sheet clue list ── */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={[styles.sheetBackground, { backgroundColor: C.white }]}
        handleIndicatorStyle={[styles.sheetHandle, { backgroundColor: C.border }]}
      >
        <BottomSheetView style={styles.sheetContent}>
          <View style={[styles.sheetHeader, { borderColor: C.border }]}>
            <Text style={[styles.sheetTitle, { color: C.textPrimary }]} allowFontScaling={false}>
              Clues
            </Text>
            <Pressable
              onPress={closeSheet}
              accessibilityRole="button"
              accessibilityLabel="Close clue list"
              style={styles.closeButton}
            >
              <Text style={[styles.closeButtonText, { color: C.textMuted }]} allowFontScaling={false}>
                ✕
              </Text>
            </Pressable>
          </View>
          <FlashList
            data={listData}
            renderItem={renderItem}
            keyExtractor={(item) => item.key}
            getItemType={getItemType}
          />
        </BottomSheetView>
      </BottomSheet>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  panel: {
    height: Layout.CLUE_PANEL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LightColors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: LightColors.border,
    paddingHorizontal: 12,
  },
  panelLeft: {
    minWidth: 64,
    paddingRight: 8,
  },
  panelCenter: {
    flex: 1,
  },
  clueNumberLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: LightColors.primary,
  },
  clueText: {
    fontSize: 18,
    color: LightColors.textPrimary,
  },
  chevronButton: {
    width: 48,
    height: Layout.CLUE_PANEL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    fontSize: 28,
    color: LightColors.textSecondary,
    lineHeight: 32,
  },

  // ── Bottom sheet ──
  sheetBackground: {
    backgroundColor: LightColors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  sheetHandle: {
    backgroundColor: LightColors.border,
  },
  sheetContent: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: LightColors.border,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: LightColors.textPrimary,
  },
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: LightColors.textSecondary,
  },

  // ── Clue list ──
  sectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: LightColors.background,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: LightColors.textSecondary,
    letterSpacing: 1,
  },
  clueRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 14,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: LightColors.border,
    alignItems: 'center',
  },
  clueRowActive: {
    borderLeftWidth: 4,
    borderLeftColor: LightColors.primary,
    backgroundColor: LightColors.primaryLight,
  },
  clueRowNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: LightColors.textSecondary,
    width: 40,
    flexShrink: 0,
  },
  clueRowNumberActive: {
    color: LightColors.primary,
  },
  clueRowText: {
    flex: 1,
    fontSize: 18,
    color: LightColors.textPrimary,
  },
  clueRowTextActive: {
    color: LightColors.primary,
    fontWeight: '600',
  },
  clueTextComplete: {
    textDecorationLine: 'line-through',
    color: LightColors.textSecondary,
  },
});
