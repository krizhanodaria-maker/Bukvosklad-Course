export type GameMode = 'daily' | 'random' | 'debug';

export type LetterHintStatus = 'miss' | 'present' | 'grouped';

export interface LetterHint {
  letter: string;
  status: LetterHintStatus;
  groupId: number | null;
}

export interface GuessTile {
  letter: string;
  status: LetterHintStatus;
  groupId: number | null;
  secretPos: number;
}

export interface EvaluatedGuess {
  guess: string;
  target: string;
  letters: GuessTile[];
  matchedCount: number;
  isWin: boolean;
}

export interface GameSession {
  mode: GameMode;
  wordLength: number;
  targetWord: string;
  guesses: string[];
  createdAt: string;
  finishedAt: string | null;
  isWin: boolean;
  maxAttempts?: number | null;
}

export interface DailyGamePayload {
  mode: 'daily';
  dateKey: string;
  wordLength: number;
  targetWord: string;
  maxAttempts?: number | null;
}

export interface RandomGamePayload {
  mode: 'random';
  wordLength: number;
  targetWord: string;
  maxAttempts?: number | null;
}

export interface RenderedTile {
  value: string;
  isGrouped: boolean;
  groupId: number | null;
}