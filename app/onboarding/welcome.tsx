/**
 * Welcome screen — first-launch only, 1 screen, skippable.
 * Shows today's theme artwork with a warm gradient overlay.
 * PRD §4.2: No input required, < 5 seconds, tap anywhere to skip.
 */
import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LightColors } from '@/theme/colors';
import { Layout } from '@/constants/layout';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { useTodayPuzzle } from '@/api/hooks/useTodayPuzzle';

export default function WelcomeScreen() {
  const { data, isLoading } = useTodayPuzzle();

  const handleContinue = useCallback(async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    router.replace('/(tabs)');
  }, []);

  const { width, height } = useWindowDimensions();
  const themeArtUrl = data?.puzzle.themeArtUrl ?? null;

  return (
    <Pressable
      style={styles.container}
      onPress={() => { void handleContinue(); }}
      accessibilityRole="button"
      accessibilityLabel="Skip onboarding and play today's puzzle"
    >
      {/* Background: artwork or warm gradient */}
      {themeArtUrl ? (
        <Image
          source={{ uri: themeArtUrl }}
          style={[StyleSheet.absoluteFillObject, { width, height }]}
          contentFit="cover"
          transition={400}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <LinearGradient
          colors={['#2D2019', '#5C2434', '#7B2D3B']}
          style={StyleSheet.absoluteFillObject}
        />
      )}

      {/* Warm dark scrim */}
      <LinearGradient
        colors={['rgba(45,32,25,0.15)', 'rgba(45,32,25,0.75)']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Content */}
      <View style={styles.content} pointerEvents="none">
        {isLoading && (
          <ActivityIndicator color={LightColors.white} style={styles.loader} />
        )}

        <Text style={styles.title}>Crossword{'\n'}Chronicles</Text>
        <Text style={styles.tagline}>A new crossword every morning.{'\n'}Always free. Always fun.</Text>

        {data?.puzzle.theme ? (
          <View style={styles.themeBadge}>
            <Text style={styles.todayLabel}>TODAY'S THEME</Text>
            <Text style={styles.themeName}>{data.puzzle.theme}</Text>
          </View>
        ) : null}
      </View>

      {/* CTA */}
      <View style={styles.ctaWrapper} pointerEvents="none">
        <View style={styles.cta}>
          <Text style={styles.ctaText}>Let's Get Started</Text>
        </View>
        <Text style={styles.skipHint}>Tap anywhere to begin</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LightColors.blackCell,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    paddingTop: 80,
  },
  loader: {
    marginBottom: 24,
  },
  title: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 50,
    color: LightColors.white,
    textAlign: 'center',
    lineHeight: 56,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 19,
    color: 'rgba(255,255,255,0.80)',
    marginTop: spacing['4'],
    textAlign: 'center',
    letterSpacing: 0.2,
    lineHeight: 28,
  },
  themeBadge: {
    marginTop: spacing['8'],
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.xl,
    paddingHorizontal: 28,
    paddingVertical: spacing['4'],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
  },
  todayLabel: {
    fontSize: 12,
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '600',
    marginBottom: 6,
  },
  themeName: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 26,
    color: LightColors.white,
    textAlign: 'center',
  },
  ctaWrapper: {
    paddingHorizontal: 36,
    paddingBottom: 60,
    alignItems: 'center',
    gap: 16,
  },
  cta: {
    width: '100%',
    minHeight: 56,
    backgroundColor: LightColors.primary,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    shadowColor: '#2D2019',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaText: {
    fontSize: 20,
    fontWeight: '700',
    color: LightColors.white,
    letterSpacing: 0.3,
  },
  skipHint: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.45)',
  },
});
