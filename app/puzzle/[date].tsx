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
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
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
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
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
      <View style={[styles.center, { paddingTop: insets.top, backgroundColor: C.surface }]}>
        <Text style={[styles.errorTitle, { color: C.textPrimary }]}>Puzzle unavailable</Text>
        <Text style={[styles.errorSub, { color: C.textMuted }]}>Check your connection and try again.</Text>
        <Pressable
          style={[styles.retryBtn, { backgroundColor: C.primary }]}
          onPress={() => void refetch()}
          accessibilityRole="button"
          accessibilityLabel="Retry loading puzzle"
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (isLoading || !activePuzzle) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, backgroundColor: C.surface }]}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={[styles.loadingText, { color: C.textMuted }]}>Loading puzzle…</Text>
      </View>
    );
  }

  // ── Layout math ───────────────────────────────────────────────────────────

  const BANNER_HEIGHT = 80;
  const CLUE_PANEL_HEIGHT = 60;
  const KEYBOARD_HEIGHT = 220;
  const HEADER_HEIGHT = 52;
  const BOTTOM_INSET = insets.bottom;

  const gridHeight =
    screenHeight -
    insets.top -
    HEADER_HEIGHT -
    BANNER_HEIGHT -
    CLUE_PANEL_HEIGHT -
    KEYBOARD_HEIGHT -
    BOTTOM_INSET;

  const milestoneConfig = milestone ? MILESTONE_CONFIG[milestone] : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: C.white }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: C.white, borderBottomColor: C.border }]}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <Text style={[styles.backIcon, { color: C.primary }]}>←</Text>
        </Pressable>
        <Text style={[styles.headerTheme, { color: C.textPrimary }]} numberOfLines={1}>
          {activePuzzle.theme}
        </Text>
        <Pressable
          style={styles.hintBtn}
          onPress={handleHints}
          accessibilityRole="button"
          accessibilityLabel="Open hints menu — hints are free and unlimited"
        >
          <Text style={[styles.hintText, { color: C.primary }]}>Hint</Text>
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

      {/* Crossword grid */}
      <View style={[styles.gridContainer, { height: Math.max(gridHeight, 200), backgroundColor: C.white }]}>
        <CrosswordGrid puzzle={activePuzzle} onCellPress={handleCellPress} />
      </View>

      {/* Clue panel */}
      <CluePanel />

      {/* Keyboard */}
      <CrosswordKeyboard />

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
    backgroundColor: Colors.white,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    gap: 12,
    paddingHorizontal: 32,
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
  backIcon: {
    fontSize: 22,
    color: Colors.primary,
  },
  headerTheme: {
    flex: 1,
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 17,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginHorizontal: 4,
  },
  hintBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  hintText: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: '600',
  },
  banner: {
    width: '100%',
  },
  gridContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 32,
    paddingVertical: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  loadingText: {
    marginTop: 12,
    color: Colors.textMuted,
    fontSize: 15,
  },
});
