/**
 * Welcome screen — first-launch only, 1 screen, skippable.
 * PRD §4.2: No input required, < 5 seconds, tap anywhere to skip.
 */
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';

export default function WelcomeScreen() {
  const handleContinue = async () => {
    await AsyncStorage.setItem('onboarding_complete', 'true');
    router.replace('/(tabs)');
  };

  return (
    <Pressable style={styles.container} onPress={() => { void handleContinue(); }}>
      <Text style={styles.title}>Crossword Chronicles</Text>
      <Text style={styles.subtitle}>A new themed puzzle every day.</Text>
      <View style={styles.cta}>
        <Text style={styles.ctaText}>Tap anywhere to play →</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blackCell,
    padding: 32,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: Colors.white,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: Colors.textMuted,
    marginTop: 12,
    textAlign: 'center',
  },
  cta: {
    marginTop: 48,
    paddingVertical: Layout.MIN_TOUCH_TARGET / 2,
    paddingHorizontal: 32,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    minHeight: Layout.MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 18,
    color: Colors.white,
    fontWeight: '600',
  },
});
