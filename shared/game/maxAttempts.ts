const MAX_ATTEMPTS_BY_LENGTH: Record<number, number> = {
  4: 5,
  5: 6,
  6: 7,
  7: 8,
  8: 9,
  9: 10,
  10: 11
};

export function getMaxAttempts(wordLength: number): number {
  return MAX_ATTEMPTS_BY_LENGTH[wordLength] ?? Math.max(6, wordLength + 1);
}