/** Turns levels from the level editor into what the stage plays, and game levels into editable copies. */
import { type CustomLevel, newId } from '../logic/customLevel';
import { WORLDS } from './index';
import type { ThemeId, WorldDef } from './types';
import { VILLAGE_WORLD } from './village';

const worldWith = (theme: ThemeId) => [...WORLDS, VILLAGE_WORLD].find((w) => w.theme === theme) ?? WORLDS[0];

/** A world of its own holding only this level, with the look and song of the theme. */
export function customWorld(level: CustomLevel): WorldDef {
  const boss = level.boss === 'daltorko' || level.boss === 'tokiro' ? 'final' : level.boss;
  return { ...worldWith(level.theme), name: 'My levels', levels: [{ name: level.name, map: level.map, boss }] };
}

/** The game's levels that can be copied into the editor. */
export const COPYABLE = WORLDS.flatMap((world, w) =>
  world.levels.map((level, l) => ({ key: `${w + 1}-${l + 1}`, theme: world.theme, level })),
);

export function copyGameLevel(key: string): CustomLevel | null {
  const found = COPYABLE.find((c) => c.key === key);
  if (!found) return null;
  const { level, theme } = found;
  const boss = level.boss === 'final' ? 'daltorko' : (level.boss ?? 'triangulo');
  return { id: newId(), name: `${level.name} (copy)`, theme, boss, map: [...level.map], basedOn: key };
}
