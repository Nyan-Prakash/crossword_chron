/**
 * Streak Tab — Streak hero, stats row, 90-day heatmap, recent completions.
 * Warmer, more celebratory design with encouraging language.
 * PRD §4.2, §6.3
 */
import React, { useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { format, subDays, parseISO } from 'date-fns';
import { useColors } from '@/hooks/useColors';
import { AppText } from '@/components/ui/AppText';
import { AppCard } from '@/components/ui/AppCard';
import { Badge } from '@/components/ui/Badge';
import { Divider } from '@/components/ui/Divider';
import { useStreakStore } from '@/stores/streak.store';
import { getStreakMessage, getMilestone } from '@/lib/streak-utils';
import { spacing, PAGE_PADDING } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import type { MilestoneType } from '@/types/streak';

// ─── Milestone badge config ───────────────────────────────────────────────────

const MILESTONE_LABELS: Record<MilestoneType, string> = {
  3:   '3-Day Streak',
  7:   '1 Week',
  14:  '2 Weeks',
  30:  '30 Days',
  60:  '60 Days',
  100: '100 Days',
  365: 'Year One',
};

// ─── Heatmap cell ─────────────────────────────────────────────────────────────

interface HeatmapCellProps {
  date: string;
  isCompleted: boolean;
  isToday: boolean;
  cellSize: number;
}

const HeatmapCell = React.memo(function HeatmapCell({
  date,
  isCompleted,
  isToday,
  cellSize,
}: HeatmapCellProps) {
  const C = useColors();
  return (
    <Pressable
      onPress={() => router.push(`/puzzle/${date}`)}
      style={[
        styles.heatCell,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor: isCompleted ? C.primary : C.borderLight,
          borderWidth: isToday ? 2 : 0,
          borderColor: isToday ? C.streakText : 'transparent',
          opacity: isCompleted ? 1 : 0.4,
        },
      ]}
      accessibilityLabel={`${date}${isCompleted ? ', completed' : ''}`}
    />
  );
});

// ─── Recent completion row ────────────────────────────────────────────────────

interface RecentRowProps {
  date: string;
}

function RecentRow({ date }: RecentRowProps) {
  const C = useColors();
  const label = useMemo(() => {
    try {
      return format(parseISO(date), 'EEEE, MMM d');
    } catch {
      return date;
    }
  }, [date]);

  return (
    <Pressable
      style={[styles.recentRow, { borderBottomColor: C.borderLight }]}
      onPress={() => router.push(`/puzzle/${date}`)}
      accessibilityRole="button"
      accessibilityLabel={`Open puzzle for ${label}`}
    >
      <AppText variant="body">{label}</AppText>
      <AppText variant="body" color="textSecondary">›</AppText>
    </Pressable>
  );
}

// ─── Streak Screen ────────────────────────────────────────────────────────────

export default function StreakScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const C = useColors();
  const currentStreak = useStreakStore((s) => s.currentStreak);
  const longestStreak = useStreakStore((s) => s.longestStreak);
  const completedDates = useStreakStore((s) => s.completedDates);
  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);

  const streakMessage = getStreakMessage(currentStreak);
  const milestone = getMilestone(currentStreak);
  const totalSolved = completedDates.length;

  // Build 90-day heatmap data
  const HEATMAP_DAYS = 90;
  const COLS = 7;
  const today = format(new Date(), 'yyyy-MM-dd');

  const heatmapDates = useMemo(() => {
    return Array.from({ length: HEATMAP_DAYS }, (_, i) => {
      const d = subDays(new Date(), HEATMAP_DAYS - 1 - i);
      return format(d, 'yyyy-MM-dd');
    });
  }, []);

  const GAP = 4;
  const cellSize = Math.floor((width - PAGE_PADDING * 2 - spacing['10'] - GAP * (COLS - 1)) / COLS);

  // Last 7 completions
  const recentSeven = useMemo(
    () => [...completedDates].sort().reverse().slice(0, 7),
    [completedDates]
  );

  const isEmpty = completedDates.length === 0;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top, backgroundColor: C.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Title */}
      <AppText variant="title" style={{ paddingTop: spacing['5'] }}>
        Your Streak
      </AppText>

      {/* Hero — warm streak display */}
      <View style={[styles.hero, { backgroundColor: C.streakBg, borderColor: C.streakBorder }]}>
        {currentStreak > 0 ? (
          <>
            <AppText variant="streakHero" style={{ color: C.streakText }}>
              {currentStreak}
            </AppText>
            <AppText variant="h2" style={{ color: C.streakText }}>
              {currentStreak === 1 ? 'day in a row' : 'days in a row'}
            </AppText>
          </>
        ) : (
          <AppText variant="h2" color="textSecondary" align="center" style={{ marginTop: spacing['2'] }}>
            Play today to start{'\n'}your streak!
          </AppText>
        )}
        {milestone ? (
          <Badge
            label={MILESTONE_LABELS[milestone]}
            variant="streak"
            style={{ marginTop: spacing['3'] }}
          />
        ) : null}
        <AppText variant="body" color="textSecondary" align="center" style={{ marginTop: spacing['3'], paddingHorizontal: spacing['4'] }}>
          {streakMessage}
        </AppText>
      </View>

      {/* Stats row */}
      <AppCard>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <AppText variant="h1">{currentStreak}</AppText>
            <AppText variant="caption" color="textSecondary" align="center" style={{ marginTop: spacing['1'] }}>
              Current{'\n'}Streak
            </AppText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: C.borderLight }]} />
          <View style={styles.statItem}>
            <AppText variant="h1">{longestStreak}</AppText>
            <AppText variant="caption" color="textSecondary" align="center" style={{ marginTop: spacing['1'] }}>
              Personal{'\n'}Best
            </AppText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: C.borderLight }]} />
          <View style={styles.statItem}>
            <AppText variant="h1">{totalSolved}</AppText>
            <AppText variant="caption" color="textSecondary" align="center" style={{ marginTop: spacing['1'] }}>
              Total{'\n'}Solved
            </AppText>
          </View>
        </View>
      </AppCard>

      {/* 90-day heatmap */}
      <AppCard>
        <AppText variant="h3">Your Last 90 Days</AppText>
        <AppText variant="caption" color="textSecondary" style={{ marginTop: spacing['1'] }}>
          Every filled square is a puzzle you conquered.
        </AppText>
        {isEmpty ? (
          <AppText variant="body" color="textSecondary" align="center" style={{ paddingVertical: spacing['4'] }}>
            Your completed puzzles will appear here.
          </AppText>
        ) : (
          <View style={[styles.heatmapGrid, { marginTop: spacing['3'] }]}>
            {heatmapDates.map((d) => (
              <HeatmapCell
                key={d}
                date={d}
                isCompleted={completedSet.has(d)}
                isToday={d === today}
                cellSize={cellSize}
              />
            ))}
          </View>
        )}
        <View style={[styles.heatmapLegend, { marginTop: spacing['3'] }]}>
          <View style={[styles.legendDot, { backgroundColor: C.borderLight }]} />
          <AppText variant="caption" color="textSecondary">Not played</AppText>
          <View style={[styles.legendDot, { backgroundColor: C.primary, marginLeft: spacing['3'] }]} />
          <AppText variant="caption" color="textSecondary">Completed</AppText>
        </View>
      </AppCard>

      {/* Recent completions */}
      <AppCard>
        <AppText variant="h3">Recent Completions</AppText>
        {recentSeven.length === 0 ? (
          <AppText variant="body" color="textSecondary" align="center" style={{ paddingVertical: spacing['4'] }}>
            Complete your first puzzle to see it here!
          </AppText>
        ) : (
          <>
            <Divider spacing={spacing['2']} />
            {recentSeven.map((d) => <RecentRow key={d} date={d} />)}
          </>
        )}
      </AppCard>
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
  hero: {
    alignItems: 'center',
    paddingVertical: spacing['8'],
    paddingHorizontal: spacing['5'],
    gap: spacing['1'],
    borderRadius: radius.xl,
    borderWidth: 1,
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
    height: spacing['12'],
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  heatCell: {
    borderRadius: 4,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['2'],
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing['3'],
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
  },
});
