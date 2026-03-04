/**
 * Archive Tab — All past puzzles, fully free, no gate.
 * PRD §4.2
 */
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';

export default function ArchiveScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Archive — All Puzzles Free</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  text: { color: Colors.textPrimary, fontSize: 18 },
});
