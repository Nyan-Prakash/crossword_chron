/**
 * Archive Tab — All past puzzles, fully free, no gate.
 * Calendar grid with artwork thumbnails. List/calendar toggle.
 * Warmer copy, inviting browsing experience.
 * PRD §4.2
 */
import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { useColors } from '@/hooks/useColors';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStreakStore } from '@/stores/streak.store';
import { apiClient } from '@/api/client';
import { spacing, PAGE_PADDING } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { format, subDays } from 'date-fns';

// ─── Schema ───────────────────────────────────────────────────────────────────

const ArchivePuzzleSchema = z.object({
  date: z.string(),
  theme: z.string(),
  themeArtUrl: z.string(),
  difficulty: z.enum(['gentle', 'moderate']),
});

const ArchivePageSchema = z.object({
  puzzles: z.array(ArchivePuzzleSchema),
  nextCursor: z.string().nullable(),
});

type ArchivePuzzle = z.infer<typeof ArchivePuzzleSchema>;

function generateLocalDates(count = 365): ArchivePuzzle[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = subDays(today, i + 1);
    return {
      date: format(d, 'yyyy-MM-dd'),
      theme: '',
      themeArtUrl: '',
      difficulty: 'gentle' as const,
    };
  });
}

function useArchive() {
  return useInfiniteQuery({
    queryKey: ['archive'],
    queryFn: ({ pageParam }) =>
      apiClient.get(
        `/puzzles?limit=30${pageParam ? `&cursor=${pageParam as string}` : ''}`,
        ArchivePageSchema
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 10 * 60 * 1000,
  });
}

// ─── Archive Item ────────────────────────────────────────────────────────────

type ViewMode = 'calendar' | 'list';

interface ArchiveItemProps {
  item: ArchivePuzzle;
  isCompleted: boolean;
  mode: ViewMode;
  cellSize: number;
}

const ArchiveItem = React.memo(function ArchiveItem({
  item,
  isCompleted,
  mode,
  cellSize,
}: ArchiveItemProps) {
  const C = useColors();
  const handlePress = () => {
    router.push(`/puzzle/${item.date}`);
  };

  if (mode === 'calendar') {
    return (
      <Pressable
        style={[styles.calCell, { width: cellSize, height: cellSize, backgroundColor: C.borderLight }]}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`Puzzle for ${item.date}${isCompleted ? ', completed' : ''}`}
      >
        {item.themeArtUrl ? (
          <Image
            source={{ uri: item.themeArtUrl }}
            style={StyleSheet.absoluteFillObject}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={[StyleSheet.absoluteFillObject, { backgroundColor: C.borderLight }]} />
        )}
        {isCompleted && (
          <View style={[styles.completedOverlay, { backgroundColor: 'rgba(61, 107, 79, 0.55)' }]}>
            <AppText style={styles.checkmark}>✓</AppText>
          </View>
        )}
        <AppText style={styles.calDateLabel}>
          {item.date.slice(8)}
        </AppText>
      </Pressable>
    );
  }

  // List mode
  return (
    <Pressable
      style={[styles.listRow, { backgroundColor: C.surface, borderColor: C.borderLight }]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${item.theme || item.date} puzzle${isCompleted ? ', completed' : ''}`}
    >
      {item.themeArtUrl ? (
        <Image
          source={{ uri: item.themeArtUrl }}
          style={styles.listThumb}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View style={[styles.listThumb, { backgroundColor: C.borderLight }]} />
      )}
      <View style={styles.listInfo}>
        <AppText variant="h3" numberOfLines={1}>
          {item.theme || '—'}
        </AppText>
        <AppText variant="caption" color="textSecondary">{item.date}</AppText>
      </View>
      {isCompleted ? (
        <AppText style={[styles.listCheck, { color: C.success }]}>✓</AppText>
      ) : (
        <AppText style={[styles.listArrow, { color: C.textSecondary }]}>›</AppText>
      )}
    </Pressable>
  );
});

// ─── Archive Screen ───────────────────────────────────────────────────────────

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const C = useColors();
  const completedDates = useStreakStore((s) => s.completedDates);
  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);

  const [mode, setMode] = useState<ViewMode>('calendar');
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useArchive();

  const puzzles = useMemo(() => {
    if (!data) return generateLocalDates(365);
    return data.pages.flatMap((p) => p.puzzles);
  }, [data]);

  const GAP = 4;
  const COLS = 7;
  const calCellSize = Math.floor((width - PAGE_PADDING * 2 - GAP * (COLS - 1)) / COLS);

  const renderItem = useCallback(
    ({ item }: { item: ArchivePuzzle }) => (
      <ArchiveItem
        item={item}
        isCompleted={completedSet.has(item.date)}
        mode={mode}
        cellSize={calCellSize}
      />
    ),
    [completedSet, mode, calCellSize]
  );

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: C.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <AppText variant="title">Archive</AppText>
        <View style={styles.toggleRow}>
          {(['calendar', 'list'] as ViewMode[]).map((m) => (
            <Pressable
              key={m}
              style={[
                styles.toggleBtn,
                { backgroundColor: C.surface, borderColor: C.borderLight },
                mode === m && { backgroundColor: C.primary, borderColor: C.primary },
              ]}
              onPress={() => setMode(m)}
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${m} view`}
              accessibilityState={{ selected: mode === m }}
            >
              <AppText
                variant="caption"
                style={[
                  { fontWeight: '600', color: C.textSecondary },
                  mode === m && { color: '#FFFFFF' },
                ]}
              >
                {m === 'calendar' ? 'Grid' : 'List'}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <AppText variant="body" color="textSecondary" align="center" style={{ paddingBottom: spacing['2'], paddingHorizontal: PAGE_PADDING }}>
        Every puzzle is free, always. Take your time and enjoy.
      </AppText>

      {isLoading ? (
        <View style={styles.skeletonGrid}>
          {Array.from({ length: 21 }).map((_, i) => (
            <Skeleton
              key={i}
              width={calCellSize}
              height={calCellSize}
              borderRadius={radius.md}
            />
          ))}
        </View>
      ) : (
        <FlashList
          data={puzzles}
          renderItem={renderItem}
          keyExtractor={(item) => item.date}
          numColumns={mode === 'calendar' ? COLS : 1}
          contentContainerStyle={styles.listContent}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator color={C.primary} style={{ marginVertical: spacing['4'] }} />
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: PAGE_PADDING,
    paddingTop: spacing['5'],
    paddingBottom: spacing['3'],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing['2'],
  },
  toggleBtn: {
    paddingHorizontal: spacing['4'],
    paddingVertical: spacing['2'],
    borderRadius: radius['2xl'],
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  listContent: {
    padding: PAGE_PADDING,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: PAGE_PADDING,
  },
  // Calendar cell
  calCell: {
    borderRadius: radius.md,
    overflow: 'hidden',
    margin: 2,
  },
  completedOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  calDateLabel: {
    position: 'absolute',
    bottom: 3,
    right: 4,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // List row
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    marginBottom: spacing['2'],
    overflow: 'hidden',
    minHeight: 76,
    borderWidth: 1,
  },
  listThumb: {
    width: 76,
    height: 76,
  },
  listInfo: {
    flex: 1,
    paddingHorizontal: spacing['4'],
    gap: spacing['1'],
  },
  listCheck: {
    fontSize: 22,
    fontWeight: '800',
    paddingRight: spacing['4'],
  },
  listArrow: {
    fontSize: 24,
    paddingRight: spacing['4'],
  },
});
