// The own server brand: designs that can be built, grades that mean something, buyers with tastes of their own, a best
// price that is neither the lowest nor the highest, large orders with wishes, and money that stays within reason.
import { describe, expect, it } from 'vitest';
import { BAYS, BRAND_FEE, BRAND_LAUNCH, BRAND_MAX, BUYERS, C, DISK_COUNTS, FORMS, FRONTS, ORDER_BONUS, PAINTS, RESEARCH, WORKS, brandHour, brandOpen, checkDesign, cpusFor, demand, disksFor, dualOk, facts, fashion, fitsOrder, launch, makeOrder, markName, migrate, modelName, newBrand, newGame, paperNews, paperMark, ramsFor, test, toSave, wishOk, type Design, type SimState } from '../src/index';
import { setup } from './helpers';

const D = (o: Partial<Design> = {}): Design => ({ name: 'Kolibri', form: 1, cpu: 'cpu_v8', dual: false, ram: 32, disk: 'ssd1', disks: 2, psu2: false, care: 1, front: 0, col: 0, led: 0, price: 1500, ...o });
const fair = (d: Design, k = 1) => ({ ...d, price: Math.round((facts(d).fair * k) / 10) * 10 });
const state = (): SimState => { const s = newGame({ mode: 'endless', calm: false, seed: 5 }); s.research.done = RESEARCH.map((r) => r.id); s.stats.built = 20; s.brand = newBrand(s.time); return s; };
const START = D({ cpu: 'cpu_v12', ram: 64 }), FIRM = D({ form: 2, cpu: 'cpu_v16', ram: 128, disk: 'hdd16', disks: 4, psu2: true, care: 2 }), BIG = D({ form: 2, cpu: 'cpu_a64', dual: true, ram: 512, disk: 'nvme4', disks: 4, psu2: true, care: 2 });

describe('the own brand', () => {
  it('opens for a company that is somebody, costs a fee, and takes only what can be built', () => {
    const t = setup({ capital: 500_000, seed: 3 }), s = t.s; expect(brandOpen(s)).toBe(false); expect(t.cmd({ c: 'brand', a: 'found' })).toBe(false); s.research.done.push('platform2', 'cpu12', 'ram32', 'ssd'); s.stats.built = 20; expect(brandOpen(s)).toBe(true); expect(brandOpen({ ...s, mode: 'career', stage: 9 } as SimState)).toBe(false); expect(brandOpen({ ...s, mode: 'career', stage: 12 } as SimState)).toBe(true);
    const m = s.money; expect(t.cmd({ c: 'brand', a: 'launch', d: START })).toBe(false); expect(t.cmd({ c: 'brand', a: 'found' })).toBe(true); expect(m - s.money).toBe(BRAND_FEE); expect(t.cmd({ c: 'brand', a: 'found' })).toBe(false); expect(t.cmd({ c: 'brand', a: 'launch', d: START })).toBe(true); expect(m - s.money).toBe(BRAND_FEE + BRAND_LAUNCH); expect(s.auction.free.podium).toBe(1);
    // Not researched, not possible, no name.
    for (const bad of [{ cpu: 'cpu_a64' }, { cpu: 'ssd1' }, { cpu: '__proto__' }, { dual: true }, { ram: 512 }, { ram: 33 }, { disks: 8 }, { disks: 3 }, { form: 3 }, { name: '  ' }, { name: '<>' }, { price: NaN }, { care: 3 }, { front: FRONTS }, { col: -1 }, { led: 1.5 }, { psu2: 1 }]) expect(checkDesign(s, D(bad as never)), JSON.stringify(bad)).toBeNull();
    expect(checkDesign(s, D({ price: -5 }))!.price).toBe(100); expect(modelName('  <b>Tür & Tor</b>  mit viel zu langem Namen')).toBe('bTür Tor/b mit'); expect(dualOk(s, D({ cpu: 'cpu_a16', form: 2 }))).toBe(false); s.research.done.push('dual'); expect(dualOk(s, D({ cpu: 'cpu_a16', form: 2 }))).toBe(true); expect(dualOk(s, D({ cpu: 'cpu_a16' }))).toBe(false);
    for (let i = 0; i < 4; i++) t.cmd({ c: 'brand', a: 'launch', d: D({ name: 'M' + i }) }); expect(s.brand!.models).toHaveLength(BRAND_MAX);
    // A new edition counts on, under another name it begins anew.
    const id = s.brand!.models[0].id; t.cmd({ c: 'brand', a: 'launch', d: START, id }); expect(markName(s.brand!.models[0])).toBe('Kolibri II'); t.cmd({ c: 'brand', a: 'launch', d: { ...START, name: 'Reiher' }, id: s.brand!.models[0].id }); expect(markName(s.brand!.models[0])).toBe('Reiher'); t.cmd({ c: 'brand', a: 'stop', id: s.brand!.models[0].id }); expect(s.brand!.models).toHaveLength(BRAND_MAX - 1);
  });

  it('grades: faster, thriftier, roomier, better made and cheaper are each seen where they belong', () => {
    const s = state(), base = fair(D()), g = test(base); expect(g.every((x) => x >= 1 && x <= 6 && x * 2 === Math.round(x * 2))).toBe(true); expect(g[4]).toBe(4);
    expect(test(D({ cpu: 'cpu_v16' }))[0]).toBeGreaterThan(g[0]); expect(test(fair(D({ cpu: 'cpu_r96' })))[1]).toBeGreaterThan(g[1]); expect(test(D({ disks: 4, disk: 'nvme4' }))[2]).toBeGreaterThan(g[2]); expect(test(D({ care: 2, psu2: true }))[3]).toBeGreaterThan(g[3]); expect(test(fair(D(), 0.8))[4]).toBeGreaterThan(5); expect(test(fair(D(), 1.4))[4]).toBeLessThan(2);
    // Whatever one can choose has numbers that make sense, and costs less to build than one can ask for it.
    let n = 0; for (const form of FORMS) for (const cpu of cpusFor(s)) for (const ram of ramsFor(s)) for (const disk of disksFor(s)) for (const disks of DISK_COUNTS) { if (disks > BAYS[form]) continue; const d = D({ form, cpu: cpu.id, ram, disk, disks, dual: dualOk(s, { cpu: cpu.id, form }) }), f = facts(d); n++; if (!(f.cost > 200 && f.watts > 60 && f.fair > f.cost * 1.02)) throw new Error(JSON.stringify([d, f])); } expect(n).toBeGreaterThan(5000);
  });

  it('every kind of buyer has a favourite, and the best price lies in between', () => {
    const s = state(), by = (d: Design) => demand(s, [d])[0], top = (d: Design) => by(d).indexOf(Math.max(...by(d))); expect(BUYERS[top(fair(START, 0.9))]).toBe('start'); expect(BUYERS[top(fair(FIRM))]).toBe('firm'); expect(BUYERS[top(fair(BIG))]).toBe('big');
    const mode = fashion(s.time), home = D({ form: 2, cpu: 'cpu_v6', ram: 32, disk: 'hdd8', disks: 2 }), plain = fair({ ...home, front: (mode.front + 1) % FRONTS, col: (mode.col + 1) % PAINTS }), chic = { ...plain, ...mode }; expect(BUYERS[top(chic)]).toBe('home'); expect(by(chic)[3]).toBeGreaterThan(by(plain)[3] * 2); expect(new Set(Array.from({ length: 8 }, (_, i) => fashion(i * 6 * C.DAY).front)).size).toBe(FRONTS);
    for (const d of [START, FIRM, BIG, chic]) { const gain = [0.62, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.6, 2].map((k) => { const x = fair(d, k); return by(x).reduce((a, n) => a + n, 0) * (x.price - facts(x).cost); }), best = gain.indexOf(Math.max(...gain)); expect(best, JSON.stringify(gain.map(Math.round))).toBeGreaterThan(0); expect(best).toBeLessThan(8); }
    // Age and rivals of one's own take buyers away; fame brings them.
    const one = by(fair(FIRM)).reduce((a, n) => a + n, 0), old = demand(s, [{ ...fair(FIRM), at: s.time - 10 * C.DAY }])[0].reduce((a, n) => a + n, 0); expect(old).toBeLessThan(one * 0.7); expect(demand(s, [fair(FIRM), fair(FIRM)])[0][1]).toBeLessThan(by(fair(FIRM))[1]); s.brand!.fame = 90; expect(by(fair(FIRM)).reduce((a, n) => a + n, 0)).toBeGreaterThan(one * 2);
  });

  it('a month of business: money comes in, within reason, more with care than with neglect', () => {
    const month = (fresh: boolean, lines = 1) => { const s = state(), b = s.brand!; b.lines = lines; let id = 0; const go = () => [START, FIRM, BIG].forEach((d, i) => launch(s, checkDesign(s, fair(d, 1.1))!, 'm' + ++id, b.models[i])); go(); const m = s.money; for (let h = 1; h <= 24 * 30; h++) { s.time += 60; brandHour(s, () => 'o' + ++id); if (fresh && h % 192 === 0) go(); } expect(s.money - m).toBe(b.earned); expect(b.models.every((x) => x.day.length <= 8)).toBe(true); return { per: b.earned / 30, b }; };
    const good = month(true), lazy = month(false); expect(good.per).toBeGreaterThan(20_000); expect(good.per).toBeLessThan(65_000); expect(lazy.per).toBeLessThan(good.per * 0.75); expect(lazy.per).toBeGreaterThan(3000); expect(good.b.fame).toBeGreaterThan(30); 
    // The workshop never builds more than it can.
    const s = state(), b = s.brand!; b.fame = 100; launch(s, checkDesign(s, { ...fair(START, 0.7), care: 0 })!, 'a'); for (let h = 0; h < 48; h++) { s.time += 60; brandHour(s, () => 'x'); } expect(b.sold).toBeLessThanOrEqual(WORKS[0].n * 2 + 1); expect(b.sold).toBeGreaterThan(WORKS[0].n * 1.6); for (let h = 0; h < 24 * 20; h++) { s.time += 60; brandHour(s, () => 'x'); } expect(b.models[0].back).toBeGreaterThan(0); expect(b.models[0].back).toBeLessThan(b.models[0].sold * 0.2);
  });

  it('large orders: wishes that can be met, paid better, built first, and missed if one dawdles', () => {
    const s = state(); let n = 0; for (let i = 0; i < 300; i++) { const o = makeOrder(s, 'o'); expect(o.want.length).toBeGreaterThanOrEqual(2); expect(new Set(o.want.map((w) => w.k)).size).toBe(o.want.length); let fit = false; for (const form of FORMS) for (const cpu of ['cpu_v16', 'cpu_a32', 'cpu_a48', 'cpu_a64', 'cpu_r96']) for (const ram of ramsFor(s)) for (const disk of ['hdd16', 'nvme4']) { const w = o.want.find((x) => x.k === 'col'); if (!fit && fitsOrder(o, D({ form, cpu, ram, disk, disks: 4, psu2: true, care: 2, col: w && 'v' in w ? w.v : 0 }))) fit = true; } if (fit) n++; } expect(n).toBe(300);
    const t = setup({ capital: 900_000, seed: 3, calm: false }), q = t.s; q.research.done = RESEARCH.map((r) => r.id); q.stats.built = 20; t.cmd({ c: 'brand', a: 'found' }); t.cmd({ c: 'brand', a: 'launch', d: fair(FIRM) }); t.cmd({ c: 'brand', a: 'launch', d: fair(START) }); const b = q.brand!, [a, c] = b.models; b.order = { id: 'o', n: 6, left: 6, want: [{ k: 'form', v: 2 }, { k: 'psu2' }], until: q.time + 3 * C.DAY, model: null, who: 1 }; expect(wishOk(c, { k: 'psu2' })).toBe(false); expect(t.cmd({ c: 'brand', a: 'order', id: c.id })).toBe(false); expect(t.cmd({ c: 'brand', a: 'order', id: a.id })).toBe(true); expect(t.cmd({ c: 'brand', a: 'price', id: a.id, price: 9999 })).toBe(false);
    const m = b.earned; for (let h = 0; h < 14; h++) { q.time += 60; brandHour(q, () => 'x'); } expect(b.order).toBeNull(); expect(b.orders).toBe(1); expect(c.sold).toBeLessThanOrEqual(1); expect(b.earned - m).toBeGreaterThan(5 * (a.price * ORDER_BONUS - facts(a).cost) - facts(a).cost);
    b.order = { id: 'p', n: 500, left: 500, want: [{ k: 'form', v: 2 }, { k: 'hand' }], until: q.time + 120, model: a.id, who: 1 }; const f = b.fame; const news: string[] = []; for (let h = 0; h < 4; h++) { q.time += 60; news.push(...brandHour(q, () => 'x').map((x) => x.k)); } expect(news).toContain('late'); expect(b.fame).toBeLessThan(f - 4); expect(b.order).toBeNull();
  });

  it('is in the newspaper, is saved, and nonsense in a save only loses the brand', () => {
    const t = setup({ capital: 900_000, seed: 3, calm: false }), s = t.s; s.research.done = RESEARCH.map((r) => r.id); s.stats.built = 20; t.cmd({ c: 'brand', a: 'found' }); const mark = paperMark(s); s.time += 60; t.cmd({ c: 'brand', a: 'launch', d: fair(BIG, 0.9) }); expect(paperNews(s, mark).some((x) => x.k === 'testgood' && x.p!.n === 'Kolibri')).toBe(true); expect(paperNews(s, paperMark(s)).some((x) => x.k === 'testgood')).toBe(false);
    const meta = { gid: 'g', name: 'n', mode: 'endless' as const, created: 1, updated: 1, played: 0 }, back = (f: (b: Record<string, unknown>) => void) => { const x = JSON.parse(JSON.stringify(toSave(s, meta))); f(x.state.brand); return migrate(x).state.brand; }; expect(back(() => {})).toEqual(s.brand); for (const f of [(b: Record<string, unknown>) => { b.lines = 9; }, (b: Record<string, unknown>) => { b.models = [null]; }, (b: Record<string, unknown>) => { (b.models as Record<string, unknown>[])[0].cpu = 'x'; }, (b: Record<string, unknown>) => { b.fame = null; }]) expect(back(f)).toBeUndefined();
  });
});
