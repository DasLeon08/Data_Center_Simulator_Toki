import { describe, expect, it } from 'vitest';
import { C, FIX, SAVE_VERSION, SITES, migrate, rackDef, roomUnlocked, toSave } from '../src/index';
import { setup, type Build } from './helpers';

type T = ReturnType<typeof setup>;
const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });

/** A running server in the pod (power only, enough for heat and failures). */
function podServer(t: T, b: Build = {}, slot = 0): string {
  move(t, FIX.spawn.x, FIX.spawn.z);
  const id = t.build(b);
  move(t, 3.2, 1.4);
  expect(t.cmd({ c: 'grab', id })).toBe(true);
  move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
  expect(t.cmd({ c: 'travel', to: 'see' })).toBe(true);
  const rack = 'see:' + slot;
  if (!t.s.racks[rack]) expect(t.cmd({ c: 'buyRack', room: 'see', slot })).toBe(true);
  const d = rackDef(rack)!;
  move(t, d.x, d.z + 1.2);
  expect(t.cmd({ c: 'rackInsert', rack, u: 1 })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
  expect(t.cmd({ c: 'cableEnd', dev: 'pdu:' + rack })).toBe(true);
  t.cmd({ c: 'power', server: id, on: true });
  t.run(15);
  return id;
}

function pod(): T {
  const t = setup({ capital: 2_000_000 });
  expect(t.cmd({ c: 'buyRoom', room: 'see' })).toBe(false);
  t.s.research.done.push('robots');
  expect(t.cmd({ c: 'buyRoom', room: 'see' })).toBe(true);
  return t;
}

describe('underwater pod', () => {
  it('opens at career stage 14 and needs robots', () => {
    const c = setup({ mode: 'career' });
    c.s.stage = C.SEE_STAGE - 1;
    expect(roomUnlocked(c.s, 'see')).toBe(false);
    c.s.stage = C.SEE_STAGE;
    expect(roomUnlocked(c.s, 'see')).toBe(true);
    pod();
  });

  it('the lake cools a hot server for free, with almost no power for cooling', () => {
    const t = pod();
    const id = podServer(t, { cpus: ['cpu_v8'] });
    expect(t.s.servers[id].pw).toBe('on');
    t.run(120, 1);
    expect(t.s.rooms.see.temp).toBeLessThan(26);
    const p = t.s.power.see;
    expect(p.load - p.itLoad).toBeLessThanOrEqual(Math.ceil(p.itLoad * C.WATER_PUMP) + 1);
  });

  it('only robots swap parts there', () => {
    const t = pod();
    const id = podServer(t);
    t.s.inv.hdd2 = 1;
    move(t, 3.2, 1.4);
    // Hand a spare disk to the player directly and try the swap at the server.
    t.s.servers[id].disks[0].h = 2;
    const pos = rackDef('see:0')!;
    t.cmd({ c: 'take', part: 'hdd2' });
    move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
    t.cmd({ c: 'travel', to: 'see' });
    move(t, pos.x, pos.z + 1.2);
    expect(t.s.players.p1.hold).toBeTruthy();
    expect(t.cmd({ c: 'swap', server: id, i: 0 })).toBe(false);
    expect(t.toasts()).toContain('r.robots_only');
  });

  it('parts fail far less often there', () => {
    const t = pod();
    const id = podServer(t);
    let hits = 0;
    for (let i = 0; i < 200; i++) {
      for (const inc of Object.values(t.s.incidents)) delete t.s.incidents[inc.id];
      t.s.servers[id].disks.forEach((d) => (d.h = 0));
      if (t.sim.spawnIncident('disk')) hits++;
    }
    expect(hits).toBeLessThan(200 * (C.WATER_FAIL + 0.15));
    expect(hits).toBeGreaterThan(0);
  });

  it('a version 16 save gets the pod', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 16;
    delete save.state.power.see; delete save.state.rooms.see; delete save.state.security.access.see;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.power.see.ups).toBe(0);
    expect(m.state.rooms.see.owned).toBe(false);
  });
});
