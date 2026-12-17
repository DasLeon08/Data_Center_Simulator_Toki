import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, migrate, toSave } from '../src/index';
import { setup } from './helpers';

function accept(t: ReturnType<typeof setup>, svc: 'web' | 'db', cores = 2): string {
  const id = 'o' + t.s.nid++;
  t.s.offers[id] = { id, cust: 'Kunde ' + id, req: { svc, cores, ram: 2 }, sla: 0.99, pay: 30, days: 3, traffic: 5, exp: 1e9, tier: 1 };
  t.cmd({ c: 'accept', offer: id });
  return Object.keys(t.s.contracts).at(-1)!;
}

describe('automatic assignment', () => {
  it('is off by default and leaves contracts alone', () => {
    const t = setup();
    t.server({ cpus: ['cpu_v8'] });
    const cid = accept(t, 'web');
    t.run(3);
    expect(t.s.contracts[cid].server).toBeNull();
  });

  it('gives a new contract a fitting server of its service, the fuller one first', () => {
    const t = setup();
    const a = t.server({ cpus: ['cpu_v8'], ram: ['ram4_16'] }, 'raid1', 'web', 1);
    const b = t.server({ cpus: ['cpu_v8'], ram: ['ram4_16'] }, 'raid1', 'web', 2);
    expect(t.cmd({ c: 'autoAssign', on: true })).toBe(true);
    const first = accept(t, 'web', 4);
    t.run(2);
    const s1 = t.s.contracts[first].server;
    expect([a, b]).toContain(s1);
    const second = accept(t, 'web', 2);
    t.run(2);
    // The second goes to the server that already has work and still has room.
    expect(t.s.contracts[second].server).toBe(s1);
    expect(t.toasts()).toContain('t.autoAssigned');
  });

  it('does not use a server of another service or one that is full', () => {
    const t = setup();
    t.server({ cpus: ['cpu_v4'] }, 'raid1', 'web', 1);
    t.cmd({ c: 'autoAssign', on: true });
    const db = accept(t, 'db');
    const big = accept(t, 'web', 64);
    t.run(3);
    expect(t.s.contracts[db].server).toBeNull();
    expect(t.s.contracts[big].server).toBeNull();
  });

  it('a version 17 save gets the switch off', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 17;
    delete save.state.autoAssign;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.autoAssign).toBe(false);
  });
});
