/**
 * Challenge segments added between the hand-made ones to make levels longer and harder as the game goes on
 * (see logic/difficulty.ts). Four tiers, easiest first. They hold no hedgehogs (each level keeps 2 or 3) and
 * no wood or cracked floors (those need abilities). Legend: see world1.ts.
 */
import { joinSegments } from '../logic/level';
import { challengeTier, interleave, targetSegments } from '../logic/difficulty';
import { GROUND, seg } from './segments';

const PIT = (from: number, to: number) => GROUND.slice(0, from) + '.'.repeat(to - from) + GROUND.slice(to);

export const CHALLENGES: Record<number, string[][]> = {
  1: [
    seg({ 13: '.....w..............w.........', 14: PIT(10, 13), 15: PIT(10, 13), 16: PIT(10, 13) }),
    seg({ 10: '..............f...............', 11: '...........======.............', 13: '...g......................w...' }),
    seg({ 9: '.............F................', 10: '...........=====..............', 13: '.....w.................e......' }),
    seg({ 11: '.......####.........####......', 12: '.......####.........####......', 13: '..l....####....w....####......' }),
    seg({ 10: '.....f..............f.........', 13: '..........r.........^.........', 14: PIT(24, 27), 15: PIT(24, 27), 16: PIT(24, 27) }),
  ],
  2: [
    seg({ 11: '.............===..............', 12: '.........f....................', 13: '..w..........................r', 14: PIT(7, 20), 15: PIT(7, 20), 16: PIT(7, 20) }),
    seg({ 13: '...G....^^.......^^.....y.....' }),
    seg({ 11: '..........####.......####.....', 12: '..........####.......####.....', 13: '..e.......####...a...####..w..' }),
    seg({ 8: '..........F...................', 9: '.........===..................', 11: '....===.........===...........', 13: '..^.........z.........G.......' }),
    seg({ 10: '.......f..........f...........', 13: '..g......^.........R..........', 14: PIT(12, 17), 15: PIT(12, 17), 16: PIT(12, 17) }),
  ],
  3: [
    seg({ 10: '.......f.........f............', 11: '.....===.....===.....===......', 13: '..R...........................', 14: PIT(4, 25), 15: PIT(4, 25), 16: PIT(4, 25) }),
    seg({ 13: '..G..^..e..^^..R..^..z...^^...' }),
    seg({ 6: '...................F..........', 7: '..................===.........', 9: '.............===......f.......', 11: '........===...................', 13: '...a..........^^^^^^..........' }),
    seg({ 9: '.....e..........e.............', 10: '....====.......====...........', 13: '.G........^^........R....y....', 14: PIT(22, 24), 15: PIT(22, 24), 16: PIT(22, 24) }),
    seg({ 10: '..........f.........f.........', 11: '...........==.....==..........', 13: '..l.^^......................z.', 14: PIT(8, 25), 15: PIT(8, 25), 16: PIT(8, 25) }),
  ],
  4: [
    seg({ 9: '..........f..........f........', 11: '......==......==......==......', 13: '..G...........................', 14: PIT(5, 25), 15: PIT(5, 25), 16: PIT(5, 25) }),
    seg({ 9: '......F.......................', 10: '....====........====..........', 13: '..R.e.G..^^.R..y..G.^^..e..R..' }),
    seg({ 13: '...^^.......G...........^^....', 14: '########....######....########', 15: '########....######....########', 16: '########....######....########' }),
    seg({ 8: '...........f.......f..........', 10: '.........==.........==........', 12: '....==.......==.......==......', 13: '.R............................', 14: PIT(3, 27), 15: PIT(3, 27), 16: PIT(3, 27) }),
    seg({ 11: '.....####.....####.....####...', 12: '.....####.....####.....####...', 13: '..e..####.^^..####.G..####..z.' }),
  ],
};

/**
 * Tunnels: a low ceiling that reaches the top of the map, so Kenshya cannot fly over the monsters
 * and must get through on the ground (Jerome: levels were too easy to skip by flying).
 */
const roof = (to: number, rows: Partial<Record<number, string>>) => {
  const r: Partial<Record<number, string>> = {};
  for (let i = 0; i <= to; i++) r[i] = '....' + '#'.repeat(22) + '....';
  return seg({ ...r, ...rows });
};
export const TUNNELS: Record<number, string[][]> = {
  2: [roof(9, { 13: '.........w.....^.....g........' })],
  3: [roof(9, { 13: '.....G....e....^^....R....y...' })],
  4: [roof(10, { 13: '....R..^^..G..e..^^..R..G.....' })],
};

/** Every third extra segment from tier 2 on is a tunnel. */
const isTunnel = (tier: number, k: number) => tier >= 2 && k % 3 === 1;

/**
 * Joins a level's hand-made segments with the challenge segments it needs to reach its length
 * (world and level count from 0; `boss` levels keep their arena last).
 */
export function grow(world: number, level: number, base: string[][], boss = false): string[] {
  const extra = Math.max(0, targetSegments(world, level, boss) - base.length);
  const extras = Array.from({ length: extra }, (_, k) => {
    const tier = challengeTier(world, level, k);
    const pool = isTunnel(tier, k) ? TUNNELS[tier] : CHALLENGES[tier];
    return pool[(k + level * 2 + world) % pool.length];
  });
  return joinSegments(interleave(base, extras));
}
