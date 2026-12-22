// The storm watch: the data center runs from the first second, storms come and go, offline customers cost trust, a choice
// follows every storm, and it ends when the trust is gone.
import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, Sim, WATCH_BOONS, WATCH_FIRST, WATCH_PICK, WATCH_PREP, WATCH_TRUST, faultsEnabled, migrate, newGame, stormNow, stormOpen, teamOpen, toSave, watchCut, watchDrain, watchGap, watchKinds, watchLen, watchOffer, watchServed, type Cmd, type SimEvent, type SimState } from '../src/index';

function watch(seed = 7) {
  const s = newGame({ mode: 'endless', watch: true, seed }), events: SimEvent[] = [], sim = new Sim(s);
  sim.emit = (e) => events.push(e); sim.addPlayer('p1', 'Test');
  return { s, sim, events, cmd: (c: Cmd) => sim.apply('p1', c), run: (min: number) => { for (let i = 0; i < min * 4; i++) sim.step(0.25); } };
}
/** Keeps everything alive, so a test can look at one thing at a time. */
const nurse = (s: SimState) => { for (const v of Object.values(s.servers)) { v.pw = 'on'; v.psuBad = 0; v.fanBad = false; v.enc = false; for (const d of v.disks) d.h = 0; } for (const r of Object.values(s.rooms)) r.coolBad = 0; s.incidents = {}; s.power.hq.grid = true; };

describe('storm watch', () => {
  it('starts with a running data center: every customer is online within seconds', () => {
    const t = watch();
    expect([Object.keys(t.s.servers).length, Object.keys(t.s.contracts).length, Object.keys(t.s.racks).length]).toEqual([9, 12, 3]);
    t.run(5);
    expect(watchServed(t.s)).toEqual({ n: 12, of: 12 });
    expect(Object.values(t.s.servers).every((v) => v.online && !v.post.length)).toBe(true);
    expect(Object.values(t.s.racks).some((r) => r.trip)).toBe(false);
    t.run(WATCH_FIRST - 8);
    expect(t.s.watch).toMatchObject({ n: 1, phase: 'prep', trust: 100, score: 0 });
    expect(Object.keys(t.s.incidents)).toEqual([]);
  });

  it('leaves the rest of the game out: no offers, chance faults, storms, team jobs, achievements', () => {
    const t = watch();
    t.run(30);
    expect(Object.keys(t.s.offers)).toEqual([]);
    expect(stormOpen(t.s)).toBe(false);
    expect(teamOpen(t.s)).toBe(false);
    expect(t.events.filter((e) => e.e === 'ach')).toEqual([]);
    expect(t.s.decision).toBeNull(); expect(t.s.daily).toBeNull(); expect(t.s.rival).toBeNull();
    expect(faultsEnabled(t.s)).toBeDefined();
  });

  it('a storm opens with a power cut, counts points, and takes trust while customers are offline', () => {
    const t = watch();
    expect(stormNow(t.s)).toBe(false);
    expect(t.cmd({ c: 'watch', a: 'go' })).toBe(true);
    t.run(3);
    expect(t.s.watch!.phase).toBe('storm'); expect(stormNow(t.s)).toBe(true);
    expect(t.cmd({ c: 'watch', a: 'go' })).toBe(false);
    t.run(6);
    expect(Object.values(t.s.incidents).map((i) => i.k)).toContain('outage');
    expect(t.s.watch!.score).toBeGreaterThan(50);
    expect(t.s.watch!.trust).toBe(100);
    // Everything off: the trust falls as announced.
    for (const v of Object.values(t.s.servers)) v.pw = 'off';
    t.run(1); const a = t.s.watch!.trust;
    for (const v of Object.values(t.s.servers)) v.pw = 'off';
    t.run(10);
    expect(a - t.s.watch!.trust).toBeCloseTo(watchDrain(1) * 10, 0);
  });

  it('after a storm: bonus, trust and money, then one of three improvements, then the next one', () => {
    const t = watch(), w = t.s.watch!;
    t.cmd({ c: 'watch', a: 'go' }); t.run(2);
    w.trust = 50; const money = t.s.money;
    for (let i = 0; i < watchLen(1); i++) { nurse(t.s); t.run(1); }
    expect(w).toMatchObject({ n: 2, phase: 'prep' });
    expect(w.offer.length).toBe(3); expect(new Set(w.offer).size).toBe(3);
    expect(w.trust).toBeGreaterThan(70); expect(t.s.money).toBeGreaterThan(money + 2000);
    const ev = t.events.find((e) => e.e === 'watchStorm') as { n: number; share: number; bonus: number };
    expect(ev.n).toBe(1); expect(ev.share).toBeGreaterThan(0.95); expect(ev.bonus).toBeGreaterThan(90);
    // The breather waits for the choice.
    t.run(20);
    expect(w.offer.length).toBe(3);
    expect(t.cmd({ c: 'watch', a: 'go' })).toBe(false);
    expect(t.cmd({ c: 'watch', a: 'pick', id: 'nichts' })).toBe(false);
    const id = w.offer[1];
    expect(t.cmd({ c: 'watch', a: 'pick', id })).toBe(true);
    expect(w.boons[id]).toBe(1); expect(w.offer).toEqual([]);
    t.run(WATCH_PREP - 2); expect(w.phase).toBe('prep');
    t.run(4); expect(w.phase).toBe('storm');
  });

  it('chance picks when nobody does', () => {
    const t = watch(), w = t.s.watch!;
    w.n = 3; w.offer = watchOffer(t.s); w.at = t.s.time;
    t.run(WATCH_PICK + 2);
    expect(w.offer).toEqual([]); expect(Object.keys(w.boons).length).toBe(1);
  });

  it('every improvement does what it says', () => {
    const pick = (id: string, n = 5) => { const t = watch(); t.run(1); t.s.watch!.n = n; t.s.watch!.trust = 40; t.s.watch!.offer = [id]; expect(t.cmd({ c: 'watch', a: 'pick', id }), id).toBe(true); return t; };
    expect(pick('trust').s.watch!.trust).toBe(40 + WATCH_TRUST);
    expect(Object.keys(pick('cust').s.contracts).length).toBe(15);
    expect(Object.keys(pick('robot').s.robots).length).toBe(1);
    expect(pick('spare').s.inv).toMatchObject({ hdd2: 14, psu300: 7, fan: 9 });
    expect(pick('filter').s.infra.ddosSub).toBe(true);
    expect(pick('access').s.security.access.hq).toBe(true);
    expect(pick('virus').s.security.sub).toBe(true);
    expect(pick('cool').s.rooms.roomA.cool).toBe(2);
    // The battery bridges longer, and the servers come back by themselves.
    const load = (id: string) => { const t = pick(id); t.run(60); const p = t.s.power.hq; return p.upsWm / p.itLoad; };
    expect(load('ups')).toBeGreaterThan(load('shoes') * 1.5);
    const a = pick('auto'); for (const v of Object.values(a.s.servers)) v.pw = 'off';
    a.run(16); expect(Object.values(a.s.servers).every((v) => v.pw === 'on')).toBe(true);
    for (const b of WATCH_BOONS) expect(b.max).toBeGreaterThan(0);
    // What is at its limit is not offered again.
    const t = watch(); t.s.watch!.n = 9; for (const b of WATCH_BOONS) if (b.max < 9) t.s.watch!.boons[b.id] = b.max;
    expect(watchOffer(t.s).sort()).toEqual(['spare', 'trust']);
  });

  it('grows rougher from storm to storm, with new kinds of trouble', () => {
    for (let n = 1; n < 15; n++) {
      expect(watchGap(n + 1)).toBeLessThanOrEqual(watchGap(n)); expect(watchCut(n + 1)).toBeGreaterThanOrEqual(watchCut(n));
      expect(watchDrain(n + 1)).toBeGreaterThan(watchDrain(n)); expect(watchLen(n + 1)).toBeGreaterThanOrEqual(watchLen(n));
    }
    const t = watch(), kinds = (n: number) => { t.s.watch!.n = n; return watchKinds(t.s).map(([k]) => k); };
    expect(kinds(1)).not.toContain('ddos'); expect(kinds(2)).toContain('ddos'); expect(kinds(3)).toContain('cooling'); expect(kinds(5)).toEqual(expect.arrayContaining(['thief', 'ransom']));
  });

  it('is over when the trust is gone, once, and nothing happens after that', () => {
    const t = watch(), w = t.s.watch!;
    t.cmd({ c: 'watch', a: 'go' }); t.run(4);
    w.trust = 0.5;
    for (let i = 0; i < 12 && w.phase !== 'over'; i++) { for (const v of Object.values(t.s.servers)) v.pw = 'off'; t.run(1); }
    expect(w.phase).toBe('over'); expect(Number.isInteger(w.score)).toBe(true);
    const score = w.score; t.run(120);
    expect(w.score).toBe(score);
    expect(t.events.filter((e) => e.e === 'watchEnd')).toEqual([{ e: 'watchEnd', n: 1, score }]);
  });

  it('left alone it ends after a few storms, and it is the same for the same start', () => {
    const play = () => { const t = watch(21); for (let i = 0; i < 3600 * 4 && t.s.watch!.phase !== 'over'; i++) t.sim.step(0.25); return t.s.watch!; };
    const a = play(), b = play();
    expect(a.phase).toBe('over'); expect(a.n).toBeLessThanOrEqual(6);
    expect([a.n, a.score]).toEqual([b.n, b.score]);
  });

  it('can be saved and loaded; older games are none; a broken one is refused', () => {
    const t = watch(); t.run(10);
    const meta = { gid: 'g', name: 'n', mode: 'endless' as const, created: 1, updated: 1, played: 0 };
    const save = JSON.parse(JSON.stringify(toSave(t.s, meta)));
    expect(migrate(JSON.parse(JSON.stringify(save))).state.watch).toMatchObject({ n: 1, phase: 'prep' });
    const bad = JSON.parse(JSON.stringify(save)); bad.state.watch.offer = ['nichts'];
    expect(() => migrate(bad)).toThrow();
    const old = JSON.parse(JSON.stringify(toSave(newGame({ mode: 'endless', seed: 1 }), meta))); old.v = 37; delete old.state.watch;
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(38);
    expect(migrate(old).state.watch).toBeNull();
  });
});
