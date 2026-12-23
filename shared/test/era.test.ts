// The time travel: three rooms with rules of their own. Bots that follow the game's advice more or less quickly show
// that every chapter can be done, that slow players get something for it, and that doing nothing earns nothing.
import { describe, expect, it } from 'vitest';
import { DESK_WAIT, DIRTY, ERAS, ERA_H, ERA_W, Mainframe, Millennium, PhotoSite, SERVER_PRICE, SLOTS, WEIGHTS, newEra, type EraGame, type EraId } from '../src/index';

/** Plays a round; `think`: seconds before every move, `slip`: how often it uses something at random instead. */
function play(id: EraId, seed: number, think: number, slip = 0): EraGame {
  const g = newEra(id, seed); let wait = 1, r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  while (!g.over) {
    g.step(0.05); g.news.length = 0;
    if (g.busy || g.heading || (wait -= 0.05) > 0) continue;
    const a = rnd() < slip ? g.stations[Math.floor(rnd() * g.stations.length)].id : g.advise();
    if (a) g.goto(a);
    wait = think * (0.6 + 0.8 * rnd());
  }
  return g;
}
const median = (id: EraId, think: number, slip: number) => Array.from({ length: 21 }, (_, i) => play(id, 1 + i * 991, think, slip).stars()).sort()[10];
/** Goes to a thing, uses it and waits until that is done. */
function use(g: EraGame, id: string) { const s = g.station(id); g.x = s.x; g.z = s.z; const ok = g.act(id); for (let i = 0; g.busy && i < 200; i++) g.step(0.05); return ok; }
const run = (g: EraGame, s: number) => { for (let i = 0; i < s * 20 && !g.over; i++) g.step(0.05); };

describe('time travel', () => {
  it('every chapter: nothing for nothing, a star for slow hands, two for ordinary and three for good ones', () => {
    for (const e of ERAS) {
      expect(newEra(e.id, 5).stars()).toBe(0); expect(median(e.id, 1e9, 0), e.id + ' idle').toBe(0);
      expect(median(e.id, 2.6, 0.2), e.id + ' slow').toBeGreaterThanOrEqual(1); expect(median(e.id, 2.6, 0.2), e.id + ' slow').toBeLessThan(3);
      expect(median(e.id, 1.5, 0.1), e.id + ' ordinary').toBe(2); expect(median(e.id, 0.8, 0.03), e.id + ' good').toBe(3);
    }
  });

  it('things stand inside the room, can be told apart by a finger, and can be reached', () => {
    for (const e of ERAS) {
      const g = newEra(e.id, 3), [a, b, c, d] = g.bounds;
      for (const s of g.stations) {
        const [x, y, w, h] = s.box; expect(x >= 0 && y >= 0 && x + w <= ERA_W && y + h <= ERA_H, e.id + s.id).toBe(true); expect(Math.min(w, h), e.id + s.id).toBeGreaterThanOrEqual(20);
        expect(s.x >= a && s.x <= c && s.z >= b && s.z <= d, e.id + s.id).toBe(true);
        for (const o of g.stations) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z), e.id + s.id + o.id).toBeGreaterThan(17);
        const w2 = newEra(e.id, 3); w2.goto(s.id); run(w2, 4); expect(Math.hypot(w2.x - s.x, w2.z - s.z), e.id + s.id).toBeLessThan(1);
      }
    }
  });

  it('random hands break nothing and always find a way out', () => {
    for (const e of ERAS) for (let seed = 1; seed <= 25; seed++) {
      const g = newEra(e.id, seed); let r = seed * 7919; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      while (!g.over) {
        g.step(0.1); g.news.length = 0; const q = rnd();
        if (q < 0.1) g.goto(g.stations[Math.floor(rnd() * g.stations.length)].id); else if (q < 0.13) g.steer(Math.floor(rnd() * 3) - 1, Math.floor(rnd() * 3) - 1); else if (q < 0.18) g.act(); else if (q < 0.2) g.walkTo(rnd() * 400 - 40, rnd() * 300 - 60);
        if (!Number.isFinite(g.score) || g.score < 0 || !Number.isFinite(g.x + g.z)) throw new Error(e.id + ' seed ' + seed);
        for (const s of g.stations) g.does(s.id);
        if (g instanceof Mainframe) { const held = g.jobs.filter((j) => j.at === 'hand').length; if (held !== (g.hands?.k === 'deck' || g.hands?.k === 'print' ? 1 : 0) || g.tapes.filter((x) => x === 'hand').length !== (g.hands?.k === 'tape' ? 1 : 0)) throw new Error('lost something, seed ' + seed); }
        if (g instanceof PhotoSite && (g.money < 0 || g.tiers.some((t) => t.n < 1 || t.n > SLOTS || t.down < 0 || t.down > t.n))) throw new Error('racks, seed ' + seed);
        // Whatever is in the hands, some thing in the room takes it.
        if (g.hands && !(g instanceof Millennium && g.mid >= 0) && !g.stations.some((s) => ['back', 'read', 'give', 'refill', 'putPaper', 'putTape', 'mount', 'swap', 'putDisc', 'giveBack', 'install'].includes(g.does(s.id)?.k ?? ''))) throw new Error('stuck with ' + g.hands.k);
      }
    }
  });

  it('1970: cards, tape, printout, counter; a dirty head and an empty printer stop the work', () => {
    const g = newEra('y1970', 11) as Mainframe; run(g, 2); const j = g.job('desk')[0];
    expect(use(g, 'desk')).toBe(true); expect(g.hands).toMatchObject({ k: 'deck' }); use(g, 'reader'); expect(g.hands).toBeNull(); run(g, 3); expect(j.at).toBe('mem');
    expect(use(g, 'printer')).toBe(false); use(g, 't' + j.tape); expect(use(g, 't' + ((j.tape + 1) % 6))).toBe(false); use(g, 'd1'); expect(g.on(1)).toBe(j.tape); for (let i = 0; i < 400 && j.at === 'mem'; i++) g.step(0.05); expect(j.at).toBe('print'); run(g, 4); expect(j.at).toBe('out'); use(g, 'printer'); use(g, 'desk'); expect(g.done).toBe(1); expect(g.score).toBeGreaterThanOrEqual(100);
    g.dirt[1] = DIRTY; expect(g.does('d1')!.k).toBe('clean'); use(g, 'd1'); expect(g.dirt[1]).toBe(0); expect(g.does('d1')!.k).toBe('unmount');
    g.paper = 0; expect(g.does('printer')!.go).toBeUndefined(); use(g, 'paper'); use(g, 'printer'); expect(g.paper).toBe(5);
    const lost = newEra('y1970', 4) as Mainframe; run(lost, DESK_WAIT + 3); expect(lost.lost).toBe(1);
  });

  it('1999: test, the right disc, test again; midnight counts what is mended; the fuse and the telephone', () => {
    const g = newEra('y1999', 9) as Millennium; expect(g.boxes.reduce((a, b) => a + b.w, 0)).toBe(WEIGHTS.reduce((a, b) => a + b)); g.mate.to = -1;
    const i = g.boxes.findIndex((b) => b.bugs.length === 2), b = g.boxes[i]; use(g, 'm' + i); expect(b.st).toBe('bug'); const wrong = (b.bugs[0] + 1) % 3; use(g, 'f' + wrong); expect(use(g, 'm' + i)).toBe(false);
    use(g, 'f' + b.bugs[0]); use(g, 'm' + i); expect(b).toMatchObject({ st: 'new' }); expect(b.bugs).toHaveLength(1); use(g, 'm' + i); expect(b.st).toBe('bug');
    g.dark = true; expect(use(g, 'm' + i)).toBe(false); use(g, 'fuse'); expect(g.dark).toBe(false); expect(use(g, 'glass')).toBe(false);
    for (const x of g.boxes) { x.bugs = x === b ? [1] : []; x.st = x === b ? 'bug' : 'ok'; } const before = g.score; g.t = g.def.len; run(g, 20); expect(g.over).toBe(true); expect(g.score).toBe(before + 2100 - b.w * 100); expect(b.end).toBe(-1);
    const h = newEra('y1999', 2) as Millennium; for (const x of h.boxes) { x.bugs = []; x.st = 'ok'; } use(h, 'glass'); run(h, 20); expect(h.score).toBeGreaterThan(2300);
  });

  it('2007: servers cost money and carry visitors, too few drive them away, and the last one stays', () => {
    const g = newEra('y2007', 3) as PhotoSite; const money = g.money; use(g, 'pallet'); expect(g.money).toBeCloseTo(money - SERVER_PRICE, -3); use(g, 'r0'); expect(g.tiers[0].n).toBe(2); use(g, 'r0'); expect(g.hands).toMatchObject({ k: 'server' }); expect(use(g, 'r0')).toBe(true); use(g, 'r0'); use(g, 'pallet'); expect(g.tiers[0].n).toBe(1); expect(use(g, 'r0')).toBe(false);
    g.tiers[2].n = 3; g.tiers[2].down = 1; expect(g.does('r2')!.k).toBe('restart'); use(g, 'r2'); expect(g.tiers[2].down).toBe(0);
    g.users = g.peak = 200_000; run(g, 12); expect(g.users).toBeLessThan(200_000); expect(g.does('virt')!.go).toBeUndefined(); g.t = 100; g.money = 50_000; use(g, 'virt'); expect(g.virt).toBe(1);
  });
});
