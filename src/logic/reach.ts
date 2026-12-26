/** A rough check of where Kenshya can get to by jumping. It ignores walls, so "reached" is a hint, not a proof. */
import type { Cell } from './level';

/** Jump 600 px/s and 2 air jumps of 360 px/s under gravity 1400 rise about 220 px: 6 tiles. 8 tiles across. */
export const REACH_RISE = 6;
export const REACH_RUN = 8;

const isSolid = (ch: string | undefined) => ch !== undefined && '#=WC'.includes(ch);

/** True if there is something to stand on at this cell, with room above it. */
export function standable(map: string[], row: number, col: number): boolean {
  return row > 0 && row < map.length && isSolid(map[row][col]) && !isSolid(map[row - 1][col]);
}

/** Returns a test telling whether a cell can be reached from the start, or null if Kenshya starts above a hole. */
export function reachableFrom(map: string[], start: Cell): ((cell: Cell) => boolean) | null {
  const byCol = new Map<number, number[]>();
  map.forEach((line, r) =>
    [...line].forEach((_ch, c) => {
      if (standable(map, r, c)) byCol.set(c, [...(byCol.get(c) ?? []), r]);
    }),
  );
  let first = start.row;
  while (first < map.length && !standable(map, first, start.col)) first++;
  if (first === map.length) return null;

  const seen = new Set([`${first},${start.col}`]);
  const queue = [[first, start.col]];
  while (queue.length) {
    const [r, c] = queue.pop()!;
    for (let dc = -REACH_RUN; dc <= REACH_RUN; dc++) {
      for (const r2 of byCol.get(c + dc) ?? []) {
        if (r - r2 > REACH_RISE || seen.has(`${r2},${c + dc}`)) continue;
        seen.add(`${r2},${c + dc}`);
        queue.push([r2, c + dc]);
      }
    }
  }
  return ({ row, col }) => [1, 2, 3].some((dr) => [-1, 0, 1].some((dc) => seen.has(`${row + dr},${col + dc}`)));
}
