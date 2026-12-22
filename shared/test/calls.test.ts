// Service calls: every fixed one and hundreds of random ones can be repaired with the commands a player has, nothing is
// done before it is repaired, stars follow the time and the tips, and the phone in a normal game rings, waits and pays.
import { describe, expect, it } from 'vitest';
import { C, CALLS, CALL_HINT, CALL_LEVELS, CALL_THEMES, CALL_TWO, FAULTS, RING_FIRST, RING_GAP, RING_TTL, SAVE_VERSION, Sim, callFixed, callServices, callStars, callTime, migrate, newGame, randomCall, ringLevel, ringOpen, ringPay, stormOpen, teamOpen, toSave } from '../src/index';
import { technician } from './fixer';
import { setup } from './helpers';

describe('service calls', () => {
  it('twelve fixed calls: every house once, harder and harder, every kind of fault at least once', () => {
    expect(CALLS.length).toBe(12);
    expect(new Set(CALLS.map((c) => c.theme)).size).toBe(CALL_THEMES.length);
    for (let i = 1; i < CALLS.length; i++) expect(CALLS[i].lvl).toBeGreaterThanOrEqual(CALLS[i - 1].lvl);
    expect(CALLS.at(-1)!.lvl).toBe(CALL_LEVELS);
    expect(new Set(CALLS.flatMap((c) => c.faults))).toEqual(new Set(FAULTS.map((f) => f.id)));
    for (const c of CALLS) for (const k of c.faults) expect(FAULTS.find((f) => f.id === k)!.lvl, c.id + ' ' + k).toBeLessThanOrEqual(c.lvl);
  });

  it('every fixed call is broken at first and can be repaired, with time to spare for three stars', () => {
    for (const c of CALLS) {
      const t = technician(c.id, 3.5), k = t.s.call!;
      expect(t.before.fixed.some(Boolean), c.id).toBe(false);
      expect(k.faults.length, c.id).toBe(c.faults.length);
      expect(k.done, c.id).toBe(true);
      expect(t.log, c.id).toEqual([]);
      expect(callFixed(t.s).every(Boolean), c.id).toBe(true); expect(callServices(t.s).every((x) => x.up), c.id).toBe(true);
      // Somebody who knows what is wrong needs about half the time: the rest is for finding out.
      expect(k.time / k.par, c.id).toBeLessThan(0.7); expect(k.stars).toBe(3);
      expect(t.events.filter((e) => e.e === 'call')).toHaveLength(1);
      expect(t.events.some((e) => e.e === 'ach')).toBe(false);
    }
  });

  it('random calls: always solvable, the same for the same number, as many faults as the level says', () => {
    for (let lvl = 1; lvl <= CALL_LEVELS; lvl++) for (let seed = 1; seed <= 30; seed++) {
      const def = randomCall(seed * 101, lvl);
      expect(def).toEqual(randomCall(seed * 101, lvl));
      expect(def.faults.length).toBe(Math.max(2, lvl)); expect(new Set(def.faults).size).toBe(def.faults.length);
      expect(def.faults.some((k) => FAULTS.find((f) => f.id === k)!.lvl === lvl)).toBe(true);
      const t = technician({ seed: seed * 101, lvl }, 1);
      expect([t.s.call!.done, t.log, t.before.fixed.some(Boolean)], `${lvl}/${seed * 101} ${def.faults}`).toEqual([true, [], false]);
    }
  });

  it('counts the time from the start of the work, tips cost some of it', () => {
    const s = newGame({ mode: 'endless', call: 'school', seed: 1 }), sim = new Sim(s); sim.addPlayer('p1', 'T');
    const run = (min: number) => { for (let i = 0; i < min * 4; i++) sim.step(0.25); }, c = s.call!;
    run(30); expect(callTime(s)).toBe(0); expect(sim.apply('p1', { c: 'call', a: 'hint' })).toBe(false);
    expect(sim.apply('p1', { c: 'call', a: 'go' })).toBe(true);
    run(10); expect(callTime(s)).toBeCloseTo(10, 5);
    expect(sim.apply('p1', { c: 'call', a: 'hint' })).toBe(true);
    expect(c.hint).toBe(0); expect(callTime(s)).toBeCloseTo(10 + CALL_HINT * c.par, 5);
    // The same tip again is free.
    sim.apply('p1', { c: 'call', a: 'hint' }); expect(c.hints).toBe(1);
    expect([callStars(c.par, c.par), callStars(c.par + 1, c.par), callStars(c.par * CALL_TWO, c.par), callStars(c.par * 5, c.par)]).toEqual([3, 2, 2, 1]);
  });

  it('is a world of its own: no offers, faults by chance, storms, team jobs; nothing of the customer can be thrown away', () => {
    const s = newGame({ mode: 'endless', call: 'theatre', seed: 1 }), sim = new Sim(s); sim.addPlayer('p1', 'T');
    for (let i = 0; i < 4 * 60; i++) sim.step(0.25);
    expect([Object.keys(s.offers).length, Object.keys(s.incidents).length, s.decision, s.daily, s.rival, s.ring.cur]).toEqual([0, 0, null, null, null, null]);
    expect([stormOpen(s), teamOpen(s), ringOpen(s)]).toEqual([false, false, false]);
    const cid = Object.keys(s.contracts)[0]; expect(sim.apply('p1', { c: 'cancel', contract: cid })).toBe(false); expect(s.contracts[cid]).toBeDefined();
    const v = Object.values(s.servers)[0]; v.loc = { t: 'bench', slot: 0 }; s.players.p1.x = 3.2; s.players.p1.z = 1.4;
    expect(sim.apply('p1', { c: 'scrap', server: v.id })).toBe(false); expect(s.servers[v.id]).toBeDefined();
    const n = s.inv.cpu_v4; expect(sim.apply('p1', { c: 'sell', part: 'cpu_v4', n: 1 })).toBe(false); expect(s.inv.cpu_v4).toBe(n);
    expect(callServices(s).length).toBe(s.call!.n);
  });

  it('a stronger power supply cures a self-test that failed for lack of power, in every game', () => {
    const t = setup({ capital: 100000 }), id = t.build({ psu: 'psu300' });
    t.rackIt(id); const v = t.s.servers[id]; Object.assign(v, { case: 'case2u', mb: 'mb_b1', cpus: ['cpu_a16'], ram: ['ram5_32'], gpus: ['gpu48'], gpuH: [0] });
    t.cmd({ c: 'power', server: id, on: true }); t.run(14); expect(v.pw).toBe('fail'); expect(v.post).toContain('psu_weak');
    t.s.inv.psu800 = 1; t.s.players.p1.x = 3.2; t.s.players.p1.z = 1.4; t.cmd({ c: 'take', part: 'psu800' }); t.s.players.p1.x = 4.6; t.s.players.p1.z = 5.5;
    expect(t.cmd({ c: 'swap', server: id })).toBe(true); t.cmd({ c: 'power', server: id, on: true }); t.run(14); expect(v.pw).toBe('on');
  });
});

describe('the phone in a normal game', () => {
  const quiet = () => { const t = setup({ capital: 20000 }); t.s.nextInc = 1e9; t.s.nextDecision = 1e9; t.s.storm.ask = false; return t; };
  it('rings after a day, by day, waits a while and then stops', () => {
    const t = quiet(); let at = -1;
    for (let i = 0; i < 4 * C.DAY * 4 && at < 0; i++) { t.sim.step(0.25); t.s.decision = null; if (t.s.ring.cur) at = t.s.time; }
    expect(at).toBeGreaterThan(RING_FIRST); const h = (at % C.DAY) / 60; expect(h).toBeGreaterThanOrEqual(8); expect(h).toBeLessThan(17);
    const n = t.s.ring.next; t.run(RING_TTL + 2);
    expect(t.s.ring.cur).toBeNull(); expect(t.s.ring.next).toBeGreaterThan(n + RING_GAP / 2); expect(t.s.ring.n).toBe(0);
  });
  it('pays by level and stars, once, and gets harder with experience; giving up costs nothing', () => {
    const t = quiet(), ring = () => { t.s.ring.cur = { seed: 5, lvl: ringLevel(t.s), until: t.s.time + 100 }; };
    expect(t.cmd({ c: 'ring', a: 'done', stars: 3 })).toBe(false);
    ring(); const m = t.s.money, r = t.s.rep; expect(t.cmd({ c: 'ring', a: 'done', stars: 0 })).toBe(true); expect([t.s.money, t.s.rep, t.s.ring.n, t.s.ring.cur]).toEqual([m, r, 0, null]);
    ring(); t.cmd({ c: 'ring', a: 'done', stars: 9 }); expect(t.s.money).toBe(m + ringPay(t.s, 1, 3)); expect(t.s.rep).toBeGreaterThan(r + 1.9);
    expect(t.cmd({ c: 'ring', a: 'done', stars: 3 })).toBe(false);
    // A prize: it does not count as income of the day.
    expect(t.s.ledger.inc).toBe(0);
    for (let i = 0; i < 12; i++) { ring(); t.cmd({ c: 'ring', a: 'done', stars: 1 }); }
    expect(ringLevel(t.s)).toBe(CALL_LEVELS);
    for (let l = 1; l < CALL_LEVELS; l++) expect(ringPay(t.s, l + 1, 2)).toBeGreaterThan(ringPay(t.s, l, 2));
  });
  it('can be switched off', () => {
    const t = quiet(); t.s.ring.cur = { seed: 5, lvl: 1, until: 1e9 };
    t.cmd({ c: 'ring', a: 'ask', on: false }); expect(t.s.ring).toMatchObject({ ask: false, cur: null });
    t.s.ring.next = 1; t.s.time = 10 * 60; t.run(5); expect(t.s.ring.cur).toBeNull();
  });
  it('comes to older saves; a broken call is refused', () => {
    const meta = { gid: 'g', name: 'n', mode: 'endless' as const, created: 1, updated: 1, played: 0 };
    const old = JSON.parse(JSON.stringify(toSave(newGame({ mode: 'endless', seed: 1 }), meta))); old.v = 38; delete old.state.call; delete old.state.ring;
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(39);
    expect(migrate(old).state).toMatchObject({ call: null, ring: { ask: true, n: 0, cur: null } });
    const bad = JSON.parse(JSON.stringify(toSave(newGame({ mode: 'endless', call: 'zoo', seed: 1 }), meta))); expect(migrate(JSON.parse(JSON.stringify(bad))).state.call).toMatchObject({ id: 'zoo' });
    bad.state.call.faults[0].k = 'nichts'; expect(() => migrate(bad)).toThrow();
  });
});
