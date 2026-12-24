// Scenarios somebody has made: only sound ones get in, they travel as a code, their rules hold while they run and end with
// them, and the estimate of how hard they are makes sense.
import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, SCEN_FOCUS, SCEN_GOALS, SCEN_REACH, SCEN_RULES, SCEN_SVC, checkScen, migrate, outsideTemp, priceNow, randomScen, scenCode, scenFromCode, scenKey, scenLevel, scenReach, scenarioProgress, type OwnScen, type ScenRule } from '../src/index';
import { setup } from './helpers';

const base: OwnScen = { name: 'Hitzefrei', text: 'Viel Spass', cap: 4, know: 1, diff: 1, days: 4, season: 1, focus: '', goal: 'contracts', need: 10, rules: [] };
const make = (o: Partial<OwnScen> = {}) => ({ ...base, ...o });
const game = (o: Partial<OwnScen> = {}) => { const t = setup({ own: make(o), diff: 2 }); t.s.nextInc = 1e9; return t; };

describe('scenarios of one\'s own making', () => {
  it('lets only sound ones in and cleans what people write', () => {
    expect(checkScen(base)).toEqual(base); for (const x of [null, 7, 'x', {}, [], make({ goal: 'nope' }), make({ goal: 'constructor' }), make({ need: 0 }), make({ need: 41 }), make({ need: 9.5 }), make({ cap: 7 }), make({ cap: -1 }), make({ know: 3 }), make({ diff: 4 }), make({ days: 0 }), make({ days: 10 }), make({ season: 4 }), make({ focus: 'nuclear' as never }), make({ goal: 'svc', need: 5 }), make({ goal: 'deliver', need: 4, days: 2 }), make({ rules: ['dear', 'cheap'] }), make({ rules: ['poor', 'rich'] }), make({ rules: ['heat', 'heat'] }), make({ rules: ['x' as never] }), make({ rules: ['dear', 'heat', 'cash', 'post'] }), make({ rules: 'dear' as never })]) expect(checkScen(x), JSON.stringify(x)).toBeNull();
    const o = checkScen(make({ name: ' <b>Lang\u0007</b> ' + 'x'.repeat(90), text: 'y'.repeat(900), by: '<i>', best: 99999, rules: ['strict', 'dear'] }))!; expect(o.name).toHaveLength(26); expect(o.name).not.toMatch(/[<>\u0007]/); expect(o.text).toHaveLength(160); expect(o.by).toBe('i'); expect(o.best).toBeUndefined(); expect(o.rules).toEqual(['dear', 'strict']);
  });
  it('travels as a code, wherever in a text it stands', () => {
    const o = checkScen(make({ name: 'Föhn über Zürich', text: 'Schaffst du’s? 🙂', focus: 'bank', goal: 'svc', need: 5, rules: ['rooms', 'heat'], by: 'Äffchen', best: 1234 }))!; expect(scenFromCode('Schau mal:\n' + scenCode(o) + ' bis bald')).toEqual(o); expect(scenFromCode(scenCode(base))).toEqual(base);
    for (const x of ['', 'DCS-S1.', 'DCS-S1.abcdefghijkl', 'DCS-E1.' + scenCode(base).slice(7), scenCode({ ...base, need: 9999 })]) expect(scenFromCode(x)).toBeNull(); expect(scenKey({ ...o, best: 1, by: 'x' })).toBe(scenKey(o));
  });
  it('starts as described, and every goal can be counted', () => {
    const t = game({ focus: 'bank', rules: ['rich'] }), s = t.s; expect(s.money).toBe(120_000); expect(s.diff).toBe(1); expect(s.research.done).toEqual(expect.arrayContaining(['cpu12', 'ram32', 'raid5', 'ssd'])); expect(s.security.sub).toBe(true); expect(s.scenario).toMatchObject({ id: 'own', done: false, failed: false, focus: 'bank' }); expect(s.scenario!.until - s.time).toBe(4 * C.DAY); expect(s.mods).toHaveLength(1); expect(scenarioProgress(s)).toEqual({ cur: 0, need: 10, done: false });
    for (const g of SCEN_GOALS) { const x = game({ goal: g.id, need: g.steps[0], days: 5, focus: g.id === 'svc' ? 'web' : '' }); expect(scenarioProgress(x.s), g.id).toMatchObject({ need: g.steps[0], done: false }); }
    // Somebody sends nonsense: an ordinary game starts.
    expect(setup({ own: { goal: 'x' } as never }).s.scenario ?? null).toBeNull();
  });
  it('is reached with its goal, and the time is told', () => {
    const t = game({ goal: 'reputation', need: 20 }); t.run(200, 1); t.s.rep = 21; t.run(2); expect(t.s.scenario!.done).toBe(true); const e = t.events.find((x) => x.e === 'scenario') as { id: string; done: boolean; time: number }; expect(e).toMatchObject({ id: 'own', done: true }); expect(e.time).toBeGreaterThan(195); expect(e.time).toBeLessThan(206);
    const f = game({ days: 1 }); f.run(C.DAY + 3, 1); expect(f.s.scenario!.failed).toBe(true);
  });
  it('its rules hold while it runs and not after', () => {
    const lock: [ScenRule, () => ReturnType<typeof game>, (t: ReturnType<typeof game>) => boolean][] = [
      ['rooms', () => game({ rules: ['rooms'] }), (t) => t.cmd({ c: 'buyRoom', room: 'roomA' })], ['study', () => game({ rules: ['study'] }), (t) => t.cmd({ c: 'research', id: 'monitor' })],
      ['alone', () => game({ rules: ['alone'] }), (t) => { t.s.rooms.office.owned = true; return t.cmd({ c: 'hire', role: 'tech', on: true }); }], ['cash', () => game({ rules: ['cash'] }), (t) => t.cmd({ c: 'loan', a: 'take', n: 1000 })], ['post', () => game({ rules: ['post'] }), (t) => t.cmd({ c: 'order', parts: { hdd2: 1 }, express: true })],
    ];
    for (const [r, start, go] of lock) { const t = start(); expect(go(t), r).toBe(false); expect(t.toasts(), r).toContain('r.sc_lock'); t.s.scenario!.failed = true; expect(go(t), r + ' after').toBe(true); const free = game(); expect(go(free), r + ' without').toBe(true); }
    const n = game({ rules: ['post'] }); expect(n.cmd({ c: 'order', parts: { hdd2: 1 }, express: false })).toBe(true);
    const hot = game({ rules: ['heat'] }), cool = game(); expect(outsideTemp(hot.s) - outsideTemp(cool.s)).toBeCloseTo(10); hot.s.scenario!.done = true; expect(outsideTemp(hot.s)).toBe(outsideTemp(cool.s));
    expect(priceNow(game({ rules: ['dear'] }).s) / priceNow(cool.s)).toBeCloseTo(1.6); expect(priceNow(game({ rules: ['cheap'] }).s) / priceNow(cool.s)).toBeCloseTo(0.5);
  });
  it('with the strict rule the first customer let down ends it', () => {
    const t = game({ rules: ['strict'] }); t.run(60, 1); expect(t.s.scenario!.failed).toBe(false); t.s.stats.cleanAt = t.s.time; t.run(2); expect(t.s.scenario!.failed).toBe(true); const u = game(); u.run(60, 1); u.s.stats.cleanAt = u.s.time; u.run(2); expect(u.s.scenario!.failed).toBe(false);
  });
  it('lies in the save, and a tampered one is not believed', () => {
    const t = game({ rules: ['heat'], by: 'Ada', best: 900 }), save = (f: (s: typeof t.s) => void = () => {}) => { const c = JSON.parse(JSON.stringify(t.s)); f(c); return migrate({ v: SAVE_VERSION, meta: {}, state: c } as never).state; }; expect(save().scenario).toEqual(t.s.scenario); expect(save((s) => { s.scenario!.own!.need = 1e9; }).scenario).toBeNull(); expect(save((s) => { delete s.scenario!.own; }).scenario).toBeNull(); expect(save((s) => { s.scenario!.id = 'rush'; }).scenario).toBeNull();
  });
  it('the estimate follows what is asked for', () => {
    for (const g of SCEN_GOALS) if (g.id !== 'svc') { expect(SCEN_REACH[g.id], g.id).toHaveLength(4); for (const r of SCEN_REACH[g.id]) expect(r).toHaveLength(8); } for (const f of SCEN_FOCUS) expect(SCEN_SVC[f], f).toHaveLength(2);
    for (const g of SCEN_GOALS) { const l = g.steps.map((need) => scenLevel(make({ goal: g.id, need, days: 5, focus: g.id === 'svc' ? 'db' : '' }))); expect([...l].sort((a, b) => a - b), g.id).toEqual(l); expect(l[l.length - 1], g.id).toBeGreaterThan(l[0]); const w = [3, 4, 5, 6, 7, 8, 9].map((days) => scenReach(make({ goal: g.id, days, focus: g.id === 'svc' ? 'db' : '' }))); expect([...w].sort((a, b) => a - b), g.id).toEqual(w); }
    expect(scenLevel(make({ rules: ['strict', 'poor'] }))).toBeGreaterThan(scenLevel(base)); expect(scenLevel(make({ rules: ['cheap', 'rich'] }))).toBeLessThanOrEqual(scenLevel(base));
  });
  it('those drawn by lot are sound, fair and of many kinds', () => {
    const l = Array.from({ length: 300 }, (_, i) => randomScen(i * 7919 + 1)); for (const o of l) { expect(checkScen(o)).toEqual(o); expect(scenLevel(o)).toBeGreaterThanOrEqual(2); expect(scenLevel(o)).toBeLessThanOrEqual(4); } expect(new Set(l.map((o) => o.goal)).size).toBe(SCEN_GOALS.length); expect(new Set(l.flatMap((o) => o.rules)).size).toBe(SCEN_RULES.length); expect(randomScen(5)).toEqual(randomScen(5));
  });
});
