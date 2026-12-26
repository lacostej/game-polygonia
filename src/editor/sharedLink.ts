/** Links that carry a level: the game's address followed by #level=... */
import { type CustomLevel, fromShareCode, toShareCode } from '../logic/customLevel';

const PREFIX = '#level=';

export function hasSharedLevel(): boolean {
  return window.location.hash.startsWith(PREFIX);
}

/** Reads the level in the address and removes it from there, so a reload does not add it again. */
export function takeSharedLevel(): CustomLevel | null {
  const level = fromShareCode(window.location.hash);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return level;
}

export function shareLink(level: CustomLevel): string {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${PREFIX}${toShareCode(level)}`;
}
