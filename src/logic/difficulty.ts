/**
 * How long and how hard each level is (Jerome: levels get gradually longer and harder).
 * Level 1-1 keeps its length; every next level is one 30-column segment longer, and boss approaches grow
 * world by world. The extra segments are challenges from a tier that rises with the world.
 */

/** Level 1-1's length in segments: the gentle start Jerome found right. */
export const FIRST_LEVEL_SEGMENTS = 7;
export const LEVELS_PER_WORLD = 3;
export const MAX_TIER = 4;

/** How many segments a level should have, counting its own hand-made ones. */
export function targetSegments(world: number, level: number, boss: boolean): number {
  if (boss) return 2 + world;
  return FIRST_LEVEL_SEGMENTS + world * LEVELS_PER_WORLD + level;
}

/**
 * The challenge tier (1 easiest to 4 hardest) of the k-th extra segment of a level: the world's tier,
 * with every other extra one tier harder in a world's last level, so each world ends harder than it starts.
 */
export function challengeTier(world: number, level: number, k: number): number {
  const base = world + 1;
  const harder = level === LEVELS_PER_WORLD - 1 && k % 2 === 1;
  return Math.min(MAX_TIER, base + (harder ? 1 : 0));
}

/**
 * Spreads `extras` evenly between the hand-made segments, never before the first one (the start) or after
 * the last one (the goal door or the boss arena).
 */
export function interleave<T>(base: T[], extras: T[]): T[] {
  if (base.length < 2 || extras.length === 0) return [...base.slice(0, -1), ...extras, ...base.slice(-1)];
  const gaps = base.length - 1;
  const out: T[] = [];
  let used = 0;
  base.forEach((seg, i) => {
    out.push(seg);
    if (i === gaps) return;
    const until = Math.round(((i + 1) * extras.length) / gaps);
    while (used < until) out.push(extras[used++]);
  });
  return out;
}

/** No monster starts within this many columns of Kenshya's start (Jerome: no hits right at the start). */
export const SAFE_START_COLS = 10;
/** For this long after a level starts, monsters wait before they move or shoot. */
export const START_CALM_MS = 2000;
