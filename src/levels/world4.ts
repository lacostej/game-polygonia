/**
 * World 4: Shadow Realm, very dark: only the light around Kenshya shows the way.
 * Daltorko's corruption is everywhere. The last level is his floating castle. Legend: see world1.ts.
 */
import { seg } from './segments';
import { grow } from './challenges';
import type { LevelDef } from './types';

// ---------- Level 1: Shadow Path ----------

const shadowStart = seg({
  10: '.................F............',
  11: '.........Y......===...........',
  13: '...P..........w......G........',
});

/** Spikes in the dark, and a hedgehog on a ledge. */
const shadowSpikes = seg({
  7: '..............h...............',
  8: '.............===..............',
  11: '......===.............===.....',
  13: '.........^^^.....R.......e....',
});

/** A shadowy wooden shed: needs Fire. */
const shadowShed = seg({
  10: '.........WWWWWWW..............',
  11: '.....E...W.....W.......f......',
  12: '.........W..h..W..............',
  13: '.........W..F..W.....G....D...',
});

// ---------- Level 2: Black Spires ----------

const spiresStart = seg({
  9: '..............F...............',
  10: '.............===..............',
  11: '.........L....................',
  13: '...P..........r......y........',
});

/** Climb the spires over a pit. */
const spires = seg({
  4: '..................h...........',
  5: '.................###..........',
  6: '.................###..........',
  7: '.................###..........',
  8: '.................###..........',
  9: '..........###....###..........',
  10: '..........###....###..........',
  11: '..........###....###..........',
  12: '..........###....###..........',
  13: '.....R....###....###....f.....',
  14: '########..###....###..########',
  15: '########..###....###..########',
  16: '########..###....###..########',
});

/** A vault under a cracked floor: needs Stone. */
const spireVault = seg({
  10: '........................f.....',
  11: '.K..######CCCC######..........',
  12: '....###..........###..........',
  13: '.G..###.h...F....###...^...D..',
});

// ---------- Level 3: Castle Gate ----------

const gateStart = seg({
  10: '.................F............',
  11: '.........B....................',
  13: '...P..........e.....G.....a...',
});

/** The wooden castle gate: needs Fire. A hedgehog is locked behind it. */
const woodGate = seg({
  9: '..........##########..........',
  10: '..........W........#..........',
  11: '......E...W........#..........',
  12: '..........W........#..........',
  13: '....R.....W...h....#.....z....',
});

/** Floating stones up the castle wall, a hedgehog at the top. */
const castleWall = seg({
  3: '.......................h......',
  4: '......................===.....',
  6: '...............===............',
  8: '........===...................',
  10: '..===.........................',
  13: '..........^...^...^.....r.....',
});

/** The gatehouse floor is cracked: needs Stone. */
const gatehouse = seg({
  11: '.K.#######CCCC#######.........',
  12: '...###.............##.........',
  13: '...###...h...F......##...l.D..',
});

// ---------- Level 4: the final battle ----------

const castleApproach = seg({
  9: '..........F...................',
  10: '.........===..................',
  11: '......Z.......................',
  13: '.P..........g.y.e.l.r.a.z.....',
});

/**
 * Daltorko's throne room. Who waits here depends on the hedgehogs:
 * all of them freed means Tokiro the armadillo, otherwise Daltorko himself.
 */
const throneRoom = seg({
  8: '...===....................===.',
  10: '...........F...M.......F......',
  11: '..........====.....====.......',
  13: '...........................D..',
});

export const WORLD_4: LevelDef[] = [
  { name: 'Shadow Path', map: grow(3, 0, [shadowStart, shadowSpikes, shadowShed]) },
  { name: 'Black Spires', map: grow(3, 1, [spiresStart, spires, spireVault]) },
  { name: 'Castle Gate', map: grow(3, 2, [gateStart, woodGate, castleWall, gatehouse]) },
  { name: 'Floating Castle', map: grow(3, 3, [castleApproach, throneRoom], true), boss: 'final' },
];
