import Phaser from 'phaser';
import { StageScene } from './scenes/StageScene';
import { TitleScene } from './scenes/TitleScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#1d1b33',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 1400 }, debug: false },
  },
  scene: [TitleScene, StageScene],
});

// Exposed so automated play tests can inspect the running game.
(window as unknown as { polygonia: Phaser.Game }).polygonia = game;
