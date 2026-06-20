import type { LetterHintStatus } from '../types/game.js';

export type KeyboardKeyStatus = 'idle' | 'miss' | 'present' | 'grouped';

const STATUS_PRIORITY: Record<KeyboardKeyStatus, number> = {
  idle: 0,
  miss: 1,
  present: 2,
  grouped: 3
};

export function mergeKeyboardStatuses(
  current: KeyboardKeyStatus,
  next: LetterHintStatus
): KeyboardKeyStatus {
  const mappedNext: KeyboardKeyStatus =
    next === 'grouped' ? 'grouped' : next === 'present' ? 'present' : 'miss';

  return STATUS_PRIORITY[mappedNext] > STATUS_PRIORITY[current]
    ? mappedNext
    : current;
}

export function buildKeyboardState(
  guesses: Array<Array<{ letter: string; status: LetterHintStatus }>>
): Record<string, KeyboardKeyStatus> {
  const state: Record<string, KeyboardKeyStatus> = {};

  for (const row of guesses) {
    for (const tile of row) {
      const key = tile.letter.toUpperCase();
      state[key] = mergeKeyboardStatuses(state[key] ?? 'idle', tile.status);
    }
  }

  return state;
}