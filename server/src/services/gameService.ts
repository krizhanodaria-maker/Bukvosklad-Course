import { dictionaryService } from './dictionaryService.js';

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDailySeed(): number {
  const now = new Date();

  return Math.floor(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000
  );
}

class GameService {
  async getDailyGame() {
    const availableLengths = await dictionaryService.loadAvailableLengths();

    if (availableLengths.length === 0) {
      throw new Error('No dictionary files found in shared/data');
    }

    const daySeed = getDailySeed();
    const wordLength = availableLengths[daySeed % availableLengths.length];
    const words = await dictionaryService.loadWords(wordLength);
    const targetWord = words[daySeed % words.length];

    return {
      mode: 'daily' as const,
      wordLength,
      dateKey: getTodayKey(),
      maxAttempts: null,
      targetWord,
      availableLengths
    };
  }

  async getRandomGame() {
    const availableLengths = await dictionaryService.loadAvailableLengths();

    if (availableLengths.length === 0) {
      throw new Error('No dictionary files found in shared/data');
    }

    const wordLength =
      availableLengths[Math.floor(Math.random() * availableLengths.length)];

    const words = await dictionaryService.loadWords(wordLength);
    const targetWord = words[Math.floor(Math.random() * words.length)];

    return {
      mode: 'random' as const,
      wordLength,
      maxAttempts: null,
      targetWord,
      availableLengths
    };
  }

  async getDebugGame(word: string) {
    const targetWord = word.trim().toUpperCase();

    if (!targetWord) {
      throw new Error('Word is required');
    }

    const exists = await dictionaryService.hasWord(targetWord);

    if (!exists) {
      throw new Error('Word not found in dictionary');
    }

    return {
      mode: 'random' as const,
      wordLength: targetWord.length,
      maxAttempts: null,
      targetWord,
      availableLengths: [targetWord.length]
    };
  }

  async validateWord(word: string) {
    const normalized = word.trim().toUpperCase();
    const exists = await dictionaryService.hasWord(normalized);

    return {
      word: normalized,
      exists
    };
  }
}

export const gameService = new GameService();