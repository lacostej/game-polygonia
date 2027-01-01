/** Draws a level's map on a plain canvas, with the game's own pictures. */
import { SKIES, THEMES } from '../art';
import type { Drawing } from '../logic/customLevel';
import { ABILITIES } from '../logic/abilities';
import { BUBBLES, SPAWN_CHARS, TILE } from '../logic/level';
import { textureFor } from './palette';

export type ImageSource = (key: string) => HTMLCanvasElement;

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

export interface Viewport {
  width: number;
  height: number;
  /** Size of one map cell on screen. */
  cell: number;
  scrollX: number;
  scrollY: number;
}

export function drawMap(ctx: CanvasRenderingContext2D, image: ImageSource, { map, theme, boss }: Drawing, v: Viewport): void {
  const cols = map[0].length;
  const { cell } = v;
  const scale = cell / TILE;
  ctx.fillStyle = '#1d1b33';
  ctx.fillRect(0, 0, v.width, v.height);
  ctx.save();
  ctx.translate(-v.scrollX, -v.scrollY);
  const bands = SKIES[theme];
  const mapH = map.length * cell;
  bands.forEach((c, i) => {
    ctx.fillStyle = css(c);
    ctx.fillRect(0, (i * mapH) / bands.length, cols * cell, mapH / bands.length + 1);
  });

  // Big pictures (bosses, the door) reach outside their cell, so look a little further than the edges.
  const first = Math.max(0, Math.floor(v.scrollX / cell) - 3);
  const last = Math.min(cols - 1, Math.ceil((v.scrollX + v.width) / cell) + 3);
  const visible = (each: (ch: string, col: number, row: number) => void) =>
    map.forEach((line, row) => {
      for (let col = first; col <= last; col++) if (line[col] !== '.') each(line[col], col, row);
    });

  visible((ch, col, row) => {
    const x = col * cell;
    const y = row * cell;
    const tile = (key: string, h = cell) => ctx.drawImage(image(key), x, y, cell + 0.5, h);
    if (ch === '#') tile(map[row - 1]?.[col] === '#' ? `tile-dirt-${theme}` : `tile-grass-${theme}`);
    else if (ch === '=') tile(`tile-platform-${theme}`, image(`tile-platform-${theme}`).height * scale);
    else if (ch === 'W') tile('tile-wood');
    else if (ch === 'C') tile('tile-cracked');
    else if (ch === '~') tile('tile-water');
  });

  ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(29,27,51,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = first; c <= last + 1; c++) {
    ctx.moveTo(Math.round(c * cell) + 0.5, 0);
    ctx.lineTo(Math.round(c * cell) + 0.5, mapH);
  }
  for (let r = 0; r <= map.length; r++) {
    ctx.moveTo(first * cell, Math.round(r * cell) + 0.5);
    ctx.lineTo((last + 1) * cell, Math.round(r * cell) + 0.5);
  }
  ctx.stroke();

  visible((ch, col, row) => {
    if ('#=WC~'.includes(ch)) return;
    const key = textureFor(ch, boss);
    if (!key) return;
    // Everything stands on the bottom of its cell, like in the game.
    const stand = (k: string) => {
      const img = image(k);
      ctx.drawImage(img, (col + 0.5) * cell - (img.width * scale) / 2, (row + 1) * cell - img.height * scale, img.width * scale, img.height * scale);
    };
    stand(key);
    if (ch === 'h') stand('cage');
  });
  ctx.restore();
}

/** The whole level in small, one block of colour per cell. */
export function drawOverview(canvas: HTMLCanvasElement, { map, theme }: Drawing): void {
  const size = 3;
  canvas.width = map[0].length * size;
  canvas.height = map.length * size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = css(SKIES[theme][1]);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const colors: Record<string, string> = {
    '#': THEMES[theme].dirt, '=': THEMES[theme].platform, W: '#8d5a2b', C: '#9e9e9e', '~': '#4fc3f7',
    P: '#ffd740', D: '#ffca28', h: '#9c6b43', F: '#e53935', S: '#7cb342',
  };
  for (const [ch, kind] of Object.entries(SPAWN_CHARS)) {
    const ability = BUBBLES[kind];
    if (ability) colors[ch] = css(ABILITIES[ability].color);
  }
  map.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (ch === '.') return;
      ctx.fillStyle = ch === '#' && map[r - 1]?.[c] !== '#' ? THEMES[theme].grass : (colors[ch] ?? '#d81b60');
      const grow = '#=WC~'.includes(ch) ? 0 : 1;
      ctx.fillRect(c * size - grow, r * size - grow, size + 2 * grow, size + 2 * grow);
    }),
  );
}
