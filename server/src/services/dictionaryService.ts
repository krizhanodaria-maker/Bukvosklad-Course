import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIN_WORD_LENGTH = 4;
const MAX_WORD_LENGTH = 10;
const WORD_FILE_PATTERN = /^words_(\d+)\.json$/i;
const UKRAINIAN_WORD_REGEX = /^[А-ЯІЇЄҐ']+$/u;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function findSharedDataDir(): string {
  let currentDir = __dirname;
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(currentDir, 'shared', 'data');
    if (existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(currentDir);
    if (parent === currentDir) {
      break;
    }
    currentDir = parent;
  }
  return path.resolve(__dirname, '../../..', 'shared', 'data');
}

const SHARED_DATA_DIR = findSharedDataDir();

type DictionaryCache = Map<number, string[]>;

class DictionaryService {
  private cache: DictionaryCache = new Map();
  private availableLengthsCache: number[] | null = null;

  private normalizeWords(words: unknown[], expectedLength: number): string[] {
    return [...new Set(
      words
        .filter((value): value is string => typeof value === 'string')
        .map((word) => word.trim().toUpperCase())
        .filter((word) => word.length === expectedLength)
        .filter((word) => UKRAINIAN_WORD_REGEX.test(word))
    )];
  }

  private getDictionaryPath(length: number) {
    return path.join(SHARED_DATA_DIR, `words_${length}.json`);
  }

  async loadAvailableLengths(): Promise<number[]> {
    if (this.availableLengthsCache) {
      return this.availableLengthsCache;
    }

    let fileNames: string[];

    try {
      fileNames = await fs.readdir(SHARED_DATA_DIR);
    } catch (error) {
      throw new Error(`Dictionary directory not found: ${SHARED_DATA_DIR}`);
    }

    const lengths = fileNames
      .map((fileName) => {
        const match = fileName.match(WORD_FILE_PATTERN);
        if (!match) return null;

        const length = Number(match[1]);

        if (!Number.isInteger(length)) return null;
        if (length < MIN_WORD_LENGTH || length > MAX_WORD_LENGTH) return null;

        return length;
      })
      .filter((value): value is number => value !== null)
      .sort((a, b) => a - b);

    this.availableLengthsCache = [...new Set(lengths)];

    return this.availableLengthsCache;
  }

  async loadWords(length: number): Promise<string[]> {
    if (!Number.isInteger(length) || length < MIN_WORD_LENGTH || length > MAX_WORD_LENGTH) {
      throw new Error(`Unsupported word length: ${length}`);
    }

    const cached = this.cache.get(length);
    if (cached) {
      return cached;
    }

    const filePath = this.getDictionaryPath(length);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as unknown[];

    if (!Array.isArray(parsed)) {
      throw new Error(`Dictionary file must contain an array: ${filePath}`);
    }

    const normalized = this.normalizeWords(parsed, length);

    if (normalized.length === 0) {
      throw new Error(`Dictionary is empty or invalid after filtering: ${filePath}`);
    }

    this.cache.set(length, normalized);

    return normalized;
  }

  async hasWord(word: string): Promise<boolean> {
    const normalized = word.trim().toUpperCase();
    const length = normalized.length;

    if (length < MIN_WORD_LENGTH || length > MAX_WORD_LENGTH) {
      return false;
    }

    const availableLengths = await this.loadAvailableLengths();

    if (!availableLengths.includes(length)) {
      return false;
    }

    const words = await this.loadWords(length);
    return words.includes(normalized);
  }
}

export const dictionaryService = new DictionaryService();