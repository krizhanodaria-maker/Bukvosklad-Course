export function getDailyIndex(date: Date, wordsCount: number): number {
  if (wordsCount <= 0) {
    throw new Error('wordsCount must be greater than 0');
  }

  return date.toISOString().slice(0, 10)
    .split('-')
    .map(Number)
    .reduce((acc, part) => acc * 31 + part, 0) % wordsCount;
}

export function getDailyWord(words: string[], date = new Date()): string {
  if (words.length === 0) {
    throw new Error('Words list is empty');
  }

  const index = getDailyIndex(date, words.length);
  return words[index];
}