import { describe, expect, it } from 'vitest';
import { C, FIBER_LEVELS, FIX, FIX2, RESEARCH, SITES, SAVE_VERSION, findPath, migrate, rackDef, toSave, workSpot } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;

const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });

/** Buys the second data center and drives there. */
function toDc2(t: T) {
  expect(t.cmd({ c: 'buyRoom', room: 'dc2' })).toBe(true);
  move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
  expect(t.cmd({ c: 'travel' })).toBe(true);
}

/** Builds a server at the headquarters, carries it to the second site and sets it up there on the fiber. */
function dc2Server(t: T, slot = 0): string {
  move(t, FIX.spawn.x, FIX.spawn.z);
  const id = t.build();
  move(t, 3.2, 1.4);
  expect(t.cmd({ c: 'grab', id })).toBe(true);
  move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
  expect(t.cmd({ c: 'travel' })).toBe(true);
  const rack = 'dc2:' + slot;
  if (!t.s.racks[rack]) expect(t.cmd({ c: 'buyRack', room: 'dc2', slot })).toBe(true);
  const d = rackDef(rack)!;
  move(t, d.x, d.z + 1.2);
  expect(t.cmd({ c: 'rackInsert', rack, u: 1 })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
  expect(t.cmd({ c: 'cableEnd', dev: 'pdu:' + rack })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'net' });
  expect(t.cmd({ c: 'cableEnd', dev: 'fiber' })).toBe(true);
  t.bringUp(id);
  return id;
}

/** Leaves the second site again. */
function back(t: T) {
  move(t, SITES.dc2.exit.x + 0.5, SITES.dc2.exit.z);
  expect(t.cmd({ c: 'travel' })).toBe(true);
}

describe('second data center', () => {
  it('is bought with a fiber line, reached by driving there, and runs servers over the fiber', () => {
    const t = setup({ capital: 500000 });
    expect(t.cmd({ c: 'travel' })).toBe(false);
    toDc2(t);
    expect(t.s.infra.fiber).toBe(1);
    expect(t.s.ach).toContain('second-site');
    expect(t.s.players.p1.x).toBe(SITES.dc2.arrive.x);
    back(t);
    expect(t.s.players.p1.x).toBe(SITES.hq.arrive.x);
    const id = dc2Server(t);
    expect(t.s.servers[id].online).toBe(true);
    // Its traffic reaches the internet over the fiber.
    const cid = t.contract(id, { traffic: 300 });
    t.run(5);
    expect(t.s.contracts[cid].up).toBe(true);
    expect(t.s.infra.fiberUse).toBe(300);
    // The fiber is the only way between the sites: no cable runs from one city to the other.
    t.cmd({ c: 'cableStart', dev: 'pdu:dc2:0', k: 'pwr' });
    t.cmd({ c: 'cableCancel' });
    const d = rackDef('dc2:0')!;
    move(t, d.x, d.z + 1.2);
    t.cmd({ c: 'unplug', cable: Object.values(t.s.cables).find((c) => c.k === 'net' && (c.a.d === id || c.b?.d === id))!.id });
    expect(t.cmd({ c: 'cableStart', dev: id, k: 'net' })).toBe(true);
    move(t, FIX.router.x, FIX.router.z - 1);
    expect(t.cmd({ c: 'cableEnd', dev: 'router' })).toBe(false);
    expect(t.toasts()).toContain('r.other_site');
  });

  it('carrying a cable is not possible on the drive', () => {
    const t = setup({ capital: 500000 });
    toDc2(t);
    back(t);
    const sw = Object.keys(t.s.switches)[0];
    move(t, 4.6, 5.4);
    expect(t.cmd({ c: 'cableStart', dev: sw, k: 'net' })).toBe(true);
    move(t, SITES.hq.exit.x + 0.5, SITES.hq.exit.z);
    expect(t.cmd({ c: 'travel' })).toBe(true);
    expect(t.s.players.p1.hold).toBeNull();
    expect(Object.values(t.s.cables).every((c) => c.b)).toBe(true);
  });

  it('the spare parts cabinet reaches the shared stock', () => {
    const t = setup({ capital: 500000 });
    t.s.inv.hdd2 = 1;
    toDc2(t);
    move(t, FIX2.shelf.x, FIX2.shelf.z + 1);
    expect(t.cmd({ c: 'take', part: 'hdd2' })).toBe(true);
    expect(t.s.inv.hdd2).toBe(0);
  });

  it('each site has its own power: an outage there leaves the headquarters running', () => {
    const t = setup({ capital: 500000 });
    const hq = t.server();
    toDc2(t);
    back(t);
    const far = dc2Server(t);
    t.sim.spawnIncident('outage', 'dc2', 1);
    t.run(3);
    expect(t.s.power.dc2.grid).toBe(false);
    expect(t.s.power.hq.grid).toBe(true);
    expect(t.s.servers[far].pw).toBe('off');
    expect(t.s.servers[hq].pw).toBe('on');
    // A UPS of its own carries the second site.
    expect(t.cmd({ c: 'upgrade', what: 'ups', target: 'dc2' })).toBe(true);
    expect(t.s.power.dc2.ups).toBe(1);
    expect(t.s.power.hq.ups).toBe(0);
  });

  it('a fiber cut cuts the site off; a second route only halves the bandwidth', () => {
    const t = setup({ capital: 500000 });
    toDc2(t);
    back(t);
    const id = dc2Server(t);
    t.sim.spawnIncident('fiber', 'fiber', 1);
    t.run(3);
    expect(t.s.infra.fiberCut).toBe(true);
    expect(t.s.servers[id].online).toBe(false);
    t.run(120);
    expect(t.s.infra.fiberCut).toBe(false);
    expect(t.s.servers[id].online).toBe(true);
    expect(t.cmd({ c: 'upgrade', what: 'fiber2' })).toBe(true);
    // A fast internet uplink, so only the fiber limits.
    t.cmd({ c: 'upgrade', what: 'uplink' }); t.cmd({ c: 'upgrade', what: 'uplink' });
    const cid = t.contract(id, { traffic: 800 });
    t.sim.spawnIncident('fiber', 'fiber', 1);
    t.run(3);
    expect(t.s.servers[id].online).toBe(true);
    expect(t.s.servers[id].nf).toBeCloseTo(FIBER_LEVELS[1].mbps / 2 / 800, 1);
    expect(t.s.contracts[cid].up).toBe(true);
  });
});

describe('geo-redundant contracts', () => {
  it('need a server in each city; either one carries the customer alone', () => {
    const t = setup({ capital: 500000 });
    t.s.research.done.push('ipmi');
    const hq = t.server();
    toDc2(t);
    back(t);
    const far = dc2Server(t);
    const oid = 'o' + t.s.nid++;
    t.s.offers[oid] = { id: oid, cust: 'Geo AG', req: { svc: 'web', cores: 2, ram: 4 }, sla: 0.999, pay: 100, days: 5, traffic: 40, exp: 1e9, tier: 3, geo: true };
    t.cmd({ c: 'accept', offer: oid });
    const cid = Object.keys(t.s.contracts).at(-1)!;
    expect(t.s.contracts[cid].geo).toBe(true);
    expect(t.cmd({ c: 'assign', contract: cid, server: hq })).toBe(true);
    t.run(5);
    // Only one city: it runs, but not redundantly, and pays less.
    expect(t.s.contracts[cid].up).toBe(true);
    expect(t.s.rate).toBeCloseTo(100 * C.GEO_SINGLE, 1);
    expect(t.cmd({ c: 'assign', contract: cid, server: far })).toBe(true);
    expect(t.s.contracts[cid].server).toBe(hq);
    expect(t.s.contracts[cid].server2).toBe(far);
    t.run(5);
    expect(t.s.rate).toBe(100);
    // The standby server only keeps in sync.
    expect(t.s.infra.fiberUse).toBe(40 * C.GEO_SYNC);
    // The headquarters server goes down: the second city takes over the whole traffic.
    expect(t.cmd({ c: 'power', server: hq, on: false, force: true })).toBe(true);
    t.run(3);
    expect(t.s.contracts[cid].up).toBe(true);
    expect(t.s.rate).toBe(100);
    expect(t.s.infra.fiberUse).toBe(40);
    expect(t.s.ach).toContain('geo-saved');
    // Taking it off one server keeps the other.
    expect(t.cmd({ c: 'assign', contract: cid, server: null, from: far })).toBe(true);
    expect(t.s.contracts[cid].server).toBe(hq);
    expect(t.s.contracts[cid].server2).toBeNull();
    expect(t.s.servers[far].contracts).toEqual([]);
  });

  it('are offered only with a second site', () => {
    const t = setup({ capital: 2e6, diff: 2 });
    t.s.rep = 80;
    t.s.research.done = RESEARCH.map((r) => r.id);
    const geo = () => Object.values(t.s.offers).filter((o) => o.geo).length;
    t.run(1500);
    expect(geo()).toBe(0);
    toDc2(t);
    let seen = 0;
    for (let i = 0; i < 40 && !seen; i++) { t.run(60); seen = geo(); }
    expect(seen).toBeGreaterThan(0);
    const o = Object.values(t.s.offers).find((x) => x.geo)!;
    expect(o.sla).toBeGreaterThanOrEqual(0.999);
  });
});

describe('robots', () => {
  it('need the research, cost money and are limited per site', () => {
    const t = setup({ capital: 500000 });
    expect(t.cmd({ c: 'buyRobot', site: 'hq' })).toBe(false);
    expect(t.toasts()).toContain('r.need_research');
    t.s.research.done.push('monitor', 'robots');
    const m = t.s.money;
    for (let i = 0; i < C.ROBOTS_PER_SITE; i++) expect(t.cmd({ c: 'buyRobot', site: 'hq' })).toBe(true);
    expect(t.s.money).toBe(m - C.ROBOTS_PER_SITE * C.ROBOT_PRICE);
    expect(t.cmd({ c: 'buyRobot', site: 'hq' })).toBe(false);
    expect(t.cmd({ c: 'buyRobot', site: 'dc2' })).toBe(false);
    expect(new Set(Object.values(t.s.robots).map((r) => r.bay)).size).toBe(C.ROBOTS_PER_SITE);
  });

  it('fetch a spare disk from the stock, swap the broken one and drive back', () => {
    const t = setup({ capital: 500000 });
    t.s.research.done.push('monitor', 'robots');
    const id = t.server();
    t.cmd({ c: 'buyRobot', site: 'hq' });
    const r = Object.values(t.s.robots)[0];
    const home = { x: r.x, z: r.z };
    t.sim.spawnIncident('disk', id, 1);
    t.run(3);
    const broken = t.s.servers[id].disks.findIndex((d) => d.h === 2);
    expect(broken).toBeGreaterThanOrEqual(0);
    // Nothing in stock: the robot says so and waits.
    t.run(2);
    expect(t.toasts()).toContain('t.robotNoPart');
    expect(r.task).toBeNull();
    t.s.inv.hdd2 = 1;
    t.run(1);
    expect(r.task?.ph).toBe('go');
    expect(r.part).toBe('hdd2');
    expect(t.s.inv.hdd2).toBe(0);
    t.run(20);
    expect(t.s.servers[id].disks[broken].h).toBe(3);
    expect(t.s.ach).toContain('robot-swap');
    expect(t.toasts()).toContain('t.robotSwapped');
    t.run(20);
    expect(r.task).toBeNull();
    expect(r.part).toBeNull();
    expect(Math.hypot(r.x - home.x, r.z - home.z)).toBeLessThan(0.05);
  });

  it('swap a failed power supply and a failed fan, but nothing that only warns', () => {
    const t = setup({ capital: 500000 });
    t.s.research.done.push('monitor', 'robots');
    const id = t.server();
    t.cmd({ c: 'buyRobot', site: 'hq' });
    t.s.inv.psu300 = 1; t.s.inv.fan = 1;
    t.s.servers[id].fanWarn = true;
    t.run(10);
    expect(t.s.servers[id].fanWarn).toBe(true);
    expect(t.s.inv.fan).toBe(1);
    t.s.servers[id].fanWarn = false; t.s.servers[id].fanBad = true;
    t.s.servers[id].psuBad = 1;
    t.run(40);
    expect(t.s.servers[id].fanBad).toBe(false);
    expect(t.s.servers[id].psuBad).toBe(0);
    expect(t.s.inv.psu300).toBe(0);
    expect(t.s.inv.fan).toBe(0);
  });

  it('a switched-off robot turns back with its part', () => {
    const t = setup({ capital: 500000 });
    t.s.research.done.push('monitor', 'robots');
    const id = t.server();
    t.cmd({ c: 'buyRobot', site: 'hq' });
    const r = Object.values(t.s.robots)[0];
    t.s.inv.hdd2 = 1;
    t.s.servers[id].disks[0].h = 2;
    t.run(1.5);
    expect(r.task?.ph).toBe('go');
    expect(t.cmd({ c: 'robot', id: r.id, on: false })).toBe(true);
    t.run(20);
    expect(r.task).toBeNull();
    expect(t.s.inv.hdd2).toBe(1);
    expect(t.s.servers[id].disks[0].h).toBe(2);
  });

  it('find their way through doors and around racks', () => {
    const t = setup({ capital: 1e6 });
    for (const room of ['roomA', 'roomB', 'hall'] as const) t.s.rooms[room].owned = true;
    for (let i = 0; i < 8; i++) t.cmd({ c: 'buyRack', room: 'hall', slot: i });
    const bay = SITES.hq.bays[0], spot = workSpot('hall:3')!;
    const path = findPath(t.s, 'hq', bay.x, bay.z, spot.x, spot.z)!;
    expect(path).not.toBeNull();
    expect(path.at(-2)).toBeCloseTo(spot.x, 1);
    expect(path.at(-1)).toBeCloseTo(spot.z, 1);
    // Without the hall there is no way into it.
    t.s.rooms.hall.owned = false;
    expect(findPath(t.s, 'hq', bay.x, bay.z, spot.x, spot.z)).toBeNull();
  });
});

describe('save format 3', () => {
  it('moves the power of a version 2 save to the headquarters', () => {
    const t = setup();
    t.cmd({ c: 'upgrade', what: 'ups' });
    const id = t.server();
    const cid = t.contract(id);
    t.sim.spawnIncident('outage', 'hq', 500);
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'Alt', mode: 'endless', created: 1, updated: 1, played: 0 })));
    const st = save.state;
    save.v = 2;
    st.infra = { uplink: st.infra.uplink, ddosSub: false, wan: 0, ...st.power.hq };
    delete st.power; delete st.robots;
    delete st.rooms.dc2; delete st.rooms.dc2hall;
    for (const c of Object.values(st.contracts) as any[]) delete c.server2;
    for (const inc of Object.values(st.incidents) as any[]) inc.target = 'grid';
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.power.hq.ups).toBe(1);
    expect(m.state.power.dc2.grid).toBe(true);
    expect(m.state.infra.fiber).toBe(0);
    expect(m.state.rooms.dc2.owned).toBe(false);
    expect(m.state.robots).toEqual({});
    expect(m.state.contracts[cid].server2).toBeNull();
    expect(Object.values(m.state.incidents)[0].target).toBe('hq');
  });
});
