/**
 * Hedgehog progress: the best number of hedgehogs freed in each level, kept between visits.
 * It decides the final boss: Tokiro the armadillo if every hedgehog was freed, otherwise Daltorko.
 */

/** Hedgehogs freed per level, keyed "world-level" (both counted from 1). */
export type Freed = Record<string, number>;

const STORAGE_KEY = 'polygonia-hedgehogs';

export function levelKey(world: number, level: number): string {
  return `${world + 1}-${level + 1}`;
}

/** Keeps the best count for a level; returns a new record. */
export function recordFreed(freed: Freed, key: string, count: number): Freed {
  return { ...freed, [key]: Math.max(freed[key] ?? 0, count) };
}

export function totalFreed(freed: Freed): number {
  return Object.values(freed).reduce((a, b) => a + b, 0);
}

export function finalBoss(freed: Freed, hedgehogsInGame: number): 'tokiro' | 'daltorko' {
  return totalFreed(freed) >= hedgehogsInGame ? 'tokiro' : 'daltorko';
}

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadFreed(store: KeyValueStore | undefined): Freed {
  try {
    const raw = store?.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Freed = {};
    for (const [k, v] of Object.entries(parsed)) if (typeof v === 'number' && v >= 0) out[k] = Math.floor(v);
    return out;
  } catch {
    return {};
  }
}

export function saveFreed(store: KeyValueStore | undefined, freed: Freed): void {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(freed));
  } catch {
    // Storage can be unavailable (private mode, sandboxed page); progress then lasts until reload.
  }
}

// ---------- Beaten levels and what they unlock ----------

/** Keys ("world-level", counted from 1) of the levels finished at least once. */
export type Beaten = string[];

const BEATEN_KEY = 'polygonia-beaten';

/**
 * Loads the beaten levels. A level with a saved hedgehog count was finished (counts are saved at the
 * level's end), so saves from before beaten levels were kept still unlock what they reached.
 */
export function loadBeaten(store: KeyValueStore | undefined, freed: Freed = {}): Beaten {
  let saved: string[] = [];
  try {
    const parsed: unknown = JSON.parse(store?.getItem(BEATEN_KEY) ?? '[]');
    if (Array.isArray(parsed)) saved = parsed.filter((k): k is string => typeof k === 'string');
  } catch {
    // A broken save counts as nothing beaten.
  }
  return [...new Set([...saved, ...Object.keys(freed)])].sort();
}

export function saveBeaten(store: KeyValueStore | undefined, beaten: Beaten): void {
  try {
    store?.setItem(BEATEN_KEY, JSON.stringify(beaten));
  } catch {
    // See saveFreed.
  }
}

export function recordBeaten(beaten: Beaten, key: string): Beaten {
  return beaten.includes(key) ? beaten : [...beaten, key].sort();
}

/**
 * Level 1-1 is always open; every other level opens once the one before it is beaten, and a world's first
 * level opens once the last level (the boss) of the world before is beaten.
 */
export function levelUnlocked(world: number, level: number, beaten: Beaten, levelsPerWorld: number): boolean {
  if (world === 0 && level === 0) return true;
  if (level > 0) return beaten.includes(levelKey(world, level - 1));
  return beaten.includes(levelKey(world - 1, levelsPerWorld - 1));
}

/** Hedgehogs freed in one world, summed over its levels. */
export function worldFreed(freed: Freed, world: number, levelsPerWorld: number): number {
  let sum = 0;
  for (let l = 0; l < levelsPerWorld; l++) sum += freed[levelKey(world, l)] ?? 0;
  return sum;
}
