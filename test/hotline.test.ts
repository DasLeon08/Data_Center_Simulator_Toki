// The hotline: every complaint can be told apart by asking, nothing is asked twice, patience runs out, and the words are
// there in both languages and can be written by the pixel font.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { COMPLAINTS, FIRST, LAST } from '../client/src/hotbank';
import { ALL_CASES, CALLS_A_SHIFT, HOT_STARS, Hotline, PATIENCE, WRONG, caseId } from '../client/src/hotline';
import type { Two } from '../client/src/quizbank';
const both = (x: Two): [string, string] => (typeof x === 'string' ? [x, x] : x);
const right = (z: Hotline) => z.call.what.causes.indexOf(z.call.cause);
describe('the cases', () => {
  it('six complaints with four causes each, and the answers really differ', () => {
    expect(new Set(ALL_CASES).size).toBe(24);
    for (const c of COMPLAINTS) for (const i of [0, 1]) {
      expect(new Set(c.causes.map((x) => both(x.fix)[i])).size, c.id).toBe(4);
      // Every pair of causes can be told apart by at least two questions, and no single answer is shared by all four.
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) expect(c.ask.filter((_, q) => both(c.causes[a].a[q])[i] !== both(c.causes[b].a[q])[i]).length, c.id + a + b).toBeGreaterThanOrEqual(2);
      for (const s of [...c.says, ...c.ask, ...c.causes.flatMap((x) => [...x.a, x.fix, x.tip])]) { const l = both(s); expect(l[i].length, l[i]).toBeGreaterThan(3); expect(l[i].length, l[i]).toBeLessThan(150); expect(l[0], l[0]).not.toBe(l[1]); expect(l[0]).not.toMatch(/ß|"/); }
    }
  });
  it('the font can write all of it', () => {
    const d = readFileSync(new URL('../client/src/pix/pixel.ttf', import.meta.url)), known = new Set<number>(); let c = 0; for (let i = 0; i < d.readUInt16BE(4); i++) if (d.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') c = d.readUInt32BE(20 + i * 16);
    for (let i = 0; i < d.readUInt16BE(c + 2); i++) { const o = c + d.readUInt32BE(c + 8 + i * 8); if (d.readUInt16BE(o) !== 4) continue; const n = d.readUInt16BE(o + 6) / 2; for (let k = 0; k < n; k++) for (let x = d.readUInt16BE(o + 16 + 2 * n + 2 * k); x <= d.readUInt16BE(o + 14 + 2 * k) && x < 0xffff; x++) known.add(x); }
    for (const ch of COMPLAINTS.flatMap((x) => [...x.says, ...x.ask, ...x.causes.flatMap((y) => [...y.a, y.fix, y.tip])].flatMap(both)).concat(FIRST, LAST).join('')) expect(known.has(ch.codePointAt(0)!), ch).toBe(true);
  });
});
describe('a shift', () => {
  it('one of every complaint, new cases first', () => { const known: string[] = []; for (let n = 0; n < 4; n++) { const z = new Hotline(n * 77 + 1, known); expect(new Set(z.calls.map((c) => c.what.id)).size).toBe(CALLS_A_SHIFT); expect(z.calls.map(caseId).some((x) => known.includes(x))).toBe(false); known.push(...z.calls.map(caseId)); } expect(known.length).toBe(24); expect(new Hotline(5, known).calls).toHaveLength(6); });
  it('asking costs patience, and there is always enough left for advice', () => {
    const z = new Hotline(3), c = z.call, p = c.patience; expect(p).toBe(PATIENCE[c.manner]); expect(z.ask(0)).toBe(true); expect(z.ask(0)).toBe(false); expect(z.ask(9)).toBe(false); expect(c.patience).toBe(p - 1); for (const q of [1, 2, 3, 4]) z.ask(q); expect(c.patience).toBe(1); expect(z.advise(right(z))).toBe(true); expect(c.points).toBe(1); expect(z.ask(4)).toBe(false); expect(z.advise(0)).toBeNull();
  });
  it('wrong advice costs more, the same is not given twice, and then they hang up', () => { const z = new Hotline(3), c = z.call, w = [0, 1, 2, 3].filter((k) => k !== right(z)); expect(z.advise(w[0])).toBe(false); expect(z.advise(w[0])).toBeNull(); expect(c.patience).toBe(5 - WRONG); z.next(); expect(z.i).toBe(0); z.advise(w[1]); z.advise(w[2]); expect(c.over).toBe('gone'); expect(c.points).toBe(0); z.next(); expect(z.i).toBe(1); });
  it('stars: one question each is worth three, all questions one, guessing blindly rarely more than one', () => {
    const run = (n: number, s: number) => { const z = new Hotline(s); while (!z.done) { for (let q = 0; q < n; q++) z.ask(q); z.advise(right(z)); z.next(); } return z; }; for (let s = 1; s < 30; s++) { expect(run(1, s).stars(), String(s)).toBe(3); expect(run(2, s).stars()).toBeGreaterThanOrEqual(2); expect(run(4, s).stars()).toBeLessThanOrEqual(1); expect(run(1, s).solved).toBe(6); }
    let sum = 0; for (let s = 1; s <= 300; s++) { const z = new Hotline(s); while (!z.done) { let k = 0; while (!z.call.over) z.advise(k++); z.next(); } sum += z.stars() / 300; } expect(sum).toBeLessThan(1.5); expect(HOT_STARS[2]).toBeLessThan(CALLS_A_SHIFT * 4);
  });
});
