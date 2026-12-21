import { describe, expect, it } from 'vitest';
import { regularPolygon, starPolygon } from '../src/logic/polygon';
import { AbilityState } from '../src/logic/abilities';
import { joinSegments, LevelError, parseLevel } from '../src/logic/level';
import { WORLD_1 } from '../src/levels/world1';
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

describe('World 1 levels', () => {
  const levels = WORLD_1.map((l) => ({ name: l.name, lvl: parseLevel(l.map) }));
  const count = (lvl: ReturnType<typeof parseLevel>, kind: string) => lvl.spawns.filter((s) => s.kind === kind).length;

  it('has three levels before the boss level', () => {
    expect(levels).toHaveLength(4);
    levels.slice(0, 3).forEach(({ lvl }) => expect(count(lvl, 'boss')).toBe(0));
    expect(count(levels[3].lvl, 'boss')).toBe(1);
  });

  it.each(WORLD_1.map((l) => l.name))('%s is 17 rows tall and has 2 or 3 hedgehogs', (name) => {
    const { lvl } = levels.find((l) => l.name === name)!;
    expect(lvl.rows).toBe(17);
    expect(count(lvl, 'hedgehog')).toBeGreaterThanOrEqual(2);
    expect(count(lvl, 'hedgehog')).toBeLessThanOrEqual(3);
  });

  it('offers each ability enemy somewhere in the world', () => {
    const kinds = new Set(levels.flatMap(({ lvl }) => lvl.spawns.map((s) => s.kind)));
    for (const k of ['bing', 'roc', 'braise', 'yata', 'foudre', 'aero', 'feuillou'] as const) expect(kinds.has(k)).toBe(true);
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

  it('plays the boss song faster than the level song', () => {
    expect(SONGS.boss.bpm).toBeGreaterThan(SONGS.stage.bpm);
  });
});
