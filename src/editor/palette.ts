import type { CustomBoss } from '../logic/customLevel';

/** One thing that can be put on the map. `texture` is its picture; {theme} stands for the level's look. */
export interface PaletteItem {
  ch: string;
  label: string;
  texture: string;
  /** Only for bosses, which all use M on the map. */
  boss?: CustomBoss;
}

export const ERASER: PaletteItem = { ch: '.', label: 'Erase', texture: '' };

export const PALETTE: { title: string; items: PaletteItem[] }[] = [
  {
    title: 'Ground',
    items: [
      { ch: '#', label: 'Ground', texture: 'tile-grass-{theme}' },
      { ch: '=', label: 'Platform', texture: 'tile-platform-{theme}' },
      { ch: 'W', label: 'Wood', texture: 'tile-wood' },
      { ch: 'C', label: 'Cracked', texture: 'tile-cracked' },
      { ch: '~', label: 'Water', texture: 'tile-water' },
    ],
  },
  {
    title: 'Things',
    items: [
      { ch: 'P', label: 'Start', texture: 'kenshya-none' },
      { ch: 'D', label: 'Door', texture: 'door-open' },
      { ch: 'h', label: 'Hedgehog', texture: 'hedgehog' },
      { ch: 'F', label: 'Food', texture: 'food' },
      { ch: 'S', label: 'Sanoit', texture: 'sanoit' },
    ],
  },
  {
    title: 'Power bubbles',
    items: [
      { ch: 'B', label: 'Warrior', texture: 'bubble-warrior' },
      { ch: 'K', label: 'Stone', texture: 'bubble-stone' },
      { ch: 'E', label: 'Fire', texture: 'bubble-fire' },
      { ch: 'Y', label: 'Ice', texture: 'bubble-ice' },
      { ch: 'Z', label: 'Spark', texture: 'bubble-spark' },
      { ch: 'A', label: 'Tornado', texture: 'bubble-tornado' },
      { ch: 'L', label: 'Leaf', texture: 'bubble-leaf' },
    ],
  },
  {
    title: 'Creatures',
    items: [
      { ch: 'w', label: 'Trisso', texture: 'enemy-wobbit' },
      { ch: 'f', label: 'Flapgon', texture: 'enemy-flapgon' },
      { ch: '^', label: 'Spikey', texture: 'enemy-spikey' },
      { ch: 'g', label: 'Bing', texture: 'enemy-bing' },
      { ch: 'r', label: 'Roc', texture: 'enemy-roc' },
      { ch: 'e', label: 'Braise', texture: 'enemy-braise' },
      { ch: 'y', label: 'Yata', texture: 'enemy-yata' },
      { ch: 'z', label: 'Foudre', texture: 'enemy-foudre' },
      { ch: 'a', label: 'Aero', texture: 'enemy-aero' },
      { ch: 'l', label: 'Feuillou', texture: 'enemy-feuillou' },
      { ch: 'G', label: 'Evil Bing', texture: 'enemy-bing-corrupt' },
      { ch: 'R', label: 'Evil Roc', texture: 'enemy-roc-corrupt' },
    ],
  },
  {
    title: 'Boss (one per level)',
    items: [
      { ch: 'M', label: 'Triangulo', texture: 'triangulo', boss: 'triangulo' },
      { ch: 'M', label: 'Skelocto', texture: 'skelocto', boss: 'skelocto' },
      { ch: 'M', label: 'Pentragon', texture: 'pentragon-head', boss: 'pentragon' },
      { ch: 'M', label: 'Daltorko', texture: 'daltorko', boss: 'daltorko' },
      { ch: 'M', label: 'Tokiro', texture: 'tokiro-armadillo', boss: 'tokiro' },
    ],
  },
];

/** The picture for a character on the map (terrain is drawn separately). */
export function textureFor(ch: string, boss: CustomBoss): string | null {
  const item = PALETTE.flatMap((g) => g.items).find((i) => i.ch === ch && (!i.boss || i.boss === boss));
  return item?.texture ?? null;
}
