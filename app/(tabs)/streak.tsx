/**
 * Streak Tab — Streak hero, stats row, 90-day heatmap, recent completions.
 * PRD §4.2, §6.3
 */
import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { format, subDays, parseISO } from 'date-fns';
import { Colors } from '@/constants/colors';
import { useStreakStore } from '@/stores/streak.store';
import { useColors } from '@/hooks/useColors';
import { getStreakMessage, getMilestone } from '@/lib/streak-utils';
import type { MilestoneType } from '@/types/streak';

// ─── Milestone badge config ───────────────────────────────────────────────────

const MILESTONE_LABELS: Record<MilestoneType, string> = {
  3:   '🔥 3-Day',
  7:   '🌟 1 Week',
  14:  '⭐ 2 Weeks',
  30:  '🏆 30 Days',
  60:  '💎 60 Days',
  100: '🎯 100 Days',
  365: '👑 Year One',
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
  return (
    <Pressable
      onPress={() => router.push(`/puzzle/${date}`)}
      style={[
        styles.heatCell,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor: isCompleted
            ? Colors.primary
            : Colors.border,
          borderWidth: isToday ? 2 : 0,
          borderColor: isToday ? Colors.streak : 'transparent',
          opacity: isCompleted ? 1 : 0.45,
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
      return format(parseISO(date), 'MMM d, yyyy');
    } catch {
      return date;
    }
  }, [date]);

  return (
    <Pressable
      style={[styles.recentRow, { borderBottomColor: C.border }]}
      onPress={() => router.push(`/puzzle/${date}`)}
      accessibilityRole="button"
      accessibilityLabel={`Open puzzle for ${label}`}
    >
      <Text style={[styles.recentDate, { color: C.textPrimary }]}>{label}</Text>
      <Text style={[styles.recentArrow, { color: C.textMuted }]}>›</Text>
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

  // Build 90-day heatmap data (7 cols × 13 rows = 91 days, show 90)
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
  const cellSize = Math.floor((width - 32 - GAP * (COLS - 1)) / COLS);

  // Last 7 completions
  const recentSeven = useMemo(
    () => [...completedDates].sort().reverse().slice(0, 7),
    [completedDates]
  );

  const isEmpty = completedDates.length === 0;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top, backgroundColor: C.surface }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <View style={styles.hero}>
        <Text style={styles.flameIcon}>🔥</Text>
        {currentStreak > 0 ? (
          <>
            <Text style={[styles.streakNumber, { color: C.streak }]}>{currentStreak}</Text>
            <Text style={[styles.streakUnit, { color: C.streak }]}>
              {currentStreak === 1 ? 'day' : 'days'} in a row
            </Text>
          </>
        ) : (
          <Text style={[styles.emptyHero, { color: C.textMuted }]}>Play today to start your streak!</Text>
        )}
        {milestone ? (
          <View style={[styles.milestoneBadge, { backgroundColor: C.streakLight }]}>
            <Text style={[styles.milestoneText, { color: C.streak }]}>{MILESTONE_LABELS[milestone]}</Text>
          </View>
        ) : null}
        <Text style={[styles.streakMessage, { color: C.textMuted }]}>{streakMessage}</Text>
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, { backgroundColor: C.white, borderColor: C.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: C.textPrimary }]}>{currentStreak}</Text>
          <Text style={[styles.statLabel, { color: C.textMuted }]}>Current{'\n'}Streak</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: C.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: C.textPrimary }]}>{longestStreak}</Text>
          <Text style={[styles.statLabel, { color: C.textMuted }]}>Longest{'\n'}Streak</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: C.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: C.textPrimary }]}>{totalSolved}</Text>
          <Text style={[styles.statLabel, { color: C.textMuted }]}>Total{'\n'}Solved</Text>
        </View>
      </View>

      {/* 90-day heatmap */}
      <View style={[styles.section, { backgroundColor: C.white, borderColor: C.border }]}>
        <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Last 90 Days</Text>
        {isEmpty ? (
          <Text style={[styles.emptyState, { color: C.textMuted }]}>
            Your completed puzzles will appear here.
          </Text>
        ) : (
          <View style={styles.heatmapGrid}>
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
        <View style={styles.heatmapLegend}>
          <View style={[styles.legendDot, { backgroundColor: C.border }]} />
          <Text style={[styles.legendText, { color: C.textMuted }]}>Not played</Text>
          <View style={[styles.legendDot, { backgroundColor: C.primary }]} />
          <Text style={[styles.legendText, { color: C.textMuted }]}>Completed</Text>
        </View>
      </View>

      {/* Recent completions */}
      <View style={[styles.section, { backgroundColor: C.white, borderColor: C.border }]}>
        <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Recent Completions</Text>
        {recentSeven.length === 0 ? (
          <Text style={[styles.emptyState, { color: C.textMuted }]}>
            Play your first puzzle to start your streak!
          </Text>
        ) : (
          recentSeven.map((d) => <RecentRow key={d} date={d} />)
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 16,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 4,
  },
  flameIcon: {
    fontSize: 48,
  },
  streakNumber: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 80,
    color: Colors.streak,
    lineHeight: 88,
  },
  streakUnit: {
    fontSize: 20,
    color: Colors.streak,
    fontWeight: '600',
  },
  emptyHero: {
    fontSize: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  milestoneBadge: {
    marginTop: 8,
    backgroundColor: Colors.streakLight,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#F5E4A3',
  },
  milestoneText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.streak,
  },
  streakMessage: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 24,
    marginTop: 8,
    lineHeight: 21,
  },
  statsRow: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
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
    fontSize: 32,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  statDivider: {
    width: 1,
    height: 48,
    backgroundColor: Colors.border,
  },
  section: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 18,
    color: Colors.textPrimary,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  heatCell: {
    borderRadius: 3,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginRight: 10,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 48,
  },
  recentDate: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  recentArrow: {
    fontSize: 20,
    color: Colors.textMuted,
  },
  emptyState: {
    fontSize: 15,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
