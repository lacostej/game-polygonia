/** Helpers for writing level maps. Every segment is 30 columns x 17 rows. */

export const SKY = '..............................';
export const GROUND = '##############################';
export const ROWS = 17;

/**
 * Builds a segment from only the rows that hold something: other rows are sky,
 * and rows 14 to 16 are ground unless given.
 */
export function seg(rows: Partial<Record<number, string>>): string[] {
  return Array.from({ length: ROWS }, (_, r) => rows[r] ?? (r >= 14 ? GROUND : SKY));
}
