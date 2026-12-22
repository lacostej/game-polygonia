import Phaser from 'phaser';
import { music } from '../audio/music';
import { regularPolygon } from '../logic/polygon';
import { isTouchScreen, setGameButtonsVisible } from '../touch';

/** The credits, word for word as Jerome wrote them. Each line: role, then who. */
export const CREDITS: [string, string][] = [
  ['Game concept', 'Maxime & Yoan'],
  ['Testing', 'Maxime & Dad'],
  ['Fillings & coding & media', 'Claude'],
  ['Model', 'Anthropic, thanks to the hard work of humanity for thousands of years.'],
  ['Engine', 'Phaser'],
];

/** The game's code, linked from the credits (Jerome). */
export const REPO_URL = 'https://github.com/lacostej/game-polygonia';

const W = 960;
const H = 540;
/** Scroll speed, in pixels per second. */
const SPEED = 45;

/**
 * Scrolling credits, after either ending or from the title, with a link to the code on GitHub.
 * Space, Esc, Enter or a tap (away from the link) goes back to the title.
 */
export class CreditsScene extends Phaser.Scene {
  private roll!: Phaser.GameObjects.Container;
  private stars!: Phaser.GameObjects.Graphics;
  private rollHeight = 0;
  private leaving = false;

  constructor() {
    super('credits');
  }

  create(): void {
    this.leaving = false;
    // Nothing to steer here: hide the joystick and A B X Y so they do not cover the link.
    setGameButtonsVisible(false);
    this.events.once('shutdown', () => setGameButtonsVisible(true));
    this.stars = this.add.graphics();
    const title = { fontFamily: 'Arial Black, Arial, sans-serif', color: '#ffca28', stroke: '#1d1b33', strokeThickness: 8, align: 'center' };
    const role = { fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#4fc3f7', align: 'center' };
    const who = { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '30px', color: '#ffffff', align: 'center', wordWrap: { width: 760 } };
    const items: Phaser.GameObjects.GameObject[] = [];
    let y = 0;
    items.push(this.add.text(W / 2, y, 'POLYGONIA', { ...title, fontSize: '64px' }).setOrigin(0.5, 0));
    y += 150;
    for (const [r, w] of CREDITS) {
      items.push(this.add.text(W / 2, y, `${r}:`, role).setOrigin(0.5, 0));
      const t = this.add.text(W / 2, y + 34, w, who).setOrigin(0.5, 0);
      items.push(t);
      y += 34 + t.height + 70;
    }
    // Kenshya and Tokiro close the roll.
    items.push(this.add.image(W / 2 - 50, y + 40, 'kenshya-none').setScale(2.5).setName('kenshya'));
    items.push(this.add.image(W / 2 + 50, y + 56, 'hedgehog').setScale(2).setName('tokiro'));
    y += 140;
    items.push(this.add.text(W / 2, y, 'Thank you for playing!', { ...title, fontSize: '40px' }).setOrigin(0.5, 0));
    this.rollHeight = y + 60;
    this.roll = this.add.container(0, H, items);

    this.add
      .text(W - 12, H - 10, isTouchScreen() ? 'Tap: back to the title' : 'Space or Esc: back to the title', {
        fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#cfd8dc',
      })
      .setOrigin(1, 1);
    // A link to the code on GitHub, always on screen, to click or tap.
    const link = this.add
      .text(12, H - 10, `Code: ${REPO_URL.replace('https://', '')}`, {
        fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#1d1b33', backgroundColor: '#4fc3f7', padding: { x: 10, y: 6 },
      })
      .setOrigin(0, 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => window.open(REPO_URL, '_blank', 'noopener'));
    music.play('introHero');
    const leave = () => this.leave();
    this.input.keyboard?.on('keydown-SPACE', leave);
    this.input.keyboard?.on('keydown-ESC', leave);
    this.input.keyboard?.on('keydown-ENTER', leave);
    this.time.delayedCall(300, () =>
      this.input.on('pointerdown', (_p: unknown, over: Phaser.GameObjects.GameObject[]) => {
        if (!over.includes(link)) leave();
      }),
    );
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(400);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('title'));
  }

  update(time: number, delta: number): void {
    const g = this.stars;
    g.clear();
    for (let i = 0; i < 70; i++) {
      const y = ((i * 97 - time * 0.02 * (1 + (i % 3))) % H + H) % H;
      g.fillStyle(0xffffff, 0.6).fillPoints(regularPolygon(4, 1 + (i % 3), (i * 211) % W, y) as unknown as Phaser.Math.Vector2[], true);
    }
    // The roll stops when its last line reaches the middle of the screen.
    const stopAt = H / 2 - this.rollHeight + 40;
    this.roll.y = Math.max(stopAt, this.roll.y - (SPEED * Math.min(delta, 100)) / 1000);
    const k = this.roll.getByName('kenshya') as Phaser.GameObjects.Image;
    const t = this.roll.getByName('tokiro') as Phaser.GameObjects.Image;
    k.setAngle(Math.sin(time / 300) * 6);
    t.setAngle(Math.sin(time / 300 + 1) * 6);
  }
}
