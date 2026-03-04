/**
 * Full-screen puzzle view modal.
 * PRD §4.2
 */
import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Colors } from '@/constants/colors';

export default function PuzzleScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Puzzle: {date}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  text: { color: Colors.textPrimary, fontSize: 18 },
});
