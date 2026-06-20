export interface DailyGameConfig {
  mode: 'daily';
  wordLength: number;
  dateKey: string;
  maxAttempts: number | null;
  targetWord: string;
}

export interface RandomGameConfig {
  mode: 'random';
  wordLength: number;
  maxAttempts: number | null;
  targetWord: string;
}

export interface ValidateWordResult {
  word: string;
  exists: boolean;
}

const API_BASE = '/api/game';

async function parseError(response: Response): Promise<never> {
  let message = response.statusText;

  try {
    const data = await response.json();
    if (data?.message) {
      message = data.message;
    }
  } catch {
    try {
      message = await response.text();
    } catch {
      message = response.statusText;
    }
  }

  throw new Error(message || `Request failed with status ${response.status}`);
}

export async function fetchDailyGame() {
  const response = await fetch(`${API_BASE}/daily`);

  if (!response.ok) {
    await parseError(response);
  }

  return (await response.json()) as DailyGameConfig;
}

export async function fetchRandomGame() {
  const response = await fetch(`${API_BASE}/random`);

  if (!response.ok) {
    await parseError(response);
  }

  return (await response.json()) as RandomGameConfig;
}

export async function fetchDebugGame(word: string) {
  const response = await fetch(
    `${API_BASE}/debug?word=${encodeURIComponent(word)}`
  );

  if (!response.ok) {
    await parseError(response);
  }

  return (await response.json()) as RandomGameConfig;
}

export async function validateWord(word: string) {
  const response = await fetch(
    `${API_BASE}/validate?word=${encodeURIComponent(word)}`
  );

  if (!response.ok) {
    await parseError(response);
  }

  return (await response.json()) as ValidateWordResult;
}