/**
 * Settings Tab — Font size, high contrast, dark mode, notifications, about.
 * NO account section. NO sign-in. NO subscription.
 * PRD §4.2, §8.2
 */
import React, { useCallback } from 'react';
import {
  View,
  Text,
  Switch,
  Pressable,
  StyleSheet,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import * as Application from 'expo-application';
import * as Sharing from 'expo-sharing';
import { Colors } from '@/constants/colors';
import { useSettingsStore, type FontSize } from '@/stores/settings.store';
import { useDeviceStore } from '@/stores/device.store';
import { useColors } from '@/hooks/useColors';
import { apiClient } from '@/api/client';

// ─── Row component ────────────────────────────────────────────────────────────

interface RowProps {
  label: string;
  accessibilityLabel?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  first?: boolean;
  last?: boolean;
}

function Row({ label, accessibilityLabel, right, onPress, first, last }: RowProps) {
  const C = useColors();
  const inner = (
    <View
      style={[
        styles.row,
        first && styles.rowFirst,
        last && styles.rowLast,
        !last && { ...styles.rowBorder, borderBottomColor: C.border },
      ]}
    >
      <Text style={[styles.rowLabel, { color: C.textPrimary }]}>{label}</Text>
      {right ?? (onPress ? <Text style={[styles.rowChevron, { color: C.textMuted }]}>›</Text> : null)}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={styles.rowPressable}
      >
        {inner}
      </Pressable>
    );
  }
  return inner;
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const C = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: C.textMuted }]}>{title}</Text>
      <View style={[styles.sectionCard, { backgroundColor: C.white, borderColor: C.border }]}>{children}</View>
    </View>
  );
}

// ─── Font Size Segment ────────────────────────────────────────────────────────

const FONT_SIZES: { key: FontSize; label: string }[] = [
  { key: 'sm', label: 'S' },
  { key: 'md', label: 'M' },
  { key: 'lg', label: 'L' },
  { key: 'xl', label: 'XL' },
];

function FontSizeControl() {
  const fontSize = useSettingsStore((s) => s.fontSize);
  const setFontSize = useSettingsStore((s) => s.setFontSize);
  const C = useColors();

  return (
    <View style={styles.segmentRow}>
      {FONT_SIZES.map(({ key, label }) => (
        <Pressable
          key={key}
          style={[
            styles.segment,
            { backgroundColor: C.surface, borderColor: C.border },
            fontSize === key && { backgroundColor: C.primary, borderColor: C.primary },
          ]}
          onPress={() => setFontSize(key)}
          accessibilityRole="radio"
          accessibilityLabel={`Font size ${label}`}
          accessibilityState={{ selected: fontSize === key }}
        >
          <Text style={[
            styles.segmentLabel,
            { color: C.textMuted },
            fontSize === key && styles.segmentLabelActive,
          ]}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Settings Screen ──────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const C = useColors();
  const highContrast = useSettingsStore((s) => s.highContrast);
  const isDarkMode = useSettingsStore((s) => s.isDarkMode);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setHighContrast = useSettingsStore((s) => s.setHighContrast);
  const setDarkMode = useSettingsStore((s) => s.setDarkMode);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const deviceId = useDeviceStore((s) => s.deviceId);

  const handleNotificationsToggle = useCallback(
    async (value: boolean) => {
      if (value) {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Notifications disabled',
            'Enable notifications in your device Settings to get daily puzzle reminders.',
            [{ text: 'OK' }]
          );
          return;
        }
        try {
          const token = await Notifications.getExpoPushTokenAsync();
          if (deviceId) {
            void apiClient.post('/notifications/token', { token: token.data });
          }
        } catch {
          // Push token unavailable in simulator — ignore
        }
      }
      setNotificationsEnabled(value);
    },
    [deviceId, setNotificationsEnabled]
  );

  const handleRateApp = useCallback(() => {
    // iOS App Store link (replace XXXXXXXXXX with actual App Store ID)
    void Linking.openURL('itms-apps://itunes.apple.com/app/idXXXXXXXXXX?action=write-review');
  }, []);

  const handleShareApp = useCallback(async () => {
    const appStoreUrl = 'https://apps.apple.com/app/crossword-chronicles/idXXXXXXXXXX';
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(appStoreUrl, {
        dialogTitle: 'Share Crossword Chronicles',
      });
    } else {
      void Linking.openURL(appStoreUrl);
    }
  }, []);

  const handlePrivacyPolicy = useCallback(() => {
    void Linking.openURL('https://crosswordchronicles.com/privacy');
  }, []);

  const appVersion = Application.nativeApplicationVersion ?? '1.0.0';

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top, backgroundColor: C.surface }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: C.textPrimary }]}>Settings</Text>

      {/* Display */}
      <Section title="Display">
        <Row label="Font Size" first />
        <View style={[styles.fontSizeRow, { borderBottomColor: C.border }]}>
          <FontSizeControl />
        </View>
        <Row
          label="High Contrast"
          right={
            <Switch
              value={highContrast}
              onValueChange={setHighContrast}
              trackColor={{ true: C.primary }}
              accessibilityLabel="Toggle high contrast mode"
            />
          }
        />
        <Row
          label="Dark Mode"
          last
          right={
            <Switch
              value={isDarkMode}
              onValueChange={setDarkMode}
              trackColor={{ true: C.primary }}
              accessibilityLabel="Toggle dark mode"
            />
          }
        />
      </Section>

      {/* Notifications */}
      <Section title="Notifications">
        <Row
          label="Daily Puzzle Reminder"
          first
          last
          right={
            <Switch
              value={notificationsEnabled}
              onValueChange={(v) => { void handleNotificationsToggle(v); }}
              trackColor={{ true: C.primary }}
              accessibilityLabel="Toggle daily puzzle notifications"
            />
          }
        />
      </Section>

      {/* About */}
      <Section title="About">
        <Row
          label="Rate the App"
          first
          onPress={handleRateApp}
        />
        <Row
          label="Share the App"
          onPress={() => { void handleShareApp(); }}
        />
        <Row
          label="Privacy Policy"
          onPress={handlePrivacyPolicy}
        />
        <Row
          label="Version"
          last
          right={<Text style={[styles.versionText, { color: C.textMuted }]}>{appVersion}</Text>}
        />
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 48,
  },
  pageTitle: {
    fontFamily: 'PlayfairDisplay-Bold',
    fontSize: 28,
    color: Colors.textPrimary,
    paddingTop: 16,
    paddingBottom: 8,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
    paddingLeft: 4,
  },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 52,
    paddingVertical: 4,
  },
  rowPressable: {
    // ensures the Pressable does not shrink below row height
  },
  rowFirst: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  rowLast: {
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowLabel: {
    fontSize: 16,
    color: Colors.textPrimary,
    flex: 1,
  },
  rowChevron: {
    fontSize: 22,
    color: Colors.textMuted,
  },
  fontSizeRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  segmentLabelActive: {
    color: Colors.white,
  },
  versionText: {
    fontSize: 15,
    color: Colors.textMuted,
  },
});
