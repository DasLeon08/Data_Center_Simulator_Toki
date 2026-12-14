import { describe, expect, it } from 'vitest';
import { Sim, newGame } from '../src/index';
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

  it('come again soon while a career goal needs one, even with a broken cooling unit waiting for repair', () => {
    const s = newGame({ mode: 'career', diff: 2, seed: 3 });
    const sim = new Sim(s);
    sim.addPlayer('p1', 'P');
    s.stage = 9;
    for (const k of ['disk', 'psu', 'fan', 'cooling', 'outage', 'ddos', 'thief', 'ransom']) s.ach.push('seen:' + k);
    // A running web contract on a running server, and a cooling unit that failed and was never repaired.
    s.contracts.k1 = { id: 'k1', cust: 'X', req: { svc: 'web' }, sla: 0.99, pay: 10, days: 9, traffic: 5, tier: 1, start: 0, end: 1e9, server: null, server2: null, grace: 0, D: 0, breach: false, earned: 0, ddos: 1, up: true };
    s.rooms.closet.coolBad = 2;
    s.incidents.c1 = { id: 'c1', k: 'cooling', target: 'closet', n: 0, at: 0, until: 0, ph: 1, scrub: false, hurt: false };
    const kinds: string[] = [];
    for (let i = 0; i < 40; i++) {
      const k = (sim as unknown as { chooseIncident(): string | null }).chooseIncident();
      if (k) kinds.push(k);
    }
    expect(kinds.filter((k) => k === 'ddos').length).toBeGreaterThan(10);
  });
});
