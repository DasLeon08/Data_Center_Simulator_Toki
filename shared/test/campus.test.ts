import { describe, expect, it } from 'vitest';
import { C, LIQUID_LEVELS, PDU_LEVELS, SAVE_VERSION, migrate, rackDef, roomUnlocked, toSave } from '../src/index';
import { setup, type Build } from './helpers';

const big: Build = { case: 'case4g', mb: 'mb_g8', cpus: ['cpu_a32', 'cpu_a32'], ram: ['ram5_64', 'ram5_64'], psu: 'psu6500r', nic: null, gpus: Array(8).fill('gpu80') };

/** Buys the second site and the campus, a rack in it, and puts a big GPU server into the rack with power. */
function campusGame() {
  const t = setup({ capital: 5_000_000 });
  t.s.research.done.push('gpu', 'ai', 'gpu2', 'pdu2', 'liquid', 'platform2', 'dual', 'chassis4u', 'remote');
  expect(t.cmd({ c: 'buyRoom', room: 'campus' })).toBe(false);
  expect(t.cmd({ c: 'buyRoom', room: 'dc2' })).toBe(true);
  expect(t.cmd({ c: 'buyRoom', room: 'campus' })).toBe(true);
  expect(t.cmd({ c: 'buyRack', room: 'campus', slot: 0 })).toBe(true);
  const id = t.build(big);
  expect(t.cmd({ c: 'grab', id })).toBe(true);
  const d = rackDef('campus:0')!;
  const pl = t.s.players.p1;
  pl.x = d.x; pl.z = d.z + 1.2;
  expect(t.cmd({ c: 'rackInsert', rack: 'campus:0', u: 1 })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
  expect(t.cmd({ c: 'cableEnd', dev: 'pdu:campus:0' })).toBe(true);
  return { t, id };
}

describe('AI campus', () => {
  it('opens at the end of the career and needs the second site', () => {
    const t = setup({ mode: 'career' });
    t.s.stage = C.CAMPUS_STAGE - 1;
    expect(roomUnlocked(t.s, 'campus')).toBe(false);
    t.s.stage = C.CAMPUS_STAGE;
    expect(roomUnlocked(t.s, 'campus')).toBe(true);
    expect(roomUnlocked(setup().s, 'campus')).toBe(true);
  });

  it('racks come with the largest power strip and liquid cooling, the room with air cooling', () => {
    const { t } = campusGame();
    const r = t.s.racks['campus:0'];
    expect(r.pdu).toBe(PDU_LEVELS.length - 1);
    expect(r.liq).toBe(LIQUID_LEVELS.length - 1);
    expect(t.s.rooms.campus.cool).toBe(C.CAMPUS_COOL);
    expect(t.cmd({ c: 'upgrade', what: 'pdu', target: 'campus:0' })).toBe(false);
  });

  it('runs only AI services', () => {
    const { t, id } = campusGame();
    t.cmd({ c: 'power', server: id, on: true });
    t.run(15);
    expect(t.s.servers[id].pw).toBe('on');
    t.cmd({ c: 'setRaid', server: id, level: 'raid1' });
    t.run(10);
    t.cmd({ c: 'installOs', server: id, os: 'linux' });
    t.run(26);
    expect(t.cmd({ c: 'installSvc', server: id, svc: 'web' })).toBe(false);
    expect(t.cmd({ c: 'installSvc', server: id, svc: 'train' })).toBe(true);
  });

  it('keeps its power through a power cut at the second site', () => {
    const { t, id } = campusGame();
    t.cmd({ c: 'power', server: id, on: true });
    t.run(15);
    expect(t.s.servers[id].pw).toBe('on');
    const inc = t.sim.spawnIncident('outage', 'dc2', 1);
    expect(inc).toBeTruthy();
    t.run(5);
    expect(t.s.power.dc2.grid).toBe(false);
    expect(t.s.servers[id].pw).toBe('on');
    expect(t.s.servers[id].hasPw).toBe(true);
  });

  it('a version 9 save gets the campus room', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 9;
    delete save.state.rooms.campus;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.rooms.campus.owned).toBe(false);
  });
});
