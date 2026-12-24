// The people in the office: they start with exactly the help the job promises, grow with the days, have moods and
// likings of their own, specialise once and tell their stories one after the other.
import { describe, expect, it } from 'vitest';
import { DUO_FIRST, DUO_SCENES, duoNext, C, CHAT_MOOD, CREW_LEVELS, CREW_SCENES, GIFT_MOOD, MOOD_GOOD, MOOD_LOW, MOOD_START, PERK, PERK_CHANGE, RESEARCH, SAVE_VERSION, STAFF, TREATS, TREAT_MOOD, buyOff, crewBoost, crewDue, crewLevel, crewProgress, crewWage, crewWages, crewWish, linesOf, migrate, repLoss, resFast, salesPay, techFast, toSave, type StaffRole } from '../src/index';
import { setup } from './helpers';

const office = (o = {}) => { const t = setup({ capital: 500_000, ...o }); t.s.nextInc = 1e9; t.s.nextDecision = 1e9; expect(t.cmd({ c: 'buyRoom', room: 'office' })).toBe(true); return t; };
const hire = (t: ReturnType<typeof office>, ...r: StaffRole[]) => r.forEach((x) => expect(t.cmd({ c: 'hire', role: x, on: true })).toBe(true));

describe('the people in the office', () => {
  it('help on the first day exactly as the job says, and at most about half as much again', () => {
    const t = office(); expect([techFast(t.s), salesPay(t.s), buyOff(t.s), resFast(t.s)]).toEqual([1, 1, 0, 1]);
    hire(t, 'tech', 'sales', 'buy', 'res'); expect(techFast(t.s)).toBeCloseTo(C.TECH_FAST); expect(salesPay(t.s)).toBeCloseTo(C.SALES_PAY); expect(buyOff(t.s)).toBeCloseTo(C.BUY_OFF); expect(resFast(t.s)).toBeCloseTo(C.RES_FAST);
    expect(crewWages(t.s)).toBe(STAFF.reduce((a, r) => a + r.wage, 0));
    for (const { id } of STAFF) { const m = t.s.crew.m[id]; m.lvl = 5; m.mood = 100; expect(crewBoost(t.s, id)).toBeGreaterThan(1.4); expect(crewBoost(t.s, id)).toBeLessThan(1.55); m.mood = 0; expect(crewBoost(t.s, id)).toBeGreaterThan(1); expect(crewWage(t.s, id)).toBeCloseTo(STAFF.find((x) => x.id === id)!.wage * 1.4, -1); }
  });

  it('learn from day to day, and nobody learns who is not there', () => {
    expect(CREW_LEVELS.map((d) => crewLevel(d * C.DAY))).toEqual([1, 2, 3, 4, 5]); expect(crewLevel(C.DAY - 1)).toBe(1); expect(crewLevel(1e9)).toBe(5);
    const t = office(); hire(t, 'tech'); t.run(C.DAY + 5, 1); expect(t.s.crew.m.tech.lvl).toBe(2); expect(t.s.crew.m.sales).toMatchObject({ lvl: 1, xp: 0 });
    expect(crewProgress(t.s.crew.m.tech)).toBeGreaterThan(0); expect(crewProgress(t.s.crew.m.tech)).toBeLessThan(0.1);
    // Somebody who leaves and comes back still knows the trade.
    t.cmd({ c: 'hire', role: 'tech', on: false }); t.run(60, 1); const xp = t.s.crew.m.tech.xp; t.run(60, 1); expect(t.s.crew.m.tech.xp).toBe(xp); hire(t, 'tech'); expect(t.s.crew.m.tech.lvl).toBe(2);
  });

  it('moods: everybody wants something else, drifts there within hours, and says why', () => {
    const t = office(); hire(t, 'tech', 'sales', 'buy', 'res'); const w = (r: StaffRole) => crewWish(t.s, r, false);
    expect(w('tech').to).toBeGreaterThanOrEqual(MOOD_GOOD); t.s.incidents = Object.fromEntries([1, 2, 3, 4, 5].map((i) => ['i' + i, { id: 'i' + i, k: 'disk', ph: 1 }])) as never; expect(w('tech')).toEqual({ to: 33, why: 'faults' }); t.s.incidents = {};
    t.s.rep = 5; expect(w('sales').to).toBeLessThan(MOOD_LOW); t.s.rep = 95; expect(w('sales').to).toBeGreaterThan(MOOD_GOOD);
    expect(w('buy').why).toBe('till'); t.s.money = -1; expect(w('buy').to).toBeLessThan(MOOD_LOW); t.s.money = 400_000;
    expect(w('res')).toEqual({ to: 35, why: 'idle' }); t.run(24 * 60, 1); expect(t.s.crew.m.res.mood).toBeLessThan(MOOD_LOW); t.s.research.cur = { id: 'cpu12', left: 1e6 }; t.run(24 * 60, 1); expect(t.s.crew.m.res.mood).toBeGreaterThan(MOOD_GOOD);
    expect(crewWish(t.s, 'res', true).why).toBe('teach');
  });

  it('a chat and a bonus once a day; express orders hurt the buyer; who leaves is missed', () => {
    const t = office(); hire(t, 'buy', 'sales'); const m = t.s.crew.m.buy; m.mood = 50;
    t.cmd({ c: 'crew', a: 'chat', role: 'buy' }); expect(m.mood).toBe(50 + CHAT_MOOD); t.cmd({ c: 'crew', a: 'chat', role: 'buy' }); expect(m.mood).toBe(50 + CHAT_MOOD);
    const money = t.s.money; t.cmd({ c: 'crew', a: 'gift', role: 'buy' }); expect(m.mood).toBe(50 + CHAT_MOOD + GIFT_MOOD); expect(money - t.s.money).toBe(crewWage(t.s, 'buy')); expect(t.cmd({ c: 'crew', a: 'gift', role: 'buy' })).toBe(false); expect(t.s.ledger.wage).toBeGreaterThan(0);
    const now = m.mood; t.cmd({ c: 'order', parts: { hdd2: 1 }, express: true }); expect(m.mood).toBeLessThan(now); expect(t.cmd({ c: 'crew', a: 'chat', role: 'tech' })).toBe(false);
    const sad = t.s.crew.m.buy.mood; t.cmd({ c: 'hire', role: 'sales', on: false }); expect(m.mood).toBeLessThan(sad);
  });

  it('a treat for the team lifts everybody who works there', () => {
    const t = office(); hire(t, 'tech', 'res'); for (const k of TREATS) { t.s.crew.m.tech.mood = 50; t.s.crew.m.sales.mood = 50; t.s.decision = { id: 'x', k, until: 1e9, cost: 100 }; expect(t.cmd({ c: 'decide', id: 'x', opt: 0 }), k).toBe(true); expect(t.s.crew.m.tech.mood).toBe(50 + TREAT_MOOD); expect(t.s.crew.m.sales.mood).toBe(50); }
  });

  it('specialise at level 3, once for free and later for some wages, and every choice does something', () => {
    const t = office(); hire(t, 'tech', 'sales', 'buy', 'res'); expect(t.cmd({ c: 'crew', a: 'perk', role: 'buy', perk: 1 })).toBe(false);
    for (const { id } of STAFF) { t.s.crew.m[id].lvl = 3; t.s.crew.m[id].xp = 3 * C.DAY; } const pick = (r: StaffRole, perk: 1 | 2) => expect(t.cmd({ c: 'crew', a: 'perk', role: r, perk })).toBe(true), money = t.s.money;
    const off = buyOff(t.s); pick('buy', 1); expect(buyOff(t.s)).toBeCloseTo(off + PERK.haggle); expect(t.s.money).toBe(money); pick('buy', 1); expect(t.s.money).toBe(money); pick('buy', 2); expect(money - t.s.money).toBe(crewWage(t.s, 'buy') * PERK_CHANGE);
    const m2 = t.s.money, mood = t.s.crew.m.buy.mood; t.cmd({ c: 'order', parts: { hdd2: 1 }, express: true }); const paid = m2 - t.s.money; t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false }); expect(m2 - paid - t.s.money).toBe(paid); expect(t.s.crew.m.buy.mood).toBe(mood);
    const loss = repLoss(t.s); pick('sales', 1); expect(repLoss(t.s)).toBeCloseTo(loss * PERK.loyal); pick('sales', 2); expect(repLoss(t.s)).toBe(loss);
    const res = resFast(t.s); pick('res', 1); expect(resFast(t.s)).toBeCloseTo(res + PERK.focus); pick('res', 2); t.s.research.cur = { id: 'cpu12', left: 0.1 }; t.s.rep = 50; const m3 = t.s.money; t.run(1, 1); expect(t.s.rep).toBeGreaterThan(50.9); expect(t.s.money).toBeGreaterThan(m3 + 400);
    pick('tech', 2); t.s.rooms.closet.coolBad = 2; t.run(PERK.fixAfter + 1); expect(t.s.rooms.closet.coolBad).toBe(3); t.s.rooms.closet.coolBad = 1; t.run(PERK.fixAfter + 1); expect(t.s.rooms.closet.coolBad).toBe(0);
  });

  it('talk to each other: when both are here and know their work, one scene at a time, days apart, and never twice', () => {
    expect(DUO_SCENES).toHaveLength(8); expect(new Set(DUO_SCENES.flatMap((d) => d.with.length === 2 ? [[...d.with].sort().join()] : [])).size).toBe(6); for (const d of DUO_SCENES) { for (const o of d.choice ? [0, 1] : [undefined]) { const n = linesOf(d, {}, o).length; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(6); } const who = new Set([...d.lines, ...(d.choice ?? []).flatMap((o) => o.then)].map((l) => l.who).filter(Boolean)); expect([...who].sort(), d.id).toEqual(d.with.map((r) => ({ tech: 'mara', sales: 'luca', buy: 'nina', res: 'jonas' })[r]).sort()); }
    const t = office(), wait = t.s.crew.tale; hire(t, 'tech'); wait.wait = []; t.run(3000, 1); wait.wait = []; expect(duoNext(t.s)).toBeNull(); hire(t, 'sales'); wait.wait = []; expect(duoNext(t.s)).toBeNull(); t.s.crew.m.tech.lvl = t.s.crew.m.sales.lvl = 2; expect(duoNext(t.s)).toBe('duoa'); const from = t.s.time; let n = 0; while (!wait.wait.includes('duoa') && n++ < 3000) { t.run(1, 1); wait.wait = wait.wait.filter((x) => x.startsWith('duo')); } expect(t.s.time - from).toBeGreaterThan(DUO_FIRST - 60); expect(wait.wait).toEqual(['duoa']);
    const mood = t.s.crew.m.tech.mood; t.cmd({ c: 'tale', id: 'duoa', opt: 0 }); expect(t.s.crew.m.tech.mood).toBeGreaterThan(mood); expect(wait.done).toContain('duoa'); expect(duoNext(t.s)).toBeNull();
    // Somebody leaves: what the two still had to say to each other is not said.
    for (const r of ['buy', 'res'] as const) { hire(t, r); t.s.crew.m[r].lvl = 4; } t.s.crew.m.tech.lvl = t.s.crew.m.sales.lvl = 4; const seen: string[] = [], at: number[] = []; for (let i = 0; i < 30000 && seen.length < 7; i++) { t.run(1, 1); const d = wait.wait.find((x) => x.startsWith('duo')); wait.wait = d ? [d] : []; if (!d) continue; seen.push(d); at.push(t.s.time); t.cmd({ c: 'tale', id: d, opt: seen.length % 2 as 0 | 1 }); } expect(seen).toEqual(DUO_SCENES.slice(1).map((d) => d.id)); for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThan(1.6 * C.DAY); wait.done = []; wait.wait = ['duob', 'duoa']; t.cmd({ c: 'hire', role: 'buy', on: false }); expect(wait.wait).toEqual(['duoa']);
  }, 60000);

  it('tell their stories in order: at the start and at levels 2, 3 and 5; choices count, for the room only once', () => {
    expect(CREW_SCENES).toHaveLength(16); for (const sc of CREW_SCENES) for (const o of sc.choice ? [undefined, 0, 1] : [undefined]) { const n = linesOf(sc, {}, o).length; expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(5); }
    const t = office(); hire(t, 'tech'); expect(t.s.crew.tale.wait).toEqual(['mara1']); t.cmd({ c: 'tale', id: 'mara1' }); expect(t.s.crew.tale.done).toEqual(['mara1']); expect(t.s.tale).toBeNull();
    t.s.crew.m.tech.xp = 3 * C.DAY - 1; t.run(2); expect(t.s.crew.m.tech.lvl).toBe(3); expect(t.s.crew.tale.wait).toEqual(['mara2', 'mara3']); t.cmd({ c: 'tale', id: 'mara3', opt: 1 }); expect(t.s.crew.m.tech.perk).toBe(2); t.cmd({ c: 'tale', id: 'mara3', opt: 0 }); expect(t.s.crew.m.tech.perk).toBe(2);
    // Gone, and with her what she had not told yet; back again she goes on from there.
    t.cmd({ c: 'hire', role: 'tech', on: false }); expect(t.s.crew.tale.wait).toEqual([]); hire(t, 'tech'); expect(t.s.crew.tale.wait).toEqual(['mara2']); expect(crewDue('tech', 5)).toEqual(['mara1', 'mara2', 'mara3', 'mara5']);
    t.s.crew.tale.wait = ['mara5']; const wage = crewWage(t.s, 'tech'); t.cmd({ c: 'tale', id: 'mara5', opt: 0 }); expect(crewWage(t.s, 'tech')).toBeCloseTo(wage * 1.2, -1); expect(crewWish(t.s, 'tech', false).to).toBe(92);
    t.s.crew.tale.wait = ['nina5']; t.s.money = 40; t.cmd({ c: 'tale', id: 'nina5', opt: 0 }); expect(t.s.money).toBe(0);
  });

  it('with everything researched the researcher teaches the others', () => {
    const t = office(); hire(t, 'tech'); t.s.research.done = RESEARCH.map((r) => r.id); t.run(100, 1); const a = t.s.crew.m.tech.xp; hire(t, 'res'); t.run(100, 1); expect(t.s.crew.m.tech.xp - a).toBeCloseTo(a * 1.5, -1);
  });

  it('old saves: whoever is there has introduced themselves, and nobody loses anything', () => {
    const t = office(); hire(t, 'tech', 'res'); const x = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))); x.v = 42; delete x.state.crew; const s = migrate(x).state;
    expect(migrate(JSON.parse(JSON.stringify({ ...x, v: 42 }))).v).toBe(SAVE_VERSION); expect(s.crew.tale).toEqual({ wait: [], done: ['mara1', 'jonas1'], f: {} }); expect(s.crew.m.tech.mood).toBe(MOOD_START); expect(techFast(s)).toBeCloseTo(C.TECH_FAST); expect(s.crew.m.sales.xp).toBe(0);
  });
});
