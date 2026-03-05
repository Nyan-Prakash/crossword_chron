/**
 * Archive Tab — All past puzzles, fully free, no gate.
 * Calendar grid with artwork thumbnails. List/calendar toggle.
 * PRD §4.2
 */
import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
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
import { Colors } from '@/constants/colors';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStreakStore } from '@/stores/streak.store';
import { useColors } from '@/hooks/useColors';
import { apiClient } from '@/api/client';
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

// Generate local archive items from today - 1 back 365 days
// (used as placeholder when API is unavailable)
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

// ─── Archive Item (Calendar / List) ──────────────────────────────────────────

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
        style={[styles.calCell, { width: cellSize, height: cellSize }]}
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
          <View style={[StyleSheet.absoluteFillObject, styles.calCellFallback]} />
        )}
        {isCompleted && (
          <View style={styles.completedOverlay}>
            <Text style={styles.checkmark}>✓</Text>
          </View>
        )}
        <Text style={styles.calDateLabel}>
          {item.date.slice(8)}
        </Text>
      </Pressable>
    );
  }

  // List mode
  return (
    <Pressable
      style={[styles.listRow, { backgroundColor: C.white, borderColor: C.border }]}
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
        <View style={[styles.listThumb, { backgroundColor: C.border }]} />
      )}
      <View style={styles.listInfo}>
        <Text style={[styles.listTheme, { color: C.textPrimary }]} numberOfLines={1}>
          {item.theme || '—'}
        </Text>
        <Text style={[styles.listDate, { color: C.textMuted }]}>{item.date}</Text>
      </View>
      {isCompleted ? (
        <Text style={[styles.listCheck, { color: C.correct }]}>✓</Text>
      ) : (
        <Text style={[styles.listArrow, { color: C.textMuted }]}>›</Text>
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
  const calCellSize = Math.floor((width - 32 - GAP * (COLS - 1)) / COLS);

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
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: C.surface }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: C.textPrimary }]}>Archive</Text>
        <View style={styles.toggleRow}>
          {(['calendar', 'list'] as ViewMode[]).map((m) => (
            <Pressable
              key={m}
              style={[
                styles.toggleBtn,
                { backgroundColor: C.white, borderColor: C.border },
                mode === m && { backgroundColor: C.primary, borderColor: C.primary },
              ]}
              onPress={() => setMode(m)}
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${m} view`}
              accessibilityState={{ selected: mode === m }}
            >
              <Text
                style={[
                  styles.toggleLabel,
                  { color: C.textMuted },
                  mode === m && styles.toggleLabelActive,
                ]}
              >
                {m === 'calendar' ? '⊞ Grid' : '☰ List'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={[styles.freeNote, { color: C.textMuted }]}>All puzzles free · No limits · No sign-in</Text>

      {isLoading ? (
        <View style={styles.skeletonGrid}>
          {Array.from({ length: 21 }).map((_, i) => (
            <Skeleton
              key={i}
              width={calCellSize}
              height={calCellSize}
              borderRadius={8}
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
              <ActivityIndicator color={C.primary} style={{ marginVertical: 16 }} />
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
    backgroundColor: Colors.surface,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 28,
    color: Colors.textPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  toggleLabel: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  toggleLabelActive: {
    color: Colors.white,
  },
  freeNote: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingBottom: 8,
  },
  listContent: {
    padding: 16,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 16,
  },
  // Calendar cell
  calCell: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Colors.border,
    margin: 2,
  },
  calCellFallback: {
    backgroundColor: Colors.border,
  },
  completedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 127, 55, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    fontSize: 18,
    color: Colors.white,
    fontWeight: '800',
  },
  calDateLabel: {
    position: 'absolute',
    bottom: 3,
    right: 4,
    fontSize: 10,
    color: Colors.white,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // List row
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
    minHeight: 72,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  listThumb: {
    width: 72,
    height: 72,
  },
  listInfo: {
    flex: 1,
    paddingHorizontal: 14,
    gap: 4,
  },
  listTheme: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 16,
    color: Colors.textPrimary,
  },
  listDate: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  listCheck: {
    fontSize: 20,
    color: Colors.correct,
    fontWeight: '800',
    paddingRight: 16,
  },
  listArrow: {
    fontSize: 22,
    color: Colors.textMuted,
    paddingRight: 16,
  },
});
