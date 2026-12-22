import Phaser from 'phaser';
import { isTouchScreen } from '../touch';
import { music } from '../audio/music';
import type { SongId } from '../audio/songs';
import { type Point, regularPolygon } from '../logic/polygon';
import { HEDGEHOGS_IN_GAME } from '../levels/index';

/**
 * The opening story, told in short animated panels drawn with polygons:
 * the round meteor, Daltorko turning round, Tokiro stolen, the laser failing, Kenshya falling to the core.
 * Space or a click goes to the next panel; Esc or Enter skips to the first level.
 * The same scene tells the two endings (`StoryData.ending`): Daltorko beaten, or Tokiro saved.
 */
interface Panel {
  caption: string;
  /** The mood of the music for this moment. */
  song: SongId;
  durationMs: number;
  /** Creates the panel's images; called once when the panel starts. */
  setup?: (scene: IntroScene) => void;
  /** Draws one frame; `t` is the time since the panel started, in ms. */
  draw: (scene: IntroScene, g: Phaser.GameObjects.Graphics, t: number) => void;
}

const W = 960;
const H = 540;
const GROUND = 400;

const fill = (g: Phaser.GameObjects.Graphics, pts: Point[], color: number, alpha = 1) => {
  g.fillStyle(color, alpha);
  g.fillPoints(pts as unknown as Phaser.Math.Vector2[], true);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before `from`, 1 after `to`, smooth in between. */
const ease = (t: number, from: number, to: number) => {
  const x = clamp01((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};

function stars(g: Phaser.GameObjects.Graphics): void {
  for (let i = 0; i < 60; i++) fill(g, regularPolygon(4, 1 + (i % 3), (i * 211) % W, (i * 97) % H), 0xffffff, 0.7);
}

function planet(g: Phaser.GameObjects.Graphics, t: number, cx: number, cy: number, r: number): void {
  const rot = t / 4000;
  fill(g, regularPolygon(9, r, cx, cy, rot), 0x5fbf4a);
  fill(g, regularPolygon(9, r * 0.64, cx, cy, -rot * 1.5), 0x4fc3f7);
  core(g, t, cx, cy, r * 0.13);
  g.lineStyle(4, 0x1d1b33);
  g.strokePoints(regularPolygon(9, r, cx, cy, rot) as unknown as Phaser.Math.Vector2[], true);
}

/** The core: five pentagons (dodecahedrons, drawn flat), each cycling the spectrum on its own. */
function core(g: Phaser.GameObjects.Graphics, t: number, cx: number, cy: number, size: number): void {
  for (let i = 0; i < 5; i++) {
    const a = t / 600 + (i * Math.PI * 2) / 5;
    const c = Phaser.Display.Color.HSVToRGB((t / 3000 + i / 5) % 1, 0.8, 1) as { color: number };
    fill(g, regularPolygon(5, size, cx + Math.cos(a) * size * 1.6, cy + Math.sin(a) * size * 0.9, a), c.color);
  }
}

/** A night village: ground, and houses with pentagon roofs. */
function village(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x1a2a4a).fillRect(0, 0, W, GROUND);
  stars(g);
  g.fillStyle(0x3f8f3a).fillRect(0, GROUND, W, H - GROUND);
  for (const x of [60, 200, 760, 880]) {
    g.fillStyle(0xc98b4f).fillRect(x - 40, GROUND - 70, 80, 70);
    fill(g, [{ x: x - 50, y: GROUND - 70 }, { x, y: GROUND - 120 }, { x: x + 50, y: GROUND - 70 }], 0xb23a3a);
    g.fillStyle(0xffd54f).fillRect(x - 12, GROUND - 50, 24, 20);
  }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpColor = (a: number, b: number, k: number) => {
  const c = Phaser.Display.Color.Interpolate.ColorWithColor(
    Phaser.Display.Color.ValueToColor(a), Phaser.Display.Color.ValueToColor(b), 100, k * 100,
  );
  return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
};

/** Points around a rectangle (k = 0) that melt into an ellipse (k = 1), the same number of points either way. */
function rectToRound(cx: number, cy: number, w: number, h: number, k: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const t = Math.min(w / 2 / Math.abs(c || 1e-6), h / 2 / Math.abs(sn || 1e-6));
    pts.push({ x: cx + lerp(c * t, (c * w) / 2, k), y: cy + lerp(sn * t, (sn * h) / 2, k) });
  }
  return pts;
}

/**
 * Daltorko before and after the meteor (Maxime's drawings). Before (`round` = 0): a big green rectangle with
 * white glasses and floating green hands and feet. After (`round` = 1): his round blue head on a grey cloak,
 * with round blue hands. The corners melt away as `round` goes from 0 to 1.
 */
function daltorko(g: Phaser.GameObjects.Graphics, x: number, round: number): void {
  if (round > 0) {
    fill(g, [{ x: x - 26, y: GROUND - 58 }, { x: x + 26, y: GROUND - 58 }, { x: x + 40, y: GROUND }, { x: x - 40, y: GROUND }], 0x757575, round);
  }
  const color = lerpColor(0x6abf3a, 0x1e64b4, round);
  const cy = lerp(GROUND - 62, GROUND - 74, round);
  const head = rectToRound(x, cy, lerp(96, 76, round), lerp(70, 46, round), round);
  fill(g, head, color);
  g.lineStyle(3, round > 0.6 ? 0xd04bff : 0x1d1b33, 1);
  g.strokePoints(head as unknown as Phaser.Math.Vector2[], true);
  if (round < 0.5) {
    // White glasses: two small octagons joined by a bar.
    g.lineStyle(2, 0x1d1b33, 1 - round * 2).lineBetween(x - 16, cy - 8, x + 16, cy - 8);
    for (const ex of [x - 18, x + 18]) fill(g, regularPolygon(8, 6, ex, cy - 8), 0xffffff, 1 - round * 2);
    g.fillStyle(0x1d1b33, 1 - round * 2).fillRect(x - 6, cy + 14, 12, 2);
  } else {
    g.fillStyle(0x1d1b33).fillRect(x - 18, cy - 12, 7, 9).fillRect(x + 11, cy - 12, 7, 9);
    fill(g, [{ x: x - 12, y: cy + 10 }, { x: x - 6, y: cy + 10 }, { x: x - 9, y: cy + 18 }], 0xffffff);
    fill(g, [{ x: x + 6, y: cy + 10 }, { x: x + 12, y: cy + 10 }, { x: x + 9, y: cy + 18 }], 0xffffff);
  }
  // Floating hands (and feet before the change); the corners of the octagons melt too.
  const sides = Math.round(8 + round * 32);
  for (const hx of [x - 70, x + 70]) fill(g, regularPolygon(sides, 11, hx, cy + 8 + Math.sin(hx) * 2), color);
  for (const fx of [x - 30, x + 30]) fill(g, regularPolygon(8, 10, fx, GROUND - 10), 0x6abf3a, 1 - round);
}

function meteor(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
  g.fillStyle(0x4a148c).fillCircle(x, y, r);
  g.lineStyle(3, 0xd04bff).strokeCircle(x, y, r);
}

const PANELS: Panel[] = [
  {
    caption: 'This is Polygonia, a world where everything has corners.',
    song: 'introCalm',
    durationMs: 5000,
    draw: (_s, g, t) => {
      stars(g);
      planet(g, t, W / 2, 250, 150);
    },
  },
  {
    caption: 'One night, a round meteor fell from the sky.',
    song: 'introDark',
    durationMs: 5000,
    draw: (s, g, t) => {
      stars(g);
      planet(g, t + 5000, W / 2, 250, 150);
      const k = ease(t, 300, 2600);
      if (k < 1) {
        const x = 960 - k * 370;
        const y = -40 + k * 190;
        for (let i = 1; i <= 5; i++) fill(g, regularPolygon(3, 12 - i * 2, x + i * 18, y - i * 9, t / 100), 0xd04bff, 0.6 - i * 0.1);
        meteor(g, x, y, 16);
      } else {
        if (!s.flags.has('impact')) {
          s.flags.add('impact');
          s.cameras.main.shake(400, 0.02);
          s.cameras.main.flash(300, 255, 255, 255);
        }
        const ring = (t - 2600) / 8;
        g.lineStyle(4, 0xd04bff, clamp01(1 - ring / 120)).strokeCircle(590, 150, ring);
        meteor(g, 590, 150, 10);
      }
    },
  },
  {
    caption: 'Daltorko, a villager, touched it... and he turned round.',
    song: 'introDark',
    durationMs: 6000,
    draw: (_s, g, t) => {
      village(g);
      fill(g, [{ x: 560, y: GROUND }, { x: 590, y: GROUND - 14 }, { x: 650, y: GROUND - 14 }, { x: 680, y: GROUND }], 0x5d4037);
      meteor(g, 620, GROUND - 22, 18);
      const x = 380 + ease(t, 300, 2200) * 180;
      daltorko(g, x, ease(t, 2600, 4800));
    },
  },
  {
    caption: "Then he stole Tokiro, Kenshya's hedgehog, and many other hedgehogs.",
    song: 'introSad',
    durationMs: 6000,
    setup: (s) => {
      s.add.image(300, GROUND - 24, 'kenshya-none').setScale(1.5).setName('kenshya');
      s.add.image(380, GROUND - 16, 'hedgehog').setScale(1.4).setName('tokiro');
      s.add.image(1100, 200, 'daltorko-cloaked').setName('daltorko');
      s.add.text(300, GROUND - 110, '!', { fontFamily: 'Arial Black', fontSize: '48px', color: '#ffca28' }).setOrigin(0.5).setVisible(false).setName('alert');
    },
    draw: (s, g, t) => {
      village(g);
      const d = s.children.getByName('daltorko') as Phaser.GameObjects.Image;
      const hog = s.children.getByName('tokiro') as Phaser.GameObjects.Image;
      const swoop = ease(t, 500, 2300);
      const away = ease(t, 2800, 5200);
      d.setPosition(1100 - swoop * 690 + away * 700, 200 + swoop * 140 - away * 300);
      if (t > 2300) hog.setPosition(d.x - 10, d.y + 60).setAngle(t / 3);
      (s.children.getByName('alert') as Phaser.GameObjects.Text).setVisible(t > 2600);
      const k = s.children.getByName('kenshya') as Phaser.GameObjects.Image;
      k.y = GROUND - 24 - (t > 2600 ? Math.abs(Math.sin(t / 120)) * 20 : 0);
    },
  },
  {
    caption: 'Their spikes power his laser, to turn the core of Polygonia into a ball. But the first shot failed!',
    song: 'introTense',
    durationMs: 6500,
    setup: (s) => {
      for (const [i, x] of [700, 760, 820].entries()) {
        s.add.image(x, GROUND - 80 - (i % 2) * 6, 'hedgehog');
        s.add.image(x, GROUND - 84 - (i % 2) * 6, 'cage');
      }
    },
    draw: (s, g, t) => {
      village(g);
      fill(g, [{ x: 400, y: GROUND }, { x: 560, y: GROUND }, { x: 530, y: H }, { x: 430, y: H }], 0x0b0816);
      // The laser cannon: a box and a barrel aimed at the hole.
      g.fillStyle(0x546e7a).fillRect(640, GROUND - 50, 230, 50);
      fill(g, [{ x: 600, y: GROUND - 110 }, { x: 680, y: GROUND - 140 }, { x: 700, y: GROUND - 60 }, { x: 640, y: GROUND - 40 }], 0x78909c);
      const firing = t > 1500 && t < 3600;
      if (firing && (t < 2800 || Math.random() > 0.5)) {
        const w = t < 2800 ? 14 : 4;
        fill(g, [{ x: 605, y: GROUND - 95 - w }, { x: 615, y: GROUND - 95 + w }, { x: 490, y: GROUND + 5 }, { x: 470, y: GROUND }], 0xff4081, 0.9);
      }
      if (t > 3600) {
        if (!s.flags.has('fail')) {
          s.flags.add('fail');
          s.cameras.main.shake(300, 0.015);
        }
        for (let i = 0; i < 6; i++) {
          const k = ((t - 3600) / 1500 + i / 6) % 1;
          fill(g, regularPolygon(6, 10 + k * 20, 640 + i * 8, GROUND - 120 - k * 140), 0x9e9e9e, 0.8 * (1 - k));
        }
        for (let i = 0; i < 5; i++) fill(g, regularPolygon(3, 6, 600 + Math.random() * 40, GROUND - 120 + Math.random() * 40, t), 0xffee58);
      }
    },
  },
  {
    caption: 'Kenshya came to save Tokiro, but Daltorko threw him down the hole...',
    song: 'introTense',
    durationMs: 5000,
    setup: (s) => {
      s.add.image(-40, GROUND - 24, 'kenshya-none').setScale(1.5).setName('kenshya');
      s.add.image(620, GROUND - 130, 'daltorko-cloaked').setAlpha(0).setName('daltorko');
    },
    draw: (s, g, t) => {
      village(g);
      fill(g, [{ x: 400, y: GROUND }, { x: 560, y: GROUND }, { x: 530, y: H }, { x: 430, y: H }], 0x0b0816);
      const k = s.children.getByName('kenshya') as Phaser.GameObjects.Image;
      const d = s.children.getByName('daltorko') as Phaser.GameObjects.Image;
      d.setAlpha(ease(t, 1300, 1800));
      if (t < 2300) k.setPosition(-40 + ease(t, 0, 1600) * 400, GROUND - 24);
      else k.setPosition(360 + ease(t, 2300, 2900) * 120, GROUND - 24 + ease(t, 2600, 4000) * 260).setAngle((t - 2300) / 3);
      if (t > 2100 && t < 2500) d.x = 620 - (t - 2100) / 2;
    },
  },
  {
    caption: '...all the way down to the core. Touching it gave Kenshya the power to copy enemies!',
    song: 'introMagic',
    durationMs: 6500,
    setup: (s) => {
      s.add.image(W / 2, 150, 'kenshya-none').setScale(1.5).setName('kenshya').setDepth(2);
    },
    draw: (s, g, t) => {
      g.fillStyle(0x120c22).fillRect(0, 0, W, H);
      // Shaft walls rushing past while Kenshya falls.
      const speed = 1 - ease(t, 2000, 3500);
      for (let i = 0; i < 8; i++) {
        const y = ((i * 90 - t * 0.6 * speed) % 720 + 720) % 720 - 90;
        g.fillStyle(0x3a2d5c).fillRect(300, y, 30, 60).fillRect(630, y + 40, 30, 60);
      }
      const coreY = 620 - ease(t, 1200, 3500) * 280;
      core(g, t, W / 2, coreY, 42);
      const k = s.children.getByName('kenshya') as Phaser.GameObjects.Image;
      k.setAngle(t < 3500 ? t / 4 : 0);
      if (t > 3500) {
        if (!s.flags.has('touch')) {
          s.flags.add('touch');
          s.cameras.main.flash(500, 255, 255, 255);
        }
        const c = Phaser.Display.Color.HSVToRGB((t / 800) % 1, 0.5, 1) as { color: number };
        k.setTint(c.color).setY(150 + ease(t, 3500, 4500) * 40);
      }
    },
  },
  {
    caption: 'Free the hedgehogs, save Tokiro and stop Daltorko!',
    song: 'introHero',
    durationMs: 4500,
    setup: (s) => {
      s.add.image(W / 2, 230, 'kenshya-none').setScale(3).setName('kenshya');
      for (const [i, x] of [260, 340, 620, 700].entries()) s.add.image(x, 300 + (i % 2) * 10, 'hedgehog').setScale(1.4);
    },
    draw: (s, g, t) => {
      stars(g);
      (s.children.getByName('kenshya') as Phaser.GameObjects.Image).setY(230 - Math.abs(Math.sin(t / 250)) * 30);
    },
  },
];

/** A bright day over the village, for the endings (the intro's village is at night). */
function dayVillage(g: Phaser.GameObjects.Graphics, t: number): void {
  g.fillStyle(0x8fd3ff).fillRect(0, 0, W, GROUND);
  fill(g, regularPolygon(8, 46, 820, 90, t / 3000), 0xffe082);
  g.fillStyle(0x5fbf4a).fillRect(0, GROUND, W, H - GROUND);
  for (const x of [60, 200, 760, 880]) {
    g.fillStyle(0xc98b4f).fillRect(x - 40, GROUND - 70, 80, 70);
    fill(g, [{ x: x - 50, y: GROUND - 70 }, { x, y: GROUND - 120 }, { x: x + 50, y: GROUND - 70 }], 0xb23a3a);
    g.fillStyle(0x5d4037).fillRect(x - 10, GROUND - 34, 20, 34);
  }
}

/** Hedgehogs hopping for joy at the given x positions. */
function hoppingHedgehogs(s: IntroScene, xs: number[]): void {
  xs.forEach((x, i) => s.add.image(x, GROUND - 16, 'hedgehog').setScale(1.3).setFlipX(i % 2 === 1).setName(`hog${i}`));
}
function hop(s: IntroScene, count: number, t: number): void {
  for (let i = 0; i < count; i++) {
    const h = s.children.getByName(`hog${i}`) as Phaser.GameObjects.Image | null;
    h?.setY(GROUND - 16 - Math.abs(Math.sin(t / 220 + i)) * 26);
  }
}

/** Polygons bursting out, for the moment a spell breaks. */
function sparkles(g: Phaser.GameObjects.Graphics, x: number, y: number, t: number): void {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const d = (t / 6) % 160;
    const c = Phaser.Display.Color.HSVToRGB((i / 12 + t / 2000) % 1, 0.6, 1) as { color: number };
    fill(g, regularPolygon(3 + (i % 5), 8, x + Math.cos(a) * d, y + Math.sin(a) * d, t / 200), c.color, clamp01(1 - d / 160));
  }
}

/** The round spell leaves Daltorko: the meteor's power fades and he is a kind green villager again. */
const daltorkoHealed: Panel = {
  caption: "The meteor's round spell left Daltorko. He has corners again, and he is very sorry!",
  song: 'introMagic',
  durationMs: 6500,
  draw: (s, g, t) => {
    dayVillage(g, t);
    const k = ease(t, 1500, 4200);
    if (t > 1500 && t < 4200) sparkles(g, W / 2, GROUND - 70, t - 1500);
    if (k >= 1 && !s.flags.has('healed')) {
      s.flags.add('healed');
      s.cameras.main.flash(400, 255, 255, 255);
    }
    daltorko(g, W / 2, 1 - k);
  },
};

const ENDING_DALTORKO = (freed: number): Panel[] => [
  {
    caption: 'Daltorko is beaten! His laser will never turn the core into a ball.',
    song: 'introTense',
    durationMs: 5000,
    setup: (s) => {
      s.add.image(W / 2, GROUND - 60, 'daltorko-cloaked').setName('daltorko');
      s.add.image(240, GROUND - 24, 'kenshya-none').setScale(1.5).setName('kenshya');
    },
    draw: (s, g, t) => {
      village(g);
      const d = s.children.getByName('daltorko') as Phaser.GameObjects.Image;
      d.setAngle(Math.sin(t / 60) * (t < 2500 ? 8 : 0)).setY(GROUND - 60 + ease(t, 2500, 3500) * 30).setScale(1 - ease(t, 2500, 3500) * 0.2);
      if (t > 2500 && !s.flags.has('fall')) {
        s.flags.add('fall');
        s.cameras.main.shake(300, 0.012);
      }
      (s.children.getByName('kenshya') as Phaser.GameObjects.Image).setY(GROUND - 24 - Math.abs(Math.sin(t / 200)) * 16);
    },
  },
  daltorkoHealed,
  {
    caption: 'The hedgehogs are back home. But Tokiro is still an armadillo...',
    song: 'introSad',
    durationMs: 6000,
    setup: (s) => {
      hoppingHedgehogs(s, [140, 200, 760, 820]);
      s.add.image(420, GROUND - 24, 'kenshya-none').setScale(1.5);
      s.add.image(540, GROUND - 26, 'tokiro-armadillo').setName('tokiro');
    },
    draw: (s, g, t) => {
      dayVillage(g, t);
      hop(s, 4, t);
      (s.children.getByName('tokiro') as Phaser.GameObjects.Image).setAngle(Math.sin(t / 400) * 4);
    },
  },
  {
    caption: `Free every hedgehog (${freed} / ${HEDGEHOGS_IN_GAME}) to break the spell on Tokiro!`,
    song: 'introHero',
    durationMs: 5500,
    setup: (s) => {
      s.add.text(W / 2, 170, 'The End?', { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '64px', color: '#ffca28', stroke: '#1d1b33', strokeThickness: 8 }).setOrigin(0.5);
      s.add.image(W / 2, 300, 'tokiro-armadillo').setScale(2).setName('tokiro');
    },
    draw: (s, g, t) => {
      stars(g);
      (s.children.getByName('tokiro') as Phaser.GameObjects.Image).setAngle(Math.sin(t / 300) * 6);
    },
  },
];

const ENDING_TOKIRO: Panel[] = [
  {
    caption: 'Tokiro the armadillo stops rolling... All the freed hedgehogs call his name!',
    song: 'introTense',
    durationMs: 5500,
    setup: (s) => {
      s.add.image(W / 2, GROUND - 30, 'tokiro-ball').setScale(1.6).setName('tokiro');
      hoppingHedgehogs(s, [100, 170, 240, 720, 790, 860]);
    },
    draw: (s, g, t) => {
      village(g);
      hop(s, 6, t);
      const k = ease(t, 0, 2500);
      const tok = s.children.getByName('tokiro') as Phaser.GameObjects.Image;
      tok.setAngle((1 - k) * t * 0.8).setX(W / 2 + (1 - k) * Math.sin(t / 200) * 60);
      if (t > 2500) tok.setTexture('tokiro-armadillo').setAngle(Math.sin(t / 50) * 5);
    },
  },
  {
    caption: 'The spell breaks: Tokiro is a hedgehog again!',
    song: 'introMagic',
    durationMs: 5500,
    setup: (s) => {
      s.add.image(W / 2, GROUND - 26, 'tokiro-armadillo').setScale(1.6).setName('tokiro');
      s.add.image(300, GROUND - 24, 'kenshya-none').setScale(1.5).setName('kenshya');
    },
    draw: (s, g, t) => {
      dayVillage(g, t);
      const tok = s.children.getByName('tokiro') as Phaser.GameObjects.Image;
      if (t > 800 && t < 3000) sparkles(g, W / 2, GROUND - 30, t - 800);
      if (t > 2200 && !s.flags.has('saved')) {
        s.flags.add('saved');
        s.cameras.main.flash(500, 255, 255, 255);
        tok.setTexture('hedgehog').setScale(2);
      }
      if (t > 2200) {
        tok.setY(GROUND - 22 - Math.abs(Math.sin(t / 180)) * 30);
        (s.children.getByName('kenshya') as Phaser.GameObjects.Image).setX(300 + ease(t, 2800, 4200) * 120).setY(GROUND - 24 - Math.abs(Math.sin(t / 200)) * 18);
      }
    },
  },
  {
    caption: 'Without hedgehogs, the laser stopped forever, and the round spell left Daltorko too.',
    song: 'introMagic',
    durationMs: 6500,
    draw: daltorkoHealed.draw,
  },
  {
    caption: 'Kenshya and Tokiro are together again. Polygonia keeps all its corners!',
    song: 'introHero',
    durationMs: 7000,
    setup: (s) => {
      s.add.text(W / 2, 90, 'The End', { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '64px', color: '#ffca28', stroke: '#1d1b33', strokeThickness: 8 }).setOrigin(0.5);
      s.add.text(W / 2, 150, 'Thank you for playing!', { fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#ffffff' }).setOrigin(0.5);
      s.add.image(W / 2 - 40, 330, 'kenshya-none').setScale(2.5).setName('kenshya');
      s.add.image(W / 2 + 60, 350, 'hedgehog').setScale(2).setName('tokiro');
    },
    draw: (s, g, t) => {
      stars(g);
      sparkles(g, W / 2, 300, t);
      (s.children.getByName('kenshya') as Phaser.GameObjects.Image).setY(330 - Math.abs(Math.sin(t / 250)) * 30);
      (s.children.getByName('tokiro') as Phaser.GameObjects.Image).setY(350 - Math.abs(Math.sin(t / 250 + 1)) * 30);
    },
  },
];

/** Which story to tell: the opening, or one of the two endings. */
export interface StoryData {
  ending?: 'daltorko' | 'tokiro';
  /** Hedgehogs freed in the whole game, for the Daltorko ending. */
  freed?: number;
}

export class IntroScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private caption!: Phaser.GameObjects.Text;
  private index = -1;
  /** Time spent on the current panel, in ms (summed frame by frame: the scene clock can jump when a scene starts). */
  private elapsed = 0;
  private done = false;
  /** One-shot effects already played in the current panel (shake, flash). */
  readonly flags = new Set<string>();
  private panelObjects: Phaser.GameObjects.GameObject[] = [];
  private panels: Panel[] = PANELS;
  private ending = false;

  constructor() {
    super('intro');
  }

  get panel(): number {
    return this.index;
  }

  init(data: StoryData): void {
    this.ending = !!data?.ending;
    this.panels = data?.ending === 'tokiro' ? ENDING_TOKIRO : data?.ending === 'daltorko' ? ENDING_DALTORKO(data.freed ?? 0) : PANELS;
    this.panelObjects = [];
  }

  create(): void {
    this.index = -1;
    this.done = false;
    this.g = this.add.graphics().setDepth(0);
    this.caption = this.add
      .text(W / 2, 480, '', {
        fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#ffffff', align: 'center',
        stroke: '#1d1b33', strokeThickness: 6, wordWrap: { width: 860 },
      })
      .setOrigin(0.5)
      .setDepth(10);
    const touch = isTouchScreen();
    this.add
      .text(W / 2, 10, touch ? 'Tap or A: next' : 'Space: next    Esc: skip', { fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#cfd8dc' })
      .setOrigin(0.5, 0)
      .setDepth(10);
    // A Skip button that can be tapped (phones have no Esc key).
    const skip = this.add
      .text(W - 12, 10, touch ? 'Skip ▶▶' : 'Skip ▶▶  (Esc)', {
        fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#1d1b33', backgroundColor: '#cfd8dc', padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0)
      .setDepth(10)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (_p: unknown, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        this.finish();
      });
    this.input.keyboard?.on('keydown-SPACE', () => this.next());
    this.input.on('pointerdown', (_p: unknown, over: Phaser.GameObjects.GameObject[]) => {
      if (!over.includes(skip)) this.next();
    });
    this.input.keyboard?.once('keydown-ESC', () => this.finish());
    this.input.keyboard?.once('keydown-ENTER', () => this.finish());
    this.next();
  }

  private next(): void {
    if (this.done) return;
    this.index++;
    if (this.index >= this.panels.length) {
      this.finish();
      return;
    }
    for (const o of this.panelObjects) o.destroy();
    this.flags.clear();
    const before = new Set(this.children.list);
    this.elapsed = 0;
    const p = this.panels[this.index];
    music.play(p.song);
    p.setup?.(this);
    this.panelObjects = this.children.list.filter((o) => !before.has(o));
    this.panelObjects.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(1));
    this.caption.setText(p.caption).setAlpha(0);
    this.tweens.add({ targets: this.caption, alpha: 1, duration: 400 });
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(400);
    // After the opening comes the first level; after an ending, the credits.
    this.cameras.main.once('camerafadeoutcomplete', () =>
      this.ending ? this.scene.start('credits') : this.scene.start('stage', { world: 0, level: 0 }),
    );
  }

  update(_time: number, delta: number): void {
    if (this.done || this.index < 0 || this.index >= this.panels.length) return;
    this.elapsed += Math.min(delta, 100);
    const t = this.elapsed;
    this.g.clear();
    this.panels[this.index].draw(this, this.g, t);
    if (t > this.panels[this.index].durationMs) this.next();
  }
}
