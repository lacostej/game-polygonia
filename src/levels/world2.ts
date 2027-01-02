/** World 2: Bone Hollow, a graveyard in daylight. Three levels, then Skelocto's crypt. Legend: see world1.ts. */
import { seg } from './segments';
import { grow } from './challenges';
import type { LevelDef } from './types';

// ---------- Level 1: Quiet Graves ----------

const gravesStart = seg({
  9: '....................F.........',
  10: '..................====........',
  11: '..........Y...................',
  13: '...P..........w...............',
});

const graves = seg({
  8: '..........f...................',
  10: '.....====..........===........',
  13: '..G.........^^.........w......',
});

/** An open grave (a pit) with a hedgehog floating above it, then a Braise. */
const openGrave = seg({
  8: '..........h...................',
  9: '.........===..................',
  13: '....................e.........',
  14: '######.....###################',
  15: '######.....###################',
  16: '######.....###################',
});

/** A wooden crypt door: needs Fire. */
const woodCrypt = seg({
  10: '..................###########.',
  11: '.............E....W.........#.',
  12: '..................W.........#.',
  13: '.....w............W..F..h...#.',
});

const gravesEnd = seg({
  10: '.......==.....................',
  13: '...........R.............D....',
});

// ---------- Level 2: Crypt Steps ----------

const cryptStart = seg({
  9: '....................A.........',
  10: '...................===........',
  12: '..........F...................',
  13: '...P.............r.......z....',
});

/** A crypt under a cracked floor: needs Stone. */
const sunkenCrypt = seg({
  10: '...................w..........',
  11: '....K...#####CCCC######.......',
  12: '........##..........###.......',
  13: '....y...##..F...h...###.......',
});

/** Tomb steps up to a high hedgehog. */
const tombSteps = seg({
  5: '..................h...........',
  6: '.................====.........',
  11: '......................########',
  12: '................##############',
  13: '..a.......####################',
});

const ghostDrop = seg({
  8: '...............f..............',
  11: '########......................',
  12: '########......................',
  13: '########......g.........F.....',
});

const cryptEnd = seg({
  9: '...........h..................',
  10: '..........===.................',
  13: '.....^............l......D....',
});

// ---------- Level 3: Old Chapel ----------

const chapelStart = seg({
  9: '.............F................',
  10: '............===...............',
  11: '........Z.....................',
  13: '..P...........e........G......',
});

/** The chapel's wooden door: needs Fire. */
const chapelWood = seg({
  10: '.......###########............',
  11: '...E...W.........#............',
  12: '.......W.........#............',
  13: '.......W..F...h..#.....R......',
});

/** Climb the belfry platforms; a Roc waits below. */
const belfry = seg({
  4: '.....................h........',
  5: '....................===.......',
  7: '..............===.............',
  9: '........===........z..........',
  11: '..===.........................',
  13: '.........a.........r..........',
});

/** The chapel cellar under a cracked floor: needs Stone. */
const chapelCellar = seg({
  11: '.K..######CCC######...........',
  12: '....###.........###...........',
  13: '.l..###..h..F...###......D....',
});

// ---------- Level 4: Skelocto ----------

const skeloctoApproach = seg({
  7: '..........h...................',
  8: '.........===..................',
  11: '......B.......................',
  13: '.P..........r.g.z.a......y.e..',
});

/** Skelocto flies over the crypt: platforms let Kenshya reach it. */
const skeloctoArena = seg({
  8: '.........................h....',
  9: '........................===...',
  10: '....F.........M...............',
  11: '...===...........===..........',
  13: '...........................D..',
});

export const WORLD_2: LevelDef[] = [
  { name: 'Quiet Graves', map: grow(1, 0, [gravesStart, graves, openGrave, woodCrypt, gravesEnd]) },
  { name: 'Crypt Steps', map: grow(1, 1, [cryptStart, sunkenCrypt, tombSteps, ghostDrop, cryptEnd]) },
  { name: 'Old Chapel', map: grow(1, 2, [chapelStart, chapelWood, belfry, chapelCellar]) },
  { name: "Skelocto's Crypt", map: grow(1, 3, [skeloctoApproach, skeloctoArena], true), boss: 'skelocto' },
];
