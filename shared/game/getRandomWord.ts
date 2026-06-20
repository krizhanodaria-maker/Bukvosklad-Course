export function getRandomWord(words: string[]): string {
  if (words.length === 0) {
    throw new Error('Words list is empty');
  }

  const index = Math.floor(Math.random() * words.length);
  return words[index];
}