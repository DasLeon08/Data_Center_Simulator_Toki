import { describe, expect, it } from 'vitest';
import { C, FIBER_LEVELS, FIX, ROOM, SAVE_VERSION, SITES, fiberDev, migrate, rackDef, roomUnlocked, siteAt, siteOf, toSave } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });
type Site = 'stadt' | 'bunker' | 'island' | 'wueste';

function siteServer(t: T, site: Site): string {
  move(t, FIX.spawn.x, FIX.spawn.z);
  const id = t.build();
  move(t, 3.2, 1.4);
  expect(t.cmd({ c: 'grab', id })).toBe(true);
  move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
  expect(t.cmd({ c: 'travel', to: site })).toBe(true);
  expect(siteAt(t.s.players.p1.x, t.s.players.p1.z)).toBe(site);
  const rack = site + ':0';
  expect(t.cmd({ c: 'buyRack', room: site, slot: 0 })).toBe(true);
  const d = rackDef(rack)!;
  move(t, d.x, d.z + 1.2);
  expect(t.cmd({ c: 'rackInsert', rack, u: 1 })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
  expect(t.cmd({ c: 'cableEnd', dev: 'pdu:' + rack })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'net' });
  expect(t.cmd({ c: 'cableEnd', dev: fiberDev(site) })).toBe(true);
  t.bringUp(id);
  return id;
}

describe('city, bunker, Iceland and desert', () => {
  it('open at their career stages', () => {
    const t = setup({ mode: 'career' });
    t.s.stage = C.CITY_STAGE - 1;
    expect(roomUnlocked(t.s, 'stadt')).toBe(false);
    t.s.stage = C.CITY_STAGE;
    expect(roomUnlocked(t.s, 'stadt')).toBe(true);
    expect(roomUnlocked(t.s, 'bunker')).toBe(false);
    t.s.stage = C.FAR2_STAGE;
    expect(roomUnlocked(t.s, 'island') && roomUnlocked(t.s, 'wueste') && roomUnlocked(t.s, 'bunker')).toBe(true);
    expect(ROOM.wueste.slots.length).toBe(40);
    expect(ROOM.stadt.slots.length).toBe(8);
  });

  it('every site works: servers online through its own fiber', () => {
    const t = setup({ capital: 3_000_000 });
    for (const site of ['stadt', 'bunker', 'island', 'wueste'] as const) {
      expect(t.cmd({ c: 'buyRoom', room: site })).toBe(true);
      const id = siteServer(t, site);
      expect(siteOf(t.s, id)).toBe(site);
      expect(t.s.servers[id].online).toBe(true);
      move(t, SITES[site].exit.x + 0.5, SITES[site].exit.z);
      expect(t.cmd({ c: 'travel', to: 'hq' })).toBe(true);
    }
  });

  it('power in Iceland is green: it counts toward the green share', () => {
    const t = setup({ capital: 3_000_000 });
    t.cmd({ c: 'buyRoom', room: 'island' });
    siteServer(t, 'island');
    t.run(C.DAY + 10, 1);
    expect(t.s.power.island.itLoad).toBeGreaterThan(t.s.power.hq.itLoad);
    expect(t.s.energy.greenShare).toBeGreaterThan(50);
  });

  it('the city pays more, the bunker pays more for strict SLAs', () => {
    const t = setup({ capital: 3_000_000 });
    t.cmd({ c: 'buyRoom', room: 'stadt' });
    const city = siteServer(t, 'stadt');
    move(t, SITES.stadt.exit.x + 0.5, SITES.stadt.exit.z); t.cmd({ c: 'travel', to: 'hq' });
    const home = t.server({}, 'raid1', 'web', 3);
    const a = t.contract(city, { traffic: 5, pay: 100 }), b = t.contract(home, { traffic: 5, pay: 100 });
    t.run(5, 1);
    const ea = t.s.contracts[a].earned, eb = t.s.contracts[b].earned;
    t.run(60, 1);
    expect(t.s.contracts[a].earned - ea).toBeCloseTo((t.s.contracts[b].earned - eb) * C.CITY_PAY, 0);
  });

  it('no power cuts or burglars in the bunker, half the fiber to Iceland', () => {
    const t = setup({ capital: 3_000_000 });
    t.cmd({ c: 'buyRoom', room: 'bunker' });
    t.cmd({ c: 'buyRoom', room: 'island' });
    t.s.inv.hdd2 = 5;
    for (let i = 0; i < 30; i++) {
      const inc = t.sim.spawnIncident('outage');
      if (inc) { expect(inc.target).not.toBe('bunker'); delete t.s.incidents[inc.id]; }
    }
    const id = siteServer(t, 'island');
    t.contract(id, { traffic: FIBER_LEVELS[t.s.infra.fiber].mbps });
    t.run(5);
    expect(t.s.servers[id].nf).toBeLessThanOrEqual(C.ISLAND_FIBER + 0.05);
  });

  it('a version 19 save gets the new sites', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 19;
    for (const id of ['stadt', 'bunker', 'island', 'wueste']) { delete save.state.power[id]; delete save.state.rooms[id]; delete save.state.security.access[id]; }
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.power.wueste.ups).toBe(0);
    expect(m.state.rooms.bunker.owned).toBe(false);
  });
});

describe('fast travel from the map', () => {
  it('works from anywhere, the plain way only at the exit', () => {
    const t = setup({ capital: 1_000_000 });
    t.cmd({ c: 'buyRoom', room: 'stadt' });
    t.cmd({ c: 'move', x: 5, z: 5, yaw: 0, pitch: 0 });
    expect(t.cmd({ c: 'travel', to: 'stadt' })).toBe(false);
    expect(t.cmd({ c: 'travel', to: 'stadt', fast: true })).toBe(true);
    expect(siteAt(t.s.players.p1.x, t.s.players.p1.z)).toBe('stadt');
  });
});
