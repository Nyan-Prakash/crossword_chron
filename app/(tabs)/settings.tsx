/**
 * Settings Tab — Font size, high contrast, notifications, dark mode.
 * No account section — no auth in this app.
 * PRD §4.2
 */
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Settings</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  text: { color: Colors.textPrimary, fontSize: 18 },
});
