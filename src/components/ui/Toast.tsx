/**
 * Toast — bottom-of-screen notification that auto-dismisses after 2.5 s.
 *
 * Animated slide-up + fade-in on appear, slide-down + fade-out on dismiss.
 * Types: success | error | info
 *
 * Usage (imperative via exported helper):
 *   import { showToast } from '@/components/ui/Toast';
 *   showToast({ message: 'Saved!', type: 'success' });
 *
 * Render <ToastHost /> once near the root (e.g. in _layout.tsx).
 *
 * PRD §5.2
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LightColors } from '@/theme/colors';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'info';

export interface ToastConfig {
  message: string;
  type?: ToastType;
  duration?: number; // ms, default 2500
}

// ─── Global event bus ─────────────────────────────────────────────────────────

type ToastListener = (config: ToastConfig) => void;
const listeners = new Set<ToastListener>();

export function showToast(config: ToastConfig): void {
  for (const listener of listeners) {
    listener(config);
  }
}

// ─── ToastHost ────────────────────────────────────────────────────────────────

export function ToastHost(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<ToastConfig>({ message: '', type: 'info' });
  const [toastHeight, setToastHeight] = useState(56);

  const translateY = useRef(new Animated.Value(toastHeight + 32)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: toastHeight + 32,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  }, [translateY, opacity, toastHeight]);

  const show = useCallback(
    (incoming: ToastConfig) => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);

      setConfig(incoming);
      setVisible(true);

      // Reset to hidden position, then animate in
      translateY.setValue(toastHeight + 32);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          tension: 90,
          friction: 10,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      dismissTimer.current = setTimeout(dismiss, incoming.duration ?? 2500);
    },
    [translateY, opacity, toastHeight, dismiss],
  );

  useEffect(() => {
    listeners.add(show);
    return () => {
      listeners.delete(show);
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, [show]);

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      setToastHeight(e.nativeEvent.layout.height);
    },
    [],
  );

  if (!visible) return <></>;

  const icon = config.type === 'success' ? '✓' : config.type === 'error' ? '✕' : 'ℹ';
  const bgColor =
    config.type === 'success'
      ? LightColors.success
      : config.type === 'error'
      ? LightColors.error
      : LightColors.primary;

  return (
    <Animated.View
      onLayout={handleLayout}
      style={[
        styles.toast,
        { backgroundColor: bgColor, bottom: insets.bottom + 24 },
        { transform: [{ translateY }], opacity },
      ]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Text style={styles.icon} allowFontScaling={false}>
        {icon}
      </Text>
      <Text style={styles.message} allowFontScaling={false} numberOfLines={2}>
        {config.message}
      </Text>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    minHeight: 56,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 9999,
  },
  icon: {
    fontSize: 18,
    color: LightColors.white,
    fontWeight: '700',
  },
  message: {
    flex: 1,
    fontSize: 16,
    color: LightColors.white,
    fontWeight: '500',
  },
});
