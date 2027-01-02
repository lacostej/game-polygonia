/**
 * Builds every texture at start-up from flat polygons, so the game has no image files.
 * Art rule: healthy things use 3 to 8 sided shapes only. Circles mean Daltorko's corruption.
 */
import Phaser from 'phaser';
import { ABILITIES, type AbilityId } from './logic/abilities';
import { type Point, regularPolygon, starPolygon } from './logic/polygon';
import type { ThemeId } from './levels/types';

type Ctx = CanvasRenderingContext2D;

const OUTLINE = '#1d1b33';

/** Colours of each world. Tiles and backgrounds are drawn from these. */
export const THEMES: Record<ThemeId, { grass: string; dirt: string; dirtDark: string; platform: string }> = {
  sunrise: { grass: '#5fbf4a', dirt: '#a0673a', dirtDark: '#8a5530', platform: '#f4c542' },
  graveyard: { grass: '#7d9a5c', dirt: '#6d5d4e', dirtDark: '#54473b', platform: '#b0aca4' },
  sunset: { grass: '#e3a857', dirt: '#b8703e', dirtDark: '#94552c', platform: '#e57a44' },
  dark: { grass: '#5b4a85', dirt: '#2c2244', dirtDark: '#1d1630', platform: '#6d5d93' },
  village: { grass: '#5fbf4a', dirt: '#a0673a', dirtDark: '#8a5530', platform: '#f4c542' },
};

function poly(ctx: Ctx, pts: Point[], fill: string, outline: string | null = OUTLINE, lineWidth = 2): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.lineJoin = 'miter';
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

/** Corruption turns a creature's main shape into a circle, with Daltorko's purple glow. */
function corruptedBody(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d04bff';
  ctx.stroke();
}

/** Ability symbol used on Kenshya's crest and on shards: shield, rock or flame. */
function abilityIcon(ctx: Ctx, id: AbilityId, cx: number, cy: number, s: number): void {
  const at = (pts: [number, number][]) => pts.map(([x, y]) => ({ x: cx + x * s, y: cy + y * s }));
  if (id === 'warrior') {
    // Bing's shield: red rim, blue centre.
    poly(ctx, at([[-1, -1], [1, -1], [1, 0.2], [0, 1.1], [-1, 0.2]]), '#c62828');
    poly(ctx, at([[-0.6, -0.65], [0.6, -0.65], [0.6, 0.1], [0, 0.65], [-0.6, 0.1]]), '#1e88e5', null);
  } else if (id === 'stone') {
    // Roc: an uneven grey rock.
    poly(ctx, at([[-1, 0.8], [-1, -0.1], [-0.4, -0.9], [0.5, -0.8], [1, 0], [0.9, 0.8]]), '#9e9e9e');
    poly(ctx, at([[-0.4, -0.9], [0.5, -0.8], [0.3, -0.4], [-0.3, -0.4]]), '#cfcfcf', null);
  } else if (id === 'ice') {
    // Yata: an ice crystal.
    poly(ctx, at([[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]]), '#80d8ff');
    poly(ctx, at([[0, -0.5], [0.43, -0.25], [0.43, 0.25], [0, 0.5], [-0.43, 0.25], [-0.43, -0.25]]), '#e1f5fe', null);
  } else if (id === 'spark') {
    // Foudre: a lightning bolt.
    poly(ctx, at([[0.2, -1.1], [-0.7, 0.15], [-0.05, 0.15], [-0.3, 1.1], [0.7, -0.2], [0.05, -0.2]]), '#ffee58');
  } else if (id === 'tornado') {
    // Aero: three stacked bands, narrowing downwards.
    poly(ctx, at([[-1, -1], [1, -1], [0.75, -0.35], [-0.75, -0.35]]), '#b0bec5');
    poly(ctx, at([[-0.7, -0.3], [0.7, -0.3], [0.45, 0.35], [-0.45, 0.35]]), '#90a4ae');
    poly(ctx, at([[-0.4, 0.4], [0.4, 0.4], [0.15, 1.05], [-0.15, 1.05]]), '#78909c');
  } else if (id === 'leaf') {
    // Feuillou: a pointed leaf with a stem.
    poly(ctx, at([[0, -1.1], [0.75, -0.1], [0.4, 0.6], [-0.4, 0.6], [-0.75, -0.1]]), '#66bb6a');
    poly(ctx, at([[-0.08, 0.6], [0.08, 0.6], [0.08, 1.1], [-0.08, 1.1]]), '#6d4c41', null);
  } else if (id === 'fire') {
    // Braise: a three-spike flame.
    poly(ctx, at([[-0.9, 1], [-0.9, -0.2], [-0.45, 0.2], [0, -1.1], [0.45, 0.2], [0.9, -0.2], [0.9, 1]]), '#ff6e40');
    poly(ctx, at([[-0.4, 1], [0, 0.1], [0.4, 1]]), '#ffd54f', null);
  }
}

/** Two rectangular eyes; nothing in Polygonia has round eyes. */
function eyes(ctx: Ctx, cx: number, cy: number, gap: number, w = 4, h = 8): void {
  rect(ctx, cx - gap - w / 2, cy - h / 2, w, h, OUTLINE);
  rect(ctx, cx + gap - w / 2, cy - h / 2, w, h, OUTLINE);
}

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: Ctx) => void): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) throw new Error(`Could not create texture ${key}`);
  draw(tex.getContext());
  tex.refresh();
}

export function buildTextures(scene: Phaser.Scene): void {
  // Kenshya (Maxime's design): a yellow square with sleepy eyes and a small open mouth.
  // The copied ability shows as a coloured crest on top.
  for (const id of Object.keys(ABILITIES) as AbilityId[]) {
    make(scene, `kenshya-${id}`, 44, 48, (ctx) => {
      poly(ctx, [{ x: 5, y: 12 }, { x: 39, y: 12 }, { x: 39, y: 46 }, { x: 5, y: 46 }], '#ffd740');
      abilityIcon(ctx, id, 22, 8, 7);
      // Sleepy eyes: rectangles with a flat lid line.
      for (const ex of [17, 30]) {
        rect(ctx, ex - 4, 23, 8, 6, '#ffffff');
        rect(ctx, ex - 2, 25, 4, 4, OUTLINE);
        rect(ctx, ex - 5, 22, 10, 2, OUTLINE);
      }
      poly(ctx, [{ x: 21, y: 35 }, { x: 27, y: 35 }, { x: 24, y: 39 }], '#c2185b', OUTLINE, 1);
    });
  }
  // Stone form: Kenshya curled into a grey rock (an uneven hexagon).
  make(scene, 'kenshya-stoneform', 48, 48, (ctx) => {
    poly(ctx, [{ x: 4, y: 46 }, { x: 2, y: 24 }, { x: 14, y: 6 }, { x: 34, y: 4 }, { x: 46, y: 22 }, { x: 44, y: 46 }], '#8d8d8d');
    poly(ctx, [{ x: 14, y: 6 }, { x: 34, y: 4 }, { x: 30, y: 14 }, { x: 16, y: 14 }], '#b5b5b5', null);
    rect(ctx, 16, 26, 5, 3, OUTLINE);
    rect(ctx, 28, 26, 5, 3, OUTLINE);
  });
  // Tornado form: Kenshya spinning inside grey bands.
  make(scene, 'kenshya-tornado', 44, 48, (ctx) => {
    poly(ctx, [{ x: 2, y: 4 }, { x: 42, y: 4 }, { x: 36, y: 18 }, { x: 8, y: 18 }], '#cfd8dc');
    poly(ctx, [{ x: 9, y: 19 }, { x: 35, y: 19 }, { x: 30, y: 32 }, { x: 14, y: 32 }], '#ffd740');
    poly(ctx, [{ x: 15, y: 33 }, { x: 29, y: 33 }, { x: 25, y: 46 }, { x: 19, y: 46 }], '#b0bec5');
    rect(ctx, 16, 23, 4, 4, OUTLINE);
    rect(ctx, 25, 23, 4, 4, OUTLINE);
  });
  make(scene, 'hand', 14, 14, (ctx) => poly(ctx, regularPolygon(6, 6, 7, 7, Math.PI / 6), '#ffd740'));
  make(scene, 'foot', 16, 14, (ctx) => poly(ctx, regularPolygon(6, 6, 8, 7, Math.PI / 6), '#ffd740'));

  // Tiles.
  for (const [theme, t] of Object.entries(THEMES)) {
    make(scene, `tile-grass-${theme}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, t.dirt);
      rect(ctx, 0, 0, 32, 10, t.grass);
      for (let x = 0; x < 32; x += 8) poly(ctx, [{ x, y: 10 }, { x: x + 8, y: 10 }, { x: x + 4, y: 16 }], t.grass, null);
      poly(ctx, [{ x: 6, y: 22 }, { x: 12, y: 28 }, { x: 2, y: 28 }], t.dirtDark, null);
    });
    make(scene, `tile-dirt-${theme}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, t.dirt);
      poly(ctx, [{ x: 20, y: 6 }, { x: 28, y: 14 }, { x: 16, y: 14 }], t.dirtDark, null);
      poly(ctx, [{ x: 6, y: 20 }, { x: 12, y: 28 }, { x: 2, y: 28 }], t.dirtDark, null);
    });
    make(scene, `tile-platform-${theme}`, 32, 14, (ctx) => {
      poly(ctx, [{ x: 0, y: 0 }, { x: 32, y: 0 }, { x: 28, y: 13 }, { x: 4, y: 13 }], t.platform);
    });
  }
  make(scene, 'tile-water', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, 'rgba(41,121,255,0.65)');
    for (let x = 0; x < 32; x += 16) poly(ctx, [{ x, y: 4 }, { x: x + 8, y: 0 }, { x: x + 16, y: 4 }], 'rgba(255,255,255,0.7)', null);
  });
  make(scene, 'tile-wood', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#c98b4f');
    rect(ctx, 0, 10, 32, 2, '#8a5530');
    rect(ctx, 0, 21, 32, 2, '#8a5530');
    poly(ctx, [{ x: 0, y: 0 }, { x: 32, y: 0 }, { x: 32, y: 32 }, { x: 0, y: 32 }], 'rgba(0,0,0,0)');
  });
  make(scene, 'tile-cracked', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#9e9e9e');
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(14, 14);
    ctx.lineTo(10, 22);
    ctx.lineTo(20, 30);
    ctx.moveTo(14, 14);
    ctx.lineTo(28, 10);
    ctx.stroke();
    ctx.strokeRect(1, 1, 30, 30);
  });

  // Enemies. Each has a healthy form; a corrupted form swaps its main shape for a circle.
  const enemyArt: Record<string, { w: number; h: number; draw: (ctx: Ctx) => void; corrupt?: (ctx: Ctx) => void }> = {
    // Wobbit (placeholder until Maxime draws a basic walker): a purple square. Triangles are kept for Triangulo.
    wobbit: {
      w: 32, h: 34, draw: (ctx) => {
        poly(ctx, [{ x: 4, y: 4 }, { x: 28, y: 4 }, { x: 28, y: 28 }, { x: 4, y: 28 }], '#9575cd');
        eyes(ctx, 16, 14, 5);
        poly(ctx, regularPolygon(6, 3, 9, 31), '#9575cd', OUTLINE, 1);
        poly(ctx, regularPolygon(6, 3, 23, 31), '#9575cd', OUTLINE, 1);
      },
      corrupt: (ctx) => {
        corruptedBody(ctx, 16, 16, 13, '#9575cd');
        eyes(ctx, 16, 14, 5);
        poly(ctx, regularPolygon(6, 3, 9, 31), '#9575cd', OUTLINE, 1);
        poly(ctx, regularPolygon(6, 3, 23, 31), '#9575cd', OUTLINE, 1);
      },
    },
    flapgon: {
      w: 34, h: 34, draw: (ctx) => {
        poly(ctx, regularPolygon(5, 15, 17, 18), '#f06292');
        poly(ctx, [{ x: 2, y: 10 }, { x: 8, y: 16 }, { x: 2, y: 22 }], '#ffffff');
        poly(ctx, [{ x: 32, y: 10 }, { x: 26, y: 16 }, { x: 32, y: 22 }], '#ffffff');
        eyes(ctx, 17, 17, 4);
      },
    },
    // Bing (Maxime): a bomb body (octagon) with a shield and a sword. Gives Warrior.
    bing: { w: 44, h: 36, draw: (ctx) => drawBing(ctx, false), corrupt: (ctx) => drawBing(ctx, true) },
    // Roc (Maxime): a small grey rock. Gives Stone.
    roc: { w: 40, h: 30, draw: (ctx) => drawRoc(ctx, false), corrupt: (ctx) => drawRoc(ctx, true) },
    // Braise (Maxime): a red flame of spikes on a blue base, with flame hands. Gives Fire.
    braise: {
      w: 44, h: 40, draw: (ctx) => {
        const flame = [
          { x: 8, y: 38 }, { x: 8, y: 18 }, { x: 12, y: 24 }, { x: 16, y: 6 }, { x: 20, y: 20 },
          { x: 24, y: 1 }, { x: 28, y: 18 }, { x: 32, y: 8 }, { x: 34, y: 24 }, { x: 37, y: 16 }, { x: 37, y: 38 },
        ];
        poly(ctx, flame, '#e8562a');
        rect(ctx, 8, 35, 29, 3, '#1e88e5');
        rect(ctx, 15, 24, 5, 5, '#ffffff');
        rect(ctx, 26, 24, 5, 5, '#ffffff');
        rect(ctx, 16, 26, 3, 3, OUTLINE);
        rect(ctx, 27, 26, 3, 3, OUTLINE);
        poly(ctx, [{ x: 16, y: 31 }, { x: 19, y: 33 }, { x: 22, y: 31 }, { x: 25, y: 33 }, { x: 29, y: 31 }, { x: 29, y: 34 }, { x: 16, y: 34 }], '#7f1d1d', null);
        for (const hx of [1, 39]) {
          poly(ctx, [{ x: hx, y: 34 }, { x: hx, y: 26 }, { x: hx + 2, y: 30 }, { x: hx + 4, y: 24 }, { x: hx + 4, y: 34 }], '#e8562a', OUTLINE, 1);
        }
      },
    },
    // Yata (Maxime): a dark blue square on a darker base. Gives Ice.
    yata: {
      w: 36, h: 32, draw: (ctx) => {
        poly(ctx, [{ x: 4, y: 3 }, { x: 32, y: 3 }, { x: 32, y: 25 }, { x: 4, y: 25 }], '#1e4fa3');
        poly(ctx, [{ x: 2, y: 25 }, { x: 34, y: 25 }, { x: 31, y: 31 }, { x: 5, y: 31 }], '#0d2a5c');
        rect(ctx, 11, 11, 4, 5, '#ffffff');
        rect(ctx, 21, 11, 4, 5, '#ffffff');
        rect(ctx, 12, 13, 2, 3, OUTLINE);
        rect(ctx, 22, 13, 2, 3, OUTLINE);
      },
    },
    // Foudre (Maxime): a yellow lightning bolt with square hands. Gives Spark.
    foudre: {
      w: 40, h: 44, draw: (ctx) => {
        poly(ctx, [{ x: 24, y: 1 }, { x: 11, y: 24 }, { x: 19, y: 24 }, { x: 15, y: 43 }, { x: 29, y: 18 }, { x: 21, y: 18 }], '#ffeb3b');
        rect(ctx, 14, 20, 3, 4, OUTLINE);
        rect(ctx, 21, 20, 3, 4, OUTLINE);
        poly(ctx, [{ x: 1, y: 20 }, { x: 8, y: 20 }, { x: 8, y: 27 }, { x: 1, y: 27 }], '#ffeb3b');
        poly(ctx, [{ x: 32, y: 20 }, { x: 39, y: 20 }, { x: 39, y: 27 }, { x: 32, y: 27 }], '#ffeb3b');
      },
    },
    // Aero (Maxime): a grey tornado with big eyes. Gives Tornado.
    aero: {
      w: 40, h: 40, draw: (ctx) => {
        const bands: [number, number, string][] = [[2, 38, '#9e9e9e'], [6, 34, '#8a8fa3'], [10, 30, '#9e9e9e'], [14, 26, '#8a8fa3'], [17, 23, '#9e9e9e']];
        bands.forEach(([l, r, c], i) => {
          const y = 2 + i * 7;
          const [nl, nr] = bands[i + 1] ?? [l + 2, r - 2];
          poly(ctx, [{ x: l, y }, { x: r, y }, { x: nr, y: y + 7 }, { x: nl, y: y + 7 }], c, OUTLINE, 1);
        });
        rect(ctx, 12, 9, 6, 6, '#ffffff');
        rect(ctx, 22, 9, 6, 6, '#ffffff');
        rect(ctx, 14, 11, 3, 4, '#5d4037');
        rect(ctx, 24, 11, 3, 4, '#5d4037');
      },
    },
    // Feuillou (Maxime): a dark green leaf-tree with a face and green hands. Gives Leaf.
    feuillou: {
      w: 36, h: 42, draw: (ctx) => {
        poly(ctx, [{ x: 18, y: 1 }, { x: 29, y: 16 }, { x: 26, y: 30 }, { x: 10, y: 30 }, { x: 7, y: 16 }], '#1b5e20');
        poly(ctx, [{ x: 18, y: 18 }, { x: 24, y: 24 }, { x: 18, y: 27 }, { x: 12, y: 24 }], '#66bb6a', null);
        rect(ctx, 13, 14, 4, 4, '#a5d6a7');
        rect(ctx, 20, 14, 4, 4, '#a5d6a7');
        rect(ctx, 14, 15, 2, 3, OUTLINE);
        rect(ctx, 21, 15, 2, 3, OUTLINE);
        rect(ctx, 16, 30, 4, 11, '#5d4037');
        poly(ctx, regularPolygon(4, 5, 4, 28, Math.PI / 4), '#66bb6a', OUTLINE, 1);
        poly(ctx, regularPolygon(4, 5, 32, 28, Math.PI / 4), '#66bb6a', OUTLINE, 1);
      },
    },
    spikey: {
      w: 34, h: 34, draw: (ctx) => {
        poly(ctx, starPolygon(8, 16, 8, 17, 17), '#ef5350');
        eyes(ctx, 17, 17, 3, 3, 5);
      },
    },
  };
  for (const [key, art] of Object.entries(enemyArt)) {
    make(scene, `enemy-${key}`, art.w, art.h, art.draw);
    make(scene, `enemy-${key}-corrupt`, art.w, art.h, (ctx) => {
      (art.corrupt ?? art.draw)(ctx);
    });
  }

  // Triangulo, World 1 boss (Maxime's design): a red triangle with a triangle eye and teeth,
  // floating red pentagon hands and feet (round in the drawing, made polygons here).
  make(scene, 'triangulo', 120, 128, (ctx) => {
    poly(ctx, [{ x: 60, y: 2 }, { x: 104, y: 112 }, { x: 16, y: 112 }], '#c0392b', OUTLINE, 3);
    poly(ctx, [{ x: 60, y: 34 }, { x: 74, y: 62 }, { x: 46, y: 62 }], '#ffffff', OUTLINE, 2);
    poly(ctx, [{ x: 60, y: 42 }, { x: 67, y: 58 }, { x: 53, y: 58 }], '#2e7d32', null);
    rect(ctx, 58, 48, 4, 8, OUTLINE);
    rect(ctx, 44, 78, 32, 14, '#5d1010');
    for (const tx of [46, 54, 62, 70]) poly(ctx, [{ x: tx, y: 78 }, { x: tx + 6, y: 78 }, { x: tx + 3, y: 86 }], '#ffffff', null);
    poly(ctx, regularPolygon(5, 7, 8, 64), '#c0392b');
    poly(ctx, regularPolygon(5, 7, 112, 64), '#c0392b');
    poly(ctx, regularPolygon(5, 7, 40, 120), '#c0392b');
    poly(ctx, regularPolygon(5, 7, 80, 120), '#c0392b');
  });

  // Skelocto, World 2 boss (Maxime): a dark purple cloud with a white skull and two white fists.
  make(scene, 'skelocto', 140, 110, (ctx) => {
    poly(ctx, [{ x: 20, y: 30 }, { x: 52, y: 6 }, { x: 104, y: 8 }, { x: 136, y: 36 }, { x: 130, y: 84 }, { x: 96, y: 106 }, { x: 34, y: 102 }, { x: 4, y: 70 }], '#3d2c4f', OUTLINE, 3);
    poly(ctx, [{ x: 46, y: 26 }, { x: 94, y: 26 }, { x: 94, y: 66 }, { x: 46, y: 66 }], '#fafafa');
    poly(ctx, [{ x: 54, y: 66 }, { x: 86, y: 66 }, { x: 86, y: 86 }, { x: 54, y: 86 }], '#fafafa');
    for (const tx of [62, 70, 78]) rect(ctx, tx, 70, 2, 16, OUTLINE);
    for (const ex of [52, 74]) {
      rect(ctx, ex, 38, 14, 8, OUTLINE);
      rect(ctx, ex + 4, 40, 6, 4, '#66bb6a');
    }
  });
  make(scene, 'skelocto-hand', 30, 30, (ctx) => {
    poly(ctx, [{ x: 3, y: 6 }, { x: 27, y: 6 }, { x: 27, y: 26 }, { x: 3, y: 26 }], '#fafafa');
    for (const fx of [9, 15, 21]) rect(ctx, fx, 6, 2, 10, OUTLINE);
  });
  make(scene, 'bone', 26, 12, (ctx) => {
    rect(ctx, 5, 4, 16, 4, '#fafafa');
    poly(ctx, regularPolygon(4, 6, 5, 6, Math.PI / 4), '#fafafa');
    poly(ctx, regularPolygon(4, 6, 21, 6, Math.PI / 4), '#fafafa');
  });

  // Pentragon, World 3 boss (Maxime): a long green dragon with a crown, made of a chain of pentagons.
  make(scene, 'pentragon-head', 80, 64, (ctx) => {
    poly(ctx, [{ x: 4, y: 26 }, { x: 30, y: 14 }, { x: 64, y: 16 }, { x: 76, y: 34 }, { x: 64, y: 54 }, { x: 30, y: 52 }, { x: 4, y: 40 }], '#7cb342', OUTLINE, 3);
    for (const tx of [10, 18, 26, 34]) poly(ctx, [{ x: tx, y: 33 }, { x: tx + 6, y: 33 }, { x: tx + 3, y: 41 }], '#ffffff', null);
    rect(ctx, 4, 32, 36, 2, OUTLINE);
    rect(ctx, 44, 22, 10, 6, '#c62828');
    rect(ctx, 47, 23, 4, 4, OUTLINE);
    // The crown: grey band with a spike.
    poly(ctx, [{ x: 46, y: 16 }, { x: 70, y: 18 }, { x: 70, y: 8 }, { x: 46, y: 6 }], '#bdbdbd');
    poly(ctx, [{ x: 66, y: 8 }, { x: 78, y: 0 }, { x: 70, y: 12 }], '#e0e0e0');
    for (const cx of [51, 57, 63]) rect(ctx, cx, 8, 2, 8, OUTLINE);
  });
  make(scene, 'pentragon-seg', 44, 44, (ctx) => {
    poly(ctx, regularPolygon(5, 20, 22, 23), '#7cb342', OUTLINE, 3);
    poly(ctx, regularPolygon(5, 10, 22, 25), '#c5e1a5', null);
  });
  make(scene, 'pentragon-claw', 24, 20, (ctx) => {
    poly(ctx, [{ x: 2, y: 2 }, { x: 22, y: 2 }, { x: 18, y: 18 }, { x: 12, y: 10 }, { x: 6, y: 18 }], '#7cb342');
  });
  make(scene, 'fireball', 24, 24, (ctx) => {
    poly(ctx, regularPolygon(6, 11, 12, 12), '#ff7043', '#ffd54f');
    poly(ctx, regularPolygon(6, 5, 12, 12), '#ffd54f', null);
  });

  // Daltorko (Maxime): a grey cloak; when it comes off, his round blue head shows (corruption is round).
  make(scene, 'daltorko-cloaked', 96, 112, (ctx) => {
    poly(ctx, [{ x: 26, y: 46 }, { x: 70, y: 46 }, { x: 90, y: 110 }, { x: 6, y: 110 }], '#757575', OUTLINE, 3);
    poly(ctx, [{ x: 48, y: 2 }, { x: 80, y: 22 }, { x: 74, y: 56 }, { x: 22, y: 56 }, { x: 16, y: 22 }], '#616161', OUTLINE, 3);
    poly(ctx, [{ x: 30, y: 26 }, { x: 66, y: 26 }, { x: 62, y: 50 }, { x: 34, y: 50 }], '#1d1b33', null);
    rect(ctx, 36, 34, 8, 5, '#d04bff');
    rect(ctx, 52, 34, 8, 5, '#d04bff');
  });
  make(scene, 'daltorko', 96, 112, (ctx) => {
    poly(ctx, [{ x: 26, y: 50 }, { x: 70, y: 50 }, { x: 90, y: 110 }, { x: 6, y: 110 }], '#757575', OUTLINE, 3);
    ctx.beginPath();
    ctx.ellipse(48, 32, 42, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1e64b4';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d04bff';
    ctx.stroke();
    eyes(ctx, 48, 26, 14, 6, 8);
    rect(ctx, 30, 40, 36, 3, OUTLINE);
    poly(ctx, [{ x: 34, y: 42 }, { x: 40, y: 42 }, { x: 37, y: 50 }], '#ffffff', null);
    poly(ctx, [{ x: 56, y: 42 }, { x: 62, y: 42 }, { x: 59, y: 50 }], '#ffffff', null);
  });
  make(scene, 'daltorko-hand', 22, 22, (ctx) => corruptedBody(ctx, 11, 11, 8, '#1e64b4'));
  make(scene, 'orb', 22, 22, (ctx) => corruptedBody(ctx, 11, 11, 8, '#6a1b9a'));

  // Tokiro the armadillo (Maxime): a brown banded shell over a pale body, pink ear, floating grey feet.
  make(scene, 'tokiro-armadillo', 100, 70, (ctx) => {
    poly(ctx, [{ x: 84, y: 44 }, { x: 98, y: 30 }, { x: 90, y: 46 }], '#bdbdbd');
    poly(ctx, [{ x: 20, y: 30 }, { x: 34, y: 10 }, { x: 74, y: 8 }, { x: 90, y: 30 }, { x: 88, y: 50 }, { x: 22, y: 50 }], '#8d4a2a', OUTLINE, 3);
    for (const bx of [38, 52, 66]) rect(ctx, bx, 10, 3, 40, '#5d2f1a');
    poly(ctx, [{ x: 2, y: 40 }, { x: 10, y: 24 }, { x: 26, y: 26 }, { x: 28, y: 46 }, { x: 12, y: 50 }], '#e0e0e0');
    poly(ctx, [{ x: 14, y: 26 }, { x: 18, y: 6 }, { x: 24, y: 26 }], '#f48fb1');
    rect(ctx, 10, 32, 5, 6, OUTLINE);
    rect(ctx, 2, 38, 4, 3, '#2e7d32');
    for (const fx of [26, 44, 62, 78]) poly(ctx, [{ x: fx, y: 58 }, { x: fx + 12, y: 58 }, { x: fx + 10, y: 68 }, { x: fx + 2, y: 68 }], '#bdbdbd');
  });
  // Curled up, Daltorko's spell makes the shell perfectly round.
  make(scene, 'tokiro-ball', 64, 64, (ctx) => {
    corruptedBody(ctx, 32, 32, 28, '#8d4a2a');
    ctx.strokeStyle = '#5d2f1a';
    ctx.lineWidth = 3;
    for (const off of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(32 + off, 6);
      ctx.lineTo(32 + off, 58);
      ctx.stroke();
    }
  });

  // The dark world's light: black everywhere except an octagon of light around Kenshya.
  make(scene, 'darkness', 1920, 1080, (ctx) => {
    ctx.fillStyle = 'rgba(4,2,12,0.9)';
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) {
      poly(ctx, regularPolygon(8, 230 - i * 25, 960, 540, Math.PI / 8), `rgba(0,0,0,${0.25 + i * 0.13})`, null);
    }
    ctx.globalCompositeOperation = 'source-over';
  });

  // Ability shards dropped by defeated enemies.
  for (const id of Object.keys(ABILITIES) as AbilityId[]) {
    if (id === 'none') continue;
    make(scene, `shard-${id}`, 30, 30, (ctx) => {
      poly(ctx, regularPolygon(8, 14, 15, 15), 'rgba(255,255,255,0.35)', '#ffffff');
      abilityIcon(ctx, id, 15, 15, 9);
    });
  }

  // Power bubbles: an eight-sided bubble (circles are for corruption) with the ability symbol inside.
  for (const { id, color } of Object.values(ABILITIES)) {
    if (id === 'none') continue;
    make(scene, `bubble-${id}`, 44, 44, (ctx) => {
      const [r, g, b] = [color >> 16, (color >> 8) & 255, color & 255];
      poly(ctx, regularPolygon(8, 21, 22, 22, Math.PI / 8), `rgba(${r},${g},${b},0.4)`, '#ffffff', 3);
      abilityIcon(ctx, id, 22, 23, 10);
      // A glint along the top left edge.
      poly(ctx, [{ x: 7, y: 18 }, { x: 16, y: 8 }, { x: 20, y: 8 }, { x: 10, y: 19 }], 'rgba(255,255,255,0.9)', null);
    });
  }

  // Projectiles and effects.
  make(scene, 'flame', 20, 16, (ctx) => {
    poly(ctx, [{ x: 0, y: 2 }, { x: 20, y: 8 }, { x: 0, y: 14 }], '#ff8a3d', '#ffd54f');
  });
  make(scene, 'frost', 18, 18, (ctx) => {
    poly(ctx, regularPolygon(6, 7, 9, 9), '#b3e5fc', '#ffffff');
  });
  make(scene, 'leaf', 20, 12, (ctx) => {
    poly(ctx, [{ x: 1, y: 6 }, { x: 8, y: 1 }, { x: 19, y: 6 }, { x: 8, y: 11 }], '#66bb6a', '#1b5e20', 1);
  });
  make(scene, 'enemy-leaf', 18, 12, (ctx) => {
    poly(ctx, [{ x: 1, y: 6 }, { x: 7, y: 1 }, { x: 17, y: 6 }, { x: 7, y: 11 }], '#2e7d32', '#a5d6a7', 1);
  });
  make(scene, 'enemy-flame', 16, 14, (ctx) => {
    poly(ctx, [{ x: 0, y: 2 }, { x: 16, y: 7 }, { x: 0, y: 12 }], '#ff5722', '#ffd54f');
  });
  make(scene, 'shockwave', 26, 26, (ctx) => {
    poly(ctx, [{ x: 0, y: 26 }, { x: 13, y: 0 }, { x: 26, y: 26 }], '#d04bff', OUTLINE);
  });
  make(scene, 'slash', 56, 48, (ctx) => {
    // A fan of triangles, not an arc.
    const pts: Point[] = [{ x: 4, y: 24 }];
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI / 2.4 + (i * Math.PI) / 4.8;
      pts.push({ x: 4 + 50 * Math.cos(a), y: 24 + 22 * Math.sin(a) });
    }
    poly(ctx, pts, 'rgba(220,255,200,0.75)', '#ffffff');
  });
  make(scene, 'bit', 8, 8, (ctx) => poly(ctx, regularPolygon(3, 4, 4, 4.5), '#ffffff', null));

  // Pickups and level objects.
  make(scene, 'food', 26, 28, (ctx) => {
    poly(ctx, regularPolygon(6, 11, 13, 16), '#e53935');
    poly(ctx, [{ x: 13, y: 6 }, { x: 22, y: 1 }, { x: 18, y: 8 }], '#5fbf4a');
  });
  // Hedgehogs, like Tokiro in Maxime's drawing: a red body seen from the side, brown spiky scales on the back,
  // a pointed snout, a pink ear, a thin tail and floating feet.
  make(scene, 'hedgehog', 40, 30, (ctx) => {
    poly(ctx, [{ x: 1, y: 15 }, { x: 9, y: 17 }, { x: 9, y: 20 }], '#c62828', OUTLINE, 1);
    poly(ctx, [{ x: 7, y: 22 }, { x: 10, y: 13 }, { x: 22, y: 10 }, { x: 31, y: 13 }, { x: 39, y: 19 }, { x: 31, y: 23 }, { x: 12, y: 24 }], '#d32f2f');
    // Brown scales: spikes along the back, pointing up and backwards.
    const top = (x: number) => 13 - 3 * Math.sin((Math.PI * (x - 9)) / 22);
    const spikes: Point[] = [{ x: 8, y: 19 }];
    for (let i = 0; i < 7; i++) {
      const x = 9 + i * 3.2;
      spikes.push({ x: x - 3, y: top(x) - 7 }, { x: x + 1.6, y: top(x + 1.6) + 1 });
    }
    spikes.push({ x: 31, y: 15 }, { x: 22, y: 16 }, { x: 12, y: 20 });
    poly(ctx, spikes, '#9c6b43', '#5d4037', 1);
    poly(ctx, [{ x: 28, y: 12 }, { x: 31, y: 4 }, { x: 33, y: 13 }], '#f48fb1', OUTLINE, 1);
    rect(ctx, 32, 15, 3, 3, OUTLINE);
    rect(ctx, 38, 18, 2, 2, OUTLINE);
    for (const fx of [12, 19, 25, 31]) poly(ctx, [{ x: fx, y: 26 }, { x: fx + 4, y: 26 }, { x: fx + 3, y: 30 }, { x: fx + 1, y: 30 }], '#b71c1c', null);
  });
  // Sanoit villagers (Maxime): small green squares with floating green hands and feet.
  make(scene, 'sanoit', 44, 46, (ctx) => {
    poly(ctx, [{ x: 10, y: 6 }, { x: 34, y: 6 }, { x: 34, y: 32 }, { x: 10, y: 32 }], '#7cb342');
    rect(ctx, 16, 14, 4, 6, OUTLINE);
    rect(ctx, 26, 14, 4, 6, OUTLINE);
    for (const [x, y] of [[4, 22], [40, 22], [15, 41], [29, 41]]) poly(ctx, regularPolygon(8, 4, x, y), '#7cb342', OUTLINE, 1);
  });
  make(scene, 'fish', 30, 18, (ctx) => {
    poly(ctx, [{ x: 0, y: 2 }, { x: 9, y: 9 }, { x: 0, y: 16 }], '#4fc3f7');
    poly(ctx, [{ x: 7, y: 9 }, { x: 13, y: 2 }, { x: 24, y: 2 }, { x: 29, y: 9 }, { x: 24, y: 16 }, { x: 13, y: 16 }], '#4fc3f7');
    rect(ctx, 22, 6, 3, 3, OUTLINE);
  });
  make(scene, 'bobber', 10, 12, (ctx) => poly(ctx, [{ x: 5, y: 0 }, { x: 10, y: 6 }, { x: 5, y: 12 }, { x: 0, y: 6 }], '#e53935', '#ffffff', 1));
  make(scene, 'cage', 40, 40, (ctx) => {
    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 3;
    for (let x = 4; x <= 36; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x, 38);
      ctx.stroke();
    }
    rect(ctx, 0, 0, 40, 5, '#90a4ae');
    rect(ctx, 0, 36, 40, 4, '#90a4ae');
  });
  const door = (key: string, fill: string, glow: string) =>
    make(scene, key, 40, 64, (ctx) => {
      poly(ctx, [{ x: 2, y: 20 }, { x: 20, y: 2 }, { x: 38, y: 20 }, { x: 38, y: 62 }, { x: 2, y: 62 }], fill, OUTLINE, 3);
      poly(ctx, [{ x: 10, y: 26 }, { x: 30, y: 26 }, { x: 30, y: 62 }, { x: 10, y: 62 }], glow);
      poly(ctx, starPolygon(5, 7, 3, 20, 14), '#ffffff', null);
    });
  door('door-open', '#ffca28', '#fff8e1');
  door('door-locked', '#5d4f73', '#2a2440');
  make(scene, 'hp', 18, 18, (ctx) => poly(ctx, regularPolygon(6, 8, 9, 9, Math.PI / 6), '#4fc3f7', '#ffffff'));
  make(scene, 'hp-empty', 18, 18, (ctx) => poly(ctx, regularPolygon(6, 8, 9, 9, Math.PI / 6), 'rgba(0,0,0,0.4)', '#ffffff'));
}

type G = Phaser.GameObjects.Graphics;
const fillPoly = (g: G, pts: Point[]) => g.fillPoints(pts as unknown as Phaser.Math.Vector2[], true);

/** Sky colours from top to bottom, drawn as flat horizontal bands (no gradients). */
export const SKIES: Record<ThemeId, number[]> = {
  sunrise: [0x7fb8f0, 0xa8cdf2, 0xf7c7a3, 0xffd9a0],
  graveyard: [0xa9c6d8, 0xbfd4e0, 0xd3e0e6, 0xe2e9ec],
  sunset: [0x4a2f7a, 0x8e3f7f, 0xe0604a, 0xff9a4a, 0xffc35c],
  dark: [0x07050f, 0x0d0a1a, 0x140f26, 0x1a1330],
  village: [0x6fb7f0, 0x8fc8f3, 0xb3dbf7, 0xd2ebfb],
};

/**
 * Draws the parallax background of a world: sky bands, a far layer, a near layer and a sky layer.
 * Sunrise: low sun and green hills. Graveyard: tombstones and bare trees by day.
 * Sunset: a big setting sun, dragon peaks and Pentragon's silhouette. Dark: spires and Daltorko's castle.
 */
export function drawBackground(scene: Phaser.Scene, worldWidth: number, worldHeight: number, theme: ThemeId = 'sunrise'): void {
  const { width, height } = scene.scale;
  const bands = SKIES[theme];
  const bandH = Math.ceil(height / bands.length);
  bands.forEach((c, i) => scene.add.rectangle(0, i * bandH, width, bandH + 1, c).setOrigin(0).setScrollFactor(0).setDepth(-30));

  // The sun (or nothing, in the dark world), fixed in the sky.
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(-28);
  if (theme === 'village') {
    sky.fillStyle(0xffe082);
    fillPoly(sky, regularPolygon(8, 36, width * 0.8, 70, Math.PI / 8));
  } else if (theme === 'sunrise') {
    sky.fillStyle(0xffe082);
    fillPoly(sky, regularPolygon(8, 60, width * 0.75, height * 0.4, Math.PI / 8));
    sky.fillStyle(0xfff3c4);
    fillPoly(sky, regularPolygon(8, 42, width * 0.75, height * 0.4, Math.PI / 8));
  } else if (theme === 'graveyard') {
    sky.fillStyle(0xfff8e1);
    fillPoly(sky, regularPolygon(8, 34, width * 0.2, 80, Math.PI / 8));
  } else if (theme === 'sunset') {
    sky.fillStyle(0xff7043);
    fillPoly(sky, regularPolygon(8, 110, width * 0.5, height * 0.78, Math.PI / 8));
    sky.fillStyle(0xffca28);
    fillPoly(sky, regularPolygon(8, 80, width * 0.5, height * 0.78, Math.PI / 8));
  } else {
    // Stars are small diamonds; Daltorko's circular meteor glows in the dark sky.
    sky.fillStyle(0xffffff, 0.5);
    for (let i = 0; i < 40; i++) fillPoly(sky, regularPolygon(4, 1 + (i % 3), (i * 211) % width, (i * 97) % (height * 0.6)));
    sky.fillStyle(0x9c27b0, 0.6);
    sky.fillCircle(width * 0.8, 70, 26);
    sky.lineStyle(3, 0xd04bff, 0.8);
    sky.strokeCircle(width * 0.8, 70, 26);
  }

  const farColor = { sunrise: 0x9a8fc9, graveyard: 0x8a9aa8, sunset: 0x6e3358, dark: 0x1f1838, village: 0x8fb0d9 }[theme];
  const midColor = { sunrise: 0x6fbf73, graveyard: 0x6f8466, sunset: 0xb5653c, dark: 0x2a2148, village: 0x6fbf73 }[theme];
  const far = scene.add.graphics().setScrollFactor(0.2).setDepth(-20);
  far.fillStyle(farColor);
  for (let x = -100; x < worldWidth * 0.2 + width; x += 220) {
    if (theme === 'dark') {
      // Thin black spires.
      fillPoly(far, [{ x, y: worldHeight - 100 }, { x: x + 40, y: 120 + ((x * 7) % 120) }, { x: x + 80, y: worldHeight - 100 }]);
    } else {
      const peak = theme === 'sunset' ? 120 + ((x * 7) % 70) : 170 + ((x * 7) % 90);
      far.fillTriangle(x, worldHeight - 120, x + 160, peak, x + 320, worldHeight - 120);
    }
  }
  if (theme === 'dark') {
    // Daltorko's floating castle: towers made of rectangles and triangle roofs on a floating rock.
    const cx = width * 0.6;
    far.fillStyle(0x2d2250);
    fillPoly(far, [{ x: cx - 120, y: 230 }, { x: cx + 120, y: 230 }, { x: cx + 60, y: 290 }, { x: cx, y: 320 }, { x: cx - 60, y: 290 }]);
    for (const [dx, h] of [[-90, 70], [-40, 110], [10, 140], [60, 90]]) {
      far.fillRect(cx + dx, 230 - h, 34, h);
      fillPoly(far, [{ x: cx + dx - 6, y: 230 - h }, { x: cx + dx + 17, y: 230 - h - 34 }, { x: cx + dx + 40, y: 230 - h }]);
    }
    far.fillStyle(0xd04bff, 0.7);
    for (const [dx, h] of [[-40, 90], [10, 110]]) far.fillRect(cx + dx + 12, 230 - h, 10, 14);
  }
  if (theme === 'sunset') {
    // Pentragon's silhouette crosses the sky: a chain of pentagons.
    const dragon = scene.add.graphics().setScrollFactor(0.1).setDepth(-26);
    dragon.fillStyle(0x3b1f3f);
    for (let i = 0; i < 9; i++) {
      const x = 200 + i * 22;
      const y = 110 + Math.sin(i / 1.4) * 18;
      fillPoly(dragon, regularPolygon(5, 16 - i, x, y, Math.PI / 2));
    }
    fillPoly(dragon, [{ x: 160, y: 100 }, { x: 190, y: 96 }, { x: 196, y: 116 }, { x: 156, y: 116 }]);
  }

  const mid = scene.add.graphics().setScrollFactor(0.5).setDepth(-15);
  mid.fillStyle(midColor);
  for (let x = -80; x < worldWidth * 0.5 + width; x += 150) {
    mid.fillTriangle(x, worldHeight - 60, x + 110, 290 + ((x * 13) % 60), x + 220, worldHeight - 60);
  }
  if (theme === 'village') {
    // Village houses: walls with pentagon roofs and lit windows.
    const houses = scene.add.graphics().setScrollFactor(0.7).setDepth(-12);
    for (let x = 20; x < worldWidth * 0.7 + width; x += 170) {
      const base = worldHeight - 90;
      houses.fillStyle(0xc98b4f).fillRect(x, base - 60, 80, 60);
      houses.fillStyle(0xb23a3a);
      fillPoly(houses, [{ x: x - 10, y: base - 60 }, { x: x + 40, y: base - 104 }, { x: x + 90, y: base - 60 }]);
      houses.fillStyle(0xffd54f).fillRect(x + 12, base - 44, 18, 16);
      houses.fillStyle(0x6d4c41).fillRect(x + 48, base - 36, 20, 36);
    }
  }
  if (theme === 'graveyard') {
    // Tombstones (pentagons with a flat base) and bare trees made of triangles.
    const stones = scene.add.graphics().setScrollFactor(0.7).setDepth(-12);
    for (let x = 0; x < worldWidth * 0.7 + width; x += 90) {
      const base = worldHeight - 80 - ((x * 11) % 30);
      stones.fillStyle(0x9e9e9e);
      fillPoly(stones, [{ x, y: base }, { x, y: base - 36 }, { x: x + 14, y: base - 48 }, { x: x + 28, y: base - 36 }, { x: x + 28, y: base }]);
      stones.fillStyle(0x757575);
      stones.fillRect(x + 12, base - 38, 4, 18);
      stones.fillRect(x + 7, base - 32, 14, 4);
      if ((x / 90) % 4 === 1) {
        stones.fillStyle(0x4e3b31);
        fillPoly(stones, [{ x: x + 50, y: base }, { x: x + 56, y: base - 110 }, { x: x + 62, y: base }]);
        fillPoly(stones, [{ x: x + 56, y: base - 70 }, { x: x + 86, y: base - 100 }, { x: x + 58, y: base - 60 }]);
        fillPoly(stones, [{ x: x + 56, y: base - 50 }, { x: x + 28, y: base - 84 }, { x: x + 55, y: base - 42 }]);
      }
    }
  }
  if (theme !== 'dark') {
    const clouds = scene.add.graphics().setScrollFactor(0.3).setDepth(-25);
    const cloudColor = { sunrise: 0xffe9d6, graveyard: 0xf5f5f5, sunset: 0xffb38a, dark: 0, village: 0xffffff }[theme];
    clouds.fillStyle(cloudColor, 0.9);
    for (let x = 60; x < worldWidth * 0.3 + width; x += 340) {
      const y = 60 + ((x * 17) % 90);
      fillPoly(clouds, [{ x, y: y + 24 }, { x: x + 20, y }, { x: x + 90, y }, { x: x + 110, y: y + 24 }]);
    }
  }
}

/** Bing (Maxime): a bomb body with a shield and a sword. Corrupted, the octagon body turns round. */
function drawBing(ctx: Ctx, corrupted: boolean): void {
  if (corrupted) corruptedBody(ctx, 22, 21, 13, '#757575');
  else poly(ctx, regularPolygon(8, 13, 22, 21, Math.PI / 8), '#757575');
  ctx.strokeStyle = '#ffd740';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 21); ctx.lineTo(22, 30);
  ctx.moveTo(22, 21); ctx.lineTo(14, 16);
  ctx.moveTo(22, 21); ctx.lineTo(30, 16);
  ctx.stroke();
  rect(ctx, 20, 4, 4, 5, '#c62828');
  poly(ctx, [{ x: 1, y: 12 }, { x: 11, y: 12 }, { x: 11, y: 24 }, { x: 6, y: 32 }, { x: 1, y: 24 }], '#c62828');
  poly(ctx, [{ x: 3, y: 14 }, { x: 9, y: 14 }, { x: 9, y: 23 }, { x: 6, y: 28 }, { x: 3, y: 23 }], '#1e88e5', null);
  poly(ctx, [{ x: 38, y: 2 }, { x: 41, y: 2 }, { x: 41, y: 24 }, { x: 38, y: 24 }], '#cfd8dc');
  rect(ctx, 35, 24, 9, 3, '#5d4037');
  rect(ctx, 38, 27, 3, 6, '#5d4037');
  eyes(ctx, 22, 19, 4, 3, 5);
}

/** Roc (Maxime): a small grey rock. Corrupted, it becomes a round boulder. */
function drawRoc(ctx: Ctx, corrupted: boolean): void {
  if (corrupted) {
    corruptedBody(ctx, 20, 16, 13, '#8d8d8d');
  } else {
    poly(ctx, [{ x: 2, y: 28 }, { x: 4, y: 14 }, { x: 14, y: 3 }, { x: 28, y: 4 }, { x: 37, y: 15 }, { x: 38, y: 28 }], '#8d8d8d');
    poly(ctx, [{ x: 14, y: 3 }, { x: 28, y: 4 }, { x: 25, y: 10 }, { x: 16, y: 10 }], '#b0b0b0', null);
  }
  rect(ctx, 14, 17, 4, 3, OUTLINE);
  rect(ctx, 23, 17, 4, 3, OUTLINE);
}
