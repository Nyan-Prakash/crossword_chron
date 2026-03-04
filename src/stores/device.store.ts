/**
 * Device Store — holds the device UUID loaded from AsyncStorage.
 * This is the ONLY identity mechanism in the app.
 *
 * PRD §11, §14.1
 */
import { create } from 'zustand';
import { getOrCreateDeviceId } from '@/lib/device';

interface DeviceState {
  deviceId: string | null;
  isInitialised: boolean;
  initialise: () => Promise<void>;
}

export const useDeviceStore = create<DeviceState>((set) => ({
  deviceId: null,
  isInitialised: false,

  initialise: async () => {
    const deviceId = await getOrCreateDeviceId();
    set({ deviceId, isInitialised: true });
  },
}));
