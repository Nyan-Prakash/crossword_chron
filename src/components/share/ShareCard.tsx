/**
 * ShareCard — 1080×1080 off-screen capture card.
 *
 * Rendered absolutely at left: -5000 so it never appears on screen.
 * Parent passes a viewShotRef via React.forwardRef; call
 * viewShotRef.current.capture() to get a PNG URI.
 *
 * PRD §4.2, §7
 */
import React, { forwardRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import ViewShot from 'react-native-view-shot';
import { LightColors } from '@/theme/colors';
import type { Puzzle } from '@/types/puzzle';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ShareCardProps {
  puzzle: Puzzle;
  streak: number;
  hintsUsed: number;
  timeSeconds: number;
  completedDate: string; // 'YYYY-MM-DD'
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDate(dateStr: string): string {
  // 'YYYY-MM-DD' → 'March 4, 2026'
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// ─── Mini grid silhouette ─────────────────────────────────────────────────────

const CELL_SIZE = 20;
const GRID_GAP = 1;

interface MiniGridProps {
  cells: Puzzle['cells'];
}

function MiniGrid({ cells }: MiniGridProps): React.ReactElement {
  const size = cells.length; // should be 11 for daily puzzle
  return (
    <View
      style={[
        miniGridStyles.container,
        { width: size * CELL_SIZE + (size - 1) * GRID_GAP, height: size * CELL_SIZE + (size - 1) * GRID_GAP },
      ]}
    >
      {cells.map((row, r) =>
        row.map((cell, c) => {
          let bg: string;
          if (cell.isBlack) {
            bg = '#1A1A1A';
          } else if (cell.userLetter !== '') {
            bg = LightColors.white;
          } else {
            bg = 'transparent';
          }

          return (
            <View
              key={cell.id}
              style={[
                miniGridStyles.cell,
                {
                  top: r * (CELL_SIZE + GRID_GAP),
                  left: c * (CELL_SIZE + GRID_GAP),
                  backgroundColor: bg,
                  borderWidth: cell.isBlack ? 0 : 1,
                  borderColor: cell.isBlack ? 'transparent' : 'rgba(255,255,255,0.35)',
                },
              ]}
            />
          );
        })
      )}
    </View>
  );
}

const miniGridStyles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  cell: {
    position: 'absolute',
    width: CELL_SIZE,
    height: CELL_SIZE,
  },
});

// ─── ShareCard ────────────────────────────────────────────────────────────────

const CARD_SIZE = 1080;
const GOLD = '#9A6700';

export const ShareCard = forwardRef<ViewShot, ShareCardProps>(
  ({ puzzle, streak, hintsUsed, timeSeconds, completedDate }, ref) => {
    const statsLine = `${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}  ·  ${formatTime(timeSeconds)}  ·  ${formatDate(completedDate)}`;

    return (
      <View style={styles.offscreen} pointerEvents="none">
        <ViewShot
          ref={ref}
          options={{ format: 'png', quality: 1 }}
          style={styles.card}
        >
          {/* Full-bleed background artwork */}
          {puzzle.themeArtUrl ? (
            <Image
              source={{ uri: puzzle.themeArtUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.fallbackBg]} />
          )}

          {/* Dark overlay */}
          <View style={[StyleSheet.absoluteFill, styles.overlay]} />

          {/* Content layer */}
          <View style={styles.content}>
            {/* TOP-LEFT wordmark */}
            <Text style={styles.wordmark} allowFontScaling={false}>
              Crossword Chronicles
            </Text>

            {/* Theme name — upper third */}
            <View style={styles.themeContainer}>
              <Text style={styles.themeName} allowFontScaling={false} numberOfLines={2}>
                {puzzle.theme}
              </Text>
            </View>

            {/* Gold rule */}
            <View style={styles.goldRule} />

            {/* Center hero */}
            <View style={styles.heroContainer}>
              {streak >= 2 ? (
                <Text style={styles.heroStreakText} allowFontScaling={false}>
                  Day {streak}
                </Text>
              ) : (
                <Text style={styles.heroCompleteText} allowFontScaling={false}>
                  Puzzle Complete!
                </Text>
              )}
            </View>

            {/* Grid silhouette */}
            <View style={styles.gridContainer}>
              <MiniGrid cells={puzzle.cells} />
            </View>

            {/* Stats row */}
            <Text style={styles.stats} allowFontScaling={false}>
              {statsLine}
            </Text>

            {/* Footer */}
            <Text style={styles.footer} allowFontScaling={false}>
              Free at the App Store — Crossword Chronicles
            </Text>
          </View>
        </ViewShot>
      </View>
    );
  }
);

ShareCard.displayName = 'ShareCard';

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  offscreen: {
    position: 'absolute',
    left: -5000,
    top: 0,
  },
  card: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    backgroundColor: '#1A1A2E',
    overflow: 'hidden',
  },
  fallbackBg: {
    backgroundColor: '#1A1A2E',
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.40)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 72,
    paddingTop: 80,
    paddingBottom: 72,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmark: {
    alignSelf: 'flex-start',
    color: LightColors.white,
    fontSize: 24,
    fontFamily: 'PlayfairDisplay-Regular',
    letterSpacing: 0.5,
    opacity: 0.9,
  },
  themeContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  themeName: {
    color: LightColors.white,
    fontSize: 64,
    fontFamily: 'PlayfairDisplay-Bold',
    textAlign: 'center',
    lineHeight: 74,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  goldRule: {
    width: 480,
    height: 2,
    backgroundColor: GOLD,
    marginVertical: 32,
    borderRadius: 1,
  },
  heroContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStreakText: {
    color: LightColors.white,
    fontSize: 120,
    fontFamily: 'PlayfairDisplay-Bold',
    lineHeight: 130,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  heroCompleteText: {
    color: LightColors.white,
    fontSize: 80,
    fontFamily: 'PlayfairDisplay-Bold',
    textAlign: 'center',
    lineHeight: 90,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  gridContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 32,
  },
  stats: {
    color: LightColors.white,
    fontSize: 28,
    textAlign: 'center',
    letterSpacing: 0.3,
    opacity: 0.92,
  },
  footer: {
    color: LightColors.white,
    fontSize: 20,
    textAlign: 'center',
    opacity: 0.65,
    letterSpacing: 0.2,
    marginTop: 16,
  },
});
