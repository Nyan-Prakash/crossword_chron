/**
 * Home Tab — Today's puzzle card, streak widget, stats row, tomorrow teaser.
 * PRD §4.2
 */
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTodayPuzzle } from '@/api/hooks/useTodayPuzzle';
import { useStreakStore } from '@/stores/streak.store';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { z } from 'zod';

// ─── Tomorrow teaser schema ───────────────────────────────────────────────────

const UpcomingSchema = z.object({
  puzzles: z.array(
    z.object({
      date: z.string(),
      theme: z.string(),
    })
  ),
});

function useUpcoming() {
  return useQuery({
    queryKey: ['puzzles', 'upcoming'],
    queryFn: () => apiClient.get('/puzzles/upcoming', UpcomingSchema),
    staleTime: 10 * 60 * 1000,
  });
}

// ─── Status badge ─────────────────────────────────────────────────────────────

type PuzzleStatus = 'not_started' | 'in_progress' | 'completed';

function StatusBadge({ status }: { status: PuzzleStatus }) {
  const label =
    status === 'completed'
      ? '✓ Completed'
      : status === 'in_progress'
        ? '✎ In Progress'
        : '○ Not Started';
  const bg =
    status === 'completed'
      ? Colors.correct
      : status === 'in_progress'
        ? Colors.primary
        : Colors.border;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

// ─── Stat item ────────────────────────────────────────────────────────────────

function StatItem({ value, label }: { value: number; label: string }) {
  const C = useColors();
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color: C.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: C.textMuted }]}>{label}</Text>
    </View>
  );
}

// ─── Home Screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const C = useColors();
  const { data, isLoading, isError } = useTodayPuzzle();
  const { data: upcoming } = useUpcoming();

  const currentStreak = useStreakStore((s) => s.currentStreak);
  const longestStreak = useStreakStore((s) => s.longestStreak);
  const completedDates = useStreakStore((s) => s.completedDates);

  const puzzle = data?.puzzle;
  const progress = data?.deviceProgress;
  const isOffline = isError && !data;

  const status: PuzzleStatus = progress?.isComplete
    ? 'completed'
    : (progress?.filledCells && Object.keys(progress.filledCells).length > 0)
      ? 'in_progress'
      : 'not_started';

  const tomorrowTheme = upcoming?.puzzles?.[1]?.theme ?? null;

  const handleCTA = () => {
    if (!puzzle) return;
    if (status === 'completed') {
      router.push(`/share-card/${puzzle.date}`);
    } else {
      router.push(`/puzzle/${puzzle.date}`);
    }
  };

  const ctaLabel =
    status === 'completed' ? 'Share Result' : 'Play Today\'s Puzzle';

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top, backgroundColor: C.surface }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.wordmark, { color: C.textPrimary }]}>Crossword{'\n'}Chronicles</Text>
        {isOffline && (
          <View style={[styles.offlineBadge, { backgroundColor: C.textMuted }]}>
            <Text style={styles.offlineText}>Offline</Text>
          </View>
        )}
      </View>

      {/* Today's puzzle card */}
      {isLoading ? (
        <View style={[styles.card, { backgroundColor: C.white, borderColor: C.border }]}>
          <Skeleton width={width - 48} height={200} borderRadius={12} />
          <Skeleton width="70%" height={24} style={{ marginTop: 16 }} />
          <Skeleton width="90%" height={16} style={{ marginTop: 8 }} />
        </View>
      ) : puzzle ? (
        <View style={[styles.card, { backgroundColor: C.white, borderColor: C.border }]}>
          <Image
            source={{ uri: puzzle.themeArtUrl }}
            style={styles.artwork}
            contentFit="cover"
            transition={300}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.cardBody}>
            <StatusBadge status={status} />
            <Text style={[styles.themeName, { color: C.textPrimary }]}>{puzzle.theme}</Text>
            <Text style={[styles.themeDesc, { color: C.textMuted }]} numberOfLines={2}>
              {puzzle.themeDescription}
            </Text>
            <Pressable
              style={[styles.ctaButton, { backgroundColor: C.primary }]}
              onPress={handleCTA}
              accessibilityRole="button"
              accessibilityLabel={ctaLabel}
            >
              <Text style={styles.ctaText}>{ctaLabel}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={[styles.card, styles.errorCard, { backgroundColor: C.white, borderColor: C.border }]}>
          <Text style={[styles.errorText, { color: C.textMuted }]}>Could not load today's puzzle.</Text>
        </View>
      )}

      {/* Streak widget */}
      <View style={[styles.streakWidget, { backgroundColor: C.streakLight }]}>
        <Text style={styles.flameIcon}>🔥</Text>
        <View style={styles.streakTextBlock}>
          {currentStreak > 0 ? (
            <>
              <Text style={[styles.streakNumber, { color: C.streak }]}>{currentStreak}</Text>
              <Text style={[styles.streakLabel, { color: C.streak }]}>
                {currentStreak === 1 ? 'day streak' : 'day streak'}
              </Text>
            </>
          ) : (
            <Text style={[styles.streakZeroText, { color: C.streak }]}>Start your streak today!</Text>
          )}
        </View>
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, { backgroundColor: C.white, borderColor: C.border }]}>
        <StatItem value={completedDates.length} label="Puzzles Solved" />
        <View style={[styles.statDivider, { backgroundColor: C.border }]} />
        <StatItem value={longestStreak} label="Best Streak" />
        <View style={[styles.statDivider, { backgroundColor: C.border }]} />
        <StatItem value={completedDates.length} label="Days Played" />
      </View>

      {/* Tomorrow teaser */}
      {tomorrowTheme ? (
        <View style={[styles.teaserCard, { backgroundColor: C.white, borderColor: C.border }]}>
          <Text style={[styles.teaserLabel, { color: C.textMuted }]}>TOMORROW</Text>
          <Text style={[styles.teaserTheme, { color: C.textPrimary }]}>{tomorrowTheme}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 16,
  },
  header: {
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  wordmark: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 28,
    color: Colors.textPrimary,
    lineHeight: 32,
  },
  offlineBadge: {
    backgroundColor: Colors.textMuted,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  offlineText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  artwork: {
    width: '100%',
    height: 200,
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  themeName: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 22,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  themeDesc: {
    fontSize: 15,
    color: Colors.textMuted,
    lineHeight: 20,
  },
  ctaButton: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  ctaText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  errorCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  errorText: {
    color: Colors.textMuted,
    fontSize: 15,
    textAlign: 'center',
  },
  streakWidget: {
    backgroundColor: Colors.streakLight,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
    borderColor: '#F5E4A3',
  },
  flameIcon: {
    fontSize: 40,
  },
  streakTextBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  streakNumber: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 52,
    color: Colors.streak,
    lineHeight: 56,
  },
  streakLabel: {
    fontSize: 18,
    color: Colors.streak,
    fontWeight: '600',
  },
  streakZeroText: {
    fontSize: 16,
    color: Colors.streak,
    fontWeight: '600',
    flex: 1,
  },
  statsRow: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 26,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.border,
  },
  teaserCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  teaserLabel: {
    fontSize: 11,
    letterSpacing: 1.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  teaserTheme: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 16,
    color: Colors.textPrimary,
    flex: 1,
  },
});
