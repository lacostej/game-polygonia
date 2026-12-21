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
