// The quality round of 12.8: one test for every fault found, and a short run of players who press everything.
import { describe, expect, it, vi } from 'vitest';
import {
  C, LOSS_RUN, PORTS, SAVE_VERSION, SHIP, SITES, SLA_HEAL, STORM_LEN, STORM_LEVELS, STORM_START, STORM_WAVES, Sim, atSea, bestPort, wishOf, callFixed, goalProgress, maxLoan, migrate, moonLacks, moonLeft, moonSupply, newGame,
  newNight, ownMoney, slaBudget, stormWeak, swapFor, upsRuntime, type Contract, type SimState,
} from '../src/index';
import { technician } from './fixer';
import { GAMES, faultsOf, fuzz } from './fuzz';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
const cust = (id: string, server: string | null, over: Partial<Contract> = {}) => ({ id, cust: 'K ' + id, req: { svc: 'web' }, server, server2: null, pay: 20, sla: 0.99, end: 1e9, days: 9, traffic: 1, ddos: 1, D: 0, breach: false, up: false, grace: 0, tier: 1, earned: 0, ...over }) as unknown as Contract;
const calm = (t: T) => { for (const k of ['nextInc', 'nextOffer', 'nextEvent', 'nextTender', 'nextDecision'] as const) (t.s as unknown as Record<string, number>)[k] = 1e9; };

describe('money and reputation', () => {
  it('the bank lends as much as the customers pay in a day, and borrowed money reaches no goal', () => {
    const t = setup({ diff: 2, capital: 0 });
    expect(maxLoan(t.s)).toBe(10000);
    for (let i = 0; i < 10; i++) t.s.contracts['c' + i] = cust('c' + i, null, { pay: 500 });
    expect(maxLoan(t.s)).toBe(120000);
    expect(t.cmd({ c: 'loan', a: 'take', n: 120000 })).toBe(true);
    expect(t.s.money).toBe(120000); expect(ownMoney(t.s)).toBe(0);
    expect(goalProgress(t.s, { k: 'money', n: 100000 }).done).toBe(false);
    expect(t.cmd({ c: 'loan', a: 'take', n: 1 })).toBe(false);
  });

  it('after an outage the customers calm down within a day, and the reputation stops falling at once', () => {
    const t = setup({ diff: 2 }); calm(t);
    const id = t.server({ ram: ['ram4_8', 'ram4_8'] }), ids = Array.from({ length: 4 }, () => t.contract(id, { sla: 0.99, pay: 10 }));
    for (const c of ids) { Object.assign(t.s.contracts[c].req, { cores: 1, ram: 2 }); t.cmd({ c: 'assign', contract: c, server: id }); }
    t.run(2);
    for (const c of ids) { t.s.contracts[c].grace = 0; t.s.contracts[c].D = slaBudget(0.99) - 1; }
    t.s.rep = 50;
    t.cmd({ c: 'power', server: id, on: false }); t.run(30);
    expect(ids.every((c) => t.s.contracts[c].breach)).toBe(true);
    // One incident: 2 + 1 + 2/3 + 1/2 and a little for the time offline, not 4 × 2.
    expect(50 - t.s.rep).toBeGreaterThan(4); expect(50 - t.s.rep).toBeLessThan(4.8);
    t.cmd({ c: 'power', server: id, on: true }); t.run(12);
    const rep = t.s.rep, over = t.s.contracts[ids[0]].D - slaBudget(0.99);
    expect(ids.every((c) => t.s.contracts[c].up && t.s.contracts[c].breach)).toBe(true);
    t.run(20);
    expect(t.s.rep).toBe(rep);
    t.run((over / SLA_HEAL) * C.DAY);
    expect(ids.some((c) => t.s.contracts[c].breach)).toBe(false);
    expect(LOSS_RUN).toBeGreaterThan(30);
  });
});

describe('the first power cut', () => {
  it('is short when there is no UPS yet, the next ones are not', () => {
    const cut = (ups: number, seen: boolean, diff = 2) => { const t = setup({ diff }); calm(t); t.s.power.hq.ups = ups; if (seen) t.s.ach.push('seen:outage'); const i = (t.sim as unknown as { spawnIncident(k: string, id: string): { at: number; until: number } }).spawnIncident('outage', 'hq'); return i.until - i.at; };
    expect(cut(0, false)).toBeLessThanOrEqual(50);
    for (const x of [cut(0, true), cut(1, false), cut(0, false, 3)]) expect(x).toBeGreaterThanOrEqual(60);
  });
});

describe('the moon', () => {
  const base = () => { const t = setup({ capital: 50_000_000, diff: 0 }); t.s.research.done.push('robots', 'energy', 'quantum'); t.s.mega.satellite = { stage: 3, until: null } as never; expect(t.cmd({ c: 'buyRoom', room: 'mond' })).toBe(true); return t; };

  it('sends parts home that nobody can use up there', () => {
    const t = base();
    t.s.items.i9 = { id: 'i9', kind: 'crate', parts: { cpu_v4: 2, hdd2: 3 }, loc: { t: 'hand', p: 'p1' } } as never;
    t.s.players.p1.hold = { k: 'item', id: 'i9' };
    const at = SITES.mond.shelf!; Object.assign(t.s.players.p1, { x: at.x, z: at.z });
    const had = t.s.inv.cpu_v4 ?? 0;
    expect(t.cmd({ c: 'unpack' })).toBe(true);
    expect(t.s.moon.stock).toEqual({ hdd2: 3 }); expect(t.s.inv.cpu_v4).toBe(had + 2);
    expect(t.toasts()).toContain('t.moonBack');
  });

  it('takes no quantum computer, and an older save gets both back', () => {
    const t = base();
    expect(t.cmd({ c: 'buyQpu', room: 'mond', slot: 1 })).toBe(false);
    const s = JSON.parse(JSON.stringify(t.s)) as SimState, money = s.money;
    s.qpus['mond:1'] = { id: 'mond:1', cold: 0, draw: 0, job: null, q: 1 } as never; s.moon.stock = { cpu_v4: 2, hdd2: 1 };
    const m = migrate({ v: 39, meta: { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }, state: s });
    expect(m.v).toBe(SAVE_VERSION); expect(m.state.qpus).toEqual({}); expect(m.state.money).toBe(money + C.QPU_PRICE);
    expect(m.state.moon.stock).toEqual({ hdd2: 1 });
  });

  it('wakes a server by day only if the battery lasts until sunset', () => {
    const t = base(), p = t.s.power.mond;
    t.s.moon.reactor = 1; p.battery = 1; p.bat = 0.05; t.s.time = 0;
    const load = moonSupply(t.s) + 1500;
    expect(moonLacks(t.s, load)).toBe(false);
    expect(moonLacks(t.s, load, true)).toBe(true);
    p.bat = (1500 * moonLeft(t.s.time)) / 60000 + 1;
    expect(moonLacks(t.s, load, true)).toBe(false);
  });
});

describe('the disaster night', () => {
  const night = (t: T, yes = true) => { t.s.storm.cur = { ...newNight(t.s.time + 60), yes: false }; if (yes) t.cmd({ c: 'storm', a: 'yes' }); return t.s.storm.cur!; };

  it('counts everybody who was online when it was taken on', () => {
    const t = setup({ diff: 2 }); calm(t);
    const id = t.server(), c1 = t.contract(id, { traffic: 1 }); t.run(3);
    expect(t.s.contracts[c1].up).toBe(true);
    const c = night(t);
    // Taken off the server just before eight, and put back afterwards.
    t.s.time = c.at - 2; t.cmd({ c: 'assign', contract: c1, server: null }); t.run(4);
    expect(c.base).toEqual({ [c1]: t.s.contracts[c1].end });
    expect(c.sum[0] + c.sum[1]).toBe(0);
  });

  it('looks at what really hangs on the UPS: the AI campus has its own', () => {
    const t = setup({ diff: 2 }), p = t.s.power.dc2;
    p.itLoad = 50000; p.upsW = 0; p.ups = 0;
    expect(stormWeak(t.s)).toEqual([]);
    p.upsW = 1000;
    expect(stormWeak(t.s)).toEqual(['dc2']);
    p.upsWm = 60000;
    expect(upsRuntime(t.s, 'dc2')).toBe(60);
  });

  it('leaves the moon alone, and the last cut is over with the storm at every level', () => {
    for (const lvl of [1, STORM_LEVELS]) {
      const t = setup({ diff: 2 }); calm(t);
      t.server();
      t.s.rooms.mond.owned = true; t.s.rooms.mond.heat = 9e5; t.s.storm.lvl = lvl;
      const c = night(t), sim = t.sim as unknown as { stormWave(c: unknown, k: string): void };
      t.s.time = c.at + STORM_WAVES[2].at; sim.stormWave(c, 'cool');
      expect(Object.values(t.s.incidents).filter((i) => i.k === 'cooling').map((i) => i.target)).not.toContain('mond');
      t.s.incidents = {}; t.s.time = c.at + STORM_WAVES[3].at; sim.stormWave(c, 'last');
      const cut = Object.values(t.s.incidents).find((i) => i.k === 'outage')!;
      expect(cut.until).toBeLessThan(c.at + STORM_LEN);
      expect(STORM_START).toBe(1200);
    }
  });
});

describe('the ship', () => {
  const ship = () => { const t = setup({ capital: 5_000_000, diff: 2 }); calm(t); expect(t.cmd({ c: 'buyRoom', room: 'schiff' })).toBe(true); return t; };

  it('stays in port while a disaster night is coming, burglars stay ashore, and the autopilot is not asked', () => {
    const t = ship();
    t.s.incidents.x1 = { id: 'x1', k: 'thief', target: SHIP, n: 0, at: t.s.time + 1, until: 0, ph: 0, scrub: false, hurt: false };
    expect(t.cmd({ c: 'ship', a: 'sail', port: 'busan' })).toBe(true);
    expect(t.s.incidents.x1).toBeUndefined(); expect(atSea(t.s)).toBe(true);
    t.s.ship.card = t.s.time + 1; t.cmd({ c: 'ship', a: 'auto', on: true }); t.run(10);
    expect(t.s.decision).toBeNull();
    t.s.ship.eta = t.s.time; t.run(2); expect(atSea(t.s)).toBe(false);
    // Customers on board whom another port would pay more for: the autopilot wants to leave.
    const id = t.build(); t.s.racks['schiff:0'] = { id: 'schiff:0', room: SHIP, pdu: 1, ov: 0, trip: false, load: 0 } as never; t.s.servers[id].loc = { t: 'rack', rack: 'schiff:0', u: 1 };
    const wants = () => PORTS.some((p) => { t.s.contracts.k0 = cust('k0', id, { req: { svc: wishOf(t.s, p.id).svc } as never, up: true, pay: 500 }); t.s.servers[id].contracts = ['k0']; return !!bestPort(t.s); });
    expect(wants()).toBe(true);
    (t.sim as unknown as { stepContracts(): void }).stepContracts = () => { t.s.contracts.k0.up = true; };
    // Ready for days, but the night is taken on.
    t.s.storm.cur = { ...newNight(t.s.time + 3 * C.DAY), yes: true }; t.s.ship.eta = t.s.time - 5 * C.DAY;
    t.run(130); expect(atSea(t.s)).toBe(false);
    t.s.storm.cur = null; expect(wants()).toBe(true); t.s.contracts.k0.up = true; t.run(62); expect(atSea(t.s)).toBe(true);
  });
});

describe('working', () => {
  it('a warning ends as soon as its cause is gone', () => {
    const t = setup({ diff: 2 }); calm(t);
    t.server();
    const spawn = (t.sim as unknown as { spawnIncident(k: string, id: string): unknown }).spawnIncident.bind(t.sim);
    spawn('cooling', 'closet'); t.run(1);
    expect(Object.keys(t.s.incidents)).toHaveLength(1);
    expect(t.cmd({ c: 'repair', room: 'closet' })).toBe(true); t.run(0.5);
    expect(t.s.incidents).toEqual({});
  });

  it('a spare part goes to the server it fits, not simply to the first broken one', () => {
    const t = setup({ diff: 0 });
    const big = t.build({ disks: ['hdd8', 'hdd8'] }), small = t.build(), a = t.s.servers[big], b = t.s.servers[small];
    a.raid = b.raid = 'raid1'; a.disks[0].h = 2; b.disks[1].h = 1;
    expect(swapFor([a, b], 'hdd2')?.id).toBe(small);
    expect(swapFor([a, b], 'hdd8')?.id).toBe(big);
    expect(swapFor([a, b], 'fan')).toBeUndefined();
    // Dead or too weak: the strong power supply is for the one that needs it.
    a.psuBad = 1; b.pw = 'fail'; b.post = ['psu_weak'];
    expect(swapFor([a, b], 'psu300')).toBe(a);
  });

  it('a storm watch cannot be won without customers, nor its battery bought', () => {
    const s = newGame({ mode: 'endless', watch: true, seed: 3 }), sim = new Sim(s); sim.addPlayer('p1', 'A');
    for (const id of Object.keys(s.contracts)) expect(sim.apply('p1', { c: 'cancel', contract: id })).toBe(false);
    s.money = 1e6;
    expect(sim.apply('p1', { c: 'upgrade', what: 'ups', target: 'hq' })).toBe(false);
    s.contracts = {};
    for (let i = 0; i < 4 * 1440 && s.watch!.phase !== 'over'; i++) sim.step(0.25);
    expect(s.watch!.phase).toBe('over'); expect(s.watch!.n).toBeLessThanOrEqual(2);
  });

  it('the clock of a service call runs from the first thing done, whether the order was read or not', () => {
    const t = technician('bakery', 3.5, false);
    expect(callFixed(t.s).every(Boolean)).toBe(true);
    expect(t.s.call!.done).toBe(true); expect(t.s.call!.time).toBeGreaterThan(10);
  });

  it('nobody is rung in a room, and time spent alone does not count for a team job', () => {
    for (const room of [false, true]) {
      const s = GAMES.endless(4), sim = new Sim(s, room); sim.addPlayer('p1', 'A');
      s.stage = 9; s.diff = 2; s.time = 5 * C.DAY + 9 * 60; s.ring.next = s.time; s.incidents = {}; s.decision = null; s.storm.cur = null; s.nextInc = s.nextDecision = 1e9;
      for (let i = 0; i < 9; i++) s.contracts['c' + i] = cust('c' + i, null);
      const step = sim as unknown as { stepRing(): void; tick: number }; step.tick = 4; step.stepRing();
      expect(!!s.ring.cur).toBe(!room);
    }
    const t = setup({ diff: 1 }); t.sim.addPlayer('p2', 'B'); t.s.nextInc = 1e9; t.s.team.asked = 0;
    for (const r of ['roomA', 'roomB', 'hall']) t.s.rooms[r].owned = true;
    expect(t.cmd({ c: 'team', a: 'ask', kind: 'sync' })).toBe(true); t.cmd({ c: 'team', a: 'yes' }, 'p2'); t.run(5);
    const j = t.s.team.cur!, before = t.s.time - j.at;
    expect(j.on).toBe(true);
    t.sim.removePlayer('p2'); t.run(20); expect(t.s.time - j.at).toBeLessThanOrEqual(before + 1);
  });
});

describe('players who press everything', () => {
  it('break nothing, in any kind of game', { timeout: 60000 }, () => {
    for (const g of Object.keys(GAMES)) if (g !== 'late') for (const seed of [1, 2]) expect(fuzz(g, seed, 250)).toEqual([]);
  });
  it('and the check itself sees what is broken', () => {
    const s = GAMES.endless(1); s.money = NaN; s.servers.v1 = { id: 'v1', loc: { t: 'rack', rack: 'weg:1', u: 1 }, pw: 'off', case: 'case1u', gpus: [], gpuH: [], contracts: [] } as never;
    expect(faultsOf(s).join()).toMatch(/money is NaN.*missing rack/);
    const spy = vi.spyOn(Sim.prototype as unknown as { exec(): void }, 'exec').mockImplementation(() => { throw new Error('boom'); });
    try { expect(fuzz('endless', 1, 20).join()).toMatch(/command threw boom/); } finally { spy.mockRestore(); }
  });
});
