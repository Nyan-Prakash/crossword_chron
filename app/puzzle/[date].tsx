/**
 * Full-screen puzzle modal.
 * Layout (no scroll): header → art banner → grid → clue panel → keyboard
 * PRD §4.2, §5.2, §6.2, §8.1, §12
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { spacing, PAGE_PADDING } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { CrosswordGrid } from '@/components/crossword/CrosswordGrid';
import { CluePanel } from '@/components/crossword/CluePanel';
import { CrosswordKeyboard } from '@/components/crossword/CrosswordKeyboard';
import { MilestoneCelebration } from '@/components/ui/MilestoneCelebration';
import { usePuzzleStore } from '@/stores/puzzle.store';
import { useStreakStore } from '@/stores/streak.store';
import { usePuzzleByDate } from '@/api/hooks/usePuzzleByDate';
import { useSaveProgress } from '@/api/mutations/useSaveProgress';
import { getMilestone, getStreakMessage, getTodayString } from '@/lib/streak-utils';
import { requestPermission, registerPushToken } from '@/lib/notifications';
import type { MilestoneType } from '@/types/streak';

// ─── Milestone config ─────────────────────────────────────────────────────────

const MILESTONE_CONFIG: Record<
  MilestoneType,
  { label: string; emoji: string }
> = {
  3:   { label: '3 Day Streak!',   emoji: '🔥' },
  7:   { label: '1 Week Streak!',  emoji: '🌟' },
  14:  { label: '2 Week Streak!',  emoji: '⭐' },
  30:  { label: '30 Day Streak!',  emoji: '🏆' },
  60:  { label: '60 Day Streak!',  emoji: '💎' },
  100: { label: '100 Day Streak!', emoji: '🎯' },
  365: { label: 'Year One!',       emoji: '👑' },
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function PuzzleScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const insets = useSafeAreaInsets();
  const C = useColors();

  const { data, isLoading, isError, refetch } = usePuzzleByDate(date);
  const { mutate: saveProgress } = useSaveProgress();

  const setPuzzle = usePuzzleStore((s) => s.setPuzzle);
  const loadProgress = usePuzzleStore((s) => s.loadProgress);
  const selectCell = usePuzzleStore((s) => s.selectCell);
  const revealCell = usePuzzleStore((s) => s.revealCell);
  const checkWord = usePuzzleStore((s) => s.checkWord);
  const checkPuzzle = usePuzzleStore((s) => s.checkPuzzle);
  const activePuzzle = usePuzzleStore((s) => s.activePuzzle);
  const isComplete = usePuzzleStore((s) => s.isComplete);

  const addCompletedDate = useStreakStore((s) => s.addCompletedDate);
  const currentStreak = useStreakStore((s) => s.currentStreak);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);
  const hintsUsedRef = useRef(0);
  const completionHandledRef = useRef(false);

  const [milestone, setMilestone] = useState<MilestoneType | null>(null);
  const [showMilestone, setShowMilestone] = useState(false);
  const [gridContainerHeight, setGridContainerHeight] = useState(0);

  const onGridContainerLayout = useCallback((e: LayoutChangeEvent) => {
    setGridContainerHeight(e.nativeEvent.layout.height);
  }, []);

  // ── Load puzzle + progress ────────────────────────────────────────────────

  useEffect(() => {
    if (!data) return;
    setPuzzle(data.puzzle);

    // Load saved local progress first, fall back to server progress
    const loadSaved = async () => {
      const raw = await AsyncStorage.getItem(`progress:${data.puzzle.date}`);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Record<string, string>;
          loadProgress(saved);
          return;
        } catch {
          // ignore parse error
        }
      }
      if (data.deviceProgress?.filledCells) {
        loadProgress(data.deviceProgress.filledCells);
      }
    };
    void loadSaved();

    // Start timer
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      secondsRef.current += 1;
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [data, setPuzzle, loadProgress]);

  // ── Completion handler ────────────────────────────────────────────────────

  useEffect(() => {
    if (!isComplete || completionHandledRef.current || !activePuzzle) return;
    completionHandledRef.current = true;

    if (timerRef.current) clearInterval(timerRef.current);

    const today = getTodayString();
    addCompletedDate(today);

    // Save to backend
    const filledCells: Record<string, string> = {};
    for (const row of activePuzzle.cells) {
      for (const cell of row) {
        if (!cell.isBlack && cell.userLetter !== '') {
          filledCells[cell.id] = cell.userLetter;
        }
      }
    }
    saveProgress({
      date: activePuzzle.date,
      filledCells,
      isComplete: true,
      hintsUsed: hintsUsedRef.current,
      timeSeconds: secondsRef.current,
    });

    // Check milestone — streak updated by addCompletedDate, recalculate
    const updatedStreak = currentStreak + 1;
    const hit = getMilestone(updatedStreak);
    if (hit) {
      setMilestone(hit);
      setShowMilestone(true);
    } else {
      // Go straight to share card after brief confetti delay
      setTimeout(() => {
        router.replace(`/share-card/${activePuzzle.date}`);
      }, 1500);
    }

    // Request push permission after FIRST puzzle completion (PRD §12.2)
    // Best-effort — never blocks the completion flow
    const requestNotifications = async () => {
      const alreadyCompleted = await AsyncStorage.getItem('first_puzzle_complete');
      if (alreadyCompleted) return;
      await AsyncStorage.setItem('first_puzzle_complete', 'true');
      const granted = await requestPermission();
      if (granted) {
        await registerPushToken();
      }
    };
    void requestNotifications();
  }, [isComplete, activePuzzle, addCompletedDate, saveProgress, currentStreak]);

  // ── Hints ─────────────────────────────────────────────────────────────────

  const handleHints = useCallback(() => {
    Alert.alert(
      'Hints',
      'All hints are free and unlimited.',
      [
        {
          text: 'Reveal Cell',
          onPress: () => {
            hintsUsedRef.current += 1;
            revealCell();
          },
        },
        {
          text: 'Check Word',
          onPress: () => {
            hintsUsedRef.current += 1;
            checkWord();
          },
        },
        {
          text: 'Check Puzzle',
          onPress: () => {
            hintsUsedRef.current += 1;
            checkPuzzle();
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  }, [revealCell, checkWord, checkPuzzle]);

  // ── Milestone dismiss ─────────────────────────────────────────────────────

  const handleMilestoneDismiss = useCallback(() => {
    setShowMilestone(false);
    if (activePuzzle) {
      router.replace(`/share-card/${activePuzzle.date}`);
    }
  }, [activePuzzle]);

  const handleMilestoneShare = useCallback(() => {
    setShowMilestone(false);
    if (activePuzzle) {
      router.replace(`/share-card/${activePuzzle.date}`);
    }
  }, [activePuzzle]);

  // ── Cell press ────────────────────────────────────────────────────────────

  const handleCellPress = useCallback(
    (row: number, col: number) => {
      selectCell(row, col);
    },
    [selectCell]
  );

  // ── Offline / error state ─────────────────────────────────────────────────

  if (isError && !data) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, backgroundColor: C.background }]}>
        <AppText variant="h2" style={{ textAlign: 'center' }}>Puzzle unavailable</AppText>
        <AppText variant="body" color="textSecondary" style={{ textAlign: 'center' }}>
          Check your connection and try again.
        </AppText>
        <AppButton
          label="Retry"
          variant="primary"
          onPress={() => void refetch()}
          style={{ marginTop: spacing['2'], minWidth: 160 }}
        />
      </View>
    );
  }

  if (isLoading || !activePuzzle) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, backgroundColor: C.background }]}>
        <ActivityIndicator size="large" color={C.primary} />
        <AppText variant="body" color="textSecondary" style={{ marginTop: spacing['3'] }}>
          Loading puzzle…
        </AppText>
      </View>
    );
  }

  // ── Layout ────────────────────────────────────────────────────────────────

  const BANNER_HEIGHT = 56;

  const milestoneConfig = milestone ? MILESTONE_CONFIG[milestone] : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: C.surface }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: C.surface, borderBottomColor: C.borderLight }]}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <AppText variant="h2" color="primary">←</AppText>
        </Pressable>
        <AppText variant="h3" style={{ flex: 1, textAlign: 'center', marginHorizontal: 4 }} numberOfLines={1}>
          {activePuzzle.theme}
        </AppText>
        <Pressable
          style={styles.hintBtn}
          onPress={handleHints}
          accessibilityRole="button"
          accessibilityLabel="Open hints menu — hints are free and unlimited"
        >
          <AppText variant="body" color="primary" style={{ fontWeight: '600' }}>Hint</AppText>
        </Pressable>
      </View>

      {/* Theme art banner */}
      <Image
        source={{ uri: activePuzzle.themeArtUrl }}
        style={[styles.banner, { height: BANNER_HEIGHT }]}
        contentFit="cover"
        transition={200}
        accessibilityIgnoresInvertColors
      />

      {/* Crossword grid — flex:1 so it takes all remaining space */}
      <View style={[styles.gridContainer, { backgroundColor: C.surface }]} onLayout={onGridContainerLayout}>
        <CrosswordGrid puzzle={activePuzzle} onCellPress={handleCellPress} maxHeight={gridContainerHeight} />
      </View>

      {/* Clue panel */}
      <CluePanel />

      {/* Keyboard — bottom safe-area padding baked in */}
      <CrosswordKeyboard bottomInset={insets.bottom} />

      {/* Milestone overlay */}
      {milestoneConfig && (
        <MilestoneCelebration
          visible={showMilestone}
          streak={currentStreak + 1}
          milestoneLabel={milestoneConfig.label}
          badgeEmoji={milestoneConfig.emoji}
          onShare={handleMilestoneShare}
          onDismiss={handleMilestoneDismiss}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    gap: spacing['3'],
    paddingHorizontal: PAGE_PADDING,
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  backBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  banner: {
    width: '100%',
  },
  gridContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
});
