/** Watches typed letters for a secret word, such as "polygonia" to unlock the world select. */
export class CheatCode {
  private typed = '';

  constructor(private readonly word: string) {}

  /** Feeds one key; returns true when the last keys typed spell the word. */
  feed(key: string): boolean {
    if (key.length !== 1) return false;
    this.typed = (this.typed + key.toLowerCase()).slice(-this.word.length);
    return this.typed === this.word;
  }
}

export type KonamiStep = 'up' | 'down' | 'left' | 'right' | 'B' | 'A';
const KONAMI: KonamiStep[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'B', 'A'];

/**
 * Which Konami step a key stands for: the arrows (also sent by the phone joystick), B as the letter b or the
 * attack key (the phone's B button), A as the letter a or Space (the phone's A button). Other keys: null.
 */
export function konamiStep(key: string): KonamiStep | null {
  const k = key.length === 1 ? key.toLowerCase() : key;
  const map: Record<string, KonamiStep> = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    b: 'B', j: 'B', x: 'B', a: 'A', ' ': 'A',
  };
  return map[k] ?? null;
}

/** How long a pause between two steps of the Konami code may last before it starts again. */
export const KONAMI_PAUSE_MS = 4000;

/**
 * Watches for the classic Konami code: up up down down left right left right B A.
 * Forgiving for a thumb on the phone joystick: a step that is not the expected next one (a diagonal, a
 * wobble that repeats a direction) is skipped instead of starting over. Only a long pause starts over.
 */
export class KonamiCode {
  private done = 0;
  private last = -Infinity;

  /** Feeds one key at time `now` (ms); returns true when it completes the code. Other keys are ignored. */
  feed(key: string, now = 0): boolean {
    const step = konamiStep(key);
    if (!step) return false;
    if (now - this.last > KONAMI_PAUSE_MS) this.done = 0;
    this.last = now;
    if (step !== KONAMI[this.done]) return false;
    this.done += 1;
    if (this.done < KONAMI.length) return false;
    this.done = 0;
    return true;
  }

  /** True when only the last step (A) is missing. */
  get waitingForLast(): boolean {
    return this.done === KONAMI.length - 1;
  }
}
