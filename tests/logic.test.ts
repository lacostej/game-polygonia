import { describe, expect, it } from 'vitest';
import { regularPolygon, starPolygon } from '../src/logic/polygon';
import { ABILITIES, AbilityState } from '../src/logic/abilities';
import { BUBBLES, joinSegments, LevelError, parseLevel } from '../src/logic/level';
import { CheatCode, KonamiCode } from '../src/logic/cheat';
import { joystickKeys } from '../src/logic/joystick';
import { BOSS_ORDER, BOSS_TUNING, pick } from '../src/logic/bosses';
import { challengeTier, FIRST_LEVEL_SEGMENTS, interleave, MAX_TIER } from '../src/logic/difficulty';
import { CHALLENGES, TUNNELS } from '../src/levels/challenges';
import { parseLevel as parseMap } from '../src/logic/level';
import { SAFE_START_COLS } from '../src/logic/difficulty';
import { VILLAGE } from '../src/levels/village';
import { HEDGEHOGS_IN_GAME, hedgehogsInWorld, ORIGINAL_WORLDS as WORLDS } from '../src/levels/index';
import { levelUnlocked, loadBeaten, recordBeaten, saveBeaten, worldFreed } from '../src/logic/progress';
import { finalBoss, type Freed, levelKey, loadFreed, recordFreed, saveFreed, totalFreed } from '../src/logic/progress';
import { reachableFrom } from '../src/logic/reach';
import { eighths, SONGS } from '../src/audio/songs';

describe('regularPolygon', () => {
  it('returns one point per side, all at the given radius', () => {
    const pts = regularPolygon(6, 10, 5, 5);
    expect(pts).toHaveLength(6);
    for (const p of pts) expect(Math.hypot(p.x - 5, p.y - 5)).toBeCloseTo(10);
  });

  it('puts the first corner straight up', () => {
    const [first] = regularPolygon(3, 10);
    expect(first.x).toBeCloseTo(0);
    expect(first.y).toBeCloseTo(-10);
  });

  it('rejects fewer than 3 sides', () => {
    expect(() => regularPolygon(2, 10)).toThrow(RangeError);
  });
});

describe('starPolygon', () => {
  it('alternates outer and inner radius', () => {
    const pts = starPolygon(5, 10, 4);
    expect(pts).toHaveLength(10);
    expect(Math.hypot(pts[0].x, pts[0].y)).toBeCloseTo(10);
    expect(Math.hypot(pts[1].x, pts[1].y)).toBeCloseTo(4);
  });
});

describe('AbilityState', () => {
  it('starts with no ability', () => {
    const s = new AbilityState();
    expect(s.current).toBe('none');
    expect(s.hasAbility).toBe(false);
  });

  it('absorbs an ability only when empty', () => {
    const s = new AbilityState();
    expect(s.absorb('warrior')).toBe(true);
    expect(s.absorb('fire')).toBe(false);
    expect(s.current).toBe('warrior');
  });

  it('loses the ability on a hit and returns it', () => {
    const s = new AbilityState();
    s.absorb('stone');
    expect(s.loseOnHit()).toBe('stone');
    expect(s.current).toBe('none');
    expect(s.loseOnHit()).toBeNull();
  });

  it('drops the ability on request', () => {
    const s = new AbilityState();
    s.absorb('fire');
    expect(s.drop()).toBe('fire');
    expect(s.drop()).toBeNull();
  });

  it('ignores absorbing "none"', () => {
    expect(new AbilityState().absorb('none')).toBe(false);
  });
});

describe('parseLevel', () => {
  it('finds tiles, spawns, start and goal', () => {
    const lvl = parseLevel(['P.w.D', '##=WC']);
    expect(lvl.start).toEqual({ col: 0, row: 0 });
    expect(lvl.goal).toEqual({ col: 4, row: 0 });
    expect(lvl.spawns).toEqual([{ col: 2, row: 0, kind: 'wobbit' }]);
    expect(lvl.tiles.map((t) => t.kind)).toEqual(['ground', 'ground', 'platform', 'wood', 'cracked']);
  });

  it('rejects ragged rows', () => {
    expect(() => parseLevel(['P.D', '##'])).toThrow(LevelError);
  });

  it('rejects unknown characters', () => {
    expect(() => parseLevel(['P?D'])).toThrow(/Unknown map character "\?"/);
  });

  it('requires exactly one start and one goal', () => {
    expect(() => parseLevel(['..D'])).toThrow(/no start/);
    expect(() => parseLevel(['P..'])).toThrow(/no goal/);
    expect(() => parseLevel(['PPD'])).toThrow(/more than one start/);
  });
});

describe('joinSegments', () => {
  it('joins segments row by row', () => {
    expect(joinSegments([['ab', 'cd'], ['ef', 'gh']])).toEqual(['abef', 'cdgh']);
  });

  it('rejects segments of different heights', () => {
    expect(() => joinSegments([['a'], ['b', 'c']])).toThrow(LevelError);
  });
});

describe.each(WORLDS.map((w, i) => [i + 1, w] as const))('World %i', (_n, world) => {
  const levels = world.levels.map((l) => ({ def: l, lvl: parseLevel(l.map) }));
  const count = (lvl: ReturnType<typeof parseLevel>, kind: string) => lvl.spawns.filter((s) => s.kind === kind).length;

  it('has three levels, then one boss level', () => {
    expect(levels).toHaveLength(4);
    levels.slice(0, 3).forEach(({ def, lvl }) => {
      expect(count(lvl, 'boss')).toBe(0);
      expect(def.boss).toBeUndefined();
    });
    expect(count(levels[3].lvl, 'boss')).toBe(1);
    expect(levels[3].def.boss).toBeDefined();
  });

  it.each(world.levels.map((l) => l.name))('%s is 17 rows tall with the right number of hedgehogs', (name) => {
    const { def, lvl } = levels.find((l) => l.def.name === name)!;
    expect(lvl.rows).toBe(17);
    const hogs = count(lvl, 'hedgehog');
    if (def.boss === 'final') {
      expect(hogs).toBe(0);
    } else {
      expect(hogs).toBeGreaterThanOrEqual(2);
      expect(hogs).toBeLessThanOrEqual(3);
    }
  });

  it.each(world.levels.map((l) => l.name))('%s offers Fire before wood and Stone before cracked floors', (name) => {
    const { lvl } = levels.find((l) => l.def.name === name)!;
    const firstCol = (pred: (c: number) => boolean) => {
      for (let c = 0; c < lvl.cols; c++) if (pred(c)) return c;
      return Infinity;
    };
    const tileCol = (kind: string) => firstCol((c) => lvl.tiles.some((t) => t.col === c && t.kind === kind));
    const spawnCol = (kind: string) => firstCol((c) => lvl.spawns.some((s) => s.col === c && s.kind === kind));
    if (tileCol('wood') < Infinity) expect(spawnCol('braise')).toBeLessThan(tileCol('wood'));
    if (tileCol('cracked') < Infinity) expect(Math.min(spawnCol('roc'), spawnCol('corruptRoc'))).toBeLessThan(tileCol('cracked'));
  });

  it.each(world.levels.map((l) => l.name))('%s has a power bubble, with Fire before wood and Stone before cracked floors', (name) => {
    const { lvl } = levels.find((l) => l.def.name === name)!;
    expect(lvl.spawns.some((s) => BUBBLES[s.kind])).toBe(true);
    for (const [tile, bubble] of [['wood', 'bubbleFire'], ['cracked', 'bubbleStone']]) {
      const walls = lvl.tiles.filter((t) => t.kind === tile).map((t) => t.col);
      const bubbles = lvl.spawns.filter((s) => s.kind === bubble).map((s) => s.col);
      if (walls.length) expect(Math.min(...bubbles)).toBeLessThan(Math.min(...walls));
    }
  });

  it('offers each ability enemy somewhere in the world', () => {
    const kinds = new Set(levels.flatMap(({ lvl }) => lvl.spawns.map((s) => s.kind)));
    for (const k of ['bing', 'roc', 'braise', 'yata', 'foudre', 'aero', 'feuillou'] as const) expect(kinds.has(k)).toBe(true);
  });
});

describe('worlds', () => {
  it('has four worlds with their themes, the last boss being the final battle', () => {
    expect(WORLDS.map((w) => w.theme)).toEqual(['sunrise', 'graveyard', 'sunset', 'dark']);
    expect(WORLDS.map((w) => w.levels[3].boss)).toEqual(['triangulo', 'skelocto', 'pentragon', 'final']);
  });

  it('counts every hedgehog before the final battle', () => {
    expect(HEDGEHOGS_IN_GAME).toBeGreaterThanOrEqual(15 * 2);
  });
});

describe('hedgehog progress', () => {
  it('keeps the best count per level', () => {
    let f: Freed = {};
    f = recordFreed(f, levelKey(0, 0), 2);
    f = recordFreed(f, levelKey(0, 0), 1);
    f = recordFreed(f, levelKey(1, 2), 3);
    expect(f).toEqual({ '1-1': 2, '2-3': 3 });
    expect(totalFreed(f)).toBe(5);
  });

  it('picks Tokiro only when every hedgehog is freed', () => {
    expect(finalBoss({ '1-1': 2 }, 3)).toBe('daltorko');
    expect(finalBoss({ '1-1': 2, '1-2': 1 }, 3)).toBe('tokiro');
  });

  it('saves and loads, ignoring bad data', () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    saveFreed(store, { '1-1': 2 });
    expect(loadFreed(store)).toEqual({ '1-1': 2 });
    data.set('polygonia-hedgehogs', '{"1-1": "x", "1-2": 3}');
    expect(loadFreed(store)).toEqual({ '1-2': 3 });
    data.set('polygonia-hedgehogs', 'not json');
    expect(loadFreed(store)).toEqual({});
    expect(loadFreed(undefined)).toEqual({});
  });
});

describe('songs', () => {
  const NOTE = /^[A-G]#?[0-8]$/;
  it.each(Object.entries(SONGS))('%s has well-formed bars', (_id, song) => {
    const bars = song.chords.length;
    expect(song.bass).toHaveLength(bars);
    expect(song.lead).toHaveLength(bars);
    for (const bar of [...song.bass, ...song.lead]) {
      const notes = eighths(bar);
      expect(notes).toHaveLength(8);
      for (const n of notes) if (n) expect(n).toMatch(NOTE);
    }
    for (const chord of song.chords) for (const n of chord) expect(n).toMatch(NOTE);
    for (const pattern of Object.values(song.drums)) expect(pattern).toMatch(/^[x.]{16}$/);
  });

  it('plays the boss songs faster than every level song', () => {
    for (const id of ['meadows', 'graveyard', 'dusk', 'shadow'] as const) {
      expect(SONGS.boss.bpm).toBeGreaterThan(SONGS[id].bpm);
      expect(SONGS.final.bpm).toBeGreaterThan(SONGS[id].bpm);
    }
  });
});

describe('CheatCode', () => {
  const typeWord = (c: CheatCode, w: string) => [...w].map((k) => c.feed(k));

  it('fires on the last letter of the word, in any case', () => {
    const c = new CheatCode('polygonia');
    const results = typeWord(c, 'xxPolyGonia');
    expect(results.at(-1)).toBe(true);
    expect(results.slice(0, -1).every((r) => !r)).toBe(true);
  });

  it('ignores keys like Shift and does not fire on a near miss', () => {
    const c = new CheatCode('polygonia');
    expect(c.feed('Shift')).toBe(false);
    expect(typeWord(c, 'polygonio').some(Boolean)).toBe(false);
  });
});

describe('training village', () => {
  const lvl = parseLevel(VILLAGE.map);

  it('is a valid 17-row map with a lake, villagers and every ability creature', () => {
    expect(lvl.rows).toBe(17);
    expect(VILLAGE.training).toBe(true);
    expect(lvl.tiles.filter((t) => t.kind === 'water').length).toBeGreaterThan(5);
    const kinds = new Set(lvl.spawns.map((s) => s.kind));
    expect(kinds.has('sanoit')).toBe(true);
    for (const k of ['bing', 'roc', 'braise', 'yata', 'foudre', 'aero', 'feuillou'] as const) expect(kinds.has(k)).toBe(true);
    expect(kinds.has('hedgehog')).toBe(false);
  });

  it('has solid ground under the lake', () => {
    for (const w of lvl.tiles.filter((t) => t.kind === 'water')) {
      expect(lvl.tiles.some((t) => t.col === w.col && t.row === w.row + 1 && t.kind === 'ground')).toBe(true);
    }
  });
});

describe('boss difficulty', () => {
  it('rises from Triangulo to the final fight', () => {
    const hp = BOSS_ORDER.map((b) => BOSS_TUNING[b].hp);
    for (let i = 1; i < hp.length; i++) expect(hp[i]).toBeGreaterThanOrEqual(hp[i - 1]);
    expect(BOSS_TUNING.triangulo.hp).toBeLessThan(BOSS_TUNING.daltorko.hp);
  });

  it('attacks faster only when angry', () => {
    for (const b of BOSS_ORDER) {
      const [calm, angry] = BOSS_TUNING[b].attackEveryMs;
      expect(angry).toBeLessThan(calm);
      expect(pick([calm, angry], false)).toBe(calm);
    }
  });
});

describe('joystick', () => {
  it('presses nothing near the centre', () => {
    expect(joystickKeys(5, 5, 50)).toEqual({ left: false, right: false, up: false, down: false });
  });
  it('walks sideways without jumping or crouching on a slight tilt', () => {
    expect(joystickKeys(40, -20, 50)).toEqual({ left: false, right: true, up: false, down: false });
    expect(joystickKeys(-40, 20, 50)).toEqual({ left: true, right: false, up: false, down: false });
  });
  it('presses up or down on a clear push', () => {
    expect(joystickKeys(0, -45, 50).up).toBe(true);
    expect(joystickKeys(0, 40, 50).down).toBe(true);
  });
});

describe('KonamiCode', () => {
  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];

  it('fires on up up down down left right left right B A, with letters or the phone buttons', () => {
    for (const [b, a] of [['b', 'a'], ['j', ' '], ['B', 'A']]) {
      const k = new KonamiCode();
      expect([...seq, b].map((key) => k.feed(key)).some(Boolean)).toBe(false);
      expect(k.waitingForLast).toBe(true);
      expect(k.feed(a)).toBe(true);
    }
  });

  it('ignores other keys and needs the right order', () => {
    const k = new KonamiCode();
    expect(k.feed('Shift')).toBe(false);
    expect(['ArrowUp', 'ArrowDown', ...seq.slice(2), 'b', 'a'].some((key) => k.feed(key))).toBe(false);
    expect(new KonamiCode().waitingForLast).toBe(false);
  });

  it('forgives a wobbly thumb: diagonals and repeated directions are skipped', () => {
    const k = new KonamiCode();
    const wobbly = ['ArrowUp', 'ArrowRight', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'j'];
    expect(wobbly.some((key, i) => k.feed(key, i * 300))).toBe(false);
    expect(k.waitingForLast).toBe(true);
    expect(k.feed(' ', 5000)).toBe(true);
  });

  it('starts over after a long pause', () => {
    const k = new KonamiCode();
    seq.forEach((key, i) => k.feed(key, i * 200));
    expect(k.feed('b', 20000)).toBe(false);
    expect(k.waitingForLast).toBe(false);
  });
});

describe('Levels get gradually longer and harder', () => {
  const cols = (map: string[]) => map[0].length;
  const plain = WORLDS.flatMap((w) => w.levels.filter((l) => !l.boss));

  it('keeps level 1-1 as it was, then each level is longer than the one before', () => {
    expect(cols(plain[0].map)).toBe(FIRST_LEVEL_SEGMENTS * 30);
    plain.slice(1).forEach((l, i) => expect(cols(l.map)).toBeGreaterThan(cols(plain[i].map)));
  });

  it('makes boss approaches longer world by world', () => {
    const bosses = WORLDS.map((w) => cols(w.levels[3].map));
    bosses.slice(1).forEach((c, i) => expect(c).toBeGreaterThan(bosses[i]));
  });

  it('uses harder challenges as the game goes on', () => {
    const tiers = WORLDS.flatMap((_w, wi) => [0, 1, 2].map((li) => challengeTier(wi, li, 0)));
    tiers.slice(1).forEach((t, i) => expect(t).toBeGreaterThanOrEqual(tiers[i]));
    expect(challengeTier(3, 2, 1)).toBe(MAX_TIER);
  });

  it('spreads extra segments between the start and the end', () => {
    expect(interleave<string | number>(['S', 'a', 'E'], [1, 2, 3])).toEqual(['S', 1, 2, 'a', 3, 'E']);
    expect(interleave<string | number>(['S', 'E'], [1, 2])).toEqual(['S', 1, 2, 'E']);
  });

  it.each([...Object.entries(CHALLENGES), ...Object.entries(TUNNELS).map(([t, s]) => [`${t} tunnel`, s] as const)].flatMap(([tier, segs]) => segs.map((s, i) => [`tier ${tier} #${i}`, s] as const)))(
    'challenge %s is 30 x 17, has no hedgehog, wood or cracked floor, and walkers stand on solid ground',
    (_name, s) => {
      expect(s).toHaveLength(17);
      s.forEach((row) => expect(row).toHaveLength(30));
      expect(s.join('')).not.toMatch(/[hWCPDM]/);
      s.forEach((row, r) =>
        [...row].forEach((ch, c) => {
          if ('wgreGRyl^'.includes(ch)) expect('#=').toContain(s[r + 1][c]);
        }),
      );
    },
  );
});

describe('Safe starts', () => {
  const monsters = new Set(['wobbit', 'flapgon', 'bing', 'roc', 'braise', 'spikey', 'corruptBing', 'corruptRoc', 'yata', 'foudre', 'aero', 'feuillou', 'boss']);
  it.each(WORLDS.flatMap((w) => w.levels.map((l) => [l.name, l.map] as const)))('%s has no monster near the start', (_n, map) => {
    const lvl = parseMap(map);
    const near = lvl.spawns.filter((s) => monsters.has(s.kind) && Math.abs(s.col - lvl.start.col) <= SAFE_START_COLS);
    expect(near).toEqual([]);
  });
});

describe('Power bubbles', () => {
  it('exist for every ability, and the village has one of each', () => {
    const all = Object.keys(ABILITIES).filter((id) => id !== 'none').sort();
    expect(Object.values(BUBBLES).sort()).toEqual(all);
    expect(parseMap(VILLAGE.map).spawns.flatMap((s) => BUBBLES[s.kind] ?? []).sort()).toEqual(all);
  });

  it.each(WORLDS.flatMap((w) => w.levels.map((l) => [l.name, l.map] as const)))('can all be reached in %s', (_n, m) => {
    const lvl = parseMap(m);
    const reached = reachableFrom(m, lvl.start)!;
    expect(lvl.spawns.filter((s) => BUBBLES[s.kind] && !reached(s))).toEqual([]);
  });
});

describe('Every hedgehog and door can be reached with a jump and 2 air jumps', () => {
  it.each(WORLDS.flatMap((w) => w.levels.map((l) => [l.name, l.map] as const)))('%s', (_n, m) => {
    const lvl = parseMap(m);
    const reached = reachableFrom(m, lvl.start)!;
    const missing = lvl.spawns.filter((s) => s.kind === 'hedgehog' && !reached(s));
    expect(missing).toEqual([]);
    expect(reached(lvl.goal)).toBe(true);
  });
});

describe('Beaten levels and unlocking', () => {
  const store = (data: Record<string, string> = {}) => ({
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
  });

  it('opens 1-1 first, then each level after the one before, and a world after its boss', () => {
    expect(levelUnlocked(0, 0, [], 4)).toBe(true);
    expect(levelUnlocked(0, 1, [], 4)).toBe(false);
    expect(levelUnlocked(0, 1, ['1-1'], 4)).toBe(true);
    expect(levelUnlocked(1, 0, ['1-1', '1-2', '1-3'], 4)).toBe(false);
    expect(levelUnlocked(1, 0, ['1-4'], 4)).toBe(true);
  });

  it('saves beaten levels, and counts old saves with hedgehog counts as beaten', () => {
    const s = store({ 'polygonia-beaten': '["1-1"]' });
    expect(loadBeaten(s, { '1-2': 2 })).toEqual(['1-1', '1-2']);
    saveBeaten(s, recordBeaten(['1-1'], '1-3'));
    expect(loadBeaten(s)).toEqual(['1-1', '1-3']);
    expect(loadBeaten(store({ 'polygonia-beaten': 'oops' }))).toEqual([]);
    expect(recordBeaten(['1-1'], '1-1')).toEqual(['1-1']);
  });

  it('sums hedgehogs per world', () => {
    expect(worldFreed({ '1-1': 2, '1-3': 1, '2-1': 3 }, 0, 4)).toBe(3);
    expect(WORLDS.reduce((s, _w, i) => s + hedgehogsInWorld(i), 0)).toBe(HEDGEHOGS_IN_GAME);
  });
});
