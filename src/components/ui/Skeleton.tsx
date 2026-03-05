/**
 * Skeleton — shimmer loading placeholder.
 *
 * Props: width, height, borderRadius
 * Uses react-native-reanimated for UI-thread shimmer animation.
 * When reduceMotion is enabled, shows a static grey placeholder (no shimmer).
 *
 * PRD §8.2, §13
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, AccessibilityInfo } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SkeletonProps {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: object;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Skeleton({
  width,
  height,
  borderRadius = 8,
  style,
}: SkeletonProps): React.ReactElement {
  const opacity = useSharedValue(1);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 0.6; // static grey — no animation
      return;
    }
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1, // infinite
      false,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={[{ width, height, borderRadius, overflow: 'hidden' }, style]}>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.shimmer, { borderRadius }, animatedStyle]}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  shimmer: {
    backgroundColor: '#E1E4E8',
  },
});
