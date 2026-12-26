import Phaser from 'phaser';
import { music } from './audio/music';
import { BootScene } from './scenes/BootScene';
import { CreditsScene } from './scenes/CreditsScene';
import { HubScene } from './scenes/HubScene';
import { IntroScene } from './scenes/IntroScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { StageScene } from './scenes/StageScene';
import { TitleScene } from './scenes/TitleScene';
import { installTouchControls } from './touch';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#1d1b33',
  // Several fingers at once: a thumb can stay on the joystick while another finger taps a menu button.
  // (With the default single pointer, that tap was lost while the joystick was held.)
  input: { activePointers: 4 },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 1400 }, debug: false },
  },
  scene: [BootScene, TitleScene, IntroScene, LevelSelectScene, HubScene, StageScene, CreditsScene],
});

installTouchControls();

// Exposed so automated play tests can inspect the running game and its music.
Object.assign(window, { polygonia: game, polygoniaMusic: music });
