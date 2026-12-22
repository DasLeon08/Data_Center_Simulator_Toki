// The ship: it sails along the sea lanes, lies in ports with a power price, a climate and a wish of their own, and earns
// more where somebody looks for what it has on board.
import { describe, expect, it } from 'vitest';
import { C, FIX, HELM, PORT, PORTS, ROOM, ROOMS, SAVE_VERSION, SEA_LINK, SEA_PRICE, SERVICES, SHIP, SHIP_KMH, SITES, SITE_IDS, WISH_MAX, WISH_MIN, WISH_TIME, atSea, bestPort, climateOf, km, migrate, portWorth, rackDef, roomAt, roomUnlocked, sailTime, seaLink, seaRoute, shipAt, shipPay, shipPays, siteAt, siteTemp, toSave, wishOf, type Contract } from '../src/index';
import { setup, type Build } from './helpers';

type T = ReturnType<typeof setup>;
const move = (t: T, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 });
function ship(): T { const t = setup({ capital: 5_000_000 }); t.s.nextInc = 1e9; expect(t.cmd({ c: 'buyRoom', room: 'schiff' })).toBe(true); return t; }
/** A running server on board with a customer of the given service. */
function onBoard(t: T, svc: string, b: Build = {}, slot = 0): string {
  move(t, FIX.spawn.x, FIX.spawn.z);
  const id = t.build(b);
  move(t, 3.2, 1.4); t.cmd({ c: 'grab', id });
  expect(t.cmd({ c: 'travel', to: 'schiff', fast: true })).toBe(true);
  const rack = 'schiff:' + slot, d = rackDef(rack)!;
  if (!t.s.racks[rack]) t.cmd({ c: 'buyRack', room: 'schiff', slot });
  move(t, d.x, d.z + 1.2);
  expect(t.cmd({ c: 'rackInsert', rack, u: 1 })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' }); t.cmd({ c: 'cableEnd', dev: 'pdu:' + rack }); t.cmd({ c: 'power', server: id, on: true }); t.run(15);
  t.s.contracts['k' + slot] = { id: 'k' + slot, cust: 'T', req: { svc }, server: id, server2: null, pay: 1000, sla: 0.95, end: 1e9, days: 9, traffic: 1, ddos: 1, up: true, breach: false, D: 0, grace: 0, earned: 0, drain: 0 } as never;
  return id;
}

describe('data center ship', () => {
  it('has a hall of its own, apart from every other room, with its fixtures inside', () => {
    const r = ROOM.schiff;
    for (const o of ROOMS) if (o.id !== r.id) expect(r.x1 <= o.x0 || r.x0 >= o.x1 || r.z1 <= o.z0 || r.z0 >= o.z1, o.id).toBe(true);
    for (const p of [SITES.schiff.arrive, SITES.schiff.ups, SITES.schiff.dock, SITES.schiff.shelf!, ...SITES.schiff.bays, HELM]) { expect(siteAt(p.x, p.z)).toBe('schiff'); expect(roomAt(p.x, p.z)?.id).toBe('schiff'); }
    expect(SITE_IDS).toContain(SHIP);
    const c = setup({ mode: 'career' }); c.s.stage = C.SHIP_STAGE - 1;
    expect(roomUnlocked(c.s, 'schiff')).toBe(false);
    c.s.stage = C.SHIP_STAGE;
    expect(roomUnlocked(c.s, 'schiff')).toBe(true);
  });

  it('reaches every port from every other along the lanes, never in a straight line over land', () => {
    for (const a of PORTS) for (const b of PORTS) {
      if (a === b) continue;
      const r = seaRoute(a.id, b.id);
      expect(Number.isFinite(r.km), a.id + ' ' + b.id).toBe(true);
      expect(r.km).toBeGreaterThanOrEqual(Math.round(km(a.at, b.at)) - 1);
      expect(r.path[0]).toEqual(a.at); expect(r.path.at(-1)).toEqual(b.at);
      expect(seaRoute(b.id, a.id).km).toBe(r.km);
      expect(sailTime(a.id, b.id)).toBeLessThan(20 * 60);
    }
    // From Hamburg to Mumbai through the canal, not around the Cape.
    expect(seaRoute('hamburg', 'mumbai').km).toBeLessThan(14000);
    expect(seaRoute('hamburg', 'mumbai').km).toBeGreaterThan(9000);
  });

  it('sails, is somewhere on its way, and arrives', () => {
    const t = ship();
    expect(t.cmd({ c: 'ship', a: 'sail', port: 'nirgends' })).toBe(false);
    expect(t.cmd({ c: 'ship', a: 'sail', port: 'hamburg' })).toBe(false);
    expect(t.cmd({ c: 'ship', a: 'sail', port: 'lissabon' })).toBe(true);
    expect(atSea(t.s)).toBe(true);
    expect(t.cmd({ c: 'ship', a: 'sail', port: 'halifax' })).toBe(false);
    expect(t.s.ship.eta - t.s.time).toBe(sailTime('hamburg', 'lissabon'));
    const d0 = km(shipAt(t.s), PORT.lissabon.at);
    t.run(40);
    expect(km(shipAt(t.s), PORT.lissabon.at)).toBeLessThan(d0 - (30 / 60) * SHIP_KMH * 0.6);
    t.run(sailTime('hamburg', 'lissabon'));
    expect(atSea(t.s)).toBe(false);
    expect(t.s.ship).toMatchObject({ port: 'lissabon', from: null, trips: 1, seen: ['hamburg', 'lissabon'] });
    expect(shipAt(t.s)).toEqual(PORT.lissabon.at);
    expect(t.toasts()).toEqual(expect.arrayContaining(['t.shipOff', 't.shipIn']));
    // Across the date line the short way.
    t.s.ship = { ...t.s.ship, from: 'honolulu', port: 'busan', at: t.s.time, eta: t.s.time + 100 };
    for (let i = 0; i < 100; i += 5) { t.s.time += 5; const [la, lo] = shipAt(t.s); expect(la).toBeGreaterThan(15); expect(Math.abs(lo) > 120, String(lo)).toBe(true); }
  });

  it('has the climate and the power price of its port, and dear power with a thin link at sea', () => {
    const t = ship();
    expect(climateOf(t.s, SHIP).price).toBe(PORT.hamburg.price);
    const cold = siteTemp(t.s, SHIP);
    t.s.ship.port = 'mumbai';
    expect(siteTemp(t.s, SHIP)).toBeGreaterThan(cold + 10);
    expect(climateOf(t.s, SHIP).price).toBeLessThan(0.7);
    expect(seaLink(t.s)).toBe(1);
    t.s.ship.from = 'perth';
    expect(climateOf(t.s, SHIP).price).toBe(SEA_PRICE);
    expect(seaLink(t.s)).toBe(SEA_LINK);
    t.s.mega.satellite = { stage: 3, until: null } as never;
    expect(seaLink(t.s)).toBeGreaterThan(0.6);
    // No mains to fail and no burglar at sea.
    const at = (k: string) => (t.sim as unknown as { targetsFor(k: string): string[] }).targetsFor(k);
    t.s.inv.hdd2 = 5;
    expect([at('outage').includes(SHIP), at('thief').includes(SHIP)]).toEqual([false, false]);
    t.s.ship.from = null;
    expect([at('outage').includes(SHIP), at('thief').includes(SHIP)]).toEqual([true, true]);
  });

  it('every port wishes for something the player can offer, for a few days, the same for everybody', () => {
    const t = ship(), seen = new Set<string>();
    for (const p of PORTS) for (let d = 0; d < 60; d++) {
      const w = wishOf(t.s, p.id, d * C.DAY);
      expect(SERVICES).toContain(w.svc);
      expect(w.bonus).toBeGreaterThanOrEqual(WISH_MIN); expect(w.bonus).toBeLessThanOrEqual(WISH_MAX);
      expect(w.until).toBeGreaterThan(d * C.DAY); expect(w.until).toBeLessThanOrEqual(d * C.DAY + WISH_TIME);
      expect(wishOf(t.s, p.id, w.until - 1).svc).toBe(w.svc);
      seen.add(w.svc);
    }
    expect(seen.size).toBeGreaterThan(4);
    // Not all ports want the same.
    expect(new Set(PORTS.map((p) => wishOf(t.s, p.id).svc)).size).toBeGreaterThan(2);
  });

  it('pays the bonus only in port and only for the service the port looks for', () => {
    const t = ship(), w = wishOf(t.s, 'hamburg'), other = SERVICES.find((x) => x !== w.svc)!;
    expect(shipPay(t.s, w.svc)).toBeCloseTo(1 + w.bonus, 6);
    expect(shipPay(t.s, other)).toBe(1);
    const id = onBoard(t, w.svc);
    const pay = (c: Contract) => (t.sim as unknown as { sitePay(c: Contract): number }).sitePay(c);
    expect(pay(t.s.contracts.k0)).toBeCloseTo(1 + w.bonus, 6);
    expect(shipPays(t.s)[w.svc]).toBe(1000);
    expect(portWorth(t.s, 'hamburg')).toBe(Math.round(1000 * w.bonus - PORT.hamburg.fee / 24 - (t.s.power.schiff.load / 1000) * C.KWH * (PORT.hamburg.price - 1)));
    expect(id).toBeTruthy();
    t.s.ship.from = 'perth';
    expect(pay(t.s.contracts.k0)).toBe(1);
  });

  it('the autopilot sails to where the customers on board are worth more, and stays where they are worth enough', () => {
    const t = ship();
    expect(bestPort(t.s)).toBeNull();
    // Customers of a service some other port looks for right now, but not this one.
    const here = wishOf(t.s, 'hamburg').svc, want = PORTS.map((p) => wishOf(t.s, p.id).svc).find((x) => x !== here)!;
    onBoard(t, want);
    t.s.contracts.k0.pay = 20000;
    const p = bestPort(t.s);
    if (p) expect(wishOf(t.s, p, t.s.time + sailTime('hamburg', p)).svc).toBe(want);
    // A time at which Hamburg has just begun to look for something that nobody else wants: then it is best to stay.
    let at = -1;
    for (let d = 0; d < 400 && at < 0; d += 0.25) {
      const now = d * C.DAY, w = wishOf(t.s, 'hamburg', now);
      if (w.until - now > 2 * C.DAY && PORTS.every((q) => q.id === 'hamburg' || wishOf(t.s, q.id, now + sailTime('hamburg', q.id)).svc !== w.svc)) at = now;
    }
    expect(at).toBeGreaterThanOrEqual(0);
    t.s.time = at; t.s.contracts.k0.req = { svc: wishOf(t.s, 'hamburg', at).svc } as never;
    expect(bestPort(t.s)).toBeNull();
    expect(t.cmd({ c: 'ship', a: 'auto', on: true })).toBe(true);
    expect(t.s.ship.auto).toBe(true);
  });

  it('comes to an older save in its home port, unbought', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 36;
    delete save.state.ship; delete save.state.rooms.schiff; delete save.state.power.schiff; delete save.state.security.access.schiff;
    const s = migrate(save).state;
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(37);
    expect(s.rooms.schiff.owned).toBe(false);
    expect(s.ship).toMatchObject({ port: 'hamburg', from: null, trips: 0 });
  });
});
