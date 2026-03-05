/**
 * Notifications — push notification utilities.
 *
 * requestPermission():
 *   Shows a custom pre-prompt BEFORE the OS dialog.
 *   "Sure!" → triggers OS permission and returns true/false.
 *   "Not Now" → returns false without showing OS dialog.
 *
 * registerPushToken():
 *   Gets Expo push token and POSTs it to the backend.
 *   Saves the token to AsyncStorage 'push_token'.
 *
 * handleNotificationTap():
 *   Deep-links based on notification data.type.
 *
 * PRD §12
 */
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { apiClient } from '@/api/client';

const PUSH_TOKEN_KEY = 'push_token';
const PERMISSION_ASKED_KEY = 'notification_permission_asked';

// ─── Configure default notification handler ────────────────────────────────

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ─── requestPermission ─────────────────────────────────────────────────────

/**
 * Shows a custom pre-prompt Alert before the OS permission dialog.
 * Called after the user completes their FIRST puzzle — not on launch.
 *
 * Returns true if permission was granted, false otherwise.
 */
export async function requestPermission(): Promise<boolean> {
  // If permission was already granted (e.g. reinstall), skip the dialog
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;

  // If we already asked (and they denied), don't ask again
  const alreadyAsked = await AsyncStorage.getItem(PERMISSION_ASKED_KEY);
  if (alreadyAsked === 'true') return false;

  return new Promise<boolean>((resolve) => {
    Alert.alert(
      '🔔 Daily Puzzle Reminders',
      'Get a gentle reminder each morning when your puzzle is ready.',
      [
        {
          text: 'Not Now',
          style: 'cancel',
          onPress: () => {
            resolve(false);
          },
        },
        {
          text: 'Sure!',
          onPress: async () => {
            await AsyncStorage.setItem(PERMISSION_ASKED_KEY, 'true');
            const result = await Notifications.requestPermissionsAsync({
              ios: {
                allowAlert: true,
                allowBadge: true,
                allowSound: false,
              },
            });
            resolve(result.granted);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

// ─── registerPushToken ─────────────────────────────────────────────────────

/**
 * Retrieves the Expo push token and registers it with the backend.
 * Saves the token locally so we don't re-register on every launch.
 */
export async function registerPushToken(): Promise<void> {
  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  let tokenData: Notifications.ExpoPushToken;
  try {
    tokenData = await Notifications.getExpoPushTokenAsync();
  } catch {
    // In bare workflow without projectId, this may fail in dev — swallow
    return;
  }

  const token = tokenData.data;

  // Save locally
  await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);

  // Register with backend (best-effort — failure is non-fatal)
  try {
    await apiClient.post('/notifications/token', { token });
  } catch {
    // Network unavailable or server error — will retry next launch
  }
}

// ─── handleNotificationTap ─────────────────────────────────────────────────

/**
 * Called from Notifications.addNotificationResponseReceivedListener.
 * Deep-links to the correct screen based on notification type.
 *
 * PRD §12.2
 */
export function handleNotificationTap(
  response: Notifications.NotificationResponse
): void {
  const data = response.notification.request.content.data as Record<string, unknown>;
  const type = data?.type;

  if (type === 'daily') {
    router.push('/puzzle/today');
  } else if (type === 'streak') {
    router.push('/(tabs)/streak');
  }
}
