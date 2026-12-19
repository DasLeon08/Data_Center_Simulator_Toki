import { describe, expect, it } from 'vitest';
import { C, makeEvent, makeOffer, makeTender, reqFor, servicesUnlocked } from '../src/index';
import { setup } from './helpers';

describe('e-mail hosting', () => {
  it('starts at career stage 5, streaming at stage 7', () => {
    const t = setup({ mode: 'career' });
    t.s.stage = 4;
    expect(servicesUnlocked(t.s)).not.toContain('mail');
    t.s.stage = 5;
    expect(servicesUnlocked(t.s)).toContain('mail');
    expect(servicesUnlocked(t.s)).not.toContain('stream');
    t.s.stage = 7;
    expect(servicesUnlocked(t.s)).toContain('stream');
    expect(servicesUnlocked(setup().s)).toEqual(expect.arrayContaining(['mail', 'stream']));
  });

  it('several small customers share one server', () => {
    const t = setup();
    const sv = t.server({ cpus: ['cpu_v4'], ram: ['ram4_8'] }, 'raid1', 'mail');
    expect(t.s.servers[sv].svc).toBe('mail');
    const ids = [0, 1, 2, 3].map(() => {
      const id = 'o' + t.s.nid++;
      t.s.offers[id] = { id, cust: 'Bäckerei', req: { ...reqFor('mail', 1).req }, sla: 0.99, pay: 6, days: 10, traffic: 2, exp: 1e9, tier: 1 };
      t.cmd({ c: 'accept', offer: id });
      const cid = Object.keys(t.s.contracts).at(-1)!;
      expect(t.cmd({ c: 'assign', contract: cid, server: sv })).toBe(true);
      return cid;
    });
    t.run(5);
    expect(ids.every((id) => t.s.contracts[id].up)).toBe(true);
    expect(t.s.servers[sv].contracts).toHaveLength(4);
  });

  it('customers renew on their own and stay on the server', () => {
    const t = setup();
    const sv = t.server({}, 'raid1', 'mail');
    const id = 'o' + t.s.nid++;
    t.s.offers[id] = { id, cust: 'Garage Muster', req: { ...reqFor('mail', 1).req }, sla: 0.99, pay: 20, days: 1, traffic: 2, exp: 1e9, tier: 1 };
    t.cmd({ c: 'accept', offer: id });
    const cid = Object.keys(t.s.contracts).at(-1)!;
    t.cmd({ c: 'assign', contract: cid, server: sv });
    t.run(C.DAY + 20, 1);
    expect(t.s.contracts[cid]).toBeUndefined();
    const next = Object.values(t.s.contracts).find((c) => c.cust === 'Garage Muster');
    expect(next).toBeDefined();
    expect(next!.server).toBe(sv);
    expect(next!.pay).toBeGreaterThan(20);
    expect(t.toasts()).toContain('t.mailRenewed');
    expect(Object.values(t.s.offers).some((o) => o.cust === 'Garage Muster')).toBe(false);
  });

  it('pays less than a full server, for longer', () => {
    const t = setup();
    t.s.rep = 50;
    const mail = Array.from({ length: 40 }, (_, i) => makeOffer(t.s, 'm' + i, { svc: 'mail', tier: 2 }));
    const web = Array.from({ length: 40 }, (_, i) => makeOffer(t.s, 'w' + i, { svc: 'web', tier: 2 }));
    const avg = (l: { pay: number }[]) => l.reduce((a, o) => a + o.pay, 0) / l.length;
    const days = (l: { days: number }[]) => l.reduce((a, o) => a + o.days, 0) / l.length;
    expect(avg(mail)).toBeLessThan(avg(web) * 0.6);
    expect(days(mail)).toBeGreaterThan(days(web) * 1.5);
    // No tenders for mail.
    for (let i = 0; i < 30; i++) expect(makeTender(t.s, 'n' + i)?.req.svc).not.toBe('mail');
  });
});

describe('video streaming', () => {
  it('needs bandwidth and storage, and gets its own rush', () => {
    const { req, traffic } = reqFor('stream', 4);
    expect(req.tb).toBeGreaterThanOrEqual(20);
    expect(traffic).toBeGreaterThan(reqFor('web', 4).traffic);
    const t = setup();
    const kinds = new Set(Array.from({ length: 400 }, (_, i) => makeEvent(t.s, 'e' + i)?.k));
    expect(kinds).toContain('final');
  });

  it('runs on Linux only', () => {
    const t = setup();
    const sv = t.build();
    t.rackIt(sv);
    t.cmd({ c: 'power', server: sv, on: true });
    t.run(15);
    t.cmd({ c: 'setRaid', server: sv, level: 'raid1' });
    t.run(10);
    t.s.money = 1e6;
    t.cmd({ c: 'installOs', server: sv, os: 'windows' });
    t.run(26);
    expect(t.cmd({ c: 'installSvc', server: sv, svc: 'stream' })).toBe(false);
    expect(t.cmd({ c: 'installSvc', server: sv, svc: 'mail' })).toBe(true);
  });
});
