import type { GameMode } from './game.js';

export interface ApiErrorResponse {
  ok: false;
  message: string;
}

export interface ApiHealthResponse {
  ok: true;
  service: string;
  timestamp: string;
}

export interface ApiDailyGameResponse {
  mode: 'daily';
  wordLength: number;
  dateKey: string;
  maxAttempts: number | null;
  targetWord: string;
}

export interface ApiRandomGameResponse {
  mode: 'random';
  wordLength: number;
  maxAttempts: number | null;
  targetWord: string;
}

export interface ApiValidateWordResponse {
  word: string;
  exists: boolean;
}

export interface ApiGuessResponse {
  mode: GameMode;
  guess: string;
  target: string;
  matchedCount: number;
  isWin: boolean;
}