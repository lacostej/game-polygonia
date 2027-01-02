import { describe, expect, it } from 'vitest';
import { countedFreed, hedgehogsIn, ORIGINAL_WORLDS as WORLDS } from '../src/levels/index';
import { applyPublished, publishAddress, PUBLISHED_FILES, readPublished, slotProblem } from '../src/levels/published';
import {
  blankLevel, type CustomLevel, deleteLevel, fillBox, findProblems, fromShareCode, History, LEVEL_ROWS, loadLevels, MAX_COLS,
  packMap, paintLine, place, readLevel, resize, saveLevel, startNear, toShareCode, unpackMap,
} from '../src/logic/customLevel';
import { PALETTE } from '../src/editor/palette';
import { COPYABLE, copyGameLevel, customWorld } from '../src/levels/custom';
import { parseLevel, SPAWN_CHARS, TILE_CHARS } from '../src/logic/level';

const count = (map: string[], ch: string) => map.join('').split(ch).length - 1;
const memoryStore = () => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('drawing a custom level', () => {
  const { map } = blankLevel('Test');

  it('starts as a level that can be played as it is', () => {
    expect(findProblems(map)).toEqual([]);
    expect(parseLevel(map).rows).toBe(LEVEL_ROWS);
  });

  it('moves the start, the door and the boss instead of adding a second one', () => {
    for (const ch of ['P', 'D', 'M']) {
      const moved = place(place(map, 20, 10, ch), 25, 9, ch);
      expect(count(moved, ch)).toBe(1);
      expect(moved[9][25]).toBe(ch);
    }
  });

  it('ignores cells outside the map', () => {
    expect(place(map, -1, 3, 'w')).toBe(map);
    expect(place(map, 60, 3, 'w')).toBe(map);
    expect(place(map, 3, 17, 'P')).toBe(map);
  });

  it('paints lines without gaps, and boxes from any corner', () => {
    expect(paintLine(map, { col: 5, row: 5 }, { col: 15, row: 5 }, '#')[5].slice(4, 17)).toBe('.###########.');
    const box = fillBox(map, { col: 12, row: 6 }, { col: 10, row: 4 }, '#');
    expect(count(box, '#') - count(map, '#')).toBe(9);
    expect(fillBox(map, { col: -5, row: 0 }, { col: 2, row: 0 }, '#')[0].length).toBe(60);
    expect(fillBox(map, { col: -5, row: 0 }, { col: -2, row: 0 }, '#')).toBe(map);
  });

  it('carries the ground on when made longer, within limits', () => {
    const longer = resize(map, 70);
    expect(longer.map((l) => l.length)).toEqual(Array(17).fill(70));
    expect(longer[14].endsWith('##########')).toBe(true);
    expect(longer[13].endsWith('..........')).toBe(true);
    expect(resize(map, 5)[0].length).toBe(30);
    expect(resize(map, 9999)[0].length).toBe(MAX_COLS);
  });

  it('can start near a column, on the ground', () => {
    const near = startNear(map, 30);
    expect(near[13][30]).toBe('P');
    expect(count(near, 'P')).toBe(1);
    const empty = map.map((l) => l.replaceAll('#', '.'));
    expect(startNear(empty, 30)).toBe(empty);
  });

  it('undoes and redoes', () => {
    const h = new History(1);
    h.push(2);
    h.push(3);
    h.undo();
    h.undo();
    h.undo();
    expect([h.current, h.canUndo, h.canRedo]).toEqual([1, false, true]);
    h.redo();
    h.push(9);
    expect([h.current, h.canRedo]).toEqual([9, false]);
  });
});

describe('checking a custom level', () => {
  const { map } = blankLevel('Test');
  const texts = (m: string[]) => findProblems(m).map((p) => p.text).join(' ');

  it('blocks a level without a start or a door', () => {
    const none = map.map((l) => l.replace(/[PD]/g, '.'));
    expect(findProblems(none).map((p) => p.blocking)).toEqual([true, true]);
  });

  it('warns about things that spoil a level, without blocking it', () => {
    expect(texts(place(map, 6, 13, 'w'))).toContain('close to the start');
    expect(texts(place(map, 30, 13, 'W'))).toContain('Braise');
    expect(texts(place(map, 30, 13, 'C'))).toContain('Roc');
    expect(texts(place(place(map, 30, 13, 'W'), 6, 11, 'E'))).toBe('');
    expect(texts(place(place(map, 30, 13, 'C'), 6, 11, 'K'))).toBe('');
    expect(texts(fillBox(map, { col: 20, row: 14 }, { col: 40, row: 16 }, '.'))).toContain('door looks too far');
    expect(texts(place(map, 30, 1, 'h'))).toContain('hedgehog looks too far');
    expect(texts(fillBox(map, { col: 0, row: 14 }, { col: 5, row: 16 }, '.'))).toContain('above a hole');
    expect(findProblems(place(map, 6, 13, 'w')).some((p) => p.blocking)).toBe(false);
  });

  it.each(WORLDS.flatMap((w) => w.levels.map((l) => [l.name, l.map] as const)))('finds nothing wrong with %s', (_n, m) => {
    // The final castle and bosses may have several of a kind, never a blocking problem.
    expect(findProblems(m).filter((p) => p.blocking || p.text.includes('far') || p.text.includes('close'))).toEqual([]);
  });
});

describe('saving and sharing custom levels', () => {
  it('saves, replaces and deletes by id', () => {
    const store = memoryStore();
    const a = { ...blankLevel('A'), id: 'a' };
    const b = { ...blankLevel('B'), id: 'b' };
    expect(saveLevel(store, a) && saveLevel(store, b)).toBe(true);
    saveLevel(store, { ...a, name: 'A2' });
    expect(loadLevels(store).map((l) => l.name)).toEqual(['A2', 'B']);
    deleteLevel(store, 'a');
    expect(loadLevels(store).map((l) => l.id)).toEqual(['b']);
  });

  it('says so when it cannot save', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(saveLevel(full, blankLevel('A'))).toBe(false);
    expect(saveLevel(undefined, blankLevel('A'))).toBe(false);
  });

  it('keeps unreadable data aside instead of losing it', () => {
    const store = memoryStore();
    for (const raw of ['{oops', JSON.stringify([{ id: 'x' }])]) {
      store.setItem('polygonia-my-levels', raw);
      expect(loadLevels(store)).toEqual([]);
      expect(store.getItem('polygonia-my-levels-unreadable')).toBe(raw);
    }
  });

  it('rejects levels the game could not run', () => {
    const good = blankLevel('A');
    expect(readLevel(good)).toEqual(good);
    const bad: Partial<Record<keyof CustomLevel, unknown>>[] = [
      { theme: 'space' }, { boss: 'x' }, { map: [] }, { map: good.map.map((l) => l.replace('.', '?')) },
      { map: good.map.map((l, i) => (i ? l : l.slice(1))) }, { map: good.map.map((l) => l.replace('.', 'P')) }, { name: 3 },
    ];
    for (const change of bad) expect(readLevel({ ...good, ...change })).toBeNull();
  });

  it('packs every game level and gets the same map back', () => {
    for (const l of WORLDS.flatMap((w) => w.levels)) expect(unpackMap(packMap(l.map))).toEqual(l.map);
    expect(unpackMap('99999999.')).toBeNull();
    expect(unpackMap(Array(17).fill('99999999.').join('/'))).toBeNull();
  });

  it('shares a level as a link, accents included, under a new id', () => {
    const level = { ...blankLevel('Forêt de Maxime ⬟'), theme: 'dark' as const, boss: 'tokiro' as const, basedOn: '1-2' };
    const code = toShareCode(level);
    expect(code).toMatch(/^[\w-]+$/);
    const back = fromShareCode(`https://example.org/game/?x=1#level=${code}`)!;
    expect(back.id).not.toBe(level.id);
    expect({ ...back, id: level.id }).toEqual(level);
    for (const junk of ['', 'hello', 'https://example.org/', code.slice(5)]) expect(fromShareCode(junk)).toBeNull();
  });
});

describe('the editor and the game', () => {
  it('offers everything that a map can hold', () => {
    const offered = new Set(PALETTE.flatMap((g) => g.items).map((i) => i.ch));
    for (const ch of ['P', 'D', ...Object.keys(TILE_CHARS), ...Object.keys(SPAWN_CHARS)]) expect(offered).toContain(ch);
  });

  it.each(COPYABLE.map((c) => c.key))('copies game level %s into a level that can be saved and played', (key) => {
    const copy = copyGameLevel(key)!;
    expect(readLevel(copy)).toEqual(copy);
    const original = COPYABLE.find((c) => c.key === key)!;
    const world = customWorld(copy);
    expect(world.theme).toBe(original.theme);
    expect(world.levels[0].map).toEqual(original.level.map);
    if (original.level.boss) expect(world.levels[0].boss).toBe(original.level.boss);
  });
});

describe('levels published from the editor', () => {
  const at = (key: string, level: CustomLevel | 'original', iso: string): Record<string, unknown> => {
    const query = new URL(publishAddress(key, level, new Date(iso))!).searchParams;
    return { [`./published/${query.get('filename')}`]: JSON.parse(query.get('value')!) };
  };
  const mine = { ...blankLevel('Maxime & co #1'), theme: 'dark' as const };
  const withBoss = (boss: CustomLevel['boss']) => ({ ...mine, boss, map: place(mine.map, 40, 13, 'M') });

  it('replaces the chosen level only, with its own look and song', () => {
    const { worlds, replaced } = applyPublished(WORLDS, at('1-2', mine, '2027-01-01T10:00:00Z'));
    expect(replaced).toEqual(['1-2']);
    expect(worlds[0].levels[1]).toEqual({ name: mine.name, map: mine.map, theme: 'dark', song: 'shadow' });
    expect(worlds[0].levels[0]).toBe(WORLDS[0].levels[0]);
    expect(worlds.slice(1).map((w) => w.levels)).toEqual(WORLDS.slice(1).map((w) => w.levels));
  });

  it('uses the newest file, and can bring the original back', () => {
    const first = at('1-2', mine, '2027-01-01T10:00:00Z');
    const second = at('1-2', { ...mine, name: 'Second' }, '2027-01-02T09:00:00Z');
    const back = at('1-2', 'original', '2027-01-03T09:00:00Z');
    expect(applyPublished(WORLDS, { ...second, ...first }).worlds[0].levels[1].name).toBe('Second');
    expect(applyPublished(WORLDS, { ...back, ...first, ...second })).toEqual({ worlds: WORLDS, replaced: [] });
  });

  it('keeps a boss in boss levels, and lets the story choose the final one', () => {
    expect(slotProblem(mine, WORLDS[0].levels[3])).toContain('boss');
    expect(applyPublished(WORLDS, at('1-4', mine, '2027-01-01T10:00:00Z')).replaced).toEqual([]);
    const level = (key: string, boss: CustomLevel['boss']) => {
      const [w, l] = key.split('-').map(Number);
      return applyPublished(WORLDS, at(key, withBoss(boss), '2027-01-01T10:00:00Z')).worlds[w - 1].levels[l - 1];
    };
    expect(level('1-4', 'skelocto').boss).toBe('skelocto');
    expect(level('2-4', 'tokiro')).toMatchObject({ boss: 'final', finalBoss: 'tokiro' });
    expect(level('4-4', 'triangulo').boss).toBe('final');
    expect(level('4-4', 'tokiro').finalBoss).toBeUndefined();
  });

  it('ignores files that are not levels', () => {
    const files = { './published/1-1_20270101-100000.json': { map: 'x' }, './published/notes.json': {}, './published/9-9_20270101-100000.json': { original: true } };
    expect(applyPublished(WORLDS, files)).toEqual({ worlds: WORLDS, replaced: [] });
  });

  it('fits every game level in a GitHub address', () => {
    for (const { key } of COPYABLE) expect(publishAddress(key, copyGameLevel(key)!)).not.toBeNull();
  });

  it.each(Object.entries(PUBLISHED_FILES))('can read %s', (path, data) => {
    const [, w, l] = /(\d)-(\d)_\d{8}-\d{6}\.json$/.exec(path)!;
    const level = readPublished(data);
    expect(level).not.toBeNull();
    if (level !== 'original') expect(slotProblem(level!, WORLDS[Number(w) - 1].levels[Number(l) - 1])).toBeNull();
  });

  it('never counts more hedgehogs than a level holds', () => {
    expect(countedFreed({ '1-1': 99, '9-9': 4 })).toEqual({ '1-1': hedgehogsIn(0, 0) });
  });
});
