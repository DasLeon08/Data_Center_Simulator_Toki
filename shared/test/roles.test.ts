// Roles in co-op (10.3): a small advantage for what each person does, only while at least two play.
import { describe, expect, it } from 'vitest';
import { C, ROLE_JOB, ROLE_PAY, ROLE_RES, ROLE_SHIP, rolesOn } from '../src/index';
import { setup } from './helpers';

const coop = () => {
  const t = setup({ capital: 500_000 });
  t.sim.addPlayer('p2', 'Zweite');
  return t;
};

describe('co-op roles', () => {
  it('can be taken and dropped; only known roles', () => {
    const t = coop();
    expect(t.cmd({ c: 'role', role: 'tech' })).toBe(true);
    expect(t.s.players.p1.role).toBe('tech');
    expect(t.cmd({ c: 'role', role: 'boss' as never })).toBe(false);
    expect(t.s.players.p1.role).toBe('tech');
    expect(t.cmd({ c: 'role', role: null })).toBe(true);
    expect(t.s.players.p1.role).toBeNull();
  });

  it('count only with two or more online', () => {
    const t = setup({ capital: 500_000 });
    expect(rolesOn(t.s)).toBe(false);
    t.cmd({ c: 'role', role: 'logi' });
    const solo = t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false });
    expect(solo).toBe(true);
    expect(Object.values(t.s.orders)[0].eta - t.s.time).toBe(C.DELIVERY);
    const u = coop();
    expect(rolesOn(u.s)).toBe(true);
    u.s.players.p2.on = false;
    expect(rolesOn(u.s)).toBe(false);
  });

  it('logistics: orders arrive sooner', () => {
    const t = coop();
    t.cmd({ c: 'role', role: 'logi' });
    expect(t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false })).toBe(true);
    expect(Object.values(t.s.orders)[0].eta - t.s.time).toBe(Math.round(C.DELIVERY * ROLE_SHIP));
  });

  it('tech: setups one starts are quicker', () => {
    const t = coop();
    const id = t.server();
    expect(t.cmd({ c: 'installSvc', server: id, svc: 'db' })).toBe(true);
    const plain = t.s.servers[id].job!.total;
    t.run(plain + 5);
    t.cmd({ c: 'role', role: 'tech' });
    expect(t.cmd({ c: 'installSvc', server: id, svc: 'web' })).toBe(true);
    expect(t.s.servers[id].job!.total).toBe(Math.round(plain * ROLE_JOB));
  });

  it('sales: contracts one accepts pay more; the other person accepts as usual', () => {
    const t = coop();
    t.cmd({ c: 'role', role: 'sales' });
    const add = (id: string) => { t.s.offers[id] = { id, cust: 'Test', req: { svc: 'web', cores: 1, ram: 1 }, sla: 0.99, pay: 100, days: 3, traffic: 1, exp: 1e9, tier: 1 } as never; };
    add('o1'); add('o2');
    expect(t.cmd({ c: 'accept', offer: 'o1' })).toBe(true);
    expect(t.cmd({ c: 'accept', offer: 'o2' }, 'p2')).toBe(true);
    const pays = Object.values(t.s.contracts).map((c) => c.pay).sort((a, b) => a - b);
    expect(pays).toEqual([100, 100 * ROLE_PAY]);
  });

  it('research: the team researches faster while somebody with it plays, once only', () => {
    const left = (roles: [string | null, string | null]) => {
      const t = coop();
      t.cmd({ c: 'role', role: roles[0] as never }); t.cmd({ c: 'role', role: roles[1] as never }, 'p2');
      t.cmd({ c: 'research', id: 'ram32' });
      const before = t.s.research.cur!.left;
      t.run(60);
      return before - t.s.research.cur!.left;
    };
    const base = left([null, null]);
    expect(left(['lab', null]) / base).toBeCloseTo(ROLE_RES, 2);
    expect(left(['lab', 'lab']) / base).toBeCloseTo(ROLE_RES, 2);
  });
});
