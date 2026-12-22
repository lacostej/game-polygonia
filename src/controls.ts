import Phaser from 'phaser';

const K = Phaser.Input.Keyboard.KeyCodes;

/** Keyboard controls (the touch buttons in touch.ts press these same keys). Each action has two keys so both hands layouts work. */
export class Controls {
  readonly attack: { isDown: boolean };
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (!kb) throw new Error('Keyboard input is not available');
    this.keys = kb.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN, s: K.S,
      a: K.A, d: K.D, w: K.W,
      space: K.SPACE,
      j: K.J, x: K.X,
      k: K.K, c: K.C,
    }) as Record<string, Phaser.Input.Keyboard.Key>;
    const keys = this.keys;
    this.attack = { get isDown() { return keys.j.isDown || keys.x.isDown; } };
  }

  left(): boolean { return this.keys.left.isDown || this.keys.a.isDown; }
  right(): boolean { return this.keys.right.isDown || this.keys.d.isDown; }
  down(): boolean { return this.keys.down.isDown || this.keys.s.isDown; }
  jumpHeld(): boolean { return this.keys.space.isDown || this.keys.up.isDown || this.keys.w.isDown; }

  jumpPressed(): boolean { return this.anyJustDown('space', 'up', 'w'); }
  attackPressed(): boolean { return this.anyJustDown('j', 'x'); }
  dropPressed(): boolean { return this.anyJustDown('k', 'c'); }

  private anyJustDown(...names: string[]): boolean {
    // Check every key so each one's "just pressed" flag is consumed this frame.
    return names.map((n) => Phaser.Input.Keyboard.JustDown(this.keys[n])).some(Boolean);
  }
}
