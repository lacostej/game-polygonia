/** Turns levels from the level editor into what the stage plays, and game levels into editable copies. */
import { type CustomLevel, newId } from '../logic/customLevel';
import { WORLDS } from './index';
import { THEME_SONGS } from './themes';
import type { WorldDef } from './types';

/** A world of its own holding only this level, with the look and song of the theme. */
export function customWorld(level: CustomLevel): WorldDef {
  const { name, map, theme, boss } = level;
  const final = boss === 'daltorko' || boss === 'tokiro';
  return { name: 'My levels', theme, song: THEME_SONGS[theme], levels: [final ? { name, map, boss: 'final', finalBoss: boss } : { name, map, boss }] };
}

/** The game's levels that can be copied into the editor. */
export const COPYABLE = WORLDS.flatMap((world, w) =>
  world.levels.map((level, l) => ({ key: `${w + 1}-${l + 1}`, theme: level.theme ?? world.theme, level })),
);

export function copyGameLevel(key: string): CustomLevel | null {
  const found = COPYABLE.find((c) => c.key === key);
  if (!found) return null;
  const { level, theme } = found;
  const boss = level.boss === 'final' ? (level.finalBoss ?? 'daltorko') : (level.boss ?? 'triangulo');
  return { id: newId(), name: `${level.name} (copy)`, theme, boss, map: [...level.map], basedOn: key };
}
