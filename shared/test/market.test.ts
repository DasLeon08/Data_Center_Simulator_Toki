import { describe, expect, it } from 'vitest';
import { C, makeTender, rushFor } from '../src/index';
import { setup } from './helpers';

describe('customer rushes', () => {
  it('are announced a day ahead, bring traffic and better pay, and forgive slowdowns', () => {
    const t = setup({ capital: 100000 });
    const id = t.server();
    const cid = t.contract(id, { traffic: 100, pay: 60 });
    const db = t.server({}, 'raid1', 'db', 2);
    const other = t.contract(db, { traffic: 60, pay: 60 });
    t.run(3);
    const wan0 = t.s.infra.wan, rate0 = t.s.rate;
    t.s.nextEvent = t.s.time;
    t.run(1);
    // The kind is drawn at random; this test looks at a web rush.
    const ev = t.s.events[0];
    expect(ev).toBeDefined();
    Object.assign(ev, { k: 'shop', svc: 'web', mult: 3, bonus: 1.5 });
    expect(ev.at - t.s.time).toBeGreaterThan(C.DAY - 5);
    expect(t.toasts()).toContain('t.rushAnnounced');
    t.run(ev.at - t.s.time + 2);
    expect(rushFor(t.s, 'web')).toBeDefined();
    expect(t.s.infra.wan).toBeCloseTo(wan0 + 100 * (ev.mult - 1), -1);
    // The 200 Mbit/s uplink cannot carry three times the traffic: slower, but no downtime is counted -
    // not for the rushing service, and not for the others that share the uplink.
    const D = t.s.contracts[cid].D, Dother = t.s.contracts[other].D;
    t.run(20);
    expect(t.s.contracts[cid].D).toBe(D);
    expect(t.s.contracts[other].D).toBe(Dother);
    expect(t.s.rate).not.toBe(rate0);
    t.run(ev.until - t.s.time + 2);
    expect(rushFor(t.s, 'web')).toBeUndefined();
    expect(t.s.events.length).toBe(0);
    expect(t.toasts()).toContain('t.rushEnd');
  });
});

describe('tenders', () => {
  it('need reputation, give time to prepare and pay a bonus when every server runs in time', () => {
    const t = setup({ capital: 1_000_000 });
    t.s.rep = 5;
    t.s.time += 1;
    const tn = makeTender(t.s, 'n1')!;
    // A small requirement, so the test servers fit.
    tn.req = { svc: 'web', cores: 4, ram: 8 }; tn.traffic = 5; tn.n = 3;
    t.s.tenders[tn.id] = tn;
    expect(t.cmd({ c: 'tender', id: tn.id, accept: true })).toBe(false);
    t.s.rep = 90;
    const rep = 90;
    expect(t.cmd({ c: 'tender', id: tn.id, accept: true })).toBe(true);
    expect(tn.contracts!.length).toBe(tn.n);
    const cs = tn.contracts!.map((id) => t.s.contracts[id]);
    expect(cs.every((c) => c.grace === tn.due && c.grp === tn.id)).toBe(true);
    const money = t.s.money;
    for (let i = 0; i < tn.n; i++) {
      const id = t.server({}, 'raid1', 'web', 1 + i);
      expect(t.cmd({ c: 'assign', contract: cs[i].id, server: id })).toBe(true);
    }
    t.run(3);
    expect(cs.every((c) => c.up)).toBe(true);
    expect(tn.done).toBe(true);
    expect(t.toasts()).toContain('t.tenderDone');
    expect(t.s.money - money).toBeGreaterThan(tn.bonus * 0.5);
    expect(t.s.rep).toBeGreaterThanOrEqual(rep);
  });

  it('let the bonus go when the time runs out, and can be declined', () => {
    const t = setup();
    t.s.rep = 90;
    const tn = makeTender(t.s, 'n1')!;
    t.s.tenders[tn.id] = tn;
    t.cmd({ c: 'tender', id: tn.id, accept: true });
    t.run(tn.prep + 2, 1);
    expect(tn.done).toBe(true);
    expect(t.toasts()).toContain('t.tenderLate');
    const tn2 = makeTender(t.s, 'n2')!;
    t.s.tenders[tn2.id] = tn2;
    expect(t.cmd({ c: 'tender', id: tn2.id, accept: false })).toBe(true);
    expect(t.s.tenders.n2).toBeUndefined();
  });
});
