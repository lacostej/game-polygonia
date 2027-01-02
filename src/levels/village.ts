/**
 * Kenshya's village, the training ground reached from the title screen. Legend: see world1.ts,
 * plus ~ water (a shallow lake: stand on its shore, hold down and attack to fish) and S a Sanoit villager.
 * Creatures here come back a few seconds after being beaten, so every ability can be practised.
 */
import { joinSegments } from '../logic/level';
import { seg } from './segments';
import type { LevelDef, WorldDef } from './types';

/** The village square, with Sanoit villagers and one power bubble of each kind. */
const square = seg({
  9: '...............F..............',
  10: '..............====............',
  11: '......B..K..E..Y..Z..A..L.....',
  13: '...P.....S..........S.........',
});

/** The training field: one creature of each ability, wood to burn and a cracked floor to break. */
const field = seg({
  10: '....................===.......',
  12: '........................W.....',
  13: '..g...r...e...y...z...a.W..l..',
});

const field2 = seg({
  11: '....#####CCCC#####............',
  12: '....##..........##............',
  13: '.w..##....F.....##.....^......',
});

/** The lake: fish from the shore, then the door goes back to the title screen. */
const lake = seg({
  13: '.....S.....................D..',
  14: '#####~~~~~~~~~~~~~~~##########',
});

export const VILLAGE: LevelDef = {
  name: "Kenshya's village",
  map: joinSegments([square, field, field2, lake]),
  training: true,
};

export const VILLAGE_WORLD: WorldDef = { name: 'Village', theme: 'village', song: 'meadows', levels: [VILLAGE] };
