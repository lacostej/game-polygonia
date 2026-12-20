/**
 * Builds every texture at start-up from flat polygons, so the game has no image files.
 * Art rule: healthy things use 3 to 8 sided shapes only. Circles mean Daltorko's corruption.
 */
import Phaser from 'phaser';
import { ABILITIES, type AbilityId } from './logic/abilities';
import { type Point, regularPolygon, starPolygon } from './logic/polygon';

type Ctx = CanvasRenderingContext2D;

const OUTLINE = '#1d1b33';

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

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

/** The corruption mark: a circle, the only round thing allowed. */
function corruptionCircle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#2a0f3d';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#d04bff';
  ctx.stroke();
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
  // Kenshya: a hexagon body, one texture per ability colour.
  for (const id of Object.keys(ABILITIES) as AbilityId[]) {
    const a = ABILITIES[id];
    make(scene, `kenshya-${id}`, 44, 44, (ctx) => {
      poly(ctx, regularPolygon(6, 20, 22, 22, Math.PI / 6), hex(a.color));
      // A small crest shows the copied shape.
      if (id !== 'none') poly(ctx, regularPolygon(a.sides, 7, 22, 6), '#ffffff');
      eyes(ctx, 26, 21, 5);
    });
  }
  make(scene, 'kenshya-stoneform', 48, 48, (ctx) => {
    poly(ctx, [{ x: 4, y: 8 }, { x: 44, y: 8 }, { x: 46, y: 46 }, { x: 2, y: 46 }], '#8d8d8d');
    poly(ctx, [{ x: 12, y: 2 }, { x: 36, y: 2 }, { x: 44, y: 8 }, { x: 4, y: 8 }], '#b5b5b5');
    eyes(ctx, 24, 26, 7, 5, 4);
  });
  make(scene, 'hand', 14, 14, (ctx) => poly(ctx, regularPolygon(4, 6, 7, 7), '#ffffff'));
  make(scene, 'foot', 18, 12, (ctx) =>
    poly(ctx, [{ x: 2, y: 10 }, { x: 4, y: 2 }, { x: 14, y: 2 }, { x: 16, y: 10 }], '#ff5c8a'),
  );

  // Tiles.
  make(scene, 'tile-grass', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#a0673a');
    rect(ctx, 0, 0, 32, 10, '#5fbf4a');
    for (let x = 0; x < 32; x += 8) poly(ctx, [{ x, y: 10 }, { x: x + 8, y: 10 }, { x: x + 4, y: 16 }], '#5fbf4a', null);
    poly(ctx, [{ x: 6, y: 22 }, { x: 12, y: 28 }, { x: 2, y: 28 }], '#8a5530', null);
  });
  make(scene, 'tile-dirt', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#a0673a');
    poly(ctx, [{ x: 20, y: 6 }, { x: 28, y: 14 }, { x: 16, y: 14 }], '#8a5530', null);
    poly(ctx, [{ x: 6, y: 20 }, { x: 12, y: 28 }, { x: 2, y: 28 }], '#8a5530', null);
  });
  make(scene, 'tile-platform', 32, 14, (ctx) => {
    poly(ctx, [{ x: 0, y: 0 }, { x: 32, y: 0 }, { x: 28, y: 13 }, { x: 4, y: 13 }], '#f4c542');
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

  // Enemies. Each draws its healthy form, then a corrupted form with a circle.
  const enemyArt: Record<string, { w: number; h: number; draw: (ctx: Ctx) => void }> = {
    wobbit: {
      w: 32, h: 32, draw: (ctx) => {
        poly(ctx, regularPolygon(4, 20, 16, 18, Math.PI / 4), '#9575cd');
        eyes(ctx, 16, 16, 5);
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
    shardling: {
      w: 36, h: 34, draw: (ctx) => {
        poly(ctx, regularPolygon(3, 20, 18, 22), hex(ABILITIES.blade.color));
        eyes(ctx, 18, 22, 4, 3, 7);
      },
    },
    blokk: {
      w: 40, h: 40, draw: (ctx) => {
        poly(ctx, [{ x: 2, y: 4 }, { x: 38, y: 4 }, { x: 38, y: 38 }, { x: 2, y: 38 }], hex(ABILITIES.stone.color));
        rect(ctx, 6, 14, 28, 3, OUTLINE);
        eyes(ctx, 20, 24, 7, 5, 6);
      },
    },
    flarepent: {
      w: 36, h: 36, draw: (ctx) => {
        poly(ctx, regularPolygon(5, 16, 18, 20), hex(ABILITIES.fire.color));
        poly(ctx, regularPolygon(3, 7, 18, 6), '#ffd54f');
        eyes(ctx, 18, 20, 4);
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
      art.draw(ctx);
      corruptionCircle(ctx, art.w / 2, art.h * 0.62, Math.min(art.w, art.h) * 0.22);
    });
  }

  // Mini-boss: a giant Blokk whose head has turned into a circle.
  make(scene, 'boss', 100, 104, (ctx) => {
    poly(ctx, [{ x: 4, y: 44 }, { x: 96, y: 44 }, { x: 96, y: 102 }, { x: 4, y: 102 }], '#7d7d7d', OUTLINE, 3);
    rect(ctx, 14, 60, 72, 5, OUTLINE);
    ctx.beginPath();
    ctx.arc(50, 30, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#2a0f3d';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d04bff';
    ctx.stroke();
    rect(ctx, 36, 22, 8, 12, '#d04bff');
    rect(ctx, 56, 22, 8, 12, '#d04bff');
  });

  // Ability shards dropped by defeated enemies.
  for (const id of Object.keys(ABILITIES) as AbilityId[]) {
    if (id === 'none') continue;
    const a = ABILITIES[id];
    make(scene, `shard-${id}`, 30, 30, (ctx) => {
      poly(ctx, regularPolygon(8, 14, 15, 15), 'rgba(255,255,255,0.35)', '#ffffff');
      poly(ctx, regularPolygon(a.sides, 9, 15, 15), hex(a.color), '#ffffff');
    });
  }

  // Projectiles and effects.
  make(scene, 'flame', 20, 16, (ctx) => {
    poly(ctx, [{ x: 0, y: 2 }, { x: 20, y: 8 }, { x: 0, y: 14 }], '#ff8a3d', '#ffd54f');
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
  make(scene, 'hedgehog', 34, 30, (ctx) => {
    poly(ctx, starPolygon(9, 15, 9, 17, 16), '#8d6e63');
    poly(ctx, regularPolygon(5, 7, 24, 19), '#d7ccc8');
    rect(ctx, 24, 16, 3, 5, OUTLINE);
  });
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

/** Draws the parallax background: sky, far triangle mountains and polygon clouds. */
export function drawBackground(scene: Phaser.Scene, worldWidth: number, worldHeight: number): void {
  const { width, height } = scene.scale;
  scene.add.rectangle(0, 0, width, height, 0x8fd3ff).setOrigin(0).setScrollFactor(0).setDepth(-30);
  scene.add.rectangle(0, height * 0.55, width, height * 0.45, 0xbfe6ff).setOrigin(0).setScrollFactor(0).setDepth(-29);

  const far = scene.add.graphics().setScrollFactor(0.2).setDepth(-20);
  far.fillStyle(0x7e9cc9);
  for (let x = -100; x < worldWidth * 0.2 + width; x += 220) {
    far.fillTriangle(x, worldHeight - 120, x + 160, 170 + ((x * 7) % 90), x + 320, worldHeight - 120);
  }
  const mid = scene.add.graphics().setScrollFactor(0.5).setDepth(-15);
  mid.fillStyle(0x6fbf73);
  for (let x = -80; x < worldWidth * 0.5 + width; x += 150) {
    mid.fillTriangle(x, worldHeight - 60, x + 110, 290 + ((x * 13) % 60), x + 220, worldHeight - 60);
  }
  const clouds = scene.add.graphics().setScrollFactor(0.3).setDepth(-25);
  clouds.fillStyle(0xffffff, 0.9);
  for (let x = 60; x < worldWidth * 0.3 + width; x += 340) {
    const y = 60 + ((x * 17) % 90);
    clouds.fillPoints(
      [
        { x, y: y + 24 }, { x: x + 20, y }, { x: x + 90, y }, { x: x + 110, y: y + 24 },
      ] as unknown as Phaser.Math.Vector2[],
      true,
    );
  }
}
