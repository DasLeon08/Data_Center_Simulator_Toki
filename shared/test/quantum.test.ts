import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, makeQJob, migrate, qpuQuality, toSave } from '../src/index';
import { setup } from './helpers';

function qGame() {
  const t = setup({ capital: 5_000_000 });
  t.s.research.done.push('quantum');
  expect(t.cmd({ c: 'buyQpu', room: 'closet', slot: 1 })).toBe(true);
  return t;
}

describe('quantum computer', () => {
  it('needs the research, a free place, and comes at most twice', () => {
    const t = setup({ capital: 5_000_000 });
    expect(t.cmd({ c: 'buyQpu', room: 'closet', slot: 1 })).toBe(false);
    t.s.research.done.push('quantum');
    expect(t.cmd({ c: 'buyQpu', room: 'closet', slot: 0 })).toBe(false); // the start rack stands there
    expect(t.cmd({ c: 'buyQpu', room: 'closet', slot: 1 })).toBe(true);
    expect(t.cmd({ c: 'buyRack', room: 'closet', slot: 1 })).toBe(false);
    t.cmd({ c: 'buyRoom', room: 'roomA' });
    expect(t.cmd({ c: 'buyQpu', room: 'roomA', slot: 0 })).toBe(true);
    expect(t.cmd({ c: 'buyQpu', room: 'roomA', slot: 1 })).toBe(false);
  });

  it('cools down first, then works through a job and pays', () => {
    const t = qGame();
    const q = t.s.qpus['closet:1'];
    t.run(10);
    expect(q.cold).toBeGreaterThan(0);
    expect(q.cold).toBeLessThan(1);
    expect(q.draw).toBe(C.QPU_COOL_W);
    t.run(C.QPU_COOL, 1);
    expect(q.cold).toBe(1);
    expect(q.draw).toBe(C.QPU_W);
    expect(t.toasts()).toContain('t.qpuReady');
    // The small closet gets warm with it; keep it cool for this test.
    t.s.quantum.offers.push({ ...makeQJob(t.s, 'qx'), need: 60 });
    expect(t.cmd({ c: 'qAccept', id: 'qx' })).toBe(true);
    const money = t.s.money;
    for (let i = 0; i < 90; i++) { t.s.rooms.closet.temp = 22; t.run(1, 0.5); }
    expect(t.s.quantum.jobs).toHaveLength(0);
    expect(t.s.stats.qjobs).toBe(1);
    expect(t.s.money).toBeGreaterThan(money);
    expect(t.toasts()).toContain('t.qDone');
  });

  it('warms up quickly without power, and is slow in a warm room', () => {
    const t = qGame();
    const q = t.s.qpus['closet:1'];
    q.cold = 1;
    t.run(1);
    expect(q.draw).toBe(C.QPU_W);
    expect(t.sim.spawnIncident('outage', 'hq', 0)).toBeTruthy();
    t.run(3);
    expect(t.s.power.hq.grid).toBe(false);
    expect(q.draw).toBe(0);
    expect(q.cold).toBeLessThan(1);
    expect(t.toasts()).toContain('t.qpuWarm');
    expect(qpuQuality(22)).toBe(1);
    expect(qpuQuality(28)).toBeLessThan(1);
    expect(qpuQuality(40)).toBe(0.3);
  });

  it('warns when a power cut is announced and there is no UPS', () => {
    const t = qGame();
    expect(t.sim.spawnIncident('outage', 'hq', 60)).toBeTruthy();
    t.run(1);
    expect(t.toasts()).toContain('t.qpuRisk');
  });

  it('a late job costs a quarter of its pay', () => {
    const t = qGame();
    t.s.quantum.offers.push({ ...makeQJob(t.s, 'qy'), need: 500 });
    t.cmd({ c: 'qAccept', id: 'qy' });
    const j = t.s.quantum.jobs[0];
    j.due = t.s.time + 1;
    const money = t.s.money;
    t.run(2);
    expect(t.s.quantum.jobs).toHaveLength(0);
    expect(money - t.s.money).toBeGreaterThanOrEqual(Math.round(j.pay * 0.25) - 50);
    expect(t.toasts()).toContain('t.qLate');
  });

  it('a version 11 save gets no quantum computers', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 11;
    delete save.state.qpus; delete save.state.quantum; delete save.state.stats.qjobs;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.qpus).toEqual({});
    expect(m.state.quantum.jobs).toEqual([]);
  });
});
