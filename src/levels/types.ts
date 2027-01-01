import type { SongId } from '../audio/songs';

/** Which boss an 'M' in a map stands for. 'final' is Daltorko, or Tokiro if every hedgehog was freed. */
export type BossKind = 'triangulo' | 'skelocto' | 'pentragon' | 'final';
export type ThemeId = 'sunrise' | 'graveyard' | 'sunset' | 'dark' | 'village';

export interface LevelDef {
  name: string;
  map: string[];
  boss?: BossKind;
  /** Training ground: defeated creatures come back, no hedgehogs to count. */
  training?: boolean;
  /** Only for levels made in the editor: their own look and song instead of their world's. */
  theme?: ThemeId;
  song?: SongId;
  /** Which of the two final bosses to fight, whatever the hedgehogs. */
  finalBoss?: 'daltorko' | 'tokiro';
}

export interface WorldDef {
  name: string;
  theme: ThemeId;
  song: SongId;
  levels: LevelDef[];
}
