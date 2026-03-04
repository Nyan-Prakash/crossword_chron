/**
 * CrosswordKeyboard — always-visible QWERTY keyboard for crossword entry.
 *
 * - Three rows: QWERTYUIOP / ASDFGHJKL / [ZXCVBNM + Backspace]
 * - Each key: min 40×48pt.  Backspace: min 60pt wide.
 * - On press: puzzle.store.applyLetter(letter) + Haptics.impactAsync(Light)
 * - Keys whose letters are fully and correctly placed in the puzzle tint green.
 * - Never uses the native system keyboard.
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
import { Colors } from '@/constants/colors';

// ─── Constants ────────────────────────────────────────────────────────────────

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
] as const;

const MIN_KEY_HEIGHT = 48;
const MIN_KEY_WIDTH = 40;
const MIN_BACKSPACE_WIDTH = 60;
const KEY_GAP = 5;

// ─── Types ────────────────────────────────────────────────────────────────────

interface KeyProps {
  label: string;
  onPress: () => void;
  width: number;
  isCorrect: boolean;
}

// ─── Key sub-component ────────────────────────────────────────────────────────

const Key = React.memo(function Key({ label, onPress, width, isCorrect }: KeyProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.key,
        { width, backgroundColor: isCorrect ? Colors.correct : Colors.surface },
        pressed && styles.keyPressed,
      ]}
    >
      <Text
        style={[styles.keyLabel, { color: isCorrect ? Colors.white : Colors.textPrimary }]}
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
}

const BackspaceKey = React.memo(function BackspaceKey({ onPress, width }: BackspaceKeyProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Backspace"
      style={({ pressed }) => [
        styles.key,
        { width, backgroundColor: Colors.surface },
        pressed && styles.keyPressed,
      ]}
    >
      <Text style={styles.backspaceIcon} allowFontScaling={false}>
        ←
      </Text>
    </Pressable>
  );
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns a Set of letters that are fully and correctly placed in the puzzle
 * (i.e., every cell for that letter == correct letter, revealed or matching).
 */
function deriveCorrectLetters(puzzle: ReturnType<typeof usePuzzleStore.getState>['activePuzzle']): Set<string> {
  const correct = new Set<string>();
  if (!puzzle) return correct;

  // Count how many cells contain each letter correctly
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

function CrosswordKeyboardBase(): React.ReactElement {
  const { width: screenWidth } = useWindowDimensions();
  const applyLetter = usePuzzleStore((s) => s.applyLetter);
  const backspace = usePuzzleStore((s) => s.backspace);
  const activePuzzle = usePuzzleStore((s) => s.activePuzzle);

  const correctLetters = useMemo(() => deriveCorrectLetters(activePuzzle), [activePuzzle]);

  // Compute key widths from available screen width
  const horizontalPadding = 12;
  const availableWidth = screenWidth - horizontalPadding * 2;

  // Row 0: 10 keys
  const row0KeyWidth = Math.max(
    MIN_KEY_WIDTH,
    (availableWidth - KEY_GAP * 9) / 10,
  );
  // Row 1: 9 keys
  const row1KeyWidth = Math.max(
    MIN_KEY_WIDTH,
    (availableWidth - KEY_GAP * 8) / 9,
  );
  // Row 2: 7 letter keys + backspace
  const backspaceWidth = Math.max(MIN_BACKSPACE_WIDTH, row0KeyWidth * 1.5);
  const row2LetterWidth = Math.max(
    MIN_KEY_WIDTH,
    (availableWidth - backspaceWidth - KEY_GAP * 7) / 7,
  );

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
    <View style={styles.container}>
      {/* Row 0 — QWERTYUIOP */}
      <View style={styles.row}>
        {ROWS[0].map((letter) => (
          <Key
            key={letter}
            label={letter}
            width={row0KeyWidth}
            isCorrect={correctLetters.has(letter)}
            onPress={() => void handleLetter(letter)}
          />
        ))}
      </View>

      {/* Row 1 — ASDFGHJKL */}
      <View style={styles.row}>
        {ROWS[1].map((letter) => (
          <Key
            key={letter}
            label={letter}
            width={row1KeyWidth}
            isCorrect={correctLetters.has(letter)}
            onPress={() => void handleLetter(letter)}
          />
        ))}
      </View>

      {/* Row 2 — ZXCVBNM + Backspace */}
      <View style={styles.row}>
        {ROWS[2].map((letter) => (
          <Key
            key={letter}
            label={letter}
            width={row2LetterWidth}
            isCorrect={correctLetters.has(letter)}
            onPress={() => void handleLetter(letter)}
          />
        ))}
        <BackspaceKey width={backspaceWidth} onPress={() => void handleBackspace()} />
      </View>
    </View>
  );
}

export const CrosswordKeyboard = React.memo(CrosswordKeyboardBase);

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: KEY_GAP,
    backgroundColor: '#E4E7EB',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: KEY_GAP,
  },
  key: {
    height: MIN_KEY_HEIGHT,
    minWidth: MIN_KEY_WIDTH,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 1,
    elevation: 2,
  },
  keyPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  keyLabel: {
    fontSize: 17,
    fontWeight: '600',
  },
  backspaceIcon: {
    fontSize: 20,
    color: Colors.textPrimary,
  },
  surface: {
    backgroundColor: Colors.surface,
  },
});

// Re-export Colors.surface reference used in styles inline
const { surface: _surface } = Colors;
void _surface;
