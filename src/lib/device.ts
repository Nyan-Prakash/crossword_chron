/**
 * Device Identity — generates & persists a UUID on first launch.
 * This is the ONLY identity mechanism in the app (no auth, no JWT).
 *
 * PRD §11.1
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const DEVICE_ID_KEY = 'device_id';

/**
 * Returns the existing device UUID, or generates a new one on first call.
 * Idempotent — safe to call multiple times; always returns the same value.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (existing) return existing;

  const newId = Crypto.randomUUID();
  await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
  return newId;
}

/**
 * Reads the device ID from storage. Returns null if not yet initialised.
 * Prefer `getOrCreateDeviceId` in most cases.
 */
export async function getDeviceId(): Promise<string | null> {
  return AsyncStorage.getItem(DEVICE_ID_KEY);
}

/**
 * @deprecated Use `getDeviceId` instead.
 */
export const readDeviceId = getDeviceId;
