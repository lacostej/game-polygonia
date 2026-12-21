import type { SongId } from '../audio/songs';

/** Which boss an 'M' in a map stands for. 'final' is Daltorko, or Tokiro if every hedgehog was freed. */
export type BossKind = 'triangulo' | 'skelocto' | 'pentragon' | 'final';
export type ThemeId = 'sunrise' | 'graveyard' | 'sunset' | 'dark';

export interface LevelDef {
  name: string;
  map: string[];
  boss?: BossKind;
}

export interface WorldDef {
  name: string;
  theme: ThemeId;
  song: SongId;
  levels: LevelDef[];
}
