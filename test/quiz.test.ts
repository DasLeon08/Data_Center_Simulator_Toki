// The quiz evening: a bank without mistakes in its form, rounds that always end, jokers that keep their promise, and
// words that the pixel font can write.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { FINDS } from '@dcs/shared';
import { ALL, EXPERT, FUSES, JOKERS, PICTURES, Quiz, STARS, UNITS, kindOf, type Answer } from '../client/src/quiz';
import { BANK, type Two } from '../client/src/quizbank';

const both = (x: Two): [string, string] => (typeof x === 'string' ? [x, x] : x);
const right = (z: Quiz): Answer => (z.q.e ? z.q.e.n : z.q.k === 'o' ? z.q.right : z.q.right[0]);
const wrong = (z: Quiz): Answer => (z.q.e ? (z.q.e.n - z.q.e.tol - z.q.e.step >= z.q.e.lo ? z.q.e.lo : z.q.e.hi) : z.q.k === 'o' ? [...z.q.right].reverse() : (z.q.right[0] + 1) % (z.q.k === 'f' ? 2 : 4));

describe('the questions', () => {
  it('there are enough of every level, each only once, all in both languages', () => {
    expect(new Set(ALL).size).toBe(ALL.length); expect(ALL.length).toBeGreaterThanOrEqual(100);
    for (const l of [1, 2, 3]) expect(BANK.filter((b) => b.l === l).length + PICTURES.filter((p) => p[1] === l).length, 'level ' + l).toBeGreaterThanOrEqual(24);
    for (const b of BANK) {
      const [q, k] = both(b.q), [x, y] = both(b.x); expect(q.length, b.id).toBeLessThan(125); expect(k.length, b.id).toBeLessThan(125); expect(x.length, b.id).toBeLessThan(170); expect(y.length, b.id).toBeLessThan(170); expect(q === k, b.id).toBe(false); expect(x === y, b.id).toBe(false); expect(q + x, b.id).not.toMatch(/ß|"|\u201e/); expect(b.id in EXPERT).toBe(false);
      if (b.k === 'c' || b.k === 'o') { expect(b.a, b.id).toHaveLength(4); for (const i of [0, 1]) { const l = b.a.map((a) => both(a)[i]); expect(new Set(l).size, b.id).toBe(4); for (const a of l) expect(a.length, a).toBeLessThan(66); } }
      if (b.k === 'e') { expect(b.lo, b.id).toBeLessThan(b.n - b.tol); expect(b.hi, b.id).toBeGreaterThan(b.n + b.tol); expect((2 * b.tol) / (b.hi - b.lo), b.id).toBeLessThan(0.3); }
    }
    for (const [id] of PICTURES) expect(FINDS.some((f) => f.id === id), id).toBe(true);
    // The right answer does not give itself away by being the longest every time.
    const c = BANK.filter((b) => b.k === 'c'), long = c.filter((b) => b.k === 'c' && b.a.slice(1).every((a) => both(a)[0].length < both(b.a[0])[0].length)).length; expect(long / c.length).toBeLessThan(0.55);
    const f = BANK.filter((b) => b.k === 'f'); expect(f.filter((b) => b.a === true).length).toBeGreaterThanOrEqual(3); expect(f.filter((b) => b.a === false).length).toBeGreaterThanOrEqual(3);
  });
  it('the font can write all of it', () => {
    const d = readFileSync(new URL('../client/src/pix/pixel.ttf', import.meta.url)), tables = d.readUInt16BE(4), known = new Set<number>(); let c = 0;
    for (let i = 0; i < tables; i++) if (d.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') c = d.readUInt32BE(20 + i * 16);
    for (let i = 0; i < d.readUInt16BE(c + 2); i++) { const o = c + d.readUInt32BE(c + 8 + i * 8); if (d.readUInt16BE(o) !== 4) continue; const n = d.readUInt16BE(o + 6) / 2; for (let k = 0; k < n; k++) for (let x = d.readUInt16BE(o + 16 + 2 * n + 2 * k); x <= d.readUInt16BE(o + 14 + 2 * k) && x < 0xffff; x++) known.add(x); }
    expect(known.size).toBeGreaterThan(100); for (const ch of BANK.flatMap((b) => [b.q, b.x, ...(b.k === 'c' || b.k === 'o' ? b.a : b.k === 'e' ? [b.u] : [])].flatMap(both)).join('')) expect(known.has(ch.codePointAt(0)!), ch).toBe(true);
  });
});
describe('a round', () => {
  it('always right fills the rack with twelve questions that get harder', () => {
    for (let s = 1; s < 40; s++) { const z = new Quiz(1, s), l: number[] = []; while (!z.done) { l.push(z.q.l); expect(z.answer(right(z)), z.q.id).toBe(true); z.next(); } expect(l).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]); expect(z.p.units).toBe(UNITS); expect(z.stars()).toBe(3); expect(new Set(z.asked).size).toBe(12); }
  });
  it('three wrong answers end it, and it can be answered only once', () => { const z = new Quiz(1, 5); expect(z.answer(wrong(z))).toBe(false); expect(z.answer(right(z))).toBe(false); expect(z.p.fuses).toBe(FUSES - 1); z.next(); z.answer(wrong(z)); z.next(); z.answer(wrong(z)); expect(z.done).toBe(true); expect(z.p.wrong).toHaveLength(3); const q = z.q.id; z.next(); expect(z.q.id).toBe(q); expect(z.stars()).toBe(0); expect(STARS.at(-1)).toBe(UNITS); });
  it('two take turns until both are done, and the fuller rack wins', () => {
    const z = new Quiz(2, 9), turns: number[] = []; while (!z.done) { turns.push(z.turn); z.answer(z.turn ? wrong(z) : right(z)); z.next(); } expect(turns.slice(0, 7)).toEqual([0, 1, 0, 1, 0, 1, 0]); expect(turns).toHaveLength(15); expect(z.winner()).toBe(0); expect(z.players.map((p) => p.units)).toEqual([12, 0]);
    const y = new Quiz(2, 4); while (!y.done) { y.answer(wrong(y)); y.next(); } expect(y.winner()).toBe(-1);
  });
  it('what was asked last time stays away while there is something else', () => { const seen = ALL.slice(0, 40); for (let s = 1; s < 20; s++) { const z = new Quiz(1, s, seen); while (!z.done) { z.answer(right(z)); z.next(); } expect(z.asked.filter((x) => seen.includes(x)).length).toBe(0); } });
  it('jokers: two wrong ones go, whoever is sure is right, another question comes, and each only once', () => {
    let sure = 0, unsure = 0, hit = 0; const kinds = new Set<string>();
    for (let s = 1; s < 900; s++) {
      const z = new Quiz(1, s * 7); for (let i = 0; i < s % 11; i++) { z.answer(right(z)); z.next(); } const q = z.q, id = q.id; kinds.add(q.k);
      if (z.can('half')) { const e0 = q.e; expect(z.joker('half')).toBe(true); expect(z.can('half')).toBe(false); if (q.k === 'c' || q.k === 'p') { expect(q.out).toHaveLength(2); expect(q.out).not.toContain(q.right[0]); } if (q.e) { expect(q.e.lo, id).toBeLessThanOrEqual(q.e.n - q.e.step * 0); expect(q.e.hi, id).toBeGreaterThanOrEqual(q.e.n); expect(q.e.hi - q.e.lo).toBeLessThan((e0!.hi - e0!.lo) * 0.4); } } else expect(q.k).toBe('f');
      expect(z.joker('ask')).toBe(true); const y = z.q.says!; expect(y.who).toBe(EXPERT[q.t]); if (q.k !== 'o') { if (y.sure) { sure++; expect(z.check(y.v), id).toBe(true); } else { unsure++; if (z.check(y.v)) hit++; } if (q.k === 'c' || q.k === 'p') expect(q.out).not.toContain(y.v); }
      expect(z.joker('swap')).toBe(true); expect(z.q.id).not.toBe(id); expect(z.joker('swap')).toBe(false); expect(z.p.jokers).toEqual(kindOf(id) === 'f' ? ['half'] : []);
    }
    expect([...kinds].sort()).toEqual(['c', 'e', 'f', 'o', 'p']); expect(sure).toBeGreaterThan(unsure); expect(hit / unsure).toBeGreaterThan(0.45); expect(hit / unsure).toBeLessThan(0.8); expect(JOKERS).toHaveLength(3);
  });
});
