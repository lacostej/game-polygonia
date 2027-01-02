/** Turns the text maps in levels/ into tiles and spawn points. */
import type { AbilityId } from './abilities';

export const TILE = 32;

/** Water is not solid: Kenshya can wade in it and fish from its shore. */
export type TileKind = 'ground' | 'platform' | 'wood' | 'cracked' | 'water';
export type SpawnKind =
  | 'wobbit'
  | 'flapgon'
  | 'bing'
  | 'roc'
  | 'braise'
  | 'spikey'
  | 'corruptBing'
  | 'corruptRoc'
  | 'yata'
  | 'foudre'
  | 'aero'
  | 'feuillou'
  | 'boss'
  | 'food'
  | 'hedgehog'
  | 'sanoit'
  | 'bubbleWarrior'
  | 'bubbleStone'
  | 'bubbleFire'
  | 'bubbleIce'
  | 'bubbleSpark'
  | 'bubbleTornado'
  | 'bubbleLeaf';

export const TILE_CHARS: Record<string, TileKind> = {
  '#': 'ground',
  '=': 'platform',
  W: 'wood',
  C: 'cracked',
  '~': 'water',
};

export const SPAWN_CHARS: Record<string, SpawnKind> = {
  w: 'wobbit',
  f: 'flapgon',
  g: 'bing',
  r: 'roc',
  e: 'braise',
  '^': 'spikey',
  G: 'corruptBing',
  R: 'corruptRoc',
  y: 'yata',
  z: 'foudre',
  a: 'aero',
  l: 'feuillou',
  M: 'boss',
  F: 'food',
  h: 'hedgehog',
  S: 'sanoit',
  B: 'bubbleWarrior',
  K: 'bubbleStone',
  E: 'bubbleFire',
  Y: 'bubbleIce',
  Z: 'bubbleSpark',
  A: 'bubbleTornado',
  L: 'bubbleLeaf',
};

/** Power bubbles: floating pickups that give an ability without beating a creature. */
export const BUBBLES: Partial<Record<SpawnKind, AbilityId>> = {
  bubbleWarrior: 'warrior',
  bubbleStone: 'stone',
  bubbleFire: 'fire',
  bubbleIce: 'ice',
  bubbleSpark: 'spark',
  bubbleTornado: 'tornado',
  bubbleLeaf: 'leaf',
};

export interface Cell {
  col: number;
  row: number;
}

export interface ParsedLevel {
  cols: number;
  rows: number;
  tiles: (Cell & { kind: TileKind })[];
  spawns: (Cell & { kind: SpawnKind })[];
  start: Cell;
  goal: Cell;
}

export class LevelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LevelError';
  }
}

/** Place map segments side by side. Every segment must have the same number of rows. */
export function joinSegments(segments: string[][]): string[] {
  if (segments.length === 0) throw new LevelError('No segments to join');
  const rows = segments[0].length;
  segments.forEach((seg, i) => {
    if (seg.length !== rows) {
      throw new LevelError(`Segment ${i} has ${seg.length} rows, expected ${rows}`);
    }
  });
  return Array.from({ length: rows }, (_, r) => segments.map((s) => s[r]).join(''));
}

export function parseLevel(map: string[]): ParsedLevel {
  if (map.length === 0) throw new LevelError('Map is empty');
  const cols = map[0].length;
  const tiles: ParsedLevel['tiles'] = [];
  const spawns: ParsedLevel['spawns'] = [];
  let start: Cell | null = null;
  let goal: Cell | null = null;

  map.forEach((line, row) => {
    if (line.length !== cols) {
      throw new LevelError(`Row ${row} is ${line.length} wide, expected ${cols}`);
    }
    [...line].forEach((ch, col) => {
      if (ch === '.') return;
      if (ch === 'P') {
        if (start) throw new LevelError('Map has more than one start (P)');
        start = { col, row };
      } else if (ch === 'D') {
        if (goal) throw new LevelError('Map has more than one goal (D)');
        goal = { col, row };
      } else if (TILE_CHARS[ch]) {
        tiles.push({ col, row, kind: TILE_CHARS[ch] });
      } else if (SPAWN_CHARS[ch]) {
        spawns.push({ col, row, kind: SPAWN_CHARS[ch] });
      } else {
        throw new LevelError(`Unknown map character "${ch}" at row ${row}, column ${col}`);
      }
    });
  });

  if (!start) throw new LevelError('Map has no start (P)');
  if (!goal) throw new LevelError('Map has no goal (D)');
  return { cols, rows: map.length, tiles, spawns, start, goal };
}
