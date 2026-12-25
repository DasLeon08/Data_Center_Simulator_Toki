// The house museum: what one has gathered can be shown, the order matters, people come and write into the book, and it stays small.
import { describe, expect, it } from 'vitest';
import { C, FINDS, FIND_YEAR, MUSEUM_BOOK, MUSEUM_ENTRY, MUSEUM_FEE, MUSEUM_SLOTS, SAVE_VERSION, exhibits, migrate, museumAuto, museumGuests, museumReady, museumScore, themeOf, yearOf, type SimState } from '../src/index';
import { setup } from './helpers';

const f = (...l: string[]) => l.map((x) => (x === '-' ? null : x.includes(':') ? x : 'f:' + x)), pad = (l: (string | null)[]) => [...l, ...Array(MUSEUM_SLOTS - l.length).fill(null)];
const start = (n = 12) => { const t = setup({ diff: 0 }), s = t.s; s.finds.got = FINDS.slice(0, n).map((x) => x.id); s.cups = ['cuphot', 'cupknot']; s.stats.built = 3; s.nextInc = s.nextDecision = s.paper.next = s.auction.next = s.finds.next = 1e12; return t; };
describe('the house museum', () => {
  it('shows what one really has, and opens once there is enough', () => {
    const t = setup({ diff: 0 }); expect(exhibits(t.s)).toEqual([]); expect(museumReady(t.s)).toBe(false); expect(t.cmd({ c: 'museum', a: 'open' })).toBe(false); const u = start(), m = u.s.money; expect(exhibits(u.s)).toEqual(expect.arrayContaining(['f:abacus', 'c:cuphot', 'b:first'])); expect(exhibits(u.s)).toHaveLength(15);
    u.s.rooms.mond.owned = true; u.s.space.out.mars = 2; u.s.taster = { next: 1e12, ask: null, cur: null, l: [{ seed: 9, day: 1, mark: 2, n: 4, fun: 0 }, { seed: 9, day: 7, mark: 1, n: 1, fun: 0 }] }; expect(exhibits(u.s)).toEqual(expect.arrayContaining(['r:mond', 'r:mars', 'd:9'])); expect(new Set(exhibits(u.s)).size).toBe(exhibits(u.s).length); expect(u.cmd({ c: 'museum', a: 'open' })).toBe(true); expect(u.s.money).toBe(m - MUSEUM_FEE); expect(u.cmd({ c: 'museum', a: 'open' })).toBe(false);
  });
  it('places, swaps and clears; nothing one does not have, nothing twice', () => {
    const t = start(), set = (i: number, id: string | null) => t.cmd({ c: 'museum', a: 'set', i, id }); expect(set(0, 'f:abacus')).toBe(false); t.cmd({ c: 'museum', a: 'open' }); const s = () => t.s.museum!.slots; expect(set(0, 'f:abacus')).toBe(true); expect(set(3, 'f:tube')).toBe(true); expect(set(3, 'f:abacus')).toBe(true); expect(s()[3]).toBe('f:abacus'); expect(s()[0]).toBe('f:tube'); expect(set(3, null)).toBe(true); expect(set(3, null)).toBe(false); expect(set(1, 'f:joystick')).toBe(false); expect(set(10, 'f:chip')).toBe(false); expect(set(-1, 'f:chip')).toBe(false); expect(set(1.5, 'f:chip')).toBe(false); expect(s().filter(Boolean)).toEqual(['f:tube']);
  });
  it('counts groups, rows, lines through time, kinds and showpieces', () => {
    const P = (l: (string | null)[]) => museumScore(pad(l)); expect(P([]).pts).toBe(0); expect(P(f('abacus')).pts).toBe(6); const g = P(f('chip', 'tube', 'abacus')); expect(g).toMatchObject({ pts: 18 + 18, groups: [{ from: 0, to: 2, theme: 'calc', row: false }], lines: [] }); const l = P(f('abacus', 'typekey', 'tube', 'coax')); expect(l.lines).toEqual([{ from: 0, to: 3 }]); expect(l.groups).toEqual([]); expect(l.pts).toBe(24 + 16 + 12);
    const row = P(f('abacus', 'sliderule', 'tube', 'transistor', 'chip', 'calculator')); expect(row.groups[0].row).toBe(true); expect(row.pts).toBe(36 + 48 + 24); expect(P(f('abacus', '-', 'sliderule', 'tube')).groups).toEqual([]); expect(P(f('chip', 'morse', 'typekey', 'floppy8', 'b:first')).spots).toEqual([4]); expect(P(f('chip', 'morse', 'typekey', 'floppy8', 'tube')).spots).toEqual([]);
  });
  it('Luca does it tidily, but one can do much better oneself', () => {
    const t = start(24); t.cmd({ c: 'museum', a: 'open' }); expect(t.cmd({ c: 'museum', a: 'auto' })).toBe(true); const r = museumScore(t.s.museum!.slots); expect(r.n).toBe(MUSEUM_SLOTS); expect(r.stars).toBeGreaterThanOrEqual(3); expect(r.stars).toBeLessThan(5); expect(museumScore(f('morse', 'typekey', 'trackball', 'woodmouse', 'b:first', 'c:cuphot', 'tube', 'corememory', 'cassette', 'floppy3') as string[]).stars).toBe(5);
    const few = start(4); few.s.cups = []; few.cmd({ c: 'museum', a: 'open' }); museumAuto(few.s); expect(museumScore(few.s.museum!.slots).stars).toBeLessThanOrEqual(3);
  });
  it('people come every day, a few hundred francs at most, and write into the book', () => {
    const t = start(24); t.cmd({ c: 'museum', a: 'open' }); expect(museumGuests(t.s)).toBe(0); t.cmd({ c: 'museum', a: 'auto' }); const n = museumGuests(t.s); expect(n).toBeGreaterThan(20); const inc = t.s.stats.earned; for (let d = 0; d < 20; d++) t.run(C.DAY, 5); const m = t.s.museum!; expect(m.book).toHaveLength(MUSEUM_BOOK); expect(m.guests).toBeGreaterThan(19 * 20); expect(m.last * MUSEUM_ENTRY).toBeLessThan(700); expect(t.s.stats.earned).toBe(inc); expect(m.book.some((x) => x.x)).toBe(true); expect(m.book.every((x) => !x.x || m.slots.includes(x.x))).toBe(true);
  });
  it('knows a year for every find, and a kind for everything', () => { for (const x of FINDS) { expect(FIND_YEAR[x.id], x.id).toBeTruthy(); expect(themeOf('f:' + x.id)).toBe(x.set); } expect(yearOf('c:cuphot')).toBeNull(); expect(['c:x', 'd:1', 'r:mars', 'b:first'].map(themeOf)).toEqual(['game', 'art', 'space', 'firm']); });
  it('lies in the save, and nonsense is thrown away', () => {
    const t = start(); t.cmd({ c: 'museum', a: 'open' }); t.cmd({ c: 'museum', a: 'auto' }); t.run(C.DAY + 5, 1); const save = (g: (s: SimState) => void = () => {}) => { const c = JSON.parse(JSON.stringify(t.s)); g(c); return migrate({ v: SAVE_VERSION, meta: {}, state: c } as never).state; }; expect(save().museum).toEqual(t.s.museum); for (const g of [(s: SimState) => { s.museum!.slots = []; }, (s: SimState) => { s.museum!.slots[0] = 'f:nope'; }, (s: SimState) => { s.museum!.slots[0] = s.museum!.slots[1]; }, (s: SimState) => { s.museum!.book = 'x' as never; }]) expect(save(g).museum).toBeUndefined();
  });
});
