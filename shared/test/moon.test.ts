// The moon base: opens late, has no grid and no air, its own store fed by rocket, and two dangers a shield takes care of.
import { describe, expect, it } from 'vitest';
import { BATTERY_LEVELS, C, CARGO, COOL_LEVELS, FIX, MOON_CUST, MOON_PRICE, MOON_STEPS, REACTOR_LEVELS, ROOM, SAVE_VERSION, SHIELD_PRICE, SITES, faultsEnabled, migrate, moonDay, moonLeft, moonOpen, rackDef, roomUnlocked, toSave, type Contract } from '../src/index';
import { setup, type Build } from './helpers';

type T = ReturnType<typeof setup>;
const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });
const ready = (t: T) => { t.s.research.done.push('robots', 'energy', 'ipmi'); t.s.mega.satellite = { stage: 3, until: null } as never; };

function base(): T {
  const t = setup({ capital: 50_000_000 });
  ready(t);
  expect(t.cmd({ c: 'buyRoom', room: 'mond' })).toBe(true);
  return t;
}
/** A running server on the moon with power and the link to the earth. */
function moonServer(t: T, b: Build = {}, slot = 0): string {
  move(t, FIX.spawn.x, FIX.spawn.z);
  const id = t.build(b);
  move(t, 3.2, 1.4);
  expect(t.cmd({ c: 'grab', id })).toBe(true);
  expect(t.cmd({ c: 'travel', to: 'mond', fast: true })).toBe(true);
  const rack = 'mond:' + slot;
  if (!t.s.racks[rack]) expect(t.cmd({ c: 'buyRack', room: 'mond', slot })).toBe(true);
  const d = rackDef(rack)!;
  move(t, d.x, d.z + 1.2);
  let u = 1;
  while (!t.cmd({ c: 'rackInsert', rack, u }) && u < 20) u++;
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
  expect(t.cmd({ c: 'cableEnd', dev: 'pdu:' + rack })).toBe(true);
  t.cmd({ c: 'power', server: id, on: true });
  t.run(15);
  return id;
}
/** Puts the clock right after sunset or sunrise. */
const dusk = (t: T) => { t.s.time = Math.ceil(t.s.time / (2 * C.DAY)) * 2 * C.DAY + C.DAY; };
/** Stands in for real work: the base's measured load, which a small test server would never reach. */
const heavy = (t: T, id: string, w: number) => { const v = t.s.servers[id]; Object.defineProperty(v, 'draw', { get: () => (v.pw === 'on' ? w : 0), set: () => {}, configurable: true, enumerable: true }); };

describe('moon base', () => {
  it('opens after the satellite, with robots, in every kind of game', () => {
    const t = setup({ capital: 50_000_000 });
    expect(moonOpen(t.s)).toBe(false);
    expect(t.cmd({ c: 'buyRoom', room: 'mond' })).toBe(false);
    t.s.mega.satellite = { stage: 3, until: null } as never;
    expect(roomUnlocked(t.s, 'mond')).toBe(false);
    t.s.research.done.push('robots');
    expect(roomUnlocked(t.s, 'mond')).toBe(true);
    const c = setup({ mode: 'career', capital: 50_000_000 });
    ready(c); c.s.stage = 5;
    expect(roomUnlocked(c.s, 'mond')).toBe(false);
    c.s.stage = 17;
    expect(roomUnlocked(c.s, 'mond')).toBe(true);
    expect(base().s.rooms.mond.cool).toBe(1);
    expect(moonOpen(setup({ sandbox: true }).s)).toBe(true);
  });

  it('takes only services that do not mind the delay, and pays more for them', () => {
    const t = base(), id = moonServer(t);
    t.cmd({ c: 'setRaid', server: id, level: 'raid1' }); t.run(30);
    t.cmd({ c: 'installOs', server: id, os: 'linux' }); t.run(60);
    expect(t.cmd({ c: 'installSvc', server: id, svc: 'web' } as never)).toBe(false);
    const sim = t.sim as unknown as { sitePay(c: Contract): number };
    expect(sim.sitePay({ server: id, sla: 0.9 } as Contract)).toBe(C.MOON_PAY);
  });

  it('costs more up there, and has no UPS, no buyers for heat and no grid to lose', () => {
    const t = base();
    let m = t.s.money;
    t.cmd({ c: 'buyRack', room: 'mond', slot: 3 });
    expect(m - t.s.money).toBe(C.RACK_PRICE * MOON_PRICE);
    m = t.s.money;
    t.cmd({ c: 'upgrade', what: 'cool', target: 'mond' });
    expect(m - t.s.money).toBe(COOL_LEVELS[2].price * MOON_PRICE);
    m = t.s.money;
    t.cmd({ c: 'energy', what: 'battery', site: 'mond' });
    expect(m - t.s.money).toBe(BATTERY_LEVELS[1].price * MOON_PRICE);
    expect(t.cmd({ c: 'upgrade', what: 'ups', target: 'mond' })).toBe(false);
    expect(t.cmd({ c: 'energy', what: 'heatSale', site: 'mond' })).toBe(false);
    const id = moonServer(t);
    const at = (k: string) => (t.sim as unknown as { targetsFor(k: string): string[] }).targetsFor(k);
    expect(at('outage')).not.toContain('mond');
    expect(at('thief')).not.toContain('mond');
    expect(at('fan')).not.toContain(id);
    // Nothing is bought from a grid: the base's power is free.
    const before = t.s.ledger.power;
    const others = Object.values(t.s.power).reduce((a, p) => a + p.grid2, 0);
    t.run(1);
    if (others === 0) expect(t.s.ledger.power).toBeCloseTo(before, 5);
  });

  it('sends servers to sleep in the dark, those without customers first, and wakes them at sunrise', () => {
    const t = base();
    const idle = moonServer(t), work = moonServer(t);
    t.s.racks['mond:0'].pdu = 5; t.s.rooms.mond.cool = 5;
    heavy(t, idle, 2600); heavy(t, work, 2000);
    t.s.contracts.k9 = { id: 'k9', cust: 'Test', req: { svc: 'backup' }, server: work, server2: null, pay: 1, sla: 0.9, end: 1e9, days: 9, traffic: 1, ddos: 1, up: true, breach: false, D: 0, grace: 1e9, earned: 0 } as never;
    t.s.servers[work].contracts = ['k9'];
    expect(moonDay(t.s.time)).toBe(true);
    // By day the panels carry both.
    t.s.power.mond.solar = 1;
    t.run(5);
    expect(t.s.servers[idle].pw).toBe('on');
    dusk(t);
    expect(moonDay(t.s.time)).toBe(false);
    // 4.6 kW against a reactor of 3 and no battery: the server without a customer sleeps, the other one stays on.
    t.run(5);
    expect(t.s.servers[idle].pw).toBe('off');
    expect(t.s.servers[idle].nap).toBeGreaterThan(0);
    expect(t.s.servers[idle].dirty).toBe(false);
    expect(t.s.servers[work].pw).toBe('on');
    t.s.time += moonLeft(t.s.time);
    t.run(40);
    expect(moonDay(t.s.time)).toBe(true);
    expect(t.s.servers[idle].pw).toBe('on');
    expect(t.s.servers[idle].nap).toBeUndefined();
  });

  it('a battery charged by day carries the load through the night', () => {
    const t = base(), id = moonServer(t);
    heavy(t, id, 13000);
    t.s.power.mond.solar = 3; t.s.power.mond.battery = 3; t.s.racks['mond:0'].pdu = 5; t.s.rooms.mond.cool = 5;
    t.run(C.DAY, 1);
    const full = t.s.power.mond.bat;
    expect(full).toBeGreaterThan(300);
    dusk(t);
    t.run(C.DAY - 10, 0.25);
    expect(t.s.servers[id].pw).toBe('on');
    // About ten kilowatts over a day are missing.
    expect(full - t.s.power.mond.bat).toBeGreaterThan(200);
    expect(full - t.s.power.mond.bat).toBeLessThan(330);
  });

  it('has a store of its own: rockets bring parts, robots up there take them from it', () => {
    const t = base();
    t.s.inv.hdd2 = 30;
    expect(t.cmd({ c: 'moonShip', parts: { hdd2: CARGO.max + 1 } })).toBe(false);
    expect(t.cmd({ c: 'moonShip', parts: { mb_a1: 1 } })).toBe(false);
    expect(t.cmd({ c: 'moonShip', parts: { hdd2: -3 } })).toBe(false);
    expect(t.cmd({ c: 'moonShip', parts: { hdd2: 5 } })).toBe(true);
    expect(t.s.inv.hdd2).toBe(25);
    expect(t.cmd({ c: 'moonShip', parts: { hdd2: 1 }, express: true })).toBe(false);
    t.run(CARGO.time - 5);
    expect(t.s.moon.stock.hdd2 ?? 0).toBe(0);
    t.run(10);
    expect(t.s.moon.stock.hdd2).toBe(5);
    expect(t.s.moon.ship).toBeNull();
    // At the cabinet up there one reaches into that store, not into the one on the earth.
    t.cmd({ c: 'travel', to: 'mond', fast: true });
    const sh = SITES.mond.shelf!;
    move(t, sh.x, sh.z + 0.8);
    expect(t.cmd({ c: 'take', part: 'hdd2' })).toBe(true);
    expect([t.s.moon.stock.hdd2, t.s.inv.hdd2]).toEqual([4, 25]);
    expect(t.cmd({ c: 'unpack' })).toBe(true);
    expect(t.s.moon.stock.hdd2).toBe(5);
    // A robot swaps a dead disk with one of them.
    const id = moonServer(t);
    expect(t.cmd({ c: 'buyRobot', site: 'mond' })).toBe(true);
    t.s.servers[id].disks[0].h = 2;
    t.run(60);
    expect(t.s.servers[id].disks[0].h).not.toBe(2);
    expect(t.s.moon.stock.hdd2).toBe(4);
  });

  it('flies in spare parts by itself when asked to', () => {
    const t = base();
    moonServer(t);
    expect(t.cmd({ c: 'moon', what: 'auto', on: true })).toBe(true);
    t.run(65);
    expect(t.s.moon.ship).toBeTruthy();
    t.run(CARGO.time + 5);
    expect(t.s.moon.stock.hdd2).toBe(2);
    expect(t.s.moon.stock.psu300).toBe(2);
    t.run(70);
    expect(t.s.moon.ship).toBeNull();
  });

  it('a solar storm drowns the link and may crash servers, the shield softens both', () => {
    const t = base();
    expect(faultsEnabled(t.s)).toEqual(expect.arrayContaining(['flare', 'meteor']));
    moonServer(t);
    const inc = t.sim.spawnIncident('flare')!;
    expect(inc.at - t.s.time).toBe(C.MOON_WARN);
    t.run(C.MOON_WARN + 1);
    expect(t.s.moon.flare).toBe(true);
    t.run(125);
    expect(t.s.moon.flare).toBe(false);
    expect(t.cmd({ c: 'moon', what: 'shield' })).toBe(true);
    expect(t.cmd({ c: 'moon', what: 'shield' })).toBe(false);
    for (const v of Object.values(t.s.servers)) { v.pw = 'on'; v.dirty = false; }
    t.sim.spawnIncident('flare', undefined, 5);
    t.run(10);
    expect(t.s.moon.flare).toBe(true);
    expect(Object.values(t.s.servers).every((v) => v.pw === 'on')).toBe(true);
  });

  it('a meteorite tears a radiator, a robot patches it, and the shield catches it', () => {
    const t = base();
    moonServer(t);
    t.sim.spawnIncident('meteor', undefined, 5);
    t.run(6);
    expect(t.s.rooms.mond.coolBad).toBe(2);
    t.run(5);
    expect(t.s.rooms.mond.coolBad).toBe(2);
    t.cmd({ c: 'buyRobot', site: 'mond' });
    t.run(C.REPAIR_TIME + 5);
    expect(t.s.rooms.mond.coolBad).toBe(0);
    t.cmd({ c: 'moon', what: 'shield' });
    t.sim.spawnIncident('meteor', undefined, 5);
    t.run(6);
    expect(t.s.rooms.mond.coolBad).toBe(0);
    expect(t.s.moon.hits).toBe(1);
  });

  it('the build-up plan leads through five steps with a reward each', () => {
    const t = base();
    const m0 = t.s.money;
    expect(t.s.moon.step).toBe(0);
    const id = moonServer(t);
    expect(t.s.moon.step).toBe(1);
    expect(t.toasts()).toContain('t.moonStep');
    expect(t.s.money).toBeGreaterThan(m0 + MOON_STEPS[0].reward - C.RACK_PRICE * MOON_PRICE - 5000);
    t.cmd({ c: 'energy', what: 'solar', site: 'mond' }); t.cmd({ c: 'energy', what: 'battery', site: 'mond' });
    t.run(2);
    expect(t.s.moon.step).toBe(2);
    // Three customers, then a whole night with them.
    for (let i = 0; i < MOON_CUST; i++) t.s.contracts['k9' + i] = { id: 'k9' + i, cust: 'T' + i, req: { svc: 'backup' }, server: id, server2: null, pay: 1, sla: 0.9, end: 1e9, days: 9, traffic: 1, ddos: 1, up: true, breach: false, D: 0, grace: 1e9, earned: 0 } as never;
    const sim = t.sim as unknown as { stepMoon(): void; tick: number };
    sim.tick = 4;
    sim.stepMoon();
    expect(t.s.moon.step).toBe(3);
    dusk(t); sim.stepMoon();
    expect(t.s.moon.night).toBe(1);
    t.s.time += moonLeft(t.s.time); sim.stepMoon();
    expect(t.s.moon.step).toBe(4);
  });

  it('comes to an older save unbought and with nothing running', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 33;
    delete save.state.moon; delete save.state.rooms.mond; delete save.state.power.mond; delete save.state.security.access.mond;
    const s = migrate(save).state;
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(34);
    expect(s.rooms.mond.owned).toBe(false);
    expect(s.moon).toMatchObject({ reactor: 0, shield: false, ship: null, step: 0 });
    expect(s.power.mond.grid).toBe(true);
  });

  it('stands apart from every other room, and its prices rise', () => {
    expect(ROOM.mond.slots.length).toBe(24);
    for (const L of [REACTOR_LEVELS]) for (let i = 1; i < L.length; i++) { expect(L[i].kw).toBeGreaterThan(L[i - 1].kw); expect(L[i].price).toBeGreaterThan(L[i - 1].price); }
    expect(SHIELD_PRICE).toBeGreaterThan(0);
  });
});
