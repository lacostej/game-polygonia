import Phaser from 'phaser';
import { buildTextures } from '../art';
import { regularPolygon } from '../logic/polygon';
import { music } from '../audio/music';
import { HEDGEHOGS_IN_GAME, WORLDS } from '../levels/index';
import { CheatCode, KonamiCode } from '../logic/cheat';
import { isTouchScreen } from '../touch';
import { type Freed, loadFreed, totalFreed } from '../logic/progress';

/** The core: five dodecahedrons, drawn flat here as pentagons. */
const CORE_PIECES = 5;

/** Title screen: the nonagon planet Polygonia and the controls. Also builds all textures once. */
export class TitleScene extends Phaser.Scene {
  private planet!: Phaser.GameObjects.Graphics;

  constructor() {
    super('title');
  }

  create(): void {
    buildTextures(this);
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x1d1b33).setOrigin(0);
    // Stars are small diamonds, never dots.
    const stars = this.add.graphics();
    stars.fillStyle(0xffffff, 0.8);
    for (let i = 0; i < 70; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      stars.fillPoints(regularPolygon(4, Phaser.Math.Between(1, 3), x, y) as unknown as Phaser.Math.Vector2[], true);
    }
    this.planet = this.add.graphics({ x: width / 2, y: 210 });

    const title = { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '64px', color: '#ffca28', stroke: '#000000', strokeThickness: 8 };
    this.add.text(width / 2, 345, 'POLYGONIA', title).setOrigin(0.5);
    const body = { fontFamily: 'Arial, sans-serif', fontSize: '17px', color: '#ffffff', align: 'center' };
    const freed = (this.registry.get('freed') as Freed | undefined) ?? loadFreed(globalThis.localStorage);
    this.registry.set('freed', freed);
    // World select is a secret: typing "polygonia", or the Konami code (also with the phone's joystick and
    // buttons), turns it on until the page is reloaded. Then a button per world appears, to tap or pick with 1 to 4.
    const info = this.add
      .text(width / 2, 440, '', body)
      .setOrigin(0.5);
    let worldButtons: Phaser.GameObjects.Text[] = [];
    const refresh = () => {
      if (this.registry.get('worldSelect') && !worldButtons.length) {
        worldButtons = WORLDS.map((w, i) =>
          this.add
            .text(width / 2 + (i % 2 ? 115 : -115), 392 + Math.floor(i / 2) * 34, `${i + 1}: ${w.name}`, {
              fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#1d1b33', backgroundColor: '#4fc3f7', padding: { x: 10, y: 4 }, fixedWidth: 200, align: 'center',
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => start(i)),
        );
      }
      // Once the worlds are unlocked, their buttons take the place of the controls help.
      const unlocked = !!this.registry.get('worldSelect');
      const help = isTouchScreen()
        ? 'Play with the buttons on the screen'
        : 'Arrows or A/D: move    Space/W: jump (again in the air to float)\nJ or X: attack / use ability    K or C: drop ability    M: music    Esc: pause / quit';
      const hogs = `Hedgehogs freed: ${totalFreed(freed)} / ${HEDGEHOGS_IN_GAME}`;
      info.setText(unlocked ? hogs : `${hogs}\n\n${help}`).setY(unlocked ? 470 : 440);
    };
    refresh();

    // The title song starts now if sound is already allowed, otherwise at the first key press.
    music.play('title');
    this.input.keyboard?.on('keydown-M', () => music.toggleMute());

    let started = false;
    const start = (world: number) => {
      if (started) return;
      started = true;
      music.unlock();
      // A new game opens with the story; the secret world select goes straight to a world.
      if (world === 0 && !this.registry.get('worldSelect')) this.scene.start('intro');
      else this.scene.start('stage', { world, level: 0 });
    };
    const village = () => {
      if (started) return;
      started = true;
      music.unlock();
      this.scene.start('stage', { training: true });
    };
    // The menu: two buttons, to tap or to pick with the keyboard.
    const button = (x: number, label: string, onPick: () => void) => {
      const b = this.add
        .text(x, 515, label, {
          fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '22px', color: '#1d1b33',
          backgroundColor: '#ffca28', padding: { x: 18, y: 6 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      b.on('pointerdown', onPick);
      this.tweens.add({ targets: b, scale: 1.06, yoyo: true, repeat: -1, duration: 700 });
    };
    button(width / 2 - 140, 'Play  (Space)', () => start(0));
    button(width / 2 + 140, 'Village  (V)', village);
    this.input.keyboard?.once('keydown-V', village);
    const cheat = new CheatCode('polygonia');
    const konami = new KonamiCode();
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      music.unlock();
      // Space (the phone's A) is also the last step of the Konami code: then it unlocks instead of starting.
      const lastKonamiStep = konami.waitingForLast;
      const konamiDone = konami.feed(e.key);
      if (!konamiDone && !lastKonamiStep && (e.key === ' ' || e.key === 'Enter')) start(0);
      if ((cheat.feed(e.key) || konamiDone) && !this.registry.get('worldSelect')) {
        this.registry.set('worldSelect', true);
        refresh();
        const t = this.add
          .text(width / 2, 300, 'World select unlocked!', { ...body, fontSize: '28px', color: '#4fc3f7', stroke: '#000000', strokeThickness: 6 })
          .setOrigin(0.5);
        this.tweens.add({ targets: t, alpha: 0, y: 270, delay: 1200, duration: 500, onComplete: () => t.destroy() });
      }
      const n = Number(e.key);
      if (this.registry.get('worldSelect') && n >= 1 && n <= WORLDS.length) start(n - 1);
    });
  }

  update(time: number): void {
    // The planet seen from space is a nonagon; its core glows in shifting colours.
    const g = this.planet;
    g.clear();
    const rot = time / 4000;
    g.fillStyle(0x5fbf4a);
    g.fillPoints(regularPolygon(9, 110, 0, 0, rot) as unknown as Phaser.Math.Vector2[], true);
    g.fillStyle(0x4fc3f7);
    g.fillPoints(regularPolygon(9, 70, 0, 0, -rot * 1.5) as unknown as Phaser.Math.Vector2[], true);
    for (let i = 0; i < CORE_PIECES; i++) {
      const a = time / 600 + (i * Math.PI * 2) / CORE_PIECES;
      // Each dodecahedron cycles through the whole spectrum on its own.
      const hsv = Phaser.Display.Color.HSVToRGB((time / 3000 + i / CORE_PIECES) % 1, 0.8, 1) as { color: number };
      g.fillStyle(hsv.color);
      g.fillPoints(regularPolygon(5, 14, Math.cos(a) * 22, Math.sin(a) * 12, a) as unknown as Phaser.Math.Vector2[], true);
    }
    g.lineStyle(4, 0x1d1b33);
    g.strokePoints(regularPolygon(9, 110, 0, 0, rot) as unknown as Phaser.Math.Vector2[], true);
  }
}
