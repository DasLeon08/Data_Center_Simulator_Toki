import { describe, expect, it } from 'vitest';
import { C, FIX, SAVE_VERSION, SITES, migrate, toSave } from '../src/index';
import { setup } from './helpers';

describe('ransomware', () => {
  it('can be stopped in time, and otherwise is restored from a backup', () => {
    const t = setup({ capital: 100000 });
    const id = t.server();
    t.contract(id);
    t.run(3);
    // Locked in time: nothing happens.
    const a = t.sim.spawnIncident('ransom', id, 30)!;
    expect(t.cmd({ c: 'secure', server: id })).toBe(true);
    expect(t.s.incidents[a.id]).toBeUndefined();
    // Not locked: the data is encrypted and the contract goes down.
    t.sim.spawnIncident('ransom', id, 2);
    t.run(3);
    const sv = t.s.servers[id];
    expect(sv.enc).toBe(true);
    t.run(2);
    expect(Object.values(t.s.contracts)[0].up).toBe(false);
    expect(t.cmd({ c: 'restore', server: id, how: 'backup' })).toBe(false);
    const bk = t.server({ disks: ['hdd2', 'hdd2'] }, 'raid1', 'backup', 2);
    expect(t.s.servers[bk].online).toBe(true);
    expect(t.cmd({ c: 'restore', server: id, how: 'backup' })).toBe(true);
    t.run(C.RESTORE + 2);
    expect(sv.enc).toBe(false);
    expect(sv.svc).toBe('web');
    t.run(2);
    expect(Object.values(t.s.contracts)[0].up).toBe(true);
  });

  it('is blocked by the security subscription, and can be wiped away without a backup', () => {
    const t = setup({ capital: 100000 });
    const id = t.server();
    t.contract(id);
    t.run(2);
    expect(t.cmd({ c: 'security', what: 'sub' })).toBe(false);
    t.s.research.done.push('security');
    expect(t.cmd({ c: 'security', what: 'sub' })).toBe(true);
    t.sim.spawnIncident('ransom', id, 2);
    t.run(3);
    expect(t.s.servers[id].enc).toBeFalsy();
    expect(t.toasts()).toContain('i.ransomBlocked');
    t.cmd({ c: 'security', what: 'unsub' });
    t.sim.spawnIncident('ransom', id, 2);
    t.run(3);
    expect(t.s.servers[id].enc).toBe(true);
    expect(t.cmd({ c: 'restore', server: id, how: 'wipe' })).toBe(true);
    expect(t.s.servers[id].enc).toBe(false);
    expect(t.s.servers[id].os).toBeNull();
  });
});

describe('burglars', () => {
  it('walk to the store, take parts and leave, unless someone comes close', () => {
    const t = setup();
    t.s.inv.hdd2 = 20; t.s.inv.cpu_v8 = 5;
    const worth = () => (t.s.inv.hdd2 ?? 0) * 60 + (t.s.inv.cpu_v8 ?? 0) * 240;
    const before = worth();
    t.cmd({ c: 'move', x: 20, z: 15, yaw: 0, pitch: 0 });
    t.sim.spawnIncident('thief', 'hq', 2);
    t.run(3);
    expect(t.s.intruder).not.toBeNull();
    t.run(C.THEFT_TIME + 20);
    expect(worth()).toBeLessThan(before);
    expect(t.toasts()).toContain('t.stolen');
    t.run(30);
    expect(t.s.intruder).toBeNull();
    // A player at the store: the next one runs away with nothing.
    const now = worth();
    t.cmd({ c: 'move', x: FIX.bench.x, z: FIX.bench.z + 1.2, yaw: 0, pitch: 0 });
    t.sim.spawnIncident('thief', 'hq', 2);
    t.run(3 + C.THEFT_TIME + 30);
    expect(worth()).toBe(now);
    expect(t.toasts()).toContain('t.thiefFled');
    expect(SITES.hq.arrive).toBeDefined();
  });

  it('stay out of buildings with access control', () => {
    const t = setup({ capital: 100000 });
    t.s.inv.hdd2 = 20;
    t.s.research.done.push('security');
    expect(t.cmd({ c: 'security', what: 'access', site: 'hq' })).toBe(true);
    expect(t.sim.spawnIncident('thief')).toBeNull();
  });
});

describe('saves', () => {
  it('upgrade from format 6 without protection and without rushes', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 6;
    for (const k of ['security', 'intruder', 'events', 'tenders', 'nextEvent', 'nextTender']) delete save.state[k];
    delete save.state.ai.offers; delete save.state.ai.jobs;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.security.sub).toBe(false);
    expect(m.state.events).toEqual([]);
    expect(m.state.ai.jobs).toEqual([]);
  });
});
