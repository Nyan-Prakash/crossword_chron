/**
 * Share card preview & share modal.
 *
 * Layout (top → bottom):
 *  1. Header: 'Your Result' + X close button
 *  2. Screen-size preview card (visual, not the captured one)
 *  3. 'Share Result'   primary button
 *  4. 'Save to Photos' secondary button
 *  5. 'Copy App Link'  text button
 *
 * Off-screen <ShareCard /> is rendered here with viewShotRef attached.
 * On share / save actions the 1080×1080 PNG is captured from viewShot.
 *
 * PRD §4.2, §7
 */
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Paths, File as FSFile } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as Clipboard from 'expo-clipboard';
import ViewShot from 'react-native-view-shot';
import { LightColors } from '@/theme/colors';
import { useColors } from '@/hooks/useColors';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/Toast';
import { ShareCard } from '@/components/share/ShareCard';
import { spacing, PAGE_PADDING } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { usePuzzleByDate } from '@/api/hooks/usePuzzleByDate';
import { useStreakStore } from '@/stores/streak.store';

// ─── Constants ────────────────────────────────────────────────────────────────

const APP_STORE_URL = 'https://apps.apple.com/app/crossword-chronicles';
const GOLD = '#9A6700';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// ─── Preview card (simplified, screen-rendered) ───────────────────────────────

interface PreviewCardProps {
  themeArtUrl: string;
  theme: string;
  streak: number;
  hintsUsed: number;
  timeSeconds: number;
  completedDate: string;
  cardWidth: number;
}

function PreviewCard({
  themeArtUrl,
  theme,
  streak,
  hintsUsed,
  timeSeconds,
  completedDate,
  cardWidth,
}: PreviewCardProps): React.ReactElement {
  const statsLine = `${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}  ·  ${formatTime(timeSeconds)}  ·  ${formatDate(completedDate)}`;

  return (
    <View style={[previewStyles.card, { width: cardWidth, height: cardWidth }]}>
      {themeArtUrl ? (
        <Image
          source={{ uri: themeArtUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, previewStyles.fallbackBg]} />
      )}
      <View style={[StyleSheet.absoluteFill, previewStyles.overlay]} />

      <View style={previewStyles.content}>
        <Text style={previewStyles.wordmark} allowFontScaling={false} numberOfLines={1}>
          Crossword Chronicles
        </Text>

        <Text style={previewStyles.themeName} allowFontScaling={false} numberOfLines={2}>
          {theme}
        </Text>

        <View style={previewStyles.goldRule} />

        {streak >= 2 ? (
          <Text style={previewStyles.heroStreak} allowFontScaling={false}>
            Day {streak}
          </Text>
        ) : (
          <Text style={previewStyles.heroComplete} allowFontScaling={false}>
            Puzzle Complete!
          </Text>
        )}

        <Text style={previewStyles.stats} allowFontScaling={false} numberOfLines={1}>
          {statsLine}
        </Text>

        <Text style={previewStyles.footer} allowFontScaling={false} numberOfLines={1}>
          Free at the App Store — Crossword Chronicles
        </Text>
      </View>
    </View>
  );
}

const previewStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1A1A2E',
  },
  fallbackBg: {
    backgroundColor: '#1A1A2E',
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 18,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmark: {
    alignSelf: 'flex-start',
    color: LightColors.white,
    fontSize: 11,
    fontFamily: 'PlayfairDisplay-Regular',
    opacity: 0.9,
  },
  themeName: {
    color: LightColors.white,
    fontSize: 22,
    fontFamily: 'PlayfairDisplay-Bold',
    textAlign: 'center',
    lineHeight: 26,
    marginTop: 8,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  goldRule: {
    width: '60%',
    height: 1.5,
    backgroundColor: GOLD,
    marginVertical: 10,
    borderRadius: 1,
  },
  heroStreak: {
    color: LightColors.white,
    fontSize: 52,
    fontFamily: 'PlayfairDisplay-Bold',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  heroComplete: {
    color: LightColors.white,
    fontSize: 26,
    fontFamily: 'PlayfairDisplay-Bold',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  stats: {
    color: LightColors.white,
    fontSize: 11,
    textAlign: 'center',
    opacity: 0.9,
    letterSpacing: 0.2,
  },
  footer: {
    color: LightColors.white,
    fontSize: 9,
    textAlign: 'center',
    opacity: 0.6,
  },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ShareCardScreen(): React.ReactElement {
  const { date } = useLocalSearchParams<{ date: string }>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const { data, isLoading } = usePuzzleByDate(date ?? '');
  const currentStreak = useStreakStore((s) => s.currentStreak);

  const viewShotRef = useRef<ViewShot>(null);
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Derive stats from device progress
  const hintsUsed = data?.deviceProgress?.hintsUsed ?? 0;
  const timeSeconds = data?.deviceProgress?.timeSeconds ?? 0;
  const completedDate = data?.deviceProgress?.completedAt
    ? data.deviceProgress.completedAt.slice(0, 10)
    : (date ?? '');

  // Card preview width = screen width minus horizontal padding
  const CARD_PADDING = 24;
  const cardWidth = screenWidth - CARD_PADDING * 2;

  // ── Capture helper ──────────────────────────────────────────────────────────

  async function captureCard(): Promise<string> {
    if (!viewShotRef.current) throw new Error('ViewShot ref not ready');
    const uri = await viewShotRef.current.capture!();
    // Copy captured image to a stable cache path
    const dest = new FSFile(Paths.cache, 'share-card.png');
    const src = new FSFile(uri);
    src.copy(dest);
    return dest.uri;
  }

  // ── Share Result ────────────────────────────────────────────────────────────

  async function handleShare(): Promise<void> {
    if (!data) return;
    setSharing(true);
    try {
      const filePath = await captureCard();
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(filePath, { mimeType: 'image/png' });
      } else {
        showToast({ message: 'Sharing is not available on this device', type: 'error' });
      }
    } catch (_err) {
      showToast({ message: 'Could not share card', type: 'error' });
    } finally {
      setSharing(false);
    }
  }

  // ── Save to Photos ──────────────────────────────────────────────────────────

  async function handleSaveToPhotos(): Promise<void> {
    if (!data) return;
    setSaving(true);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        showToast({ message: 'Photos permission required', type: 'error' });
        return;
      }
      const filePath = await captureCard();
      await MediaLibrary.saveToLibraryAsync(filePath);
      showToast({ message: 'Saved to your photos! 📸', type: 'success' });
    } catch (_err) {
      showToast({ message: 'Could not save to photos', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  // ── Copy App Link ───────────────────────────────────────────────────────────

  async function handleCopyLink(): Promise<void> {
    await Clipboard.setStringAsync(APP_STORE_URL);
    showToast({ message: 'Link copied!', type: 'success' });
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <AppText variant="h3">Your Result</AppText>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.closeButton}
        >
          <AppText variant="body" color="textPrimary" style={{ fontWeight: '600' }}>✕</AppText>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {isLoading || !data ? (
          <View style={[styles.previewPlaceholder, { width: cardWidth, height: cardWidth }]}>
            <ActivityIndicator size="large" color={LightColors.primary} />
          </View>
        ) : (
          <PreviewCard
            themeArtUrl={data.puzzle.themeArtUrl}
            theme={data.puzzle.theme}
            streak={currentStreak}
            hintsUsed={hintsUsed}
            timeSeconds={timeSeconds ?? 0}
            completedDate={completedDate}
            cardWidth={cardWidth}
          />
        )}

        {/* ── Action buttons ── */}
        <View style={styles.actions}>
          <AppButton
            label="Share Result"
            variant="primary"
            loading={sharing}
            disabled={!data || saving}
            onPress={() => { void handleShare(); }}
            style={styles.primaryBtn}
          />

          <AppButton
            label="Save to Photos"
            variant="secondary"
            loading={saving}
            disabled={!data || sharing}
            onPress={() => { void handleSaveToPhotos(); }}
            style={styles.secondaryBtn}
          />

          <Pressable
            onPress={() => { void handleCopyLink(); }}
            disabled={sharing || saving}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Copy App Link"
            style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}
          >
            <AppText variant="body" color="primary" style={{ fontWeight: '500' }}>Copy App Link</AppText>
          </Pressable>
        </View>
      </ScrollView>

      {/* ── Off-screen ShareCard for high-res capture ── */}
      {data && (
        <ShareCard
          ref={viewShotRef}
          puzzle={data.puzzle}
          streak={currentStreak}
          hintsUsed={hintsUsed}
          timeSeconds={timeSeconds ?? 0}
          completedDate={completedDate}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LightColors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LightColors.border,
    backgroundColor: LightColors.background,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'PlayfairDisplay-Bold',
    color: LightColors.textPrimary,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: LightColors.border,
  },
  closeIcon: {
    fontSize: 16,
    color: LightColors.textPrimary,
    fontWeight: '600',
  },
  scrollContent: {
    alignItems: 'center',
    paddingTop: 24,
    paddingHorizontal: 24,
    gap: 24,
  },
  previewPlaceholder: {
    borderRadius: 16,
    backgroundColor: LightColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    width: '100%',
    gap: 14,
    alignItems: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 52,
    borderRadius: 10,
  },
  secondaryBtn: {
    width: '100%',
    height: 52,
    borderRadius: 10,
  },
  textBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBtnPressed: {
    opacity: 0.5,
  },
  textBtnLabel: {
    fontSize: 16,
    color: LightColors.primary,
    fontWeight: '500',
  },
});
