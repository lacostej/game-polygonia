import { describe, expect, it } from 'vitest';
import { regularPolygon, starPolygon } from '../src/logic/polygon';
import { AbilityState } from '../src/logic/abilities';
import { joinSegments, LevelError, parseLevel } from '../src/logic/level';
import { TRIGON_MEADOWS } from '../src/levels/trigonMeadows';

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
    expect(s.absorb('blade')).toBe(true);
    expect(s.absorb('fire')).toBe(false);
    expect(s.current).toBe('blade');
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
    const lvl = parseLevel(['P.w.G', '##=WC']);
    expect(lvl.start).toEqual({ col: 0, row: 0 });
    expect(lvl.goal).toEqual({ col: 4, row: 0 });
    expect(lvl.spawns).toEqual([{ col: 2, row: 0, kind: 'wobbit' }]);
    expect(lvl.tiles.map((t) => t.kind)).toEqual(['ground', 'ground', 'platform', 'wood', 'cracked']);
  });

  it('rejects ragged rows', () => {
    expect(() => parseLevel(['P.G', '##'])).toThrow(LevelError);
  });

  it('rejects unknown characters', () => {
    expect(() => parseLevel(['P?G'])).toThrow(/Unknown map character "\?"/);
  });

  it('requires exactly one start and one goal', () => {
    expect(() => parseLevel(['..G'])).toThrow(/no start/);
    expect(() => parseLevel(['P..'])).toThrow(/no goal/);
    expect(() => parseLevel(['PPG'])).toThrow(/more than one start/);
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

describe('Trigon Meadows map', () => {
  const lvl = parseLevel(TRIGON_MEADOWS);

  it('is 17 rows tall and 210 columns wide', () => {
    expect(lvl.rows).toBe(17);
    expect(lvl.cols).toBe(210);
  });

  it('has one mini-boss and two hedgehogs', () => {
    expect(lvl.spawns.filter((s) => s.kind === 'boss')).toHaveLength(1);
    expect(lvl.spawns.filter((s) => s.kind === 'hedgehog')).toHaveLength(2);
  });

  it('has each ability enemy at least once', () => {
    const kinds = new Set(lvl.spawns.map((s) => s.kind));
    for (const k of ['shardling', 'blokk', 'flarepent'] as const) expect(kinds.has(k)).toBe(true);
  });
});
