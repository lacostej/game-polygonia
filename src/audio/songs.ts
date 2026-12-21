/**
 * Music as data: one entry per eighth note for bass and lead, one chord per bar,
 * and drum patterns of 16 steps per bar. '.' is a rest. Kept free of Tone.js so it can be tested.
 */

export type SongId =
  | 'introCalm' | 'introDark' | 'introSad' | 'introTense' | 'introMagic' | 'introHero'
  | 'title' | 'meadows' | 'graveyard' | 'dusk' | 'shadow' | 'boss' | 'final';

/** Which instruments play a song (see music.ts). */
export type KitId = 'celestial' | 'piano' | 'musicbox' | 'warm' | 'shadow' | 'boss';

export interface Song {
  bpm: number;
  kit: KitId;
  /** Pad chord for each bar. */
  chords: string[][];
  /** Eight eighth notes per bar, space separated, one string per bar. */
  bass: string[];
  lead: string[];
  /** 16 steps per bar: 'x' = hit, '.' = rest. Repeated every bar. */
  drums: { kick: string; snare: string; hat: string };
}

const C = ['C4', 'E4', 'G4'];
const Am = ['A3', 'C4', 'E4'];
const F = ['F3', 'A3', 'C4'];
const G = ['G3', 'B3', 'D4'];
const Dm = ['D4', 'F4', 'A4'];
const E = ['E3', 'G#3', 'B3'];

/** World 1 (sunrise): bright and relaxed, C major, electric piano and marimba-like lead. */
export const STAGE_SONG: Song = {
  bpm: 112,
  kit: 'piano',
  chords: [C, Am, F, G, C, Am, Dm, G],
  bass: [
    'C2 . G2 . C3 . G2 .',
    'A1 . E2 . A2 . E2 .',
    'F1 . C2 . F2 . C2 .',
    'G1 . D2 . G2 . B1 .',
    'C2 . G2 . C3 . G2 .',
    'A1 . E2 . A2 . E2 .',
    'D2 . A2 . D3 . A2 .',
    'G1 . D2 . G2 . D2 .',
  ],
  lead: [
    'E5 . G5 . A5 G5 E5 .',
    'C5 . E5 . D5 C5 A4 .',
    'A4 . C5 . F5 . E5 D5',
    'D5 . . B4 G4 . . .',
    'E5 . G5 . C6 . B5 A5',
    'G5 . E5 . C5 . E5 .',
    'F5 . E5 . D5 . A4 .',
    'B4 . D5 . G5 . . .',
  ],
  drums: {
    kick: 'x.......x.x.....',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
  },
};

/** Boss theme: faster and tense, A minor, driving bass and a synth-brass lead. */
export const BOSS_SONG: Song = {
  bpm: 160,
  kit: 'boss',
  chords: [['A3', 'C4', 'E4'], F, G, E, ['A3', 'C4', 'E4'], F, Dm, E],
  bass: [
    'A1 A1 A2 A1 A1 A2 A1 G1',
    'F1 F1 F2 F1 F1 F2 F1 E1',
    'G1 G1 G2 G1 G1 G2 G1 F1',
    'E1 E1 E2 E1 E1 E2 E1 G#1',
    'A1 A1 A2 A1 A1 A2 A1 G1',
    'F1 F1 F2 F1 F1 F2 F1 E1',
    'D1 D1 D2 D1 D1 D2 D1 E1',
    'E1 E1 E2 E1 E2 E1 G#1 B1',
  ],
  lead: [
    'A4 . C5 . E5 . A5 G5',
    'F5 . E5 . C5 . A4 .',
    'G4 . B4 . D5 . G5 F5',
    'E5 . . G#4 B4 . E5 .',
    'A5 . G5 . E5 . C5 E5',
    'F5 . A5 . G5 F5 E5 .',
    'D5 . F5 . A5 . F5 D5',
    'E5 . G#5 . B5 . E6 .',
  ],
  drums: {
    kick: 'x...x...x...x.x.',
    snare: '....x.......x..x',
    hat: 'x.xxx.xxx.xxx.xx',
  },
};

const Gm = ['G3', 'A#3', 'D4'];
const Bb = ['A#3', 'D4', 'F4'];
const A = ['A3', 'C#4', 'E4'];
const Gmaj = ['G3', 'B3', 'D4'];
const Em = ['E3', 'G3', 'B3'];
const D = ['D4', 'F#4', 'A4'];
const Cm = ['C4', 'D#4', 'G4'];
const Ab = ['G#3', 'C4', 'D#4'];
const Fm = ['F3', 'G#3', 'C4'];
const B = ['B3', 'D#4', 'F#4'];

/** World 2 (graveyard by day): a spooky but playful music box waltz-feel in D minor. */
export const GRAVEYARD_SONG: Song = {
  bpm: 104,
  kit: 'musicbox',
  chords: [Dm, Gm, Bb, A, Dm, Gm, C, A],
  bass: [
    'D2 . A2 . D2 . A2 .',
    'G1 . D2 . G2 . D2 .',
    'A#1 . F2 . A#2 . F2 .',
    'A1 . E2 . A2 . C#2 .',
    'D2 . A2 . D2 . A2 .',
    'G1 . D2 . G2 . D2 .',
    'C2 . G2 . C3 . G2 .',
    'A1 . E2 . A1 . C#2 .',
  ],
  lead: [
    'D5 . F5 A5 . F5 D5 .',
    'D5 . G5 . A#5 . A5 G5',
    'F5 . D5 . A#4 . D5 F5',
    'E5 . . C#5 A4 . . .',
    'D5 F5 A5 . D6 . A5 .',
    'A#5 . A5 . G5 . D5 .',
    'E5 . G5 . C6 . A#5 G5',
    'A5 . . G5 E5 . C#5 .',
  ],
  drums: {
    kick: 'x.....x...x.....',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
  },
};

/** World 3 (sunset): warm and wide, G major, soft lead over a slow groove. */
export const DUSK_SONG: Song = {
  bpm: 96,
  kit: 'warm',
  chords: [Gmaj, Em, C, D, Gmaj, Em, Am, D],
  bass: [
    'G1 . D2 . G2 . D2 .',
    'E1 . B1 . E2 . B1 .',
    'C2 . G2 . C3 . G2 .',
    'D2 . A2 . D3 . A2 .',
    'G1 . D2 . G2 . D2 .',
    'E1 . B1 . E2 . B1 .',
    'A1 . E2 . A2 . E2 .',
    'D2 . A2 . D2 . F#2 .',
  ],
  lead: [
    'B4 . D5 . G5 . . F#5',
    'E5 . . D5 B4 . G4 .',
    'C5 . E5 . G5 . A5 .',
    'F#5 . . E5 D5 . . .',
    'B5 . A5 . G5 . D5 .',
    'E5 . G5 . B5 . A5 G5',
    'A5 . . G5 E5 . C5 .',
    'D5 . F#5 . A5 . . .',
  ],
  drums: {
    kick: 'x.......x..x....',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
  },
};

/** World 4 (very dark): slow and ominous, C minor, low drones and a sparse lead. */
export const SHADOW_SONG: Song = {
  bpm: 84,
  kit: 'shadow',
  chords: [Cm, Cm, Ab, Gmaj, Cm, Fm, Ab, Gmaj],
  bass: [
    'C2 . . . C2 . G1 .',
    'C2 . . . C2 . D#2 .',
    'G#1 . . . G#1 . D#2 .',
    'G1 . . . G1 . B1 .',
    'C2 . . . C2 . G1 .',
    'F1 . . . F1 . C2 .',
    'G#1 . . . G#1 . D#2 .',
    'G1 . . . D2 . B1 .',
  ],
  lead: [
    'G4 . . . D#5 . . D5',
    'C5 . . . . . . .',
    'C5 . . . D#5 . D5 C5',
    'B4 . . . D5 . . .',
    'G5 . . . F5 . D#5 .',
    'G#5 . . . G5 . F5 .',
    'D#5 . C5 . G#4 . C5 .',
    'B4 . . D5 G4 . . .',
  ],
  drums: {
    kick: 'x.........x.....',
    snare: '........x.......',
    hat: '....x.......x...',
  },
};

/** Final battle: the fastest song, E minor. */
export const FINAL_SONG: Song = {
  bpm: 172,
  kit: 'boss',
  chords: [Em, C, D, B, Em, C, Am, B],
  bass: [
    'E1 E1 E2 E1 E1 E2 E1 D2',
    'C2 C2 C3 C2 C2 C3 C2 B1',
    'D2 D2 D3 D2 D2 D3 D2 C2',
    'B1 B1 B2 B1 B1 B2 B1 D#2',
    'E1 E1 E2 E1 E1 E2 E1 D2',
    'C2 C2 C3 C2 C2 C3 C2 B1',
    'A1 A1 A2 A1 A1 A2 A1 G1',
    'B1 B1 B2 B1 D#2 F#2 B2 A2',
  ],
  lead: [
    'E5 . G5 . B5 . E6 D6',
    'C6 . B5 . G5 . E5 .',
    'D5 . F#5 . A5 . D6 C6',
    'B5 . . D#5 F#5 . B5 .',
    'E6 . D6 . B5 . G5 B5',
    'C6 . E6 . D6 C6 B5 .',
    'A5 . C6 . E6 . C6 A5',
    'B5 . D#6 . F#6 . B6 .',
  ],
  drums: {
    kick: 'x.x.x...x.x.x.x.',
    snare: '....x.......x.xx',
    hat: 'xxxxxxxxxxxxxxxx',
  },
};

/** Title screen: the planet turning in space. Slow, wide and dreamy, with bells over a soft pad. */
export const TITLE_SONG: Song = {
  bpm: 88,
  kit: 'celestial',
  chords: [F, G, ['E3', 'G3', 'B3'], Am, F, G, C, C],
  bass: [
    'F1 . C2 . F2 . C2 .',
    'G1 . D2 . G2 . D2 .',
    'E1 . B1 . E2 . B1 .',
    'A1 . E2 . A2 . E2 .',
    'F1 . C2 . F2 . A2 .',
    'G1 . D2 . G2 . B2 .',
    'C2 . G2 . C3 . G2 .',
    'C2 . G2 . E2 . G1 .',
  ],
  lead: [
    'A5 . . G5 A5 . C6 .',
    'B5 . . A5 G5 . D5 .',
    'G5 . . F5 E5 . B4 .',
    'C5 . E5 . A5 . . .',
    'A5 . C6 . F6 . E6 .',
    'D6 . B5 . G5 . D5 .',
    'E5 . G5 . C6 . . .',
    '. . . . . . . .',
  ],
  drums: {
    kick: 'x.......x.......',
    snare: '................',
    hat: '......x.......x.',
  },
};


/** Opening story: one short piece per mood, from calm wonder to danger, sadness, magic and courage. */
export const INTRO_SONGS: Record<'introCalm' | 'introDark' | 'introSad' | 'introTense' | 'introMagic' | 'introHero', Song> = {
  introCalm: {
    bpm: 80,
    kit: 'celestial',
    chords: [C, F, Am, ['G3', 'B3', 'D4']],
    bass: ['C2 . G2 . C3 . G2 .', 'F1 . C2 . F2 . C2 .', 'A1 . E2 . A2 . E2 .', 'G1 . D2 . G2 . D2 .'],
    lead: ['E5 . G5 . C6 . . .', 'A5 . . G5 F5 . C5 .', 'E5 . A5 . C6 . B5 A5', 'G5 . . . D5 . . .'],
    drums: { kick: 'x...............', snare: '................', hat: '........x.......' },
  },
  introDark: {
    bpm: 70,
    kit: 'shadow',
    chords: [['C4', 'D#4', 'G4'], ['G#3', 'C4', 'D#4'], ['F3', 'G#3', 'C4'], ['G3', 'B3', 'D4']],
    bass: ['C2 . . . . . . .', 'G#1 . . . . . . .', 'F1 . . . . . . .', 'G1 . . . B1 . . .'],
    lead: ['G4 . . . G4 . G#4 .', 'D#5 . . . C5 . . .', 'C5 . . . G#4 . F4 .', 'G4 . . . B4 . D5 .'],
    drums: { kick: 'x.......x.......', snare: '................', hat: '................' },
  },
  introSad: {
    bpm: 76,
    kit: 'musicbox',
    chords: [Am, F, C, E],
    bass: ['A1 . E2 . A2 . E2 .', 'F1 . C2 . F2 . C2 .', 'C2 . G2 . C3 . G2 .', 'E1 . B1 . E2 . G#1 .'],
    lead: ['E5 . . D5 C5 . A4 .', 'A4 . C5 . F5 . E5 .', 'E5 . . D5 C5 . G4 .', 'G#4 . B4 . E5 . . .'],
    drums: { kick: 'x.......x.......', snare: '................', hat: '....x.......x...' },
  },
  introTense: {
    bpm: 140,
    kit: 'boss',
    chords: [Dm, ['A#3', 'D4', 'F4'], C, ['A3', 'C#4', 'E4']],
    bass: ['D1 D1 D2 D1 D1 D2 D1 D1', 'A#1 A#1 A#2 A#1 A#1 A#2 A#1 A#1', 'C2 C2 C3 C2 C2 C3 C2 C2', 'A1 A1 A2 A1 A1 A2 C#2 E2'],
    lead: ['D5 . . D5 F5 . . A5', 'A#5 . A5 . F5 . D5 .', 'C5 . E5 . G5 . C6 .', 'A5 . G5 . E5 . C#5 .'],
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  },
  introMagic: {
    bpm: 96,
    kit: 'celestial',
    chords: [C, ['E3', 'G3', 'B3'], F, ['G3', 'B3', 'D4']],
    bass: ['C2 . . . G2 . . .', 'E1 . . . B1 . . .', 'F1 . . . C2 . . .', 'G1 . . . D2 . . .'],
    lead: ['C5 E5 G5 C6 E6 C6 G5 E5', 'B4 E5 G5 B5 E6 B5 G5 E5', 'A4 C5 F5 A5 C6 A5 F5 C5', 'B4 D5 G5 B5 D6 B5 G5 D5'],
    drums: { kick: 'x...............', snare: '................', hat: '..x...x...x...x.' },
  },
  introHero: {
    bpm: 120,
    kit: 'piano',
    chords: [C, ['G3', 'B3', 'D4'], Am, F],
    bass: ['C2 . C2 G2 C3 . G2 .', 'G1 . G1 D2 G2 . D2 .', 'A1 . A1 E2 A2 . E2 .', 'F1 . F1 C2 G1 . G1 .'],
    lead: ['C5 . E5 G5 C6 . . G5', 'B5 . . A5 G5 . D5 .', 'C6 . B5 A5 E5 . A5 .', 'F5 . A5 . G5 . . .'],
    drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  },
};

export const SONGS: Record<SongId, Song> = {
  ...INTRO_SONGS,
  title: TITLE_SONG,
  meadows: STAGE_SONG,
  graveyard: GRAVEYARD_SONG,
  dusk: DUSK_SONG,
  shadow: SHADOW_SONG,
  boss: BOSS_SONG,
  final: FINAL_SONG,
};

/** Splits a bar string into its eight eighth notes; null is a rest. */
export function eighths(bar: string): (string | null)[] {
  return bar.split(/\s+/).map((n) => (n === '.' ? null : n));
}
