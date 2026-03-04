/**
 * Tests for device identity utilities.
 * Target: >95% coverage per PRD §15.1
 * Tests: Creates on first launch, reads on subsequent launches.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOrCreateDeviceId, getDeviceId, readDeviceId } from '../../src/lib/device';

// AsyncStorage is auto-mocked via jest-expo's setup
describe('getOrCreateDeviceId', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('generates a UUID on first call', async () => {
    const id = await getOrCreateDeviceId();
    expect(id).toBeTruthy();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  it('persists the UUID to AsyncStorage on first call', async () => {
    const id = await getOrCreateDeviceId();
    const stored = await AsyncStorage.getItem('device_id');
    expect(stored).toBe(id);
  });

  it('returns the same UUID on subsequent calls', async () => {
    const first = await getOrCreateDeviceId();
    const second = await getOrCreateDeviceId();
    expect(first).toBe(second);
  });

  it('does not overwrite an existing UUID', async () => {
    const existingId = '123e4567-e89b-42d3-a456-426614174000';
    await AsyncStorage.setItem('device_id', existingId);

    const id = await getOrCreateDeviceId();
    expect(id).toBe(existingId);
  });
});

describe('readDeviceId', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns null when no device ID has been set', async () => {
    const id = await readDeviceId();
    expect(id).toBeNull();
  });

  it('returns the stored device ID when set', async () => {
    const testId = 'test-device-id';
    await AsyncStorage.setItem('device_id', testId);

    const id = await readDeviceId();
    expect(id).toBe(testId);
  });
});

describe('getDeviceId', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns null when no device ID has been set', async () => {
    const id = await getDeviceId();
    expect(id).toBeNull();
  });

  it('returns the stored device ID when set', async () => {
    const testId = 'test-device-id-via-getDeviceId';
    await AsyncStorage.setItem('device_id', testId);

    const id = await getDeviceId();
    expect(id).toBe(testId);
  });

  it('returns the UUID created by getOrCreateDeviceId', async () => {
    const created = await getOrCreateDeviceId();
    const read = await getDeviceId();
    expect(read).toBe(created);
  });
});
