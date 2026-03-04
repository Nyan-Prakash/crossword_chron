/**
 * Welcome screen — first-launch only, 1 screen, skippable.
 * Shows today's theme artwork with a gradient overlay.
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
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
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
      {/* Background: artwork or gradient */}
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
          colors={['#0D1117', '#1B3A6B', '#0969DA']}
          style={StyleSheet.absoluteFillObject}
        />
      )}

      {/* Dark scrim */}
      <LinearGradient
        colors={['rgba(0,0,0,0.2)', 'rgba(0,0,0,0.75)']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Content */}
      <View style={styles.content} pointerEvents="none">
        {isLoading && (
          <ActivityIndicator color={Colors.white} style={styles.loader} />
        )}

        <Text style={styles.title}>Crossword{'\n'}Chronicles</Text>
        <Text style={styles.tagline}>A new crossword every morning.</Text>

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
          <Text style={styles.ctaText}>Play Today's Puzzle</Text>
        </View>
        <Text style={styles.skipHint}>Tap anywhere to skip</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.blackCell,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 80,
  },
  loader: {
    marginBottom: 24,
  },
  title: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 48,
    color: Colors.white,
    textAlign: 'center',
    lineHeight: 54,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 20,
    color: 'rgba(255,255,255,0.80)',
    marginTop: 16,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  themeBadge: {
    marginTop: 40,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
  },
  todayLabel: {
    fontSize: 11,
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.60)',
    fontWeight: '600',
    marginBottom: 6,
  },
  themeName: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 24,
    color: Colors.white,
    textAlign: 'center',
  },
  ctaWrapper: {
    paddingHorizontal: 32,
    paddingBottom: 56,
    alignItems: 'center',
    gap: 14,
  },
  cta: {
    width: '100%',
    minHeight: 52,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  ctaText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 0.3,
  },
  skipHint: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.50)',
  },
});
