// The third row of sites (6.7): the harbour and the mountain station.
import { describe, expect, it } from 'vitest';
import { C, FIX, REMOTE, ROOM, SAVE_VERSION, SITES, SITE_CLIMATE, SITE_IDS, TWINS, fiberDev, migrate, rackDef, roomUnlocked, siteAt, siteOf, toSave } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });

function siteServer(t: T, site: 'hafen' | 'alpen' | 'arktis' | 'tropen'): string {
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

describe('the third row: harbour, mountain station, arctic and tropics', () => {
  it('are two more far sites, open late in the career', () => {
    expect(SITE_IDS.length).toBeGreaterThanOrEqual(11);
    expect(REMOTE).toContain('hafen');
    expect(REMOTE).toContain('alpen');
    expect(ROOM.hafen.slots.length).toBe(16);
    const t = setup({ mode: 'career' });
    t.s.stage = C.FAR2_STAGE - 1;
    expect(roomUnlocked(t.s, 'hafen')).toBe(false);
    t.s.stage = C.FAR2_STAGE;
    expect(roomUnlocked(t.s, 'hafen') && roomUnlocked(t.s, 'alpen')).toBe(true);
    expect(SITE_CLIMATE.alpen.dt).toBeLessThan(0);
  });

  it('every site in the new row works: servers online through its own fiber', () => {
    const t = setup({ capital: 3_000_000 });
    for (const site of ['hafen', 'alpen', 'arktis', 'tropen'] as const) {
      expect(t.cmd({ c: 'buyRoom', room: site })).toBe(true);
      const id = siteServer(t, site);
      expect(siteOf(t.s, id)).toBe(site);
      expect(t.s.servers[id].online).toBe(true);
      move(t, SITES[site].exit.x + 0.5, SITES[site].exit.z);
      expect(t.cmd({ c: 'travel', to: 'hq' })).toBe(true);
    }
    // The rows do not mix: points in each room belong to its own site.
    for (const r of Object.values(ROOM)) expect(siteAt((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), r.id).toBe(r.site);
  });

  it('an older save gets the new sites', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 29;
    delete save.state.power.hafen; delete save.state.security.access.alpen; delete save.state.rooms.hafen;
    const m = migrate(save), s = m.state as any;
    expect(m.v).toBe(SAVE_VERSION);
    expect(s.power.hafen.grid).toBe(true);
    expect(s.security.access.alpen).toBe(false);
    expect(s.rooms.hafen.owned).toBe(false);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(30);
  });

  it('a version 30 save gets the arctic and the tropics', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 30;
    for (const id of ['arktis', 'tropen']) { delete save.state.power[id]; delete save.state.rooms[id]; delete save.state.security.access[id]; }
    const m = migrate(save), s = m.state as any;
    expect(m.v).toBe(SAVE_VERSION);
    expect(s.power.tropen.grid).toBe(true);
    expect(s.rooms.arktis.owned).toBe(false);
    expect(s.security.access.arktis).toBe(false);
  });

  it('the arctic and the tropics open at the end of the career', () => {
    const t = setup({ mode: 'career' });
    t.s.stage = C.FAR_STAGE - 1;
    expect(roomUnlocked(t.s, 'arktis')).toBe(false);
    t.s.stage = C.FAR_STAGE;
    expect(roomUnlocked(t.s, 'arktis') && roomUnlocked(t.s, 'tropen')).toBe(true);
    expect(SITE_CLIMATE.arktis.dt).toBeLessThan(SITE_CLIMATE.island.dt);
    expect(SITE_CLIMATE.tropen.price).toBeLessThan(1);
    expect(SITE_IDS.length).toBe(13 + TWINS.length + 2);
  });
});
