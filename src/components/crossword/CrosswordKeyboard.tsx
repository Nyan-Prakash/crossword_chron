/**
 * CrosswordKeyboard — always-visible QWERTY keyboard for crossword entry.
 *
 * - Three rows: QWERTYUIOP / ASDFGHJKL / [ZXCVBNM + Backspace]
 * - Each key: min 40×48pt.  Backspace: min 60pt wide.
 * - On press: puzzle.store.applyLetter(letter) + Haptics.impactAsync(Light)
 * - Keys whose letters are fully and correctly placed in the puzzle tint green.
 * - Never uses the native system keyboard.
 * - Now theme-aware via useColors().
 *
 * PRD §5.2, §8.2
 */
import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { usePuzzleStore } from '@/stores/puzzle.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useColors } from '@/hooks/useColors';
import { radius } from '@/theme/radius';

// ─── Constants ────────────────────────────────────────────────────────────────

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
] as const;

const KEY_GAP = 5;
const HORIZONTAL_PADDING = 4;

// ─── Types ────────────────────────────────────────────────────────────────────

interface KeyProps {
  label: string;
  onPress: () => void;
  width: number;
  height: number;
  isCorrect: boolean;
  colors: { keyDefault: string; keyCorrect: string; textPrimary: string; white: string };
}

// ─── Key sub-component ────────────────────────────────────────────────────────

const Key = React.memo(function Key({ label, onPress, width, height, isCorrect, colors }: KeyProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.key,
        { width, height, backgroundColor: isCorrect ? colors.keyCorrect : colors.keyDefault },
        pressed && styles.keyPressed,
      ]}
    >
      <Text
        style={[styles.keyLabel, { color: isCorrect ? colors.white : colors.textPrimary }]}
        allowFontScaling={false}
      >
        {label}
      </Text>
    </Pressable>
  );
});

interface BackspaceKeyProps {
  onPress: () => void;
  width: number;
  height: number;
  colors: { keyDefault: string; textPrimary: string };
}

const BackspaceKey = React.memo(function BackspaceKey({ onPress, width, height, colors }: BackspaceKeyProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Backspace"
      style={({ pressed }) => [
        styles.key,
        { width, height, backgroundColor: colors.keyDefault },
        pressed && styles.keyPressed,
      ]}
    >
      <Text style={[styles.backspaceIcon, { color: colors.textPrimary }]} allowFontScaling={false}>
        ←
      </Text>
    </Pressable>
  );
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function deriveCorrectLetters(puzzle: ReturnType<typeof usePuzzleStore.getState>['activePuzzle']): Set<string> {
  const correct = new Set<string>();
  if (!puzzle) return correct;

  const letterTotal: Record<string, number> = {};
  const letterCorrect: Record<string, number> = {};

  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell.isBlack || cell.letter === '') continue;
      const l = cell.letter.toUpperCase();
      letterTotal[l] = (letterTotal[l] ?? 0) + 1;
      if (cell.userLetter.toUpperCase() === l || cell.revealed) {
        letterCorrect[l] = (letterCorrect[l] ?? 0) + 1;
      }
    }
  }

  for (const [letter, total] of Object.entries(letterTotal)) {
    if ((letterCorrect[letter] ?? 0) >= total) {
      correct.add(letter);
    }
  }
  return correct;
}

// ─── CrosswordKeyboard ────────────────────────────────────────────────────────

interface CrosswordKeyboardProps {
  bottomInset?: number;
}

function CrosswordKeyboardBase({ bottomInset = 0 }: CrosswordKeyboardProps): React.ReactElement {
  const { width: screenWidth } = useWindowDimensions();
  const C = useColors();
  const largeKeyboard = useSettingsStore((s) => s.largeKeyboard);
  const applyLetter = usePuzzleStore((s) => s.applyLetter);
  const backspace = usePuzzleStore((s) => s.backspace);
  const activePuzzle = usePuzzleStore((s) => s.activePuzzle);

  const correctLetters = useMemo(() => deriveCorrectLetters(activePuzzle), [activePuzzle]);

  const gap = largeKeyboard ? 3 : KEY_GAP;
  const hPad = largeKeyboard ? 2 : HORIZONTAL_PADDING;
  const availableWidth = screenWidth - hPad * 2;

  // Row 0 has 10 keys with 9 gaps
  const row0KeyWidth = (availableWidth - gap * 9) / 10;
  // Row 1 has 9 keys with 8 gaps
  const row1KeyWidth = (availableWidth - gap * 8) / 9;
  // Row 2: backspace is 1.5× a normal key, 7 letter keys + backspace + 7 gaps
  const backspaceWidth = Math.max(48, row0KeyWidth * 1.5);
  const row2LetterWidth = (availableWidth - backspaceWidth - gap * 7) / 7;
  // Dynamic key height: scale with key width, larger for accessibility
  const heightRatio = largeKeyboard ? 1.6 : 1.4;
  const keyHeight = Math.max(48, Math.round(row0KeyWidth * heightRatio));

  const keyColors = useMemo(() => ({
    keyDefault: C.keyDefault,
    keyCorrect: C.keyCorrect,
    textPrimary: C.textPrimary,
    white: C.textInverse,
  }), [C.keyDefault, C.keyCorrect, C.textPrimary, C.textInverse]);

  const handleLetter = useCallback(
    async (letter: string) => {
      applyLetter(letter);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [applyLetter],
  );

  const handleBackspace = useCallback(async () => {
    backspace();
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [backspace]);

  return (
    <View style={[styles.container, { backgroundColor: C.keyboardBg, paddingBottom: Math.max(8, bottomInset), paddingHorizontal: hPad, gap }]}>
      {/* Row 0 — QWERTYUIOP */}
      <View style={[styles.row, { gap }]}>
        {ROWS[0].map((letter) => (
          <Key
            key={letter}
            label={letter}
            width={row0KeyWidth}
            height={keyHeight}
            isCorrect={correctLetters.has(letter)}
            colors={keyColors}
            onPress={() => void handleLetter(letter)}
          />
        ))}
      </View>

      {/* Row 1 — ASDFGHJKL */}
      <View style={[styles.row, { gap }]}>
        {ROWS[1].map((letter) => (
          <Key
            key={letter}
            label={letter}
            width={row1KeyWidth}
            height={keyHeight}
            isCorrect={correctLetters.has(letter)}
            colors={keyColors}
            onPress={() => void handleLetter(letter)}
          />
        ))}
      </View>

      {/* Row 2 — ZXCVBNM + Backspace */}
      <View style={[styles.row, { gap }]}>
        {ROWS[2].map((letter) => (
          <Key
            key={letter}
            label={letter}
            width={row2LetterWidth}
            height={keyHeight}
            isCorrect={correctLetters.has(letter)}
            colors={keyColors}
            onPress={() => void handleLetter(letter)}
          />
        ))}
        <BackspaceKey width={backspaceWidth} height={keyHeight} colors={keyColors} onPress={() => void handleBackspace()} />
      </View>
    </View>
  );
}

export const CrosswordKeyboard = React.memo(CrosswordKeyboardBase);

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    paddingTop: 6,
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  key: {
    minWidth: 28,
    minHeight: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2D2019',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1,
    elevation: 2,
  },
  keyPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  keyLabel: {
    fontSize: 22,
    fontWeight: '600',
  },
  backspaceIcon: {
    fontSize: 26,
  },
});
