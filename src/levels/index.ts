import { parseLevel } from '../logic/level';
import type { Freed } from '../logic/progress';
import { applyPublished, PUBLISHED_FILES } from './published';
import type { WorldDef } from './types';
import { WORLD_1 } from './world1';
import { WORLD_2 } from './world2';
import { WORLD_3 } from './world3';
import { WORLD_4 } from './world4';

/** The four worlds as first made, in order. Each has three short levels, then a boss level. */
export const ORIGINAL_WORLDS: WorldDef[] = [
  { name: 'Trigon Meadows', theme: 'sunrise', song: 'meadows', levels: WORLD_1 },
  { name: 'Bone Hollow', theme: 'graveyard', song: 'graveyard', levels: WORLD_2 },
  { name: 'Dragon Dusk', theme: 'sunset', song: 'dusk', levels: WORLD_3 },
  { name: 'Shadow Realm', theme: 'dark', song: 'shadow', levels: WORLD_4 },
];

const published = applyPublished(ORIGINAL_WORLDS, PUBLISHED_FILES);

/** The worlds that are played: the original ones, with the levels published from the editor in their places. */
export const WORLDS: WorldDef[] = published.worlds;
/** Which levels ("1-2") come from the editor. */
export const REPLACED: string[] = published.replaced;

/** Every hedgehog the player can free before the final battle. */
export const HEDGEHOGS_IN_GAME = WORLDS.flatMap((w) => w.levels).reduce(
  (sum, l) => sum + parseLevel(l.map).spawns.filter((s) => s.kind === 'hedgehog').length,
  0,
);

/** Hedgehogs in one level (shown on the level select doors). */
export function hedgehogsIn(world: number, level: number): number {
  return parseLevel(WORLDS[world].levels[level].map).spawns.filter((s) => s.kind === 'hedgehog').length;
}

/** Hedgehogs in one world. */
export function hedgehogsInWorld(world: number): number {
  return WORLDS[world].levels.reduce((sum, _l, i) => sum + hedgehogsIn(world, i), 0);
}

/**
 * Saved hedgehog counts, cut to what each level holds now: a count from before a level was replaced by one with
 * fewer hedgehogs would otherwise make up for hedgehogs missed elsewhere.
 */
export function countedFreed(freed: Freed): Freed {
  return Object.fromEntries(
    WORLDS.flatMap((w, wi) => w.levels.map((_l, li) => [`${wi + 1}-${li + 1}`, li, wi] as const))
      .filter(([key]) => key in freed)
      .map(([key, li, wi]) => [key, Math.min(freed[key], hedgehogsIn(wi, li))]),
  );
}
