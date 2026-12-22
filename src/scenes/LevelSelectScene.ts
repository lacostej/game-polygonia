import Phaser from 'phaser';
import { music } from '../audio/music';
import { WORLDS } from '../levels/index';
import { isTouchScreen, setTouchControlsVisible } from '../touch';
import type { StageData } from './StageScene';

/**
 * Secret level select (opened from the title once a cheat code is entered): any world, level or boss fight,
 * both final bosses, and invincibility on or off. Works by touch, or with the arrows, Space/Enter and Esc
 * (the phone joystick and A button send those keys too).
 */
interface Choice {
  label: string;
  /** Where the choice leads; null for the invincibility switch and Back. */
  data: StageData | null;
  action?: 'invincible' | 'back';
}

export class LevelSelectScene extends Phaser.Scene {
  private rows: { choice: Choice; text: Phaser.GameObjects.Text }[][] = [];
  private row = 0;
  private col = 0;

  constructor() {
    super('levelselect');
  }

  create(): void {
    const { width } = this.scale;
    this.rows = [];
    this.row = 0;
    this.col = 0;
    // Everything here is tapped directly; the joystick and A B X Y would only cover the choices.
    setTouchControlsVisible(false);
    this.events.once('shutdown', () => setTouchControlsVisible(true));
    this.add.rectangle(0, 0, width, this.scale.height, 0x1d1b33).setOrigin(0);
    this.add
      .text(width / 2, 40, '★ Secret level select', { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '32px', color: '#4fc3f7' })
      .setOrigin(0.5);

    const grid: Choice[][] = WORLDS.map((w, wi) => {
      const levels: Choice[] = w.levels.map((l, li) => {
        const boss = !!l.boss;
        return { label: boss ? 'Boss' : `${wi + 1}-${li + 1}`, data: { world: wi, level: li } };
      });
      // The last world has two possible final bosses: pick either to test both endings.
      if (w.levels.at(-1)?.boss === 'final') {
        levels.pop();
        const li = w.levels.length - 1;
        levels.push(
          { label: 'Daltorko', data: { world: wi, level: li, finalBoss: 'daltorko' } },
          { label: 'Tokiro', data: { world: wi, level: li, finalBoss: 'tokiro' } },
        );
      }
      return levels;
    });
    grid.push([{ label: '', data: null, action: 'invincible' }, { label: 'Back', data: null, action: 'back' }]);

    const style = { fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#1d1b33', backgroundColor: '#ffca28', padding: { x: 10, y: 8 }, fixedWidth: 110, align: 'center' };
    grid.forEach((choices, r) => {
      const y = 110 + r * 72;
      if (r < WORLDS.length) {
        this.add.text(30, y, `${r + 1}  ${WORLDS[r].name}`, { fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#ffffff' }).setOrigin(0, 0.5);
      }
      const startX = 250;
      this.rows.push(
        choices.map((choice, c) => {
          const w = choice.action === 'invincible' ? 250 : 110;
          const x = choice.action === 'back' ? startX + 270 + w / 2 : startX + c * 125 + w / 2;
          const text = this.add
            .text(x, y, choice.label, { ...style, fixedWidth: w })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => this.pick(choice));
          return { choice, text };
        }),
      );
    });
    this.refresh();

    const kb = this.input.keyboard;
    kb?.on('keydown-UP', () => this.move(-1, 0));
    kb?.on('keydown-DOWN', () => this.move(1, 0));
    kb?.on('keydown-LEFT', () => this.move(0, -1));
    kb?.on('keydown-RIGHT', () => this.move(0, 1));
    const choose = () => this.pick(this.rows[this.row][this.col].choice);
    kb?.on('keydown-SPACE', choose);
    kb?.on('keydown-ENTER', choose);
    kb?.on('keydown-ESC', () => this.scene.start('title'));
    this.add
      .text(width / 2, 510, isTouchScreen() ? 'Tap a choice' : 'Click a choice, or use the arrows and Space. Esc: back', { fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#cfd8dc' })
      .setOrigin(0.5);
  }

  private move(dr: number, dc: number): void {
    this.row = Phaser.Math.Wrap(this.row + dr, 0, this.rows.length);
    this.col = Phaser.Math.Clamp(this.col + dc, 0, this.rows[this.row].length - 1);
    this.refresh();
  }

  private refresh(): void {
    const invincible = !!this.registry.get('invincible');
    this.rows.forEach((cells, r) =>
      cells.forEach(({ choice, text }, c) => {
        if (choice.action === 'invincible') text.setText(`Invincible: ${invincible ? 'ON' : 'OFF'}`);
        const selected = r === this.row && c === this.col;
        const base = choice.action === 'invincible' ? (invincible ? '#66bb6a' : '#9e9e9e') : choice.action === 'back' ? '#cfd8dc' : '#ffca28';
        text.setBackgroundColor(selected ? '#ffffff' : base).setScale(selected ? 1.08 : 1);
      }),
    );
  }

  private pick(choice: Choice): void {
    if (choice.action === 'invincible') {
      this.registry.set('invincible', !this.registry.get('invincible'));
      this.refresh();
      return;
    }
    if (choice.action === 'back' || !choice.data) {
      this.scene.start('title');
      return;
    }
    music.unlock();
    this.scene.start('stage', choice.data);
  }
}
