import type { SongId } from '../audio/songs';
import type { ThemeId } from './types';

/** The song that goes with each look. */
export const THEME_SONGS: Record<ThemeId, SongId> = {
  sunrise: 'meadows', graveyard: 'graveyard', sunset: 'dusk', dark: 'shadow', village: 'meadows',
};
