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
