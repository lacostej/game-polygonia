/**
 * World 1, stage 1: Trigon Meadows.
 * Each segment is 30 columns x 17 rows; one character = one 32px tile.
 * Legend: # ground   = platform   W wood (burn with Fire)   C cracked (break with Stone)
 *         P start    G goal door  F food   h caged hedgehog
 *         w Wobbit   f Flapgon    s Shardling (Blade)   b Blokk (Stone)   p Flarepent (Fire)
 *         ^ Spikey   S corrupted Shardling   B corrupted Blokk   M mini-boss
 */
import { joinSegments } from '../logic/level';

const SKY = '..............................';
const GROUND = '##############################';

/** Start: learn to run, jump and strike. */
const start = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '....................F.........',
  '..................====........',
  SKY,
  SKY,
  '...P...........w..............',
  GROUND, GROUND, GROUND,
];

/** A pit and the first Shardling. */
const pit = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '......f.......................',
  '..........====................',
  SKY,
  SKY,
  '...................s..........',
  '#######....###################',
  '#######....###################',
  '#######....###################',
];

/** Flarepent spits fire. */
const fire = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '.....................===......',
  SKY,
  SKY,
  '..............======..........',
  SKY,
  '......p..................w....',
  GROUND, GROUND, GROUND,
];

/** A hedgehog locked behind a wooden wall: needs Fire. */
const woodAlcove = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '..........f...................',
  SKY,
  SKY,
  '..................###########.',
  '..................W.........#.',
  '..................W.........#.',
  '......w...........W..F..h...#.',
  GROUND, GROUND, GROUND,
];

/** Blokk, then a hedgehog under a cracked floor: needs Stone. */
const crackedFloor = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...................w..........',
  '........#####CCC#######.......',
  '........##.........####.......',
  '....b...##..F...h..####.......',
  GROUND, GROUND, GROUND,
];

/** Corrupted enemies and spikes. */
const corrupted = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '............F.................',
  '..........====....==..........',
  SKY,
  SKY,
  '....S.....^^......^.......B...',
  GROUND, GROUND, GROUND,
];

/** Mini-boss arena. The goal door opens when the boss is beaten. */
const arena = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...==....................==...',
  SKY,
  '..................M...........',
  '...........................G..',
  GROUND, GROUND, GROUND,
];

export const TRIGON_MEADOWS = joinSegments([
  start,
  pit,
  fire,
  woodAlcove,
  crackedFloor,
  corrupted,
  arena,
]);
