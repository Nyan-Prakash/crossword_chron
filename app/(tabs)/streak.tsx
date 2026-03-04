/**
 * Streak Tab — Streak counter, stats, and calendar heatmap.
 * PRD §4.2
 */
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { useStreakStore } from '@/stores/streak.store';

export default function StreakScreen() {
  const currentStreak = useStreakStore((s) => s.currentStreak);
  const longestStreak = useStreakStore((s) => s.longestStreak);

  return (
    <View style={styles.container}>
      <Text style={styles.streakNumber}>{currentStreak}</Text>
      <Text style={styles.label}>day streak</Text>
      <Text style={styles.sub}>Longest: {longestStreak} days</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  streakNumber: { fontSize: 72, fontWeight: 'bold', color: Colors.streak },
  label: { fontSize: 20, color: Colors.textPrimary, marginTop: 4 },
  sub: { fontSize: 14, color: Colors.textMuted, marginTop: 8 },
});
