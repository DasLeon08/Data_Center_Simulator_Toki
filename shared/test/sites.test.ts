import { describe, expect, it } from 'vitest';
import { C, FIX, SAVE_VERSION, SITES, SITE_CLIMATE, fiberDev, migrate, outsideTemp, rackDef, roomUnlocked, siteAt, siteOf, siteTemp, toSave } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });

/** Builds a server at the headquarters, drives it to a far site and sets it up on that site's fiber line. */
function farServer(t: T, site: 'nord' | 'sued'): string {
  move(t, FIX.spawn.x, FIX.spawn.z);
  const id = t.build();
  move(t, 3.2, 1.4);
  expect(t.cmd({ c: 'grab', id })).toBe(true);
  move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
  expect(t.cmd({ c: 'travel', to: site })).toBe(true);
  expect(siteAt(t.s.players.p1.x)).toBe(site);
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

describe('far sites in the north and the south', () => {
  it('open at the end of the career, each with a fiber line', () => {
    const c = setup({ mode: 'career' });
    c.s.stage = C.FAR_STAGE - 1;
    expect(roomUnlocked(c.s, 'nord')).toBe(false);
    c.s.stage = C.FAR_STAGE;
    expect(roomUnlocked(c.s, 'sued')).toBe(true);
    const t = setup({ capital: 1_000_000 });
    expect(t.cmd({ c: 'buyRoom', room: 'nord' })).toBe(true);
    expect(t.s.infra.fiber).toBeGreaterThanOrEqual(1);
  });

  it('a server there is online through its own fiber line', () => {
    const t = setup({ capital: 1_000_000 });
    t.cmd({ c: 'buyRoom', room: 'nord' });
    const id = farServer(t, 'nord');
    expect(siteOf(t.s, id)).toBe('nord');
    expect(t.s.servers[id].online).toBe(true);
    const cid = t.contract(id, { traffic: 40 });
    t.run(5);
    expect(t.s.contracts[cid].up).toBe(true);
    expect(t.s.infra.uses?.nord).toBeGreaterThan(0);
  });

  it('travel goes where asked, and back', () => {
    const t = setup({ capital: 1_000_000 });
    t.cmd({ c: 'buyRoom', room: 'nord' });
    t.cmd({ c: 'buyRoom', room: 'sued' });
    move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
    expect(t.cmd({ c: 'travel', to: 'sued' })).toBe(true);
    expect(siteAt(t.s.players.p1.x)).toBe('sued');
    move(t, SITES.sued.exit.x + 0.5, SITES.sued.exit.z);
    expect(t.cmd({ c: 'travel', to: 'nord' })).toBe(true);
    expect(siteAt(t.s.players.p1.x)).toBe('nord');
    move(t, SITES.nord.exit.x + 0.5, SITES.nord.exit.z);
    expect(t.cmd({ c: 'travel' })).toBe(true);
    expect(siteAt(t.s.players.p1.x)).toBe('hq');
    expect(t.toasts()).toContain('t.arrived');
  });

  it('the north is cold and cheap, the south sunny and hot', () => {
    const t = setup();
    expect(siteTemp(t.s, 'nord')).toBeLessThan(outsideTemp(t.s));
    expect(siteTemp(t.s, 'sued')).toBeGreaterThan(outsideTemp(t.s));
    expect(SITE_CLIMATE.nord.price).toBeLessThan(1);
    expect(SITE_CLIMATE.sued.sun).toBeGreaterThan(1);
  });

  it('each site has its own UPS, robots and access control', () => {
    const t = setup({ capital: 3_000_000 });
    t.s.research.done.push('robots', 'security');
    expect(t.cmd({ c: 'upgrade', what: 'ups', target: 'nord' })).toBe(false);
    t.cmd({ c: 'buyRoom', room: 'nord' });
    expect(t.cmd({ c: 'upgrade', what: 'ups', target: 'nord' })).toBe(true);
    expect(t.s.power.nord.ups).toBe(1);
    expect(t.cmd({ c: 'buyRobot', site: 'nord' })).toBe(true);
    expect(Object.values(t.s.robots).some((r) => r.site === 'nord')).toBe(true);
    expect(t.cmd({ c: 'security', what: 'access', site: 'nord' })).toBe(true);
    expect(t.s.security.access.nord).toBe(true);
  });

  it('a version 13 save gets the new sites', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 13;
    delete save.state.power.nord; delete save.state.power.sued; delete save.state.security.access.nord; delete save.state.rooms.nord; delete save.state.rooms.sued;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.power.nord.ups).toBe(0);
    expect(m.state.security.access.sued).toBe(false);
    expect(m.state.rooms.sued.owned).toBe(false);
  });
});
