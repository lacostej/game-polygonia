import Phaser from 'phaser';
import { isTouchScreen } from '../touch';
import { music } from '../audio/music';

/**
 * Browsers only allow sound after a click or a key press. If sound is still locked when the page loads,
 * this screen asks for one, so the title music can start as soon as the title appears.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    if (music.audioReady) {
      this.scene.start('title');
      return;
    }
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2 - 30, 'POLYGONIA', {
        fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '64px', color: '#ffca28', stroke: '#000000', strokeThickness: 8,
      })
      .setOrigin(0.5);
    const press = this.add
      .text(width / 2, height / 2 + 60, isTouchScreen() ? 'Tap to start' : 'Click or press any key', { fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#ffffff' })
      .setOrigin(0.5);
    this.tweens.add({ targets: press, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      music.unlock();
      this.scene.start('title');
    };
    this.input.keyboard?.once('keydown', go);
    this.input.once('pointerdown', go);
  }
}
