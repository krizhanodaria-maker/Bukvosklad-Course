import type { GuessTile } from '../types/game.js';

export interface GuessEvaluation {
  guess: string;
  target: string;
  letters: GuessTile[];
  matchedCount: number;
  isWin: boolean;
}

type MatchState = {
  matchedCount: number;
  groupedAssignments: Array<number | null>;
};

function buildCharCounts(
  word: string,
  skipPositions: Set<number> = new Set()
): Map<string, number> {
  const counts = new Map<string, number>();

  for (let i = 0; i < word.length; i += 1) {
    if (skipPositions.has(i)) continue;
    const char = word[i];
    counts.set(char, (counts.get(char) ?? 0) + 1);
  }

  return counts;
}

function compareAssignments(
  a: Array<number | null>,
  b: Array<number | null>
): number {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const aVal = a[i] ?? Number.POSITIVE_INFINITY;
    const bVal = b[i] ?? Number.POSITIVE_INFINITY;

    if (aVal !== bVal) {
      return aVal - bVal;
    }
  }

  return 0;
}

function pickBetterState(a: MatchState, b: MatchState): MatchState {
  if (a.matchedCount !== b.matchedCount) {
    return a.matchedCount > b.matchedCount ? a : b;
  }

  return compareAssignments(a.groupedAssignments, b.groupedAssignments) <= 0 ? a : b;
}

function findBestGroupedAssignments(
  guess: string,
  target: string
): Array<number | null> {
  const memo = new Map<string, MatchState>();

  function solve(guessIndex: number, minTargetIndex: number): MatchState {
    const key = `${guessIndex}:${minTargetIndex}`;
    const cached = memo.get(key);

    if (cached) {
      return cached;
    }

    if (guessIndex >= guess.length) {
      const emptyState: MatchState = {
        matchedCount: 0,
        groupedAssignments: []
      };
      memo.set(key, emptyState);
      return emptyState;
    }

    let bestState = solve(guessIndex + 1, minTargetIndex);
    bestState = {
      matchedCount: bestState.matchedCount,
      groupedAssignments: [null, ...bestState.groupedAssignments]
    };

    const currentChar = guess[guessIndex];

    for (let targetIndex = minTargetIndex; targetIndex < target.length; targetIndex += 1) {
      if (target[targetIndex] !== currentChar) continue;

      const nextState = solve(guessIndex + 1, targetIndex + 1);
      const candidate: MatchState = {
        matchedCount: nextState.matchedCount + 1,
        groupedAssignments: [targetIndex, ...nextState.groupedAssignments]
      };

      bestState = pickBetterState(bestState, candidate);
    }

    memo.set(key, bestState);
    return bestState;
  }

  return solve(0, 0).groupedAssignments;
}

export function evaluateGuess(guess: string, target: string): GuessEvaluation {
  const normalizedGuess = guess.trim().toUpperCase();
  const normalizedTarget = target.trim().toUpperCase();

  if (!normalizedGuess) {
    throw new Error('Guess word is empty');
  }

  if (!normalizedTarget) {
    throw new Error('Target word is empty');
  }

  const letters: GuessTile[] = normalizedGuess.split('').map((char) => ({
    letter: char,
    status: 'miss',
    groupId: null,
    secretPos: -1,
  }));

  const groupedAssignments = findBestGroupedAssignments(
    normalizedGuess,
    normalizedTarget
  );

  for (let i = 0; i < letters.length; i += 1) {
    const targetPos = groupedAssignments[i];

    if (targetPos !== null) {
      letters[i].status = 'grouped';
      letters[i].secretPos = targetPos;
    }
  }

  const usedTargetPositions = new Set<number>();
  for (const pos of groupedAssignments) {
    if (pos !== null) {
      usedTargetPositions.add(pos);
    }
  }

  const remainingTargetCounts = buildCharCounts(normalizedTarget, usedTargetPositions);

  for (let i = 0; i < letters.length; i += 1) {
    if (letters[i].status === 'grouped') continue;

    const char = letters[i].letter;
    const count = remainingTargetCounts.get(char) ?? 0;

    if (count > 0) {
      letters[i].status = 'present';
      remainingTargetCounts.set(char, count - 1);
    }
  }

let currentGroupId = 0;

for (let i = 0; i < letters.length; i += 1) {
  const current = letters[i];
  const next = letters[i + 1];

  if (current.status !== 'grouped') {
    continue;
  }

  current.groupId = currentGroupId;

  if (
    !next ||
    next.status !== 'grouped' ||
    next.secretPos !== current.secretPos + 1
  ) {
    currentGroupId += 1;
  }
}

  const matchedCount = letters.filter((tile) => tile.status === 'grouped').length;
  const isWin =
    normalizedGuess.length === normalizedTarget.length &&
    matchedCount === normalizedTarget.length;

  return {
    guess: normalizedGuess,
    target: normalizedTarget,
    letters,
    matchedCount,
    isWin
  };
}