import { parseLevel } from '../logic/level';
import type { WorldDef } from './types';
import { WORLD_1 } from './world1';
import { WORLD_2 } from './world2';
import { WORLD_3 } from './world3';
import { WORLD_4 } from './world4';

/** The four worlds in order. Each has three short levels, then a boss level. */
export const WORLDS: WorldDef[] = [
  { name: 'Trigon Meadows', theme: 'sunrise', song: 'meadows', levels: WORLD_1 },
  { name: 'Bone Hollow', theme: 'graveyard', song: 'graveyard', levels: WORLD_2 },
  { name: 'Dragon Dusk', theme: 'sunset', song: 'dusk', levels: WORLD_3 },
  { name: 'Shadow Realm', theme: 'dark', song: 'shadow', levels: WORLD_4 },
];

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
