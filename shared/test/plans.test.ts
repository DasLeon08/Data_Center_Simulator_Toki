import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, migrate, planParts, toSave } from '../src/index';
import { setup } from './helpers';

describe('blueprints', () => {
  it('save a server with its setup and build copies from the store that set themselves up', () => {
    const t = setup({ capital: 100000 });
    const src = t.server({}, 'raid1', 'db', 1);
    expect(t.cmd({ c: 'planSave', server: src, name: 'DB klein', setup: true })).toBe(true);
    const plan = Object.values(t.s.plans)[0];
    expect(plan.name).toBe('DB klein');
    expect(plan.raid).toBe('raid1');
    expect(plan.svc).toBe('db');
    // Without the parts in the store nothing is built.
    expect(t.cmd({ c: 'planBuild', id: plan.id, slot: 0 })).toBe(false);
    for (const [p, n] of Object.entries(planParts(plan))) t.s.inv[p] = (t.s.inv[p] ?? 0) + n;
    const before = new Set(Object.keys(t.s.servers));
    expect(t.cmd({ c: 'planBuild', id: plan.id, slot: 0 })).toBe(true);
    const id = Object.keys(t.s.servers).find((k) => !before.has(k))!;
    const sv = t.s.servers[id];
    expect(sv.loc.t).toBe('bench');
    expect(sv.disks.map((d) => d.p)).toEqual(['hdd2', 'hdd2']);
    expect(Object.entries(planParts(plan)).every(([p]) => (t.s.inv[p] ?? 0) === 0)).toBe(true);
    // Racked and switched on, it sets up RAID, system and service by itself.
    t.rackIt(id, 2);
    t.cmd({ c: 'power', server: id, on: true });
    t.run(15 + C.JOB_RAID + C.JOB_OS + C.JOB_SVC + 5);
    expect(sv.raid).toBe('raid1');
    expect(sv.os).toBe('linux');
    expect(sv.svc).toBe('db');
    expect(sv.auto).toBeNull();
    expect(t.toasts()).toContain('t.autoDone');
  });

  it('are limited, can be deleted, and a manual setup ends the automatic one', () => {
    const t = setup({ capital: 100000 });
    const src = t.server();
    for (let i = 0; i < C.MAX_PLANS; i++) expect(t.cmd({ c: 'planSave', server: src, name: 'P' + i, setup: false })).toBe(true);
    expect(t.cmd({ c: 'planSave', server: src, name: 'zu viel', setup: false })).toBe(false);
    const first = Object.keys(t.s.plans)[0];
    expect(t.cmd({ c: 'planDel', id: first })).toBe(true);
    expect(Object.keys(t.s.plans).length).toBe(C.MAX_PLANS - 1);
    const sv = t.s.servers[src];
    sv.auto = { raid: 'raid1', os: 'linux', svc: 'game' };
    t.cmd({ c: 'installSvc', server: src, svc: 'web' });
    expect(sv.auto).toBeNull();
  });

  it('come with save format 5, and older saves get card health and an empty list', () => {
    const t = setup();
    const id = t.server();
    t.s.servers[id].gpus = ['gpu16'];
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 4;
    delete save.state.plans;
    for (const sv of Object.values(save.state.servers) as Record<string, unknown>[]) delete sv.gpuH;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.plans).toEqual({});
    expect(m.state.servers[id].gpuH).toEqual([0]);
  });
});
