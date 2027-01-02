/**
 * Levels made in the level editor: the rules for changing, checking, saving and sharing them.
 * They use the same text maps as the game's own levels (see levels/world1.ts for the legend), so a level made
 * here can later become one of the game's levels.
 */
import type { ThemeId } from '../levels/types';
import { SAFE_START_COLS } from './difficulty';
import { BUBBLES, type Cell, parseLevel, SPAWN_CHARS, type SpawnKind, TILE_CHARS } from './level';
import { reachableFrom, standable } from './reach';

export const LEVEL_ROWS = 17;
export const MIN_COLS = 30;
export const MAX_COLS = 600;
export const MAX_NAME = 40;
export const EMPTY = '.';

export const THEME_IDS: readonly ThemeId[] = ['sunrise', 'graveyard', 'sunset', 'dark', 'village'];
export const CUSTOM_BOSSES = ['triangulo', 'skelocto', 'pentragon', 'daltorko', 'tokiro'] as const;
export type CustomBoss = (typeof CUSTOM_BOSSES)[number];

/** The part of a level that drawing changes, and that undo brings back. */
export interface Drawing {
  map: string[];
  theme: ThemeId;
  /** Who the M on the map stands for. */
  boss: CustomBoss;
}

export interface CustomLevel extends Drawing {
  id: string;
  name: string;
  /** The game level it was copied from, such as "1-2". */
  basedOn?: string;
}

/** A level has one of each of these at most: placing it again moves it. */
const UNIQUE = 'PDM';
const isKnown = (ch: string) => ch === EMPTY || UNIQUE.includes(ch) || ch in TILE_CHARS || ch in SPAWN_CHARS;
/** Terrain is painted in strokes; everything else is placed one at a time. */
export const isTerrain = (ch: string): boolean => ch === EMPTY || ch in TILE_CHARS;

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** A flat level with a start and a door, ready to play. */
export function blankLevel(name: string): CustomLevel {
  const cols = 60;
  const map = Array.from({ length: LEVEL_ROWS }, (_, r) => (r >= 14 ? '#' : EMPTY).repeat(cols));
  return { id: newId(), name, theme: 'sunrise', boss: 'triangulo', map: place(place(map, 3, 13, 'P'), cols - 4, 13, 'D') };
}

// ---------- Drawing ----------

const setCell = (line: string, col: number, ch: string) => line.slice(0, col) + ch + line.slice(col + 1);
const inside = (map: string[], col: number, row: number) => row >= 0 && row < map.length && col >= 0 && col < map[0].length;

/** Puts one character on the map. Cells outside the map are ignored. */
export function place(map: string[], col: number, row: number, ch: string): string[] {
  if (!inside(map, col, row)) return map;
  const cleared = UNIQUE.includes(ch) ? map.map((l) => l.replaceAll(ch, EMPTY)) : map;
  return cleared.map((l, r) => (r === row ? setCell(l, col, ch) : l));
}

/** Paints every cell on the line between two cells, so a fast stroke leaves no gaps. */
export function paintLine(map: string[], from: Cell, to: Cell, ch: string): string[] {
  const steps = Math.max(Math.abs(to.col - from.col), Math.abs(to.row - from.row), 1);
  let out = map;
  for (let i = 0; i <= steps; i++) {
    out = place(out, Math.round(from.col + ((to.col - from.col) * i) / steps), Math.round(from.row + ((to.row - from.row) * i) / steps), ch);
  }
  return out;
}

/** Fills the rectangle between two corners. */
export function fillBox(map: string[], a: Cell, b: Cell, ch: string): string[] {
  const c0 = Math.max(0, Math.min(a.col, b.col));
  const c1 = Math.min(map[0].length - 1, Math.max(a.col, b.col));
  const r0 = Math.min(a.row, b.row);
  const r1 = Math.max(a.row, b.row);
  if (c1 < c0) return map;
  return map.map((l, r) => (r < r0 || r > r1 ? l : l.slice(0, c0) + ch.repeat(c1 - c0 + 1) + l.slice(c1 + 1)));
}

/** Adds columns at the right end (carrying the ground on) or cuts them off. */
export function resize(map: string[], cols: number): string[] {
  const target = Math.max(MIN_COLS, Math.min(MAX_COLS, cols));
  return map.map((l) => {
    const last = l[l.length - 1];
    return target <= l.length ? l.slice(0, target) : l + (last === '#' ? '#' : EMPTY).repeat(target - l.length);
  });
}

/** The map with the start moved near a column, to try a part of a long level. Unchanged if there is no ground. */
export function startNear(map: string[], col: number): string[] {
  const cols = map[0].length;
  for (let d = 0; d < cols; d++) {
    for (const c of [col + d, col - d]) {
      if (c < 0 || c >= cols) continue;
      for (let r = map.length - 1; r > 1; r--) {
        if (standable(map, r, c) && map[r - 1][c] === EMPTY && map[r - 2][c] === EMPTY) return place(map, c, r - 1, 'P');
      }
    }
  }
  return map;
}

// ---------- Undo ----------

const MAX_UNDO = 200;

export class History<T> {
  private past: T[] = [];
  private future: T[] = [];

  constructor(public current: T) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  push(next: T): void {
    this.past.push(this.current);
    if (this.past.length > MAX_UNDO) this.past.shift();
    this.future = [];
    this.current = next;
  }

  undo(): void {
    if (!this.past.length) return;
    this.future.push(this.current);
    this.current = this.past.pop()!;
  }

  redo(): void {
    if (!this.future.length) return;
    this.past.push(this.current);
    this.current = this.future.pop()!;
  }
}

// ---------- Checks ----------

export interface Problem {
  /** True if the level cannot be played until this is fixed. */
  blocking: boolean;
  text: string;
  at?: Cell;
}

const HARMLESS: ReadonlySet<SpawnKind> = new Set<SpawnKind>(['food', 'hedgehog', 'sanoit', ...(Object.keys(BUBBLES) as SpawnKind[])]);

export function findProblems(map: string[]): Problem[] {
  const all = map.join('');
  const problems: Problem[] = [];
  if (!all.includes('P')) problems.push({ blocking: true, text: 'Place Kenshya: the level needs a start.' });
  if (!all.includes('D')) problems.push({ blocking: true, text: 'Place the door: the level needs an end.' });
  if (problems.length) return problems;

  const level = parseLevel(map);
  const reached = reachableFrom(map, level.start);
  if (!reached) {
    problems.push({ blocking: false, text: 'Kenshya starts above a hole and falls.', at: level.start });
  } else {
    if (!reached(level.goal)) problems.push({ blocking: false, text: 'The door looks too far to reach.', at: level.goal });
    const lost = level.spawns.find((s) => s.kind === 'hedgehog' && !reached(s));
    if (lost) problems.push({ blocking: false, text: 'A hedgehog looks too far to reach.', at: lost });
  }
  const close = level.spawns.find((s) => !HARMLESS.has(s.kind) && Math.abs(s.col - level.start.col) <= SAFE_START_COLS);
  if (close) problems.push({ blocking: false, text: 'A monster is very close to the start.', at: close });
  const needs = (tile: 'wood' | 'cracked', givers: string, text: string) => {
    const at = level.tiles.find((t) => t.kind === tile);
    if (at && ![...givers].some((g) => all.includes(g))) problems.push({ blocking: false, text, at });
  };
  needs('wood', 'eE', 'Wood only burns with Fire: add a Braise or a Fire bubble.');
  needs('cracked', 'rRK', 'Cracked floor only breaks with Stone: add a Roc or a Stone bubble.');
  return problems;
}

// ---------- Saving and sharing ----------

/** Checks data from storage or from a shared link. Returns a clean copy, or null if it is not a level. */
export function readLevel(data: unknown): CustomLevel | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (typeof d.id !== 'string' || !d.id || typeof d.name !== 'string') return null;
  const theme = THEME_IDS.find((t) => t === d.theme);
  const boss = CUSTOM_BOSSES.find((b) => b === d.boss);
  if (!theme || !boss || !Array.isArray(d.map) || d.map.length !== LEVEL_ROWS) return null;
  if (!d.map.every((l): l is string => typeof l === 'string')) return null;
  const map: string[] = d.map;
  const cols = map[0].length;
  if (cols < MIN_COLS || cols > MAX_COLS || map.some((l) => l.length !== cols || ![...l].every(isKnown))) return null;
  const all = map.join('');
  if ([...UNIQUE].some((ch) => all.split(ch).length > 2)) return null;
  const level: CustomLevel = { id: d.id, name: d.name.slice(0, MAX_NAME), theme, boss, map: [...map] };
  if (typeof d.basedOn === 'string') level.basedOn = d.basedOn.slice(0, 10);
  return level;
}

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const STORAGE_KEY = 'polygonia-my-levels';

export function loadLevels(store: KeyValueStore | undefined): CustomLevel[] {
  let raw: string | null = null;
  try {
    raw = store?.getItem(STORAGE_KEY) ?? null;
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    const levels = list.map(readLevel).filter((l) => l !== null);
    // Something unreadable (say, from a newer version): keep the original aside, as the next save drops it.
    if (!Array.isArray(parsed) || levels.length < list.length) store?.setItem(`${STORAGE_KEY}-unreadable`, raw);
    return levels;
  } catch {
    try {
      if (raw) store?.setItem(`${STORAGE_KEY}-unreadable`, raw);
    } catch {
      // Storage is full or unavailable.
    }
    return [];
  }
}

function storeLevels(store: KeyValueStore | undefined, levels: CustomLevel[]): boolean {
  try {
    if (!store) return false;
    store.setItem(STORAGE_KEY, JSON.stringify(levels));
    return true;
  } catch {
    return false;
  }
}

/** Adds or replaces one level. Reads the list again first, so another tab's levels are kept. False if not saved. */
export function saveLevel(store: KeyValueStore | undefined, level: CustomLevel): boolean {
  const levels = loadLevels(store);
  const known = levels.some((l) => l.id === level.id);
  return storeLevels(store, known ? levels.map((l) => (l.id === level.id ? level : l)) : [...levels, level]);
}

export function deleteLevel(store: KeyValueStore | undefined, id: string): boolean {
  return storeLevels(store, loadLevels(store).filter((l) => l.id !== id));
}

/** Runs of the same character become a count: "....##" is "4.2#". Maps never hold digits. */
export function packMap(map: string[]): string {
  return map.map((l) => l.replace(/(.)\1+/g, (run, ch: string) => `${run.length}${ch}`)).join('/');
}

export function unpackMap(packed: string): string[] | null {
  const rows = packed.split('/');
  if (rows.length !== LEVEL_ROWS) return null;
  const out: string[] = [];
  for (const row of rows) {
    let line = '';
    for (const [, count, ch] of row.matchAll(/(\d*)(\D)/g)) {
      const n = count ? Number(count) : 1;
      if (line.length + n > MAX_COLS) return null;
      line += ch.repeat(n);
    }
    out.push(line);
  }
  return out;
}

/** The whole level as one piece of text that is safe in a web address. */
export function toShareCode(level: CustomLevel): string {
  const { name, theme, boss, basedOn, map } = level;
  const bytes = new TextEncoder().encode(JSON.stringify({ name, theme, boss, basedOn, map: packMap(map) }));
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Reads a share code, or a whole link that holds one. The level gets a new id, so it never replaces another. */
export function fromShareCode(text: string): CustomLevel | null {
  try {
    const code = text.trim().replace(/^.*#level=/s, '');
    const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const data = JSON.parse(json) as Record<string, unknown>;
    if (typeof data.map !== 'string') return null;
    return readLevel({ ...data, map: unpackMap(data.map), id: newId() });
  } catch {
    return null;
  }
}
