/**
 * Device identity types.
 * PRD §11, §14.1
 */

export interface DeviceState {
  deviceId: string | null;
  isLoaded: boolean;
}
