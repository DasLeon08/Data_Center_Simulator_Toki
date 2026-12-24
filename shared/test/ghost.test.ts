// Ghosts: a round comes back exactly as it was played, through a code as well; damaged or foreign codes are refused.
import { describe, expect, it } from 'vitest';
import { DUEL_FOES, DUEL_STEP, DuelBot, DuelRun, ERAS, ghostCode, ghostFromCode, ghostOf, ghostRun, packLog, unpackLog, type DuelIn } from '../src/index';
const play = (id: (typeof ERAS)[number]['id'], seed: number, foe = 1) => { const r = new DuelRun(id, seed), b = new DuelBot(r, DUEL_FOES[foe], seed + 5); for (let n = 0; !r.g.over && n < 30000; n += 7) b.to(n); return r; };
/** Hands on the keys: many small turns, taps on the floor, and "use" now and then. */
function keys(id: (typeof ERAS)[number]['id'], seed: number): DuelRun { const r = new DuelRun(id, seed); let x = seed; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647; while (!r.g.over) { r.to(r.n + 1 + Math.floor(rnd() * 24)); const q = rnd(); if (q < 0.55) r.steer(Math.floor(rnd() * 3) - 1, Math.floor(rnd() * 3) - 1); else if (q < 0.8) r.use(); else if (q < 0.9) r.walk(rnd() * 340 - 10, rnd() * 190 - 10); else r.goto(r.g.stations[Math.floor(rnd() * r.g.stations.length)].id); } return r; }
describe('ghosts', () => {
  it('every chapter: what one did gives the same round again, also after a trip through a code', () => {
    for (const e of ERAS) for (const run of [play(e.id, 77), play(e.id, 4242, 2), keys(e.id, 13)]) { const g = ghostOf(run, 'Mia  <b>'); if (run.log.length > 2500) { expect(g).toBeNull(); continue; } expect(g, e.id).toBeTruthy(); expect(g!.name).toBe('Mia b'); const back = ghostFromCode('Schlag das! ' + ghostCode(g!) + ' :)'); expect(back, e.id).toEqual(g); const again = ghostRun(back!); expect(again.g.over).toBe(true); expect(again.g.score, e.id).toBe(run.g.score); expect([again.g.x, again.g.z]).toEqual([run.g.x, run.g.z]); }
  });
  it('a code is short enough for a message', () => { expect(ghostCode(ghostOf(play('y1970', 5), 'Mia')!).length).toBeLessThan(900); });
  it('everything the hands can do survives the packing', () => { const log: DuelIn[] = [[0, 's', -1, 1], [0, 'a'], [130, 'w', 319, 169], [131, 'w', -10, -10], [9000, 'g', 'desk'], [9000, 's', 0, 0]]; expect(unpackLog('y1970', packLog('y1970', log))).toEqual(log); });
  it('nonsense gives nothing, and never takes long', () => {
    const good = ghostCode(ghostOf(play('y1986', 9), 'x')!); for (const x of ['', 'DCS-G1.', 'DCS-G1.AAAAAAAAAAAAAAAA', good.slice(0, 60), good.replace('G1', 'E1')]) expect(ghostFromCode(x)).toBeNull(); let r = 3; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, t = Date.now(); for (let i = 0; i < 300; i++) { const k = 8 + Math.floor(rnd() * (good.length - 9)), y = ghostFromCode(good.slice(0, k) + 'AZaz09-_'[Math.floor(rnd() * 8)] + good.slice(k + 1)); if (y && i % 30 === 0) { const z = ghostRun(y); expect(z.g.over).toBe(true); expect(Number.isFinite(z.g.score)).toBe(true); } } expect(Date.now() - t).toBeLessThan(8000); expect(DUEL_STEP).toBeCloseTo(1 / 60);
  });
  it('a round that was tampered with is not kept', () => { const r = play('y1999', 3); r.g.score += 500; expect(ghostOf(r, 'x')).toBeNull(); });
});
