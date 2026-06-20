import type { GuessTile } from '../types/game.js';

export function renderHintBlocks(tiles: GuessTile[]): string {
  const parts: string[] = [];
  let i = 0;

  const isConnectedNext = (idx: number): boolean => {
    const curr = tiles[idx];
    const next = tiles[idx + 1];
    if (!curr || !next) return false;
    return (
      curr.status === 'grouped' &&
      next.status === 'grouped' &&
      curr.groupId !== null &&
      curr.groupId === next.groupId &&
      next.secretPos === curr.secretPos + 1
    );
  };

  while (i < tiles.length) {
    const tile = tiles[i];

    if (tile.status === 'grouped' && isConnectedNext(i)) {
      let block = tile.letter;

      while (isConnectedNext(i)) {
        i += 1;
        block += tiles[i].letter;
      }

      parts.push(`〔${block}〕`);
      i += 1;
      continue;
    }

    if (tile.status === 'grouped') {
      parts.push(`「${tile.letter}」`);
      i += 1;
      continue;
    }

    if (tile.status === 'present') {
      parts.push(`(${tile.letter})`);
      i += 1;
      continue;
    }

    parts.push(`[${tile.letter}]`);
    i += 1;
  }

  return parts.join('');
}