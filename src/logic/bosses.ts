/**
 * How hard each boss is, as data, so the difficulty can be tuned in one place (and ported to Godot).
 * Bosses get harder one after the other: Triangulo is the gentle first one, the final fight the hardest.
 * Times are in milliseconds, speeds in pixels per second. "Angry" values apply below half health.
 */
export interface BossTuning {
  hp: number;
  /** Time between two attacks (a hop, a throw, a breath, a teleport), calm and angry. */
  attackEveryMs: [number, number];
  /** How many shots an attack fires, calm and angry. */
  shots: [number, number];
  shotSpeed: number;
  /** Time before the first attack once the boss wakes up. */
  firstAttackMs: number;
}

export const BOSS_ORDER = ['triangulo', 'skelocto', 'pentragon', 'daltorko', 'tokiro'] as const;
export type BossId = (typeof BOSS_ORDER)[number];

export const BOSS_TUNING: Record<BossId, BossTuning> = {
  // Hops slowly toward Kenshya; a shockwave only every third landing, easy to jump over.
  triangulo: { hp: 7, attackEveryMs: [1900, 1400], shots: [1, 1], shotSpeed: 170, firstAttackMs: 1500 },
  skelocto: { hp: 9, attackEveryMs: [2300, 1800], shots: [3, 3], shotSpeed: 190, firstAttackMs: 1500 },
  pentragon: { hp: 10, attackEveryMs: [2400, 1900], shots: [2, 3], shotSpeed: 210, firstAttackMs: 1800 },
  daltorko: { hp: 12, attackEveryMs: [2600, 2100], shots: [3, 4], shotSpeed: 190, firstAttackMs: 1800 },
  tokiro: { hp: 12, attackEveryMs: [2800, 2300], shots: [0, 0], shotSpeed: 270, firstAttackMs: 2000 },
};

/** The attack interval or shot count for the boss's current mood. */
export function pick(pair: [number, number], angry: boolean): number {
  return pair[angry ? 1 : 0];
}
