import { describe, expect, it } from 'vitest';
import { C, COOL_LEVELS, PDU_LEVELS, UPS_LEVELS, availability, sharedUse, slaBudget, specs, upsRuntime, type Req } from '../src/index';
import { setup } from './helpers';

const HEAVY = { case: 'case2u', mb: 'mb_b2', cpus: ['cpu_a32', 'cpu_a32'], ram: ['ram5_32'], psu: 'psu800' };

describe('power', () => {
  it('a server needs a power cable to a working PDU', () => {
    const t = setup();
    const id = t.build();
    t.cmd({ c: 'grab', id });
    t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 1 });
    expect(t.cmd({ c: 'power', server: id, on: true })).toBe(false);
    t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
    t.cmd({ c: 'cableEnd', dev: 'pdu:closet:0' });
    expect(t.cmd({ c: 'power', server: id, on: true })).toBe(true);
    t.run(15);
    expect(t.s.servers[id].pw).toBe('on');
    expect(t.s.servers[id].draw).toBeGreaterThan(0);
    expect(t.s.racks['closet:0'].load).toBeGreaterThan(t.s.servers[id].draw);
  });

  it('power cables only reach the PDU of the same rack and outlets are limited', () => {
    const t = setup();
    t.cmd({ c: 'buyRack', room: 'closet', slot: 1 });
    const id = t.build();
    t.cmd({ c: 'grab', id });
    t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 1 });
    t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
    expect(t.cmd({ c: 'cableEnd', dev: 'pdu:closet:1' })).toBe(false);
    expect(t.cmd({ c: 'cableEnd', dev: 'pdu:closet:0' })).toBe(true);
    expect(t.sim.portCap('pdu:closet:0', 'pwr')).toBe(PDU_LEVELS[0].outlets);
    // The switch and this server use two outlets; fill the rest with fake cables.
    for (let i = 2; i < PDU_LEVELS[0].outlets; i++) t.s.cables['f' + i] = { id: 'f' + i, k: 'pwr', a: { d: 'x' + i, p: 0 }, b: { d: 'pdu:closet:0', p: i }, hold: null };
    const id2 = t.build();
    t.cmd({ c: 'grab', id: id2 });
    t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 3 });
    t.cmd({ c: 'cableStart', dev: id2, k: 'pwr' });
    expect(t.cmd({ c: 'cableEnd', dev: 'pdu:closet:0' })).toBe(false);
    expect(t.toasts()).toContain('r.no_free_port');
  });

  it('an overloaded PDU trips its breaker after a warning', () => {
    const t = setup();
    const ids = [1, 3, 5, 7].map((u) => { const id = t.build(HEAVY); t.rackIt(id, u); t.cmd({ c: 'power', server: id, on: true }); return id; });
    expect(specs(t.s.servers[ids[0]]).peak).toBeGreaterThan(500);
    t.run(3);
    const rack = t.s.racks['closet:0'];
    expect(rack.load).toBeGreaterThan(PDU_LEVELS[0].cap);
    expect(rack.trip).toBe(false);
    expect(t.toasts()).toContain('t.pduOver');
    t.run(C.PDU_TRIP_AFTER + 1);
    expect(rack.trip).toBe(true);
    expect(ids.every((id) => t.s.servers[id].pw === 'off')).toBe(true);
    // Resetting without reducing the load trips it again.
    t.cmd({ c: 'breaker', rack: rack.id });
    expect(rack.trip).toBe(false);
    expect(t.cmd({ c: 'power', server: ids[0], on: true })).toBe(true);
    t.run(20);
    expect(rack.trip).toBe(false);
    expect(t.s.servers[ids[0]].pw).toBe('on');
  });

  it('without a UPS a power outage takes everything down', () => {
    const t = setup();
    const id = t.server();
    t.sim.spawnIncident('outage', 'hq', 5);
    t.run(4);
    expect(t.s.power.hq.grid).toBe(true);
    expect(t.s.servers[id].pw).toBe('on');
    t.run(3);
    expect(t.s.power.hq.grid).toBe(false);
    expect(t.s.servers[id].pw).toBe('off');
    expect(t.s.servers[id].dirty).toBe(true);
    t.run(200);
    expect(t.s.power.hq.grid).toBe(true);
    expect(t.s.stats.outOk).toBe(0);
    // The next boot needs a file system check and takes longer.
    t.cmd({ c: 'power', server: id, on: true });
    t.run(C.BOOT + 2);
    expect(t.s.servers[id].pw).toBe('boot');
    t.run(C.FSCK);
    expect(t.s.servers[id].pw).toBe('on');
  });

  it('a UPS carries the load, drains with it and the outage counts as survived', () => {
    const t = setup();
    t.cmd({ c: 'upgrade', what: 'ups' });
    expect(t.s.power.hq.ups).toBe(1);
    const id = t.server();
    const cid = t.contract(id);
    t.run(5);
    const full = t.s.power.hq.upsWm;
    expect(full).toBe(UPS_LEVELS[1].wm);
    t.sim.spawnIncident('outage', 'hq', 2);
    t.run(30);
    expect(t.s.power.hq.grid).toBe(false);
    expect(t.s.servers[id].pw).toBe('on');
    expect(t.s.power.hq.upsWm).toBeLessThan(full);
    expect(upsRuntime(t.s)).toBeGreaterThan(100);
    t.run(250);
    expect(t.s.power.hq.grid).toBe(true);
    expect(t.s.stats.outOk).toBe(1);
    expect(t.s.ach).toContain('first-outage');
    expect(t.s.contracts[cid].breach).toBe(false);
    t.run(400);
    expect(t.s.power.hq.upsWm).toBe(full);
  });

  it('shutting servers down stretches the battery; an empty battery cuts the power', () => {
    const t = setup();
    t.cmd({ c: 'upgrade', what: 'ups' });
    const a = t.server({}, 'raid1', 'web', 1);
    const b = t.server({}, 'raid1', 'web', 3);
    t.s.power.hq.grid = false;
    t.run(1);
    const both = upsRuntime(t.s);
    t.cmd({ c: 'power', server: b, on: false });
    t.run(C.SHUTDOWN + 1);
    expect(t.s.servers[b].pw).toBe('off');
    expect(t.s.servers[b].dirty).toBe(false);
    expect(upsRuntime(t.s)).toBeGreaterThan(both * 1.4);
    t.s.power.hq.upsWm = 50;
    t.run(3);
    expect(t.s.power.hq.upsWm).toBe(0);
    expect(t.s.servers[a].pw).toBe('off');
  });

  it('a UPS that is too small for the load shuts off', () => {
    const t = setup();
    t.cmd({ c: 'upgrade', what: 'ups' });
    t.s.racks['closet:0'].pdu = 2;
    t.s.rooms.closet.cool = 2; // enough cooling, so heat does not shut the servers down first
    const ids = [1, 3, 5, 7].map((u) => { const id = t.build(HEAVY); t.rackIt(id, u); t.cmd({ c: 'power', server: id, on: true }); return id; });
    t.run(15);
    for (const id of ids) { const sv = t.s.servers[id]; sv.raid = 'raid1'; sv.os = 'linux'; sv.svc = 'web'; t.contract(id); }
    t.run(2);
    expect(t.s.power.hq.itLoad).toBeGreaterThan(UPS_LEVELS[1].cap);
    t.s.power.hq.grid = false;
    t.run(C.UPS_TRIP_AFTER + 2);
    expect(t.s.power.hq.upsTrip).toBe(true);
    expect(ids.every((id) => t.s.servers[id].pw === 'off')).toBe(true);
  });
});

describe('temperature', () => {
  it('a room stays near the set point while cooling is sufficient', () => {
    const t = setup();
    const id = t.server();
    t.contract(id);
    t.run(600);
    expect(t.s.rooms.closet.heat).toBeLessThan(COOL_LEVELS[0].cap);
    expect(t.s.rooms.closet.temp).toBeLessThan(24);
  });

  it('too much heat warms the room, throttles and finally shuts servers down', () => {
    const t = setup();
    t.s.racks['closet:0'].pdu = 2;
    const ids = [1, 3, 5].map((u) => { const id = t.build(HEAVY); t.rackIt(id, u); t.cmd({ c: 'power', server: id, on: true }); return id; });
    t.run(15);
    const cids = ids.map((id) => { const sv = t.s.servers[id]; sv.raid = 'raid1'; sv.os = 'linux'; sv.svc = 'web'; return t.contract(id); });
    t.run(2);
    expect(t.s.rooms.closet.heat).toBeGreaterThan(COOL_LEVELS[0].cap);
    let throttled = false;
    for (let i = 0; i < 400 && !throttled; i++) { t.run(1); throttled = ids.some((id) => t.s.servers[id].q === 0.6); }
    expect(throttled).toBe(true);
    expect(t.s.rooms.closet.temp).toBeGreaterThanOrEqual(C.T_THROTTLE - 2);
    expect(t.toasts()).toContain('t.roomHot');
    t.run(600);
    expect(ids.some((id) => t.s.servers[id].pw === 'off')).toBe(true);
    expect(t.toasts()).toContain('t.thermalOff');
    expect(cids.length).toBe(3);
  });

  it('better cooling brings the temperature back down', () => {
    const t = setup();
    t.s.racks['closet:0'].pdu = 2;
    const ids = [1, 3].map((u) => { const id = t.build(HEAVY); t.rackIt(id, u); t.cmd({ c: 'power', server: id, on: true }); return id; });
    t.run(15);
    for (const id of ids) { const sv = t.s.servers[id]; sv.raid = 'raid1'; sv.os = 'linux'; sv.svc = 'web'; t.contract(id); }
    t.run(120);
    const hot = t.s.rooms.closet.temp;
    expect(hot).toBeGreaterThan(27);
    expect(t.cmd({ c: 'upgrade', what: 'cool', target: 'closet' })).toBe(true);
    t.run(300);
    expect(t.s.rooms.closet.temp).toBeLessThan(hot - 3);
    expect(t.s.rooms.closet.temp).toBeLessThan(25);
  });

  it('a cooling failure heats the room until it is repaired', () => {
    const t = setup();
    const id = t.server();
    t.contract(id);
    t.run(20);
    t.sim.spawnIncident('cooling', 'closet', 5);
    expect(t.s.rooms.closet.coolBad).toBe(1);
    t.run(8);
    expect(t.s.rooms.closet.coolBad).toBe(2);
    t.run(120);
    const hot = t.s.rooms.closet.temp;
    expect(hot).toBeGreaterThan(23.5);
    t.cmd({ c: 'repair', room: 'closet' });
    expect(t.s.rooms.closet.coolBad).toBe(3);
    t.run(C.REPAIR_TIME + 2);
    expect(t.s.rooms.closet.coolBad).toBe(0);
    t.run(200);
    expect(t.s.rooms.closet.temp).toBeLessThan(hot);
    expect(t.s.stats.coolOk).toBe(1);
  });

  it('servicing the cooling unit during the warning prevents the failure', () => {
    const t = setup();
    const id = t.server();
    t.contract(id);
    t.run(5);
    t.sim.spawnIncident('cooling', 'closet', 20);
    t.cmd({ c: 'repair', room: 'closet' });
    expect(t.s.rooms.closet.coolBad).toBe(0);
    t.run(30);
    expect(t.s.rooms.closet.coolBad).toBe(0);
    expect(Object.keys(t.s.incidents).length).toBe(0);
  });

  it('a failed fan overheats only its own server', () => {
    const t = setup();
    const a = t.server({}, 'raid1', 'web', 1);
    const b = t.server({}, 'raid1', 'web', 3);
    t.sim.spawnIncident('fan', a, 3);
    t.run(6);
    expect(t.s.servers[a].fanBad).toBe(true);
    expect(t.s.servers[a].temp - t.s.servers[b].temp).toBeCloseTo(C.FAN_PENALTY, 0);
    t.s.inv.fan = 1;
    t.cmd({ c: 'take', part: 'fan' });
    expect(t.cmd({ c: 'swap', server: a })).toBe(true);
    t.run(1);
    expect(t.s.servers[a].temp).toBeCloseTo(t.s.servers[b].temp, 0);
  });
});

describe('network', () => {
  it('a server is only online with a path to the uplink', () => {
    const t = setup();
    const id = t.server();
    t.run(1);
    expect(t.s.servers[id].online).toBe(true);
    const up = Object.values(t.s.cables).find((c) => c.k === 'net' && c.b?.d === 'router')!;
    t.cmd({ c: 'unplug', cable: up.id });
    t.run(1);
    expect(t.s.servers[id].online).toBe(false);
    const sw = Object.values(t.s.switches)[0];
    t.cmd({ c: 'cableStart', dev: sw.id, k: 'net' });
    t.cmd({ c: 'cableEnd', dev: 'router' });
    t.run(1);
    expect(t.s.servers[id].online).toBe(true);
    expect(sw.up).toBe(true);
  });

  it('a switch without power forwards nothing', () => {
    const t = setup();
    const id = t.server();
    const sw = Object.values(t.s.switches)[0];
    const pwr = Object.values(t.s.cables).find((c) => c.k === 'pwr' && c.a.d === sw.id)!;
    t.cmd({ c: 'unplug', cable: pwr.id });
    t.run(1);
    expect(t.s.servers[id].online).toBe(false);
  });

  it('rejects impossible links and respects the port count of the router', () => {
    const t = setup();
    const a = t.build();
    t.cmd({ c: 'grab', id: a });
    t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 1 });
    const b = t.build();
    t.cmd({ c: 'grab', id: b });
    t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 2 });
    t.cmd({ c: 'cableStart', dev: a, k: 'net' });
    expect(t.cmd({ c: 'cableEnd', dev: b })).toBe(false);
    expect(t.cmd({ c: 'cableEnd', dev: 'pdu:closet:0' })).toBe(false);
    expect(t.cmd({ c: 'cableEnd', dev: 'router' })).toBe(true);
    // Router: switch + server a use both ports of the first uplink level.
    t.cmd({ c: 'cableStart', dev: b, k: 'net' });
    expect(t.cmd({ c: 'cableEnd', dev: 'router' })).toBe(false);
    t.cmd({ c: 'cableCancel' });
    expect(Object.values(t.s.cables).every((c) => c.b)).toBe(true);
  });

  it('an overloaded uplink degrades every service', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { traffic: 400 });
    t.run(2);
    expect(t.s.infra.wan).toBe(400);
    expect(t.s.servers[id].nf).toBe(0.5);
    expect(t.s.servers[id].q).toBe(0.5);
    const before = t.s.contracts[cid].D;
    t.run(10);
    expect(t.s.contracts[cid].D).toBeGreaterThan(before + 4);
    t.cmd({ c: 'upgrade', what: 'uplink' });
    t.run(2);
    expect(t.s.servers[id].q).toBe(1);
  });

  it('a DDoS floods the uplink; throttling, scrubbing or a protection plan help', () => {
    const t = setup();
    const a = t.server({}, 'raid1', 'web', 1);
    const b = t.server({}, 'raid1', 'web', 3);
    const ca = t.contract(a, { traffic: 40 });
    t.contract(b, { traffic: 40 });
    t.run(2);
    const inc = t.sim.spawnIncident('ddos', ca, 3)!;
    t.run(6);
    expect(t.s.contracts[ca].ddos).toBeGreaterThan(5);
    expect(t.s.servers[b].q).toBeLessThan(0.9);
    // Throttling the attacked server keeps the others healthy.
    t.cmd({ c: 'throttle', server: a, on: true });
    t.run(2);
    expect(t.s.servers[b].q).toBe(1);
    expect(t.s.servers[a].q).toBe(0.6);
    t.cmd({ c: 'throttle', server: a, on: false });
    const money = t.s.money;
    expect(t.cmd({ c: 'ddos', a: 'scrub' })).toBe(true);
    expect(t.s.money).toBeLessThan(money - C.SCRUB_PRICE + 5);
    t.run(2);
    expect(t.s.servers[a].q).toBe(1);
    expect(t.s.servers[b].q).toBe(1);
    t.run(inc.until - t.s.time + 2);
    expect(t.s.contracts[ca].ddos).toBe(1);
    expect(Object.keys(t.s.incidents).length).toBe(0);
  });
});

describe('contracts and SLA', () => {
  it('pays per hour while the service runs', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { pay: 60 });
    const m = t.s.ledger.inc;
    t.run(60);
    expect(t.s.ledger.inc - m).toBeCloseTo(60, 0);
    expect(t.s.rate).toBe(60);
    expect(t.s.contracts[cid].earned).toBeCloseTo(60, 0);
    expect(availability(t.s.contracts[cid])).toBe(1);
  });

  it('does not count downtime during the setup period', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id);
    t.cmd({ c: 'assign', contract: cid, server: null });
    t.run(C.GRACE - 60);
    expect(t.s.contracts[cid].D).toBe(0);
    t.run(120);
    expect(t.s.contracts[cid].D).toBeGreaterThan(30);
  });

  it('downtime beyond the SLA budget costs a penalty, more of it loses the customer', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { sla: 0.999, pay: 100 });
    t.s.contracts[cid].grace = 0;
    expect(slaBudget(0.999)).toBeCloseTo(10.08);
    t.run(5);
    t.cmd({ c: 'power', server: id, on: false });
    t.run(9);
    expect(t.s.contracts[cid].breach).toBe(false);
    const money = t.s.money;
    const rep = t.s.rep;
    t.run(8);
    expect(t.s.contracts[cid].breach).toBe(true);
    expect(t.s.money).toBeLessThan(money - 590);
    expect(t.s.rep).toBeLessThan(rep);
    expect(t.toasts()).toContain('t.breach');
    t.run(70);
    expect(t.s.contracts[cid]).toBeUndefined();
    expect(t.s.stats.lost).toBe(1);
    expect(t.s.servers[id].contracts).toEqual([]);
    expect(t.toasts()).toContain('t.lost');
  });

  it('a 99 % contract tolerates a reboot', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { sla: 0.99 });
    t.s.contracts[cid].grace = 0;
    t.cmd({ c: 'power', server: id, on: false });
    t.run(C.SHUTDOWN + 1);
    t.cmd({ c: 'power', server: id, on: true });
    t.run(C.BOOT + 2);
    expect(t.s.contracts[cid].up).toBe(true);
    expect(t.s.contracts[cid].breach).toBe(false);
    expect(availability(t.s.contracts[cid])).toBeGreaterThan(0.99);
  });

  it('the downtime account recovers over the SLA window', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id);
    t.s.contracts[cid].D = 50;
    t.s.contracts[cid].end = 1e9;
    t.run(C.SLA_WINDOW, 5);
    expect(t.s.contracts[cid].D).toBeGreaterThan(15);
    expect(t.s.contracts[cid].D).toBeLessThan(22);
  });

  it('a finished contract pays a bonus, raises the reputation and offers a renewal', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { days: 1 });
    const rep = t.s.rep;
    t.run(C.DAY + 2, 1);
    expect(t.s.contracts[cid]).toBeUndefined();
    expect(t.s.stats.done).toBe(1);
    expect(t.s.rep).toBeGreaterThan(rep);
    const renew = Object.values(t.s.offers).find((o) => o.renew === id)!;
    expect(renew.pay).toBeGreaterThan(60);
    t.cmd({ c: 'accept', offer: renew.id });
    const c2 = Object.values(t.s.contracts)[0];
    expect(c2.server).toBe(id);
    expect(t.s.servers[id].contracts).toEqual([c2.id]);
  });

  it('only a server that meets the requirements can be assigned', () => {
    const t = setup();
    const id = t.server();
    const oid = 'o' + t.s.nid++;
    t.s.offers[oid] = { id: oid, cust: 'DB AG', req: { svc: 'db', cores: 4, ram: 16, tol: 1 }, sla: 0.99, pay: 50, days: 2, traffic: 5, exp: 1e9, tier: 1 };
    t.cmd({ c: 'accept', offer: oid });
    const cid = Object.keys(t.s.contracts)[0];
    expect(t.cmd({ c: 'assign', contract: cid, server: id })).toBe(false);
    expect(t.toasts()).toContain('r.req_svc');
    expect(t.s.contracts[cid].server).toBeNull();
  });
});

describe('money', () => {
  it('orders cost the parts plus shipping and arrive as a crate on the ramp', () => {
    const t = setup({ capital: 1000 });
    expect(t.cmd({ c: 'order', parts: { case1u: 1, hdd2: 2 }, express: false })).toBe(true);
    expect(t.s.money).toBe(1000 - 110 - 120 - C.SHIPPING);
    expect(t.cmd({ c: 'order', parts: { cpu_v8: 4 }, express: false })).toBe(false);
    expect(t.cmd({ c: 'order', parts: { cpu_a64: 1 }, express: false })).toBe(false);
    t.run(C.DELIVERY + 1);
    const crate = Object.values(t.s.items)[0];
    expect(crate).toMatchObject({ kind: 'crate', loc: { t: 'ramp', i: 0 }, parts: { case1u: 1, hdd2: 2 } });
    t.cmd({ c: 'grab', id: crate.id });
    expect(t.cmd({ c: 'unpack' })).toBe(true);
    expect(t.s.inv).toMatchObject({ case1u: 1, hdd2: 2 });
    const before = t.s.money;
    t.cmd({ c: 'sell', part: 'hdd2', n: 2 });
    expect(t.s.inv.hdd2).toBe(0);
    expect(t.s.money).toBe(before + 60);
    expect(t.s.ledger.buy).toBe(110 + 120 + C.SHIPPING);
  });

  it('charges electricity, rent and fees over the day', () => {
    const t = setup({ diff: 2 });
    t.s.nextInc = 1e9;
    // Rewards of daily tasks and stories go to the cash without the ledger on purpose; leave them out here.
    Object.assign(t.sim as object, { stepDaily: () => {}, stepStories: () => {} });
    const id = t.server();
    t.contract(id);
    const day = Math.floor(t.s.time / C.DAY);
    while (Math.floor(t.s.time / C.DAY) === day) t.run(10, 1);
    const m0 = t.s.money;
    t.run(C.DAY, 1);
    const l = t.s.ledgerPrev;
    expect(l.rent).toBeCloseTo(60, 0);
    expect(l.power).toBeGreaterThan(5);
    expect(l.power).toBeLessThan(40);
    expect(l.inc).toBeCloseTo(60 * 24, -1);
    // The account is rounded to cents every step, the ledger is not: over a day that may differ by a few francs.
    expect(t.s.money - m0).toBeCloseTo(l.inc - l.rent - l.power - l.fees - l.pen - l.buy, -1);
  });

  it('a loan helps out and accrues interest', () => {
    const t = setup({ capital: 0 });
    expect(t.cmd({ c: 'loan', a: 'take', n: 1e9 })).toBe(false);
    expect(t.cmd({ c: 'loan', a: 'take', n: 2000 })).toBe(true);
    expect(t.s.money).toBe(2000);
    t.run(C.DAY, 2);
    expect(t.s.loan).toBe(2060);
    t.cmd({ c: 'loan', a: 'repay', n: 5000 });
    expect(t.s.loan).toBeGreaterThan(0);
    expect(t.s.money).toBeLessThan(1);
  });
});

describe('several contracts on one server', () => {
  /** Accepts an offer with the given requirements and returns the contract id. */
  const accept = (t: ReturnType<typeof setup>, req: Req, traffic = 10, pay = 40) => {
    const oid = 'o' + t.s.nid++;
    t.s.offers[oid] = { id: oid, cust: 'Kunde ' + oid, req, sla: 0.99, pay, days: 5, traffic, exp: 1e9, tier: 1 };
    t.cmd({ c: 'accept', offer: oid });
    return Object.keys(t.s.contracts).at(-1)!;
  };

  it('serves contracts of the same service side by side and pays for each', () => {
    const t = setup();
    const id = t.server(); // 4 cores, 8 GB, 2 TB mirrored
    const a = accept(t, { svc: 'web', cores: 2, ram: 4 }, 20);
    const b = accept(t, { svc: 'web', cores: 2, ram: 4, tb: 1 }, 30);
    expect(t.cmd({ c: 'assign', contract: a, server: id })).toBe(true);
    expect(t.cmd({ c: 'assign', contract: b, server: id })).toBe(true);
    expect(t.s.servers[id].contracts).toEqual([a, b]);
    t.run(60);
    expect(t.s.contracts[a].up && t.s.contracts[b].up).toBe(true);
    expect(t.s.rate).toBe(80);
    // Their traffic adds up on the way out.
    expect(t.s.infra.wan).toBe(50);
    expect(sharedUse(t.s.servers[id], [t.s.contracts[a].req, t.s.contracts[b].req]).cores).toEqual({ used: 4, has: 4 });
  });

  it('a contract only fits into what the others leave, and only with the same service', () => {
    const t = setup();
    const id = t.server();
    const a = accept(t, { svc: 'web', cores: 3, ram: 4 });
    const b = accept(t, { svc: 'web', cores: 2, ram: 2 });
    const c = accept(t, { svc: 'web', ram: 6 });
    const d = accept(t, { svc: 'db', cores: 1 });
    expect(t.cmd({ c: 'assign', contract: a, server: id })).toBe(true);
    expect(t.cmd({ c: 'assign', contract: b, server: id })).toBe(false);
    expect(t.toasts()).toContain('r.req_used_cores');
    expect(t.cmd({ c: 'assign', contract: c, server: id })).toBe(false);
    expect(t.toasts()).toContain('r.req_used_ram');
    expect(t.cmd({ c: 'assign', contract: d, server: id })).toBe(false);
    expect(t.toasts()).toContain('r.req_svc');
    expect(t.s.servers[id].contracts).toEqual([a]);
    // Unassigning one frees its share for the next.
    expect(t.cmd({ c: 'assign', contract: a, server: null })).toBe(true);
    expect(t.s.contracts[a].server).toBeNull();
    expect(t.cmd({ c: 'assign', contract: b, server: id })).toBe(true);
    expect(t.cmd({ c: 'assign', contract: c, server: id })).toBe(true); // 2 + 6 GB fill the 8 GB exactly
    expect(t.s.servers[id].contracts).toEqual([b, c]);
  });

  it('moving a contract to another server keeps the others where they are', () => {
    const t = setup();
    const one = t.server();
    const two = t.server({}, 'raid1', 'web', 3);
    const a = accept(t, { svc: 'web', cores: 1 });
    const b = accept(t, { svc: 'web', cores: 1 });
    t.cmd({ c: 'assign', contract: a, server: one });
    t.cmd({ c: 'assign', contract: b, server: one });
    expect(t.cmd({ c: 'assign', contract: a, server: two })).toBe(true);
    expect(t.s.servers[one].contracts).toEqual([b]);
    expect(t.s.servers[two].contracts).toEqual([a]);
    expect(t.s.contracts[a].server).toBe(two);
  });

  it('when a server no longer has room for all, the contract assigned last goes without', () => {
    const t = setup();
    const id = t.server();
    const a = accept(t, { svc: 'web', cores: 2 });
    const b = accept(t, { svc: 'web', cores: 2 });
    t.cmd({ c: 'assign', contract: a, server: id });
    t.cmd({ c: 'assign', contract: b, server: id });
    // Stands in for parts taken out later: the first contract now needs more than its old share.
    t.s.contracts[a].req.cores = 3;
    t.run(5);
    expect(t.s.contracts[a].up).toBe(true);
    expect(t.s.contracts[b].up).toBe(false);
    expect(t.s.servers[id].q).toBe(0);
  });
});
