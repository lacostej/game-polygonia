import Phaser from 'phaser';
import { buildTextures } from '../art';
import { regularPolygon } from '../logic/polygon';
import { music } from '../audio/music';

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
    this.add.text(width / 2, 360, 'POLYGONIA', title).setOrigin(0.5);
    const body = { fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#ffffff', align: 'center' };
    this.add
      .text(
        width / 2,
        445,
        'World 1 - Trigon Meadows (3 levels + Triangulo)\n\nArrows or A/D: move    Space/W: jump (again in the air to float)\nJ or X: attack / use ability    K or C: drop ability    M: music on/off',
        body,
      )
      .setOrigin(0.5);
    const press = this.add.text(width / 2, 515, 'Click or press Space to start', { ...body, fontSize: '22px', color: '#ffca28' }).setOrigin(0.5);
    this.tweens.add({ targets: press, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });

    const start = () => {
      music.unlock();
      this.scene.start('stage');
    };
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.keyboard?.once('keydown-ENTER', start);
    this.input.once('pointerdown', start);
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
