/** World 3: Dragon Dusk, at sunset, where the dragon Pentragon rules the sky. Legend: see world1.ts. */
import { joinSegments } from '../logic/level';
import { seg } from './segments';
import type { LevelDef } from './types';

// ---------- Level 1: Ember Road ----------

const emberStart = seg({
  9: '.................F............',
  10: '...............====...........',
  13: '...P........e.........w.......',
});

/** A hedgehog in a wooden hut: needs Fire. */
const emberHut = seg({
  8: '...................f..........',
  10: '..............WWWWW...........',
  11: '..............W...W...........',
  12: '..............W.h.W...........',
  13: '....w.........W...W.....e.....',
});

/** A gap in the road; a hedgehog floats on a ledge above it. */
const emberGap = seg({
  7: '.............h................',
  8: '............===...............',
  11: '..........................f...',
  13: '......................^.......',
  14: '#######........###############',
  15: '#######........###############',
  16: '#######........###############',
});

const emberEnd = seg({
  10: '.........===..................',
  13: '....g................y....D...',
});

// ---------- Level 2: Glowing Dunes ----------

const dunesStart = seg({
  10: '..................F...........',
  13: '...P.....r..........a.........',
});

/** Dunes rise and fall. */
const dunes = seg({
  6: '.......h......................',
  7: '......===.....................',
  11: '..............#####...........',
  12: '..........#############.......',
  13: '..w...#####################...',
});

/** A sand cellar under a cracked floor: needs Stone. */
const sandCellar = seg({
  10: '......................f.......',
  11: '.....#######CCCC#######.......',
  12: '.....###............###.......',
  13: '.....###..h....F....###...l...',
});

/** A wooden crate on a dune, after a Braise. */
const dunesCrate = seg({
  8: '..........................z...',
  11: '................WWW...........',
  12: '................WhW...........',
  13: '....e...........WWW.......D...',
});

// ---------- Level 3: Dragon Peaks ----------

const peaksStart = seg({
  9: '............F.................',
  10: '...........===................',
  13: '..P.....G............R........',
});

/** Peaks over deep gaps; a hedgehog sits on the tallest one. */
const peaks = seg({
  5: '.................h............',
  6: '................###...........',
  7: '................###...........',
  8: '................###...........',
  9: '................###...........',
  10: '.......###......###.......#...',
  11: '.......###......###.......#...',
  12: '.......###......###.......#...',
  13: '.......###......###.......#...',
  14: '####...###......###...########',
  15: '####...###......###...########',
  16: '####...###......###...########',
});

/** Flying enemies over a long jump, then a Braise for what comes next. */
const skyBridge = seg({
  8: '.........f..........f.........',
  10: '.......====......====.........',
  13: '...........................e..',
  14: '####......##......############',
  15: '####......##......############',
  16: '####......##......############',
});

/** A hedgehog behind a wooden wall at the end of the peaks: needs Fire. */
const peakEnd = seg({
  9: '.........###########..........',
  10: '.........W.........#..........',
  11: '.........W.........#..........',
  12: '.........W....F....#..........',
  13: '..^......W.....h...#....D.....',
});

// ---------- Level 4: Pentragon ----------

const pentragonApproach = seg({
  6: '....................h.........',
  7: '...................===........',
  13: '..P.e.l.z.g..........a.y.r....',
});

/** Pentragon's sky: high platforms to reach the flying dragon. */
const pentragonArena = seg({
  6: '....h.........................',
  7: '...===....................===.',
  9: '...............M..............',
  10: '..........====.....====.......',
  13: '...........................D..',
});

export const WORLD_3: LevelDef[] = [
  { name: 'Ember Road', map: joinSegments([emberStart, emberHut, emberGap, emberEnd]) },
  { name: 'Glowing Dunes', map: joinSegments([dunesStart, dunes, sandCellar, dunesCrate]) },
  { name: 'Dragon Peaks', map: joinSegments([peaksStart, peaks, skyBridge, peakEnd]) },
  { name: "Pentragon's Sky", map: joinSegments([pentragonApproach, pentragonArena]), boss: 'pentragon' },
];
