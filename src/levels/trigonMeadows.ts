/**
 * World 1, stage 1: Trigon Meadows.
 * Each segment is 30 columns x 17 rows; one character = one 32px tile.
 * Legend: # ground   = platform   W wood (burn with Fire)   C cracked (break with Stone)
 *         P start    D goal door  F food   h caged hedgehog
 *         t Trissos  f Flapgon    g Bing (Warrior)   r Roc (Stone)   e Braise (Fire)
 *         ^ Spikey   G corrupted Bing   R corrupted Roc   M boss (Triangulo)
 * Creature designs and names are Maxime's.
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
  '...P...........t..............',
  GROUND, GROUND, GROUND,
];

/** A pit and the first Bing. */
const pit = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '......f.......................',
  '..........====................',
  SKY,
  SKY,
  '...................g..........',
  '#######....###################',
  '#######....###################',
  '#######....###################',
];

/** Braise spits fire. */
const fire = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '.....................===......',
  SKY,
  SKY,
  '..............======..........',
  SKY,
  '......e..................t....',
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
  '......t...........W..F..h...#.',
  GROUND, GROUND, GROUND,
];

/** Roc, then a hedgehog under a cracked floor: needs Stone. */
const crackedFloor = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...................t..........',
  '........#####CCC#######.......',
  '........##.........####.......',
  '....r...##..F...h..####.......',
  GROUND, GROUND, GROUND,
];

/** Corrupted enemies and spikes. */
const corrupted = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '............F.................',
  '..........====....==..........',
  SKY,
  SKY,
  '....G.....^^......^.......R...',
  GROUND, GROUND, GROUND,
];

/** Boss arena: Triangulo. The goal door opens when the boss is beaten. */
const arena = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...==....................==...',
  SKY,
  '..................M...........',
  '...........................D..',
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
