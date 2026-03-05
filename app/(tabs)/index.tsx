/**
 * Home Tab — Today's puzzle hero, streak widget, quick stats, tomorrow teaser.
 *
 * Design: "Sunday newspaper + cozy modern"
 * - Theme artwork hero with tasteful overlay
 * - Big theme title + description
 * - Big "Play Today" CTA (52pt height)
 * - Streak badge prominent
 * - Ad-screenshot worthy layout
 *
 * PRD §4.2
 */
import React from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { Badge } from '@/components/ui/Badge';
import { Divider } from '@/components/ui/Divider';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTodayPuzzle } from '@/api/hooks/useTodayPuzzle';
import { useStreakStore } from '@/stores/streak.store';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { spacing, PAGE_PADDING } from '@/theme/spacing';
import { shadows } from '@/theme/shadows';
import { radius } from '@/theme/radius';
import { z } from 'zod';

// ─── Tomorrow teaser schema ───────────────────────────────────────────────────

const UpcomingSchema = z.object({
  upcoming: z.array(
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
  const variant = status === 'completed'
    ? 'success' as const
    : status === 'in_progress'
      ? 'info' as const
      : 'neutral' as const;

  const label = status === 'completed'
    ? '✓ Completed'
    : status === 'in_progress'
      ? '✎ In Progress'
      : 'New Puzzle';

  return <Badge label={label} variant={variant} />;
}

// ─── Stat item ────────────────────────────────────────────────────────────────

function StatItem({ value, label }: { value: number; label: string }) {
  const C = useColors();
  return (
    <View style={styles.statItem}>
      <AppText variant="h1" style={{ color: C.textPrimary }}>{value}</AppText>
      <AppText variant="caption" color="textSecondary" align="center" style={{ marginTop: 2 }}>
        {label}
      </AppText>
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

  const tomorrowTheme = upcoming?.upcoming?.[0]?.theme ?? null;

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

  const heroHeight = Math.min(width * 0.6, 280);

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top, backgroundColor: C.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <AppText variant="title" style={{ color: C.textPrimary }}>
            Crossword{'\n'}Chronicles
          </AppText>
        </View>
        {isOffline && (
          <Badge label="Offline" variant="neutral" />
        )}
      </View>

      {/* Today's puzzle — Hero card */}
      {isLoading ? (
        <AppCard noPadding>
          <Skeleton width={width - PAGE_PADDING * 2} height={heroHeight} borderRadius={0} />
          <View style={styles.cardBody}>
            <Skeleton width="60%" height={20} style={{ marginTop: spacing['4'] }} />
            <Skeleton width="85%" height={16} style={{ marginTop: spacing['2'] }} />
            <Skeleton width="100%" height={52} borderRadius={radius.lg} style={{ marginTop: spacing['4'] }} />
          </View>
        </AppCard>
      ) : puzzle ? (
        <AppCard noPadding style={shadows.md}>
          {/* Hero image with gradient overlay */}
          <View style={{ height: heroHeight }}>
            <Image
              source={{ uri: puzzle.themeArtUrl }}
              style={StyleSheet.absoluteFillObject}
              contentFit="cover"
              transition={300}
              accessibilityIgnoresInvertColors
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.45)']}
              style={StyleSheet.absoluteFillObject}
              locations={[0.3, 1]}
            />
            {/* Streak badge floats top-right on the hero */}
            {currentStreak > 0 && (
              <View style={styles.heroStreakBadge}>
                <AppText variant="caption" style={styles.heroStreakText}>
                  🔥 Day {currentStreak}
                </AppText>
              </View>
            )}
          </View>

          {/* Card body */}
          <View style={styles.cardBody}>
            <StatusBadge status={status} />

            <AppText variant="h1" style={{ marginTop: spacing['2'] }}>
              {puzzle.theme}
            </AppText>

            <AppText
              variant="body"
              color="textSecondary"
              numberOfLines={2}
              style={{ marginTop: spacing['1'] }}
            >
              {puzzle.themeDescription}
            </AppText>

            <AppButton
              label={ctaLabel}
              variant="primary"
              fullWidth
              height={52}
              onPress={handleCTA}
              style={{ marginTop: spacing['4'] }}
            />

            {status === 'in_progress' && (
              <AppButton
                label="Continue Puzzle"
                variant="ghost"
                fullWidth
                height={48}
                onPress={() => puzzle && router.push(`/puzzle/${puzzle.date}`)}
                style={{ marginTop: spacing['1'] }}
              />
            )}
          </View>
        </AppCard>
      ) : (
        <AppCard style={{ alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
          <AppText variant="body" color="textSecondary" align="center">
            Could not load today's puzzle.
          </AppText>
        </AppCard>
      )}

      {/* Streak widget */}
      <View style={[styles.streakWidget, { backgroundColor: C.streakBg, borderColor: C.streakBorder }]}>
        <AppText style={styles.flameEmoji}>🔥</AppText>
        <View style={styles.streakTextBlock}>
          {currentStreak > 0 ? (
            <>
              <AppText variant="streakHero" style={{ color: C.streakText }}>
                {currentStreak}
              </AppText>
              <AppText variant="bodyLg" style={{ color: C.streakText, fontWeight: '600' }}>
                {currentStreak === 1 ? 'day streak' : 'day streak'}
              </AppText>
            </>
          ) : (
            <AppText variant="bodyLg" style={{ color: C.streakText, fontWeight: '600' }}>
              Start your streak today!
            </AppText>
          )}
        </View>
      </View>

      {/* Stats row */}
      <AppCard>
        <View style={styles.statsRow}>
          <StatItem value={completedDates.length} label="Solved" />
          <View style={[styles.statDivider, { backgroundColor: C.borderLight }]} />
          <StatItem value={longestStreak} label="Best Streak" />
          <View style={[styles.statDivider, { backgroundColor: C.borderLight }]} />
          <StatItem value={completedDates.length} label="Days Played" />
        </View>
      </AppCard>

      {/* Tomorrow teaser */}
      {tomorrowTheme ? (
        <AppCard>
          <View style={styles.teaserRow}>
            <AppText variant="overline" style={{ letterSpacing: 1.5 }}>TOMORROW</AppText>
            <AppText variant="h3" style={{ flex: 1, marginLeft: spacing['3'] }}>
              {tomorrowTheme}
            </AppText>
          </View>
        </AppCard>
      ) : null}

      {/* Archive link */}
      <Pressable
        style={styles.archiveLink}
        onPress={() => router.push('/(tabs)/archive')}
        accessibilityRole="button"
        accessibilityLabel="View all puzzles in the archive"
      >
        <AppText variant="body" color="primary" style={{ fontWeight: '600' }}>
          View All Puzzles →
        </AppText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: PAGE_PADDING,
    paddingBottom: spacing['10'],
    gap: spacing['4'],
  },
  header: {
    paddingTop: spacing['4'],
    paddingBottom: spacing['2'],
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroStreakBadge: {
    position: 'absolute',
    top: spacing['3'],
    right: spacing['3'],
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: radius.md,
    paddingHorizontal: spacing['3'],
    paddingVertical: spacing['1'],
  },
  heroStreakText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cardBody: {
    padding: spacing['5'],
    gap: spacing['1'],
  },
  streakWidget: {
    borderRadius: radius.xl,
    padding: spacing['5'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['4'],
    borderWidth: 1,
  },
  flameEmoji: {
    fontSize: 40,
  },
  streakTextBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing['2'],
    flexWrap: 'wrap',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 36,
  },
  teaserRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  archiveLink: {
    alignItems: 'center',
    paddingVertical: spacing['3'],
    minHeight: 48,
    justifyContent: 'center',
  },
});
