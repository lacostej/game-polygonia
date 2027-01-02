/// <reference types="vite/client" />
/**
 * Editor levels that replace the game's own, for everyone who plays. Each is a file in levels/published/, named
 * after the level it replaces and the time it was made (1-2_20270101-140530.json). The newest file for a level
 * counts; one that says { "original": true } brings the first version back.
 *
 * The editor cannot write to the repository itself: it opens GitHub's "new file" page filled in, and someone who
 * may write to the repository commits it there. That starts the usual build, so the site needs no server or password.
 */
import { type CustomLevel, findProblems, packMap, readLevel, unpackMap } from '../logic/customLevel';
import { THEME_SONGS } from './themes';
import type { LevelDef, WorldDef } from './types';

const NEW_FILE = 'https://github.com/lacostej/game-polygonia/new/main/src/levels/published';
const FILE_NAME = /(\d+-\d+)_(\d{8}-\d{6})\.json$/;
/** GitHub refuses longer addresses (about 8000 characters). */
const MAX_ADDRESS = 7500;

/** The files, keyed by path. */
export const PUBLISHED_FILES: Record<string, unknown> = import.meta.glob('./published/*.json', { eager: true, import: 'default' });

/** Why a level cannot take this place in the game, or null if it can. */
export function slotProblem(level: Pick<CustomLevel, 'map'>, target: LevelDef): string | null {
  const blocking = findProblems(level.map).find((p) => p.blocking);
  if (blocking) return blocking.text;
  if (target.boss && !level.map.join('').includes('M')) return 'This is a boss level: the new one needs a boss too.';
  return null;
}

/** The editor level as a level of the game, in the place of `target`. */
function inPlaceOf(target: LevelDef, level: CustomLevel): LevelDef {
  const def: LevelDef = { name: level.name || target.name, map: level.map, theme: level.theme, song: THEME_SONGS[level.theme] };
  if (!level.map.join('').includes('M')) return def;
  // The story decides who waits at the very end: Tokiro if every hedgehog is free, otherwise Daltorko.
  if (target.boss === 'final') return { ...def, boss: 'final' };
  if (level.boss === 'daltorko' || level.boss === 'tokiro') return { ...def, boss: 'final', finalBoss: level.boss };
  return { ...def, boss: level.boss };
}

/** Reads one published file: a level, 'original', or null if it cannot be used. */
export function readPublished(data: unknown): CustomLevel | 'original' | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.original === true) return 'original';
  return typeof d.map === 'string' ? readLevel({ ...d, id: 'published', map: unpackMap(d.map) }) : null;
}

/** The worlds with every published level in its place, and the keys ("1-2") of the replaced ones. */
export function applyPublished(worlds: WorldDef[], files: Record<string, unknown>): { worlds: WorldDef[]; replaced: string[] } {
  const newest = new Map<string, { time: string; level: CustomLevel | 'original' }>();
  for (const [path, data] of Object.entries(files)) {
    const [, key, time] = FILE_NAME.exec(path) ?? [];
    const level = readPublished(data);
    if (!key || !level || (newest.get(key)?.time ?? '') > time) continue;
    newest.set(key, { time, level });
  }
  const replaced: string[] = [];
  const result = worlds.map((world, w) => ({
    ...world,
    levels: world.levels.map((target, l) => {
      const key = `${w + 1}-${l + 1}`;
      const level = newest.get(key)?.level;
      if (!level || level === 'original' || slotProblem(level, target)) return target;
      replaced.push(key);
      return inPlaceOf(target, level);
    }),
  }));
  return { worlds: result, replaced };
}

/** GitHub's "new file" page, filled in. Null if the level is too big to fit in an address. */
export function publishAddress(key: string, level: CustomLevel | 'original', now = new Date()): string | null {
  const time = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const content = level === 'original'
    ? { original: true }
    : { name: level.name, theme: level.theme, boss: level.boss, map: packMap(level.map) };
  const query = new URLSearchParams({ filename: `${key}_${time}.json`, value: `${JSON.stringify(content, null, 2)}\n` });
  const address = `${NEW_FILE}?${query}`;
  return address.length > MAX_ADDRESS ? null : address;
}
