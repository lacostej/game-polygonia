/**
 * Music as data: one entry per eighth note for bass and lead, one chord per bar,
 * and drum patterns of 16 steps per bar. '.' is a rest. Kept free of Tone.js so it can be tested.
 */

export type SongId = 'stage' | 'boss';

export interface Song {
  bpm: number;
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

/** Level theme: bright and relaxed, C major, electric piano and marimba-like lead. */
export const STAGE_SONG: Song = {
  bpm: 112,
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

export const SONGS: Record<SongId, Song> = { stage: STAGE_SONG, boss: BOSS_SONG };

/** Splits a bar string into its eight eighth notes; null is a rest. */
export function eighths(bar: string): (string | null)[] {
  return bar.split(/\s+/).map((n) => (n === '.' ? null : n));
}
