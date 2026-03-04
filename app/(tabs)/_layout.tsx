/**
 * Tab navigator layout.
 * All tabs are always accessible — no auth gates.
 *
 * PRD §4.1
 */
import { Tabs } from 'expo-router';
import { Colors } from '@/constants/colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: { height: 60, borderTopColor: Colors.border },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Today', tabBarLabel: 'Today' }}
      />
      <Tabs.Screen
        name="archive"
        options={{ title: 'Archive', tabBarLabel: 'Archive' }}
      />
      <Tabs.Screen
        name="streak"
        options={{ title: 'Streak', tabBarLabel: 'Streak' }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Settings', tabBarLabel: 'Settings' }}
      />
    </Tabs>
  );
}
