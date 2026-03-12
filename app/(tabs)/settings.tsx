/**
 * Settings Tab — Font size, high contrast, dark mode, notifications, about.
 * NO account section. NO sign-in. NO subscription.
 * Warmer, friendlier tone throughout.
 * PRD §4.2, §8.2
 */
import React, { useCallback } from 'react';
import {
  View,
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
import { useColors } from '@/hooks/useColors';
import { AppText } from '@/components/ui/AppText';
import { useSettingsStore, type FontSize } from '@/stores/settings.store';
import { useDeviceStore } from '@/stores/device.store';
import { apiClient } from '@/api/client';
import { spacing, PAGE_PADDING } from '@/theme/spacing';
import { radius } from '@/theme/radius';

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
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.borderLight },
      ]}
    >
      <AppText variant="bodyLg">{label}</AppText>
      {right ?? (onPress ? <AppText variant="bodyLg" color="textSecondary">›</AppText> : null)}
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
      <AppText variant="overline" style={{ paddingLeft: spacing['1'], marginBottom: spacing['2'] }}>
        {title}
      </AppText>
      <View style={[styles.sectionCard, { backgroundColor: C.surface, borderColor: C.borderLight }]}>
        {children}
      </View>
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
            { backgroundColor: C.background, borderColor: C.borderLight },
            fontSize === key && { backgroundColor: C.primary, borderColor: C.primary },
          ]}
          onPress={() => setFontSize(key)}
          accessibilityRole="radio"
          accessibilityLabel={`Font size ${label}`}
          accessibilityState={{ selected: fontSize === key }}
        >
          <AppText
            variant="body"
            style={[
              { fontWeight: '700', color: C.textSecondary },
              fontSize === key && { color: '#FFFFFF' },
            ]}
          >
            {label}
          </AppText>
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
  const largeKeyboard = useSettingsStore((s) => s.largeKeyboard);
  const setHighContrast = useSettingsStore((s) => s.setHighContrast);
  const setDarkMode = useSettingsStore((s) => s.setDarkMode);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const setLargeKeyboard = useSettingsStore((s) => s.setLargeKeyboard);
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
      style={[styles.container, { paddingTop: insets.top, backgroundColor: C.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <AppText variant="title" style={{ paddingTop: spacing['5'], paddingBottom: spacing['1'] }}>
        Settings
      </AppText>
      <AppText variant="body" color="textSecondary" style={{ paddingBottom: spacing['2'] }}>
        Make the app feel just right for you.
      </AppText>

      {/* Display */}
      <Section title="Display">
        <Row label="Font Size" first />
        <View style={[styles.fontSizeRow, { borderBottomColor: C.borderLight }]}>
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
          right={
            <Switch
              value={isDarkMode}
              onValueChange={setDarkMode}
              trackColor={{ true: C.primary }}
              accessibilityLabel="Toggle dark mode"
            />
          }
        />
        <Row
          label="Large Keyboard"
          last
          right={
            <Switch
              value={largeKeyboard}
              onValueChange={setLargeKeyboard}
              trackColor={{ true: C.primary }}
              accessibilityLabel="Toggle large keyboard for easier typing"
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
        <Row label="Rate the App" first onPress={handleRateApp} />
        <Row label="Tell a Friend" onPress={() => { void handleShareApp(); }} />
        <Row label="Privacy Policy" onPress={handlePrivacyPolicy} />
        <Row
          label="Version"
          last
          right={<AppText variant="body" color="textSecondary">{appVersion}</AppText>}
        />
      </Section>

      <AppText
        variant="caption"
        color="textMuted"
        align="center"
        style={{ paddingTop: spacing['6'], paddingBottom: spacing['4'] }}
      >
        Made with care for puzzle lovers everywhere.
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: PAGE_PADDING,
    paddingBottom: spacing['12'],
  },
  section: {
    marginTop: spacing['5'],
  },
  sectionCard: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing['4'],
    minHeight: 56,
    paddingVertical: spacing['1'],
  },
  rowPressable: {},
  rowFirst: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  rowLast: {
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  fontSizeRow: {
    paddingHorizontal: spacing['4'],
    paddingBottom: spacing['3'],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: spacing['2'],
  },
  segment: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
