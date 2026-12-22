// The solar system: planets that move, windows worth waiting for, what is packed decides the stars, a robot as a reserve,
// outposts that bring something for good, and a colony on Mars that grows with what runs there.
import { describe, expect, it } from 'vitest';
import {
  BREAK, C, CHALLENGES, COLONY, COLONY_MAX, COLONY_NEEDS, DECISIONS, DECISION_BY_ID, FLIGHTS, GOOD_WINDOW, MARS, MARS_PAY, MARS_PRICE, MODULES, NEEDS, PLANET, PLANETS, SAVE_VERSION, SITES, SPACE_STEP, YEAR,
  arrived, cargoSlots, carried, chalProgress, climateOf, colonyId, colonyPop, covered, distMax, distMin, distOf, flightPrice, flightTime, fusionW, lightMin, makeDecision, marsPrice, megaPay, megaRes, migrate, modMul, newGame, newMars, newSpace,
  nextWindow, partPrice, planetOpen, rackDef, roomAt, roomUnlocked, scenarioProgress, siteAt, spaceOpen, starsFor, suggest, toSave, windowOf, type ModuleId, type PlanetId, type SimEvent,
} from '../src/index';
import { setup, type Build } from './helpers';

type T = ReturnType<typeof setup>;
const quiet = (t: T) => { for (const k of ['nextInc', 'nextOffer', 'nextEvent', 'nextTender', 'nextDecision'] as const) (t.s as unknown as Record<string, number>)[k] = 1e9; return t; };
/** A game with a moon base that has come far enough. */
function pad(money = 50_000_000): T { const t = quiet(setup({ capital: money, diff: 2 })); t.s.rooms.mond.owned = true; t.s.moon.step = SPACE_STEP; return t; }
const go = (t: T, to: PlanetId, mods: ModuleId[] = suggest(to, cargoSlots(t.s)), wait = false) => t.cmd({ c: 'space', a: 'go', to, mods, wait });
const landings = (t: T) => t.events.filter((e) => e.e === 'space') as Extract<SimEvent, { e: 'space' }>[];
/** Lets the flight to a place arrive, with this module broken. */
function land(t: T, to: PlanetId, broke: ModuleId | null = null) { const m = t.s.space.fly.find((x) => x.to === to)!; m.broke = broke; delete m.card; t.s.time = m.eta - 1; t.run(2); return landings(t).at(-1)!; }

describe('orbits', () => {
  it('the planets move, near ones fast and far ones slowly, and the distance stays between its limits', () => {
    for (const p of PLANETS) {
      const ds = Array.from({ length: 400 }, (_, i) => distOf(p.id, i * 97));
      expect(Math.min(...ds)).toBeGreaterThanOrEqual(distMin(p.id) - 1e-6); expect(Math.max(...ds)).toBeLessThanOrEqual(distMax(p.id) + 1e-6);
      expect(Math.max(...ds) - Math.min(...ds)).toBeGreaterThan(0.7);
    }
    // Real light times: Mars between 4 and 21 minutes, Pluto more than five hours.
    expect(lightMin('mars', nextWindow('mars', 0))).toBeCloseTo(4.3, 0); expect(lightMin('pluto', 0)).toBeGreaterThan(300);
  });

  it('the next window lies ahead, is the best moment, and comes back before anybody gets bored', () => {
    for (const p of PLANETS) for (const at of [0, 1234, 98765]) {
      const w = nextWindow(p.id, at);
      expect(w).toBeGreaterThanOrEqual(at); expect(windowOf(p.id, w)).toBeLessThan(0.001);
      expect(w - at).toBeLessThan(7 * C.DAY);
      expect(nextWindow(p.id, w + 5) - w).toBeGreaterThan(YEAR / 4);
    }
    const t = pad(), w = nextWindow('mars', 0), bad = w + (nextWindow('mars', w + 5) - w) / 2;
    expect(windowOf('mars', bad)).toBeGreaterThan(0.95);
    expect(flightTime(t.s, 'mars', bad)).toBeGreaterThan(flightTime(t.s, 'mars', w) * 1.8); expect(flightPrice('mars', bad)).toBeGreaterThan(flightPrice('mars', w) * 1.3);
    expect(GOOD_WINDOW).toBeLessThan(0.5);
  });
});

describe('packing', () => {
  it('everything needed fits everywhere with exactly one place left for a reserve', () => {
    let n = 0;
    for (const p of PLANETS) {
      const slots = 6 + Math.min(2, Math.floor(p.after / 3)), mods = suggest(p.id, slots);
      expect(mods, p.id).toHaveLength(slots); expect(covered(p.id, mods), p.id).toBe(1); expect(mods.filter((m) => m === 'bot'), p.id).toHaveLength(1); expect(mods).not.toContain('tank');
      // Without the robot any broken module costs stars, with it none does.
      for (const m of new Set(mods.filter((x) => x !== 'bot'))) {
        const bare = mods.filter((x) => x !== 'bot');
        expect(starsFor(covered(p.id, arrived({ mods, broke: m })))).toBe(3);
        const k = starsFor(covered(p.id, arrived({ mods: bare, broke: m }))); expect(k, p.id + ' ' + m).toBeLessThan(3); expect(k).toBeGreaterThan(0); n++;
      }
    }
    expect(n).toBeGreaterThan(30);
    // Panels are worth much near the sun and nothing far out.
    expect(carried('merkur', ['solar']).p).toBe(4); expect(carried('uranus', ['solar']).p).toBe(0);
    expect(NEEDS.every((k) => MODULES.some((m) => m.gives[k]))).toBe(true);
  });
});

describe('expeditions', () => {
  it('start from a moon base that is far enough, near places first', () => {
    const t = quiet(setup({ capital: 1e7, diff: 2 }));
    expect(spaceOpen(t.s)).toBe(false); expect(go(t, 'venus')).toBe(false); expect(t.toasts()).toContain('r.need_space');
    t.s.rooms.mond.owned = true; expect(spaceOpen(t.s)).toBe(false); t.s.moon.step = SPACE_STEP; expect(spaceOpen(t.s)).toBe(true);
    expect(PLANETS.filter((p) => planetOpen(t.s, p.id)).map((p) => p.id)).toEqual(['venus', 'mars']);
    t.s.space.out = { venus: 1, mars: 1, merkur: 1, ceres: 1, europa: 1, titan: 1 }; expect(PLANETS.every((p) => planetOpen(t.s, p.id))).toBe(true);
    expect(spaceOpen(newGame({ mode: 'endless', sandbox: true }))).toBe(true);
  });

  it('fly, arrive, build an outpost and pay a prize; three at once and one per place', () => {
    const t = pad(), money = t.s.money, rep = t.s.rep;
    expect(go(t, 'venus')).toBe(true); const m = t.s.space.fly[0];
    expect(money - t.s.money).toBe(m.paid); expect(m.eta - m.at).toBe(flightTime(t.s, 'venus', m.at, m.mods));
    expect(go(t, 'venus')).toBe(false);
    const paid = t.s.money, e = land(t, 'venus');
    expect(e).toMatchObject({ to: 'venus', stars: 3, was: 0, broke: null, saved: false }); expect(t.s.space.out).toEqual({ venus: 3 }); expect(t.s.space.fly).toEqual([]);
    expect(e.prize).toBeGreaterThan(50000); expect(e.prize).toBeLessThan(m.paid); expect(t.s.money).toBeGreaterThan(paid + e.prize - 10000); expect(t.s.rep).toBeGreaterThan(rep + 3);
    t.s.space.out = { venus: 3, merkur: 3, mars: 3 };
    expect(go(t, 'ceres') && go(t, 'europa') && go(t, 'titan')).toBe(true); expect(t.s.space.fly).toHaveLength(FLIGHTS); expect(go(t, 'venus')).toBe(false);
  });

  it('a broken module costs stars unless a robot is there, and the next flight makes up for it', () => {
    const t = pad(), bare = suggest('mars', 6).map((m) => (m === 'bot' ? 'tank' : m)) as ModuleId[];
    go(t, 'mars', bare); let e = land(t, 'mars', 'dish'); expect(e.stars).toBe(2); expect(t.s.space.out.mars).toBe(2); const first = e.prize;
    go(t, 'mars'); e = land(t, 'mars', 'dish'); expect(e).toMatchObject({ stars: 3, was: 2, saved: true }); expect(e.prize).toBeLessThan(first); expect(t.s.space.saved).toBe(1);
    // A worse one changes nothing and pays nothing.
    go(t, 'mars', bare); e = land(t, 'mars', 'dish'); expect(e.prize).toBe(0); expect(t.s.space.out.mars).toBe(3);
  });

  it('refuses nonsense and half-empty ships', () => {
    const t = pad();
    for (const mods of [[], ['dish'], Array(9).fill('cpu'), ['x'], 'dish', null, [{}]] as never[]) expect(go(t, 'venus', mods)).toBe(false);
    for (const to of ['erde', '__proto__', 'toString', null] as never[]) expect(t.cmd({ c: 'space', a: 'go', to, mods: ['cpu'] })).toBe(false);
    expect(t.toasts()).toContain('r.space_weak');
    t.s.money = 1000; expect(go(t, 'venus')).toBe(false); expect(t.s.space.fly).toEqual([]);
  });

  it('can wait for the window, and be called off until then for the whole price', () => {
    const t = pad(), money = t.s.money; t.s.time = nextWindow('mars', 0) + 2 * C.DAY;
    expect(go(t, 'mars', undefined, true)).toBe(true); const m = t.s.space.fly[0];
    expect(windowOf('mars', m.at)).toBeLessThan(0.01); expect(m.at).toBeGreaterThan(t.s.time + C.DAY);
    expect(t.cmd({ c: 'space', a: 'stop', id: m.id })).toBe(true); expect(t.s.money).toBe(money); expect(t.s.space.fly).toEqual([]);
    go(t, 'mars', undefined, true); const n = t.s.space.fly[0]; t.s.time = n.at + 1; expect(t.cmd({ c: 'space', a: 'stop', id: n.id })).toBe(false);
  });

  it('something breaks on about half of the flights', () => {
    const t = pad(1e12); let n = 0;
    for (let i = 0; i < 300; i++) { go(t, 'venus'); if (t.s.space.fly[0].broke) n++; t.s.space.fly = []; }
    expect(n / 300).toBeGreaterThan(BREAK - 0.1); expect(n / 300).toBeLessThan(BREAK + 0.1);
  });

  it('five cards only turn up out there, each about its flight', () => {
    const cards = DECISIONS.filter((d) => d.space); expect(cards).toHaveLength(5); expect(cards.some((d) => d.sea)).toBe(false);
    for (const d of cards) {
      const t = pad(); t.s.rate = 1000; go(t, 'mars'); const m = t.s.space.fly[0]; delete m.card; t.run(120);
      t.s.decision = { ...makeDecision(t.s, 'd9', d.id), to: 'mars' }; const eta = m.eta, rep = t.s.rep, money = t.s.money, cost = t.s.decision.cost, gain = t.s.decision.gain ?? 0;
      expect(t.cmd({ c: 'decide', id: 'd9', opt: 0 }), d.id).toBe(true);
      expect(t.s.money).toBeCloseTo(money - cost + gain, 0);
      if (d.id === 'swingby') expect(m.eta).toBeLessThan(eta - 30); else if (d.id === 'classcall') expect(m.eta).toBe(eta); else expect(m.eta).toBeGreaterThan(eta + 60);
      expect(t.s.rep > rep || modMul(t.s, 'res') > 1 || gain > 0 || m.eta < eta, d.id).toBe(true);
      expect(m.at).toBeLessThan(t.s.time);
    }
    const t = pad(), seen = new Set<string>();
    for (let i = 0; i < 60; i++) { t.s.space.fly = []; t.s.decision = null; go(t, 'mars'); const m = t.s.space.fly[0]; if (m.card === undefined) { seen.add('-'); continue; } t.s.time = m.card; t.run(2); const d = t.s.decision!; expect(DECISION_BY_ID[d.k].space).toBe(true); expect(d.to).toBe('mars'); seen.add(d.k); land(t, 'mars'); expect(t.s.decision).toBeNull(); }
    expect(seen.size).toBe(6);
  });
});

describe('outposts', () => {
  it('bring money and something of their own, more with every star', () => {
    const t = pad(), s = t.s, at = (id: PlanetId, n: number) => { s.space.out = n ? { [id]: n } : {}; };
    const gain = (id: PlanetId, f: () => number) => { at(id, 0); const a = f(); at(id, 1); const b = f(); at(id, 3); const c = f(); at(id, 0); return [a, b, c]; };
    const up = ([a, b, c]: number[]) => { expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b); }, down = ([a, b, c]: number[]) => { expect(b).toBeLessThan(a); expect(c).toBeLessThan(b); };
    up(gain('pluto', () => megaPay(s))); up(gain('merkur', () => fusionW(s))); up(gain('europa', () => megaRes(s)));
    down(gain('ceres', () => partPrice(s, 'gpu_a100') || partPrice(s, 'cpu_v4'))); down(gain('titan', () => flightTime(s, 'mars', 0))); down(gain('mars', () => marsPrice(s)));
    expect(marsPrice(s)).toBe(MARS_PRICE);
    // Pluto: the reputation has a floor.
    s.rep = 2; at('pluto', 2); t.run(1.5); expect(s.rep).toBeGreaterThanOrEqual(30);
    // Neptune: more time to act on every warning.
    const lead = () => { const i = (t.sim as unknown as { spawnIncident(k: string, x: string): { at: number } }).spawnIncident('outage', 'hq'); s.incidents = {}; return i.at - s.time; };
    at('neptun', 0); const a = lead(); at('neptun', 3); expect(lead()).toBe(a + 60);
  });
});

/** A server on Mars that runs a service for the colony. */
function onMars(t: T, svc: string, b: Build = {}, slot = 0, u = 1): string {
  t.cmd({ c: 'move', x: 3.2, z: 1.4, yaw: 0, pitch: 0 }); const id = t.build({ disks: ['hdd2', 'hdd2'], ...b });
  t.cmd({ c: 'grab', id }); expect(t.cmd({ c: 'travel', to: MARS, fast: true })).toBe(true);
  const rack = 'mars:' + slot, d = rackDef(rack)!; if (!t.s.racks[rack]) expect(t.cmd({ c: 'buyRack', room: 'mars', slot })).toBe(true);
  t.cmd({ c: 'move', x: d.x, z: d.z + 1.2, yaw: 0, pitch: 0 }); expect(t.cmd({ c: 'rackInsert', rack, u })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'pwr' }); expect(t.cmd({ c: 'cableEnd', dev: 'pdu:' + rack })).toBe(true);
  t.cmd({ c: 'cableStart', dev: id, k: 'net' });
  Object.assign(t.s.players.p1, { x: SITES.mars.arrive.x, z: SITES.mars.arrive.z });
  const hold = t.s.players.p1.hold as { id: string } | null;
  if (hold) { const c = t.s.cables[hold.id]; c.b = { d: 'fiber:mars', p: slot * 20 + u }; c.hold = null; t.s.players.p1.hold = null; }
  t.cmd({ c: 'move', x: d.x, z: d.z + 1.2, yaw: 0, pitch: 0 }); t.bringUp(id, 'raid1', svc as never);
  return id;
}

describe('Mars', () => {
  const base = () => { const t = pad(); t.s.space.out = { mars: 1 }; expect(t.cmd({ c: 'buyRoom', room: 'mars' })).toBe(true); return t; };

  it('is a site of its own, opened by an outpost, with everything inside its walls', () => {
    const t = pad(); expect(roomUnlocked(t.s, 'mars')).toBe(false); expect(t.cmd({ c: 'buyRoom', room: 'mars' })).toBe(false); expect(t.toasts()).toContain('r.need_mars');
    const money = base().s.money; expect(money).toBe(50_000_000 - marsPrice(base().s));
    for (const p of [SITES.mars.arrive, SITES.mars.ups, SITES.mars.shelf!, ...SITES.mars.bays]) { expect(siteAt(p.x, p.z)).toBe('mars'); expect(roomAt(p.x, p.z)?.id).toBe('mars'); }
    expect(climateOf(t.s, 'mars').green).toBe(1);
  });

  it('asks for two services at once; they are served from Mars only, and nobody is punished', () => {
    const t = base(); t.run(1.5);
    expect(t.s.mars.lvl).toBe(1); expect(Object.values(t.s.contracts).map((c) => c.id).sort()).toEqual([colonyId('air'), colonyId('data')]);
    expect(t.cmd({ c: 'cancel', contract: colonyId('air') })).toBe(false);
    t.cmd({ c: 'move', x: 3.2, z: 1.4, yaw: 0, pitch: 0 }); const home = t.server({}, 'raid1', 'storage');
    expect(t.cmd({ c: 'assign', contract: colonyId('data'), server: home })).toBe(false); expect(t.toasts()).toContain('r.colony_site');
    const rep = t.s.rep, fines = t.s.ledger.pen; t.run(3 * C.DAY, 1);
    expect(t.s.ledger.pen).toBe(fines); expect(t.s.rep).toBeGreaterThanOrEqual(rep - 0.01); expect(t.s.contracts[colonyId('data')].breach).toBe(false); expect(t.s.mars.prog).toBe(0);
  });

  it('grows while everything runs, waits when something is missing, and pays more with every level', () => {
    const t = base(); t.s.autoAssign = true; t.run(1.5);
    const a = onMars(t, 'db'), b = onMars(t, 'storage', { disks: ['hdd8', 'hdd8'] }, 0, 3); t.run(3);
    expect(t.s.contracts[colonyId('air')]).toMatchObject({ server: a, up: true }); expect(t.s.contracts[colonyId('data')]).toMatchObject({ server: b, up: true });
    expect(t.s.servers[a].nf).toBe(1);
    t.run(100); const p = t.s.mars.prog; expect(p).toBeGreaterThan(95); expect(colonyPop(t.s)).toBeGreaterThan(12);
    t.cmd({ c: 'power', server: b, on: false }); t.run(60); expect(t.s.mars.prog).toBeLessThan(p + 5);
    t.cmd({ c: 'power', server: b, on: true }); t.run(COLONY[1].time);
    expect(t.s.mars.lvl).toBe(2); const up = t.events.filter((e) => e.e === 'colony'); expect(up).toEqual([{ e: 'colony', lvl: 2, prize: COLONY[2].prize }]);
    expect(t.s.contracts[colonyId('farm')]).toBeTruthy(); expect(t.s.contracts[colonyId('air')].pay).toBeGreaterThan(COLONY_NEEDS[0].pay);
    // Customers on the earth: only what does not mind the wait, for a little more.
    const offer = (svc: string) => { const id = 'z' + svc; t.s.contracts[id] = { ...t.s.contracts[colonyId('air')], id, colony: undefined, server: null, req: { svc: svc as never, cores: 1, ram: 1 }, pay: 100, sla: 0.95, up: false }; return id; };
    expect(t.cmd({ c: 'assign', contract: offer('db'), server: a })).toBe(false); expect(t.toasts()).toContain('r.mars_lag');
    expect(t.cmd({ c: 'assign', contract: offer('storage'), server: b })).toBe(true);
    const pay = (t.sim as unknown as { sitePay(c: unknown): number }).sitePay.bind(t.sim); expect(pay(t.s.contracts.zstorage)).toBe(MARS_PAY); expect(pay(t.s.contracts[colonyId('air')])).toBe(1);
  });

  it('every need can be met with what a data center can build, and the last level has them all', () => {
    expect(COLONY_NEEDS.every((n) => n.lvl >= 1 && n.lvl <= COLONY_MAX)).toBe(true); expect(new Set(COLONY_NEEDS.map((n) => n.name)).size).toBe(COLONY_NEEDS.length);
    for (let l = 1; l <= COLONY_MAX; l++) { expect(COLONY_NEEDS.some((n) => n.lvl === l), 'level ' + l).toBe(true); expect(COLONY[l].pop).toBeGreaterThan(COLONY[l - 1].pop); }
    for (const n of COLONY_NEEDS) expect(['web', 'db', 'storage', 'backup', 'mail', 'stream', 'game']).toContain(n.req.svc);
  });

  it('dust storms are its power cuts; burglars and attackers stay away', () => {
    const t = base(), sim = t.sim as unknown as { targetsFor(k: string): string[]; spawnIncident(k: string, id: string, lead: number): unknown };
    onMars(t, 'db'); t.s.inv.hdd2 = 5; t.run(2);
    expect(sim.targetsFor('outage')).toContain('mars'); expect(sim.targetsFor('thief')).not.toContain('mars'); expect(sim.targetsFor('ddos')).toEqual([]);
    sim.spawnIncident('outage', 'mars', 5); t.run(7); expect(t.toasts()).toEqual(expect.arrayContaining(['i.dustWarn', 'i.dust'])); expect(t.s.power.mars.grid).toBe(false);
  });

  it('comes to an older save empty, and survives saving in the middle of a flight', () => {
    const t = pad(); go(t, 'venus'); const meta = { gid: 'g', name: 'n', mode: 'endless' as const, created: 1, updated: 1, played: 0 };
    expect(migrate(JSON.parse(JSON.stringify(toSave(t.s, meta)))).state.space).toEqual(t.s.space);
    const old = JSON.parse(JSON.stringify(toSave(setup().s, meta))); old.v = 40; delete old.state.space; delete old.state.mars; delete old.state.rooms.mars; delete old.state.power.mars; delete old.state.security.access.mars;
    const m = migrate(old); expect(m.v).toBe(SAVE_VERSION); expect(m.state.space).toEqual(newSpace()); expect(m.state.mars).toEqual(newMars()); expect(m.state.rooms.mars.owned).toBe(false); expect(m.state.power.mars.grid).toBe(true);
  });

  it('counts for challenges and for the scenario with a town of its own', () => {
    const t = pad(); t.s.space = { out: Object.fromEntries(PLANETS.map((p) => [p.id, 3])), fly: [], n: 15, saved: 0 }; t.s.rooms.mars.owned = true; t.s.mars = { lvl: 6, prog: 0 };
    for (const id of ['outpost3', 'outpost9', 'spacestars15', 'spacestars27', 'flights15', 'marspop1200', 'marspop20k']) expect(chalProgress(t.s, CHALLENGES.find((c) => c.id === id)!).done, id).toBe(true);
    const v = newGame({ mode: 'endless', scenario: 'redtown', seed: 4 }); expect(v.rooms.mars.owned).toBe(true); expect(scenarioProgress(v)).toMatchObject({ need: 1200, done: false }); v.mars.lvl = 4; expect(scenarioProgress(v)!.done).toBe(true);
    expect(PLANET.mars.after).toBe(0);
  });
});
