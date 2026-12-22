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

/** Watches for the classic Konami code: up up down down left right left right B A. */
export class KonamiCode {
  private steps: KonamiStep[] = [];

  /** Feeds one key; returns true when it completes the code. Keys that are not part of it are ignored. */
  feed(key: string): boolean {
    const step = konamiStep(key);
    if (!step) return false;
    this.steps = [...this.steps, step].slice(-KONAMI.length);
    return this.steps.length === KONAMI.length && this.steps.every((s, i) => s === KONAMI[i]);
  }

  /** True when the keys so far are the code minus its last step, so the next A must not start the game. */
  get waitingForLast(): boolean {
    const n = KONAMI.length - 1;
    return this.steps.length >= n && this.steps.slice(-n).every((s, i) => s === KONAMI[i]);
  }
}
