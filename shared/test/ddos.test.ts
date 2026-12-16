import { describe, expect, it } from 'vitest';
import { C, Sim, newGame } from '../src/index';
import { setup } from './helpers';

describe('DDoS attacks', () => {
  it('count as survived when only an unrelated contract breaches during the attack', () => {
    const t = setup({ capital: 100000 });
    const a = t.server({}, 'raid1', 'web', 1), b = t.server({}, 'raid1', 'web', 2);
    const target = t.contract(a, { traffic: 10 }), other = t.contract(b, { traffic: 10, sla: 0.9999 });
    t.run(3);
    const inc = t.sim.spawnIncident('ddos', target, 2)!;
    t.cmd({ c: 'ddos', a: 'scrub' });
    t.run(3);
    t.cmd({ c: 'ddos', a: 'scrub' });
    // The other customer's server goes down for a reason that has nothing to do with the attack.
    t.cmd({ c: 'power', server: b, on: false, force: true });
    t.run(5);
    expect(t.s.contracts[other].breach).toBe(true);
    expect(inc.hurt).toBe(false);
    t.cmd({ c: 'power', server: b, on: true });
    t.run(inc.until - t.s.time + 2);
    expect(t.s.stats.ddosOk).toBe(1);
    expect(t.toasts()).toContain('i.ddosOver');
  });

  it('do not count when the attacked customer breaches, and say so', () => {
    const t = setup({ capital: 100000 });
    const a = t.server();
    const target = t.contract(a, { traffic: 10, sla: 0.999 });
    t.run(3);
    const inc = t.sim.spawnIncident('ddos', target, 2)!;
    t.run(3);
    t.cmd({ c: 'power', server: a, on: false, force: true });
    t.run(12);
    expect(t.s.contracts[target].breach).toBe(true);
    t.cmd({ c: 'power', server: a, on: true });
    t.run(inc.until - t.s.time + 2);
    expect(t.s.stats.ddosOk).toBe(0);
    expect(t.toasts()).toContain('i.ddosOverHurt');
  });

  it('are sure to come on stage 9, even while another major fault runs, and again after a failed try', () => {
    const t = setup({ capital: 100000, diff: 2 });
    const id = t.server({}, 'raid1', 'storage', 1);
    const k1 = t.contract(id, { traffic: 5 });
    t.run(3);
    const s = t.s, sim = t.sim;
    s.mode = 'career'; s.stage = 9; s.nextInc = 1e9;
    // A heat wave already takes the slot for major faults.
    s.incidents.h1 = { id: 'h1', k: 'heat', target: 'weather', n: 0, at: 0, until: 1e9, ph: 1, scrub: false, hurt: false };
    const run = (m: number) => { for (let t = 0; t < m; t += 0.5) sim.step(0.5); };
    run(C.GOAL_FAULT_WAIT + 2);
    const first = Object.values(s.incidents).find((i) => i.k === 'ddos')!;
    expect(first).toBeDefined();
    expect(first.target).toBe(k1);
    // It ends spoiled; the next one comes about a goal wait later.
    first.hurt = true;
    run(first.until - s.time + 2);
    expect(Object.values(s.incidents).some((i) => i.k === 'ddos')).toBe(false);
    run(C.GOAL_FAULT_WAIT + 2);
    expect(Object.values(s.incidents).some((i) => i.k === 'ddos')).toBe(true);
  });

  it('are survived by throttling the attacked server, and only the attacked customer counts', () => {
    const t = setup({ capital: 100000 });
    const a = t.server({}, 'raid1', 'web', 1), b = t.server({}, 'raid1', 'web', 2);
    const target = t.contract(a, { traffic: 60, sla: 0.999 }), other = t.contract(b, { traffic: 60, sla: 0.9999 });
    t.run(3);
    const inc = t.sim.spawnIncident('ddos', target, 2)!;
    t.run(3);
    t.cmd({ c: 'throttle', server: a, on: true });
    t.run(inc.until - t.s.time + 2);
    expect(t.s.contracts[target].breach).toBe(false);
    expect(t.s.stats.ddosOk).toBe(1);
    expect(other).toBeDefined();
  });

  it('can be filtered already during the warning', () => {
    const t = setup({ capital: 100000 });
    const a = t.server();
    const target = t.contract(a, { traffic: 60, sla: 0.999 });
    t.run(3);
    const inc = t.sim.spawnIncident('ddos', target, 20)!;
    expect(t.cmd({ c: 'ddos', a: 'scrub' })).toBe(true);
    t.run(inc.until - t.s.time + 2);
    expect(t.s.stats.ddosOk).toBe(1);
  });
});
