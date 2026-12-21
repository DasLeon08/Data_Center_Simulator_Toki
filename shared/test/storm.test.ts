// The disaster night: announced at noon, taken on by choice, four waves, measures that each help against one of them, a
// reward by the share of customers that stay online, and nothing at all for whoever does not want it.
import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, STORM_CUST, STORM_FIRST, STORM_LEN, STORM_LEVELS, STORM_SLA, UPS_LEVELS, stormCut, stormWeak, STORM_START, STORM_WAVES, migrate, newNight, stormNow, stormOpen, stormPrice, stormReward, stormStars, toSave, type SimEvent } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
/** A game with a running customer server and enough customers on it, at noon of a late day. */
function late(n = STORM_CUST): T {
  const t = setup({ diff: 2, capital: 1_000_000 });
  const id = t.build();
  t.rackIt(id);
  t.cmd({ c: 'power', server: id, on: true }); t.run(15);
  t.s.nextInc = 1e9; t.s.nextOffer = 1e9; t.s.nextEvent = 1e9; t.s.nextTender = 1e9; t.s.nextDecision = 1e9;
  t.s.time = 5 * C.DAY + 11 * 60; t.s.storm.next = 1;
  for (let i = 0; i < n; i++) t.s.contracts['c9' + i] = { id: 'c9' + i, cust: 'Kunde ' + i, req: { svc: 'web' }, server: id, server2: null, pay: 20, sla: 0.95, end: 1e9, days: 9, traffic: 1, ddos: 1, up: true, breach: false, D: 0, grace: 0, earned: 0, drain: 0 } as never;
  // The rules of a storm, not those of a network, are tested here: every customer is up while the power is there.
  const sim = t.sim as unknown as { stepContracts(dt: number): void; supply(site: string): boolean };
  sim.stepContracts = () => { for (const c of Object.values(t.s.contracts)) c.up = sim.supply('hq'); t.s.rate = 1000; };
  return t;
}
const toNoon = (t: T) => t.run(62, 0.25);
const events = (t: T) => t.events.filter((e) => e.e === 'storm') as Extract<SimEvent, { e: 'storm' }>[];
const through = (t: T) => { t.s.time = t.s.storm.cur!.at - 1; t.run(STORM_LEN + 3, 0.25); };

describe('disaster night', () => {
  it('is announced at noon, only in a grown data center with customers', () => {
    const t = late();
    toNoon(t);
    expect(t.s.storm.cur).toMatchObject({ yes: false, at: 5 * C.DAY + STORM_START });
    expect(t.toasts()).toContain('t.stormWarn');
    const few = late(STORM_CUST - 1); toNoon(few);
    expect(few.s.storm.cur).toBeNull();
    const off = late(); off.cmd({ c: 'storm', a: 'ask', on: false }); toNoon(off);
    expect(off.s.storm.cur).toBeNull();
    expect(stormOpen(setup({ diff: 0 }).s)).toBe(false);
    expect(stormOpen(setup({ sandbox: true, diff: 2 }).s)).toBe(false);
    const c = setup({ mode: 'career', diff: 2 }); c.s.stage = 5;
    expect(stormOpen(c.s)).toBe(false);
    c.s.stage = 12;
    expect(stormOpen(c.s)).toBe(true);
    // The first one does not come on the first days.
    const young = late(); young.s.storm.next = 0; toNoon(young);
    expect(young.s.storm.cur).toBeNull();
    expect(young.s.storm.next).toBeGreaterThan(young.s.time + STORM_FIRST - 120);
  });

  it('passes by when nobody takes it on, and can be turned down', () => {
    const t = late(); toNoon(t);
    through(t);
    expect(t.s.storm.cur).toBeNull();
    expect(events(t).length).toBe(0);
    expect(Object.values(t.s.incidents).length).toBe(0);
    const u = late(); toNoon(u);
    expect(u.cmd({ c: 'storm', a: 'no' })).toBe(true);
    expect(u.s.storm.cur).toBeNull();
    expect(u.cmd({ c: 'storm', a: 'yes' })).toBe(false);
  });

  it('brings four waves; without a UPS the power cuts cost stars, with one the night is a success', () => {
    const t = late(); toNoon(t);
    expect(t.cmd({ c: 'storm', a: 'yes' })).toBe(true);
    const m = t.s.money;
    through(t);
    const [e] = events(t);
    expect(e.waves.length).toBe(4);
    expect(e.waves.every((w) => w !== null)).toBe(true);
    // The first cut takes 75 of 120 minutes.
    expect(e.waves[0]!).toBeLessThan(0.6);
    expect(e.waves[1]).toBe(1);
    expect(e.stars).toBeLessThan(3);
    expect(t.s.money - m).toBeGreaterThanOrEqual(e.reward - 200);
    const u = late(); u.s.power.hq.ups = 3; u.s.power.hq.upsWm = 1e6; toNoon(u);
    u.cmd({ c: 'storm', a: 'yes' });
    through(u);
    const [f] = events(u);
    expect(f).toMatchObject({ stars: 3, share: 1, prep: 0, lvl: 1 });
    expect(f.reward).toBe(stormReward(1000, 3));
    expect(u.s.storm).toMatchObject({ n: 1, best: 3, cur: null, lvl: 2 });
    expect(u.s.power.hq.grid).toBe(true);
  });

  it('gets stronger after a night with three stars, up to level five, and says when the UPS is too weak', () => {
    const t = late(); toNoon(t);
    // No UPS at all, then one that lasts, then a storm that outlasts it.
    expect(stormWeak(t.s)).toEqual(['hq']);
    t.s.power.hq.ups = 1;
    expect(stormWeak(t.s)).toEqual([]);
    t.s.power.hq.itLoad = 1e6;
    expect(stormWeak(t.s)).toEqual(['hq']);
    for (let l = 2; l <= STORM_LEVELS; l++) { expect(stormCut(l)).toBeGreaterThan(stormCut(l - 1)); expect(stormReward(5000, 3, l)).toBeGreaterThan(stormReward(5000, 3, l - 1)); }
    // Even the strongest first cut is shorter than a UPS at full load lasts.
    for (const u of UPS_LEVELS.slice(1)) expect(u.wm / u.cap).toBeGreaterThan(stormCut(STORM_LEVELS));
    t.s.storm.lvl = STORM_LEVELS; t.s.power.hq.ups = 3; t.s.power.hq.upsWm = 1e6; t.s.power.hq.itLoad = 0;
    t.cmd({ c: 'storm', a: 'yes' });
    through(t);
    expect(events(t)[0]).toMatchObject({ stars: 3, lvl: STORM_LEVELS });
    expect(t.s.storm.lvl).toBe(STORM_LEVELS);
  });

  it('a hired generator bridges the cuts, the crew and the filter take care of their waves', () => {
    const t = late(); toNoon(t);
    expect(t.cmd({ c: 'storm', a: 'prep', what: 'gen' })).toBe(false);
    t.cmd({ c: 'storm', a: 'yes' });
    for (const what of ['gen', 'filter', 'crew'] as const) {
      const m = t.s.money, price = stormPrice(t.s);
      expect(t.cmd({ c: 'storm', a: 'prep', what })).toBe(true);
      expect(m - t.s.money).toBe(price);
      expect(t.cmd({ c: 'storm', a: 'prep', what })).toBe(false);
    }
    t.s.time = t.s.storm.cur!.at - 1;
    const at = t.s.time + 1;
    t.run(STORM_WAVES[1].at + 15);
    const ddos = Object.values(t.s.incidents).find((i) => i.k === 'ddos')!;
    expect(ddos.scrub).toBe(true);
    expect(stormNow(t.s)).toBe(true);
    t.run(at + STORM_WAVES[2].at + 40 - t.s.time);
    expect(Object.values(t.s.rooms).every((r) => r.coolBad === 0)).toBe(true);
    t.run(at + STORM_LEN + 2 - t.s.time);
    const [e] = events(t);
    // The generator feeds the servers without any UPS.
    expect(e.waves[0]!).toBe(1);
    expect(e.stars).toBe(3);
    // Too late now.
    expect(t.cmd({ c: 'storm', a: 'prep', what: 'gen' })).toBe(false);
  });

  it('counts a customer that left in anger as offline, one whose contract ended not at all', () => {
    const t = late(); toNoon(t);
    t.cmd({ c: 'storm', a: 'yes' });
    t.s.power.hq.ups = 3; t.s.power.hq.upsWm = 1e6;
    t.s.time = t.s.storm.cur!.at - 1; t.run(5);
    expect(Object.keys(t.s.storm.cur!.base!).length).toBe(STORM_CUST);
    t.s.storm.cur!.base!.c90 = t.s.time - 1;
    delete t.s.contracts.c90;
    delete t.s.contracts.c91;
    t.run(STORM_LEN);
    expect(events(t)[0].share).toBeCloseTo((STORM_CUST - 2) / (STORM_CUST - 1), 5);
  });

  it('rewards by stars, is kind to the SLA, and leaves chance out of the night', () => {
    expect([0.5, 0.6, 0.85, 0.95].map(stormStars)).toEqual([0, 1, 2, 3]);
    expect(stormReward(100, 0)).toBe(0);
    expect(stormReward(10, 1)).toBeLessThan(stormReward(10, 2));
    expect(stormReward(5000, 2)).toBeLessThan(stormReward(5000, 3));
    // Hiring everything still pays with two stars.
    const t = late(); t.s.rate = 4000;
    expect(3 * stormPrice(t.s)).toBeLessThan(stormReward(4000, 2));
    expect(STORM_SLA).toBeLessThan(1);
    toNoon(t); t.cmd({ c: 'storm', a: 'yes' }); t.s.nextInc = 0;
    t.s.time = t.s.storm.cur!.at; t.run(3);
    expect(t.s.nextInc).toBeGreaterThan(t.s.storm.cur!.at + STORM_LEN);
  });

  it('comes to an older save switched on, with nothing announced', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 34; delete save.state.storm;
    expect(migrate(save).state.storm).toEqual({ ask: true, next: 0, cur: null, n: 0, best: 0, lvl: 1 });
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(35);
    expect(newNight(1200).wave).toBe(0);
  });
});
