/**
 * World 1: Trigon Meadows, at sunrise. Three short levels, then Triangulo's arena.
 * Legend for every world file:
 * Each segment is 30 columns x 17 rows; one character = one 32px tile.
 * Legend: # ground   = platform   W wood (burn with Fire)   C cracked (break with Stone)
 *         P start    D goal door  F food   h caged hedgehog
 *         w Wobbit   f Flapgon    g Bing (Warrior)   r Roc (Stone)   e Braise (Fire)
 *         y Yata (Ice)   z Foudre (Spark)   a Aero (Tornado)   l Feuillou (Leaf)
 *         ^ Spikey   G corrupted Bing   R corrupted Roc   M boss (Triangulo)
 *         Power bubbles (an ability without a creature): B Warrior   K Stone   E Fire   Y Ice   Z Spark
 *         A Tornado   L Leaf
 * Creature designs and names are Maxime's.
 */
import { GROUND, SKY } from './segments';
import { grow } from './challenges';
import type { LevelDef } from './types';

/** Start: learn to run, jump and strike. */
const start = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '....................F.........',
  '..................====........',
  '..........B...................',
  SKY,
  '...P...........w..............',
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
  '......e..................w....',
  GROUND, GROUND, GROUND,
];

/** A hedgehog locked behind a wooden wall: needs Fire. */
const woodAlcove = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '..........f...................',
  SKY, SKY,
  '..................###########.',
  '.............E....W.........#.',
  '..................W.........#.',
  '......w...........W..F..h...#.',
  GROUND, GROUND, GROUND,
];

/** Roc, then a hedgehog under a cracked floor: needs Stone. */
const crackedFloor = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...................w..........',
  '....K...#####CCC#######.......',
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

/** End of level 1: a last Wobbit and the goal door. */
const end1 = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '.......==.....................',
  SKY,
  SKY,
  '...........w.............D....',
  GROUND, GROUND, GROUND,
];

// ---------- Level 2: Rocky Steps ----------

/** Start: a Roc to copy Stone from. */
const stepsStart = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '....................L.........',
  '...................===........',
  SKY,
  '..........F...................',
  '...P.............r.......y....',
  GROUND, GROUND, GROUND,
];

/** Steps up, and a hedgehog on a high platform: float to reach it. */
const highHedgehog = [
  SKY, SKY, SKY, SKY, SKY,
  '..................h...........',
  '.................====.........',
  SKY, SKY, SKY, SKY,
  '......................########',
  '................##############',
  '..a.......####################',
  GROUND, GROUND, GROUND,
];

/** Braise, and a hedgehog shut in behind wood: needs Fire. */
const woodBox = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...................##########.',
  '########.......E...W........#.',
  '########...........W........#.',
  '########.....e.....W.....h..#.',
  GROUND, GROUND, GROUND,
];

/** A Roc, and a hedgehog under a cracked floor: needs Stone. */
const crackedRoom = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '.....................z........',
  '....K...######CCCC######......',
  '........###..........###......',
  '...r....###...F..h...###......',
  GROUND, GROUND, GROUND,
];

const end2 = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '..........l...............D...',
  GROUND, GROUND, GROUND,
];

// ---------- Level 3: Spiky Pass ----------

/** Start: a Bing to copy Warrior from. */
const passStart = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...............Z..............',
  '..............====............',
  SKY, SKY,
  '..P...........g...............',
  GROUND, GROUND, GROUND,
];

/** A wide pit with a hedgehog on a platform above it. */
const pitHedgehog = [
  SKY, SKY, SKY, SKY, SKY, SKY,
  '.......h......................',
  '......===.....................',
  SKY,
  '......f.............z.........',
  SKY,
  '...........===................',
  SKY,
  '.....................^^.......',
  '#####.....####################',
  '#####.....####################',
  '#####.....####################',
];

/** Corrupted enemies, spikes, and Braise. */
const gauntlet = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '...........F..................',
  '..........===.....===.........',
  SKY,
  SKY,
  '....G....e.^...a..R......^....',
  GROUND, GROUND, GROUND,
];

/** A hedgehog in a wooden box (Fire), and a Roc for what comes next. */
const woodCrate = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '........z.................f...',
  SKY, SKY,
  '..........E...WWW.............',
  '..............WhW.............',
  '.....y........WWW.......r.....',
  GROUND, GROUND, GROUND,
];

/** A hedgehog under a cracked floor (Stone), then the goal door. */
const passEnd = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '.K..######CCC######...........',
  '....###.........###...........',
  '.l..###..h..F...###......D....',
  GROUND, GROUND, GROUND,
];

// ---------- Level 4: Triangulo ----------

/** Pick an ability before the fight. Two hedgehogs wait on high platforms. */
const bossApproach = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '.....................h........',
  '....................===.......',
  SKY, SKY,
  '......A.......................',
  SKY,
  '.P..........g.y.e.l......r.a..',
  GROUND, GROUND, GROUND,
];

/** Boss arena: Triangulo. The goal door opens when the boss is beaten. */
const arena = [
  SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY, SKY,
  '....h....................F....',
  '...==....................==...',
  SKY,
  '..................M...........',
  '...........................D..',
  GROUND, GROUND, GROUND,
];

export const WORLD_1: LevelDef[] = [
  { name: 'Trigon Meadows', map: grow(0, 0, [start, pit, fire, woodAlcove, crackedFloor, corrupted, end1]) },
  { name: 'Rocky Steps', map: grow(0, 1, [stepsStart, highHedgehog, woodBox, crackedRoom, end2]) },
  { name: 'Spiky Pass', map: grow(0, 2, [passStart, pitHedgehog, gauntlet, woodCrate, passEnd]) },
  { name: "Triangulo's Arena", map: grow(0, 3, [bossApproach, arena], true), boss: 'triangulo' },
];
