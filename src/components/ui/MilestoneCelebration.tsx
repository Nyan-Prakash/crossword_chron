/**
 * MilestoneCelebration — full-screen overlay for streak milestones.
 *
 * - Animated badge scales in from 0 → 1 (spring)
 * - Confetti burst (respects reduceMotion system setting)
 * - Milestone text (e.g. "7 Day Streak! 🔥")
 * - Share + Continue buttons
 * - Auto-dismiss after 5 s
 *
 * PRD §6.3
 */
import React, { useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  AccessibilityInfo,
} from 'react-native';
import Animated,
{
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { LightColors } from '@/theme/colors';
import { Button } from './Button';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MilestoneCelebrationProps {
  visible: boolean;
  streak: number;
  milestoneLabel: string; // e.g. '7 Day Streak!' or '30 Day Streak!'
  badgeEmoji: string;      // e.g. '🔥' '🌟' '👑'
  onShare: () => void;
  onDismiss: () => void;
}

// ─── Confetti particle ────────────────────────────────────────────────────────

interface ParticleProps {
  x: number;
  delay: number;
  color: string;
  size: number;
}

const CONFETTI_COLORS = [
  LightColors.primary,
  LightColors.success,
  LightColors.streak,
  '#E040FB',
  '#FF6D00',
  '#00B0FF',
];

function ConfettiParticle({ x, delay, color, size }: ParticleProps): React.ReactElement {
  const { height } = useWindowDimensions();
  const translateY = useSharedValue(-size);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withTiming(height + 20, { duration: 1800, easing: Easing.in(Easing.quad) }),
    );
    rotate.value = withDelay(
      delay,
      withTiming(360 * 3, { duration: 1800 }),
    );
    opacity.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 100 }),
        withDelay(1400, withTiming(0, { duration: 300 })),
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: x,
          top: 0,
          width: size,
          height: size * 0.5,
          backgroundColor: color,
          borderRadius: 2,
        },
        style,
      ]}
    />
  );
}

// ─── MilestoneCelebration ─────────────────────────────────────────────────────

const AUTO_DISMISS_MS = 5000;
const PARTICLE_COUNT = 30;

export function MilestoneCelebration({
  visible,
  streak,
  milestoneLabel,
  badgeEmoji,
  onShare,
  onDismiss,
}: MilestoneCelebrationProps): React.ReactElement {
  const { width: screenWidth } = useWindowDimensions();
  const badgeScale = useSharedValue(0);
  const badgeOpacity = useSharedValue(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reduceMotion, setReduceMotion] = React.useState(false);

  // Check system reduce motion
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  // Badge entrance animation
  useEffect(() => {
    if (visible) {
      badgeScale.value = 0;
      badgeOpacity.value = 0;
      badgeScale.value = withSpring(1, { damping: 12, stiffness: 120 });
      badgeOpacity.value = withTiming(1, { duration: 300 });

      timerRef.current = setTimeout(() => {
        runOnJS(onDismiss)();
      }, AUTO_DISMISS_MS);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
    opacity: badgeOpacity.value,
  }));

  // Generate stable confetti data
  const particles = React.useMemo(() => {
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      id: i,
      x: Math.random() * screenWidth,
      delay: Math.random() * 600,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? LightColors.primary,
      size: 8 + Math.random() * 8,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleShare = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    onShare();
  }, [onShare]);

  const handleDismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    onDismiss();
  }, [onDismiss]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <Pressable style={styles.overlay} onPress={handleDismiss} accessibilityRole="none">
        {/* Confetti (only if not reduce motion) */}
        {!reduceMotion &&
          particles.map((p) => (
            <ConfettiParticle key={p.id} x={p.x} delay={p.delay} color={p.color} size={p.size} />
          ))}

        {/* Card — prevent tap-through to dismiss overlay */}
        <Pressable onPress={(e) => e.stopPropagation()} style={styles.card}>
          {/* Animated badge */}
          <Animated.View style={[styles.badgeContainer, badgeStyle]}>
            <Text style={styles.badgeEmoji} allowFontScaling={false}>
              {badgeEmoji}
            </Text>
          </Animated.View>

          {/* Streak number */}
          <Text style={styles.streakNumber} allowFontScaling={false}>
            {streak}
          </Text>

          {/* Milestone label */}
          <Text style={styles.milestoneLabel} allowFontScaling={false}>
            {milestoneLabel}
          </Text>

          <Text style={styles.subtitle} allowFontScaling={false}>
            Keep the streak alive!
          </Text>

          {/* Action buttons */}
          <View style={styles.buttons}>
            <Button
              label="Share Achievement"
              variant="primary"
              onPress={handleShare}
              style={styles.shareButton}
            />
            <Button
              label="Continue"
              variant="text"
              onPress={handleDismiss}
            />
          </View>

          {/* Auto-dismiss hint */}
          <Text style={styles.autoDismiss} allowFontScaling={false}>
            Dismisses automatically…
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
  card: {
    backgroundColor: LightColors.white,
    borderRadius: 24,
    paddingHorizontal: 32,
    paddingTop: 40,
    paddingBottom: 28,
    width: '84%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 20,
  },
  badgeContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: LightColors.streakBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  badgeEmoji: {
    fontSize: 52,
  },
  streakNumber: {
    fontSize: 64,
    fontFamily: 'PlayfairDisplay-Bold',
    color: LightColors.streak,
    lineHeight: 72,
    marginBottom: 4,
  },
  milestoneLabel: {
    fontSize: 24,
    fontFamily: 'PlayfairDisplay-Bold',
    color: LightColors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: LightColors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  buttons: {
    width: '100%',
    gap: 8,
  },
  shareButton: {
    width: '100%',
  },
  autoDismiss: {
    marginTop: 16,
    fontSize: 12,
    color: LightColors.textSecondary,
  },
});
