// The packet's journey: the stops add up to the whole, every customer of the workshop can be helped but not by guessing,
// and a real contract gives a real way.
import { beforeEach, describe, expect, it } from 'vitest';
import { SITE_GEO } from '@dcs/shared';
import { DISK_TEXT, LEVELS, PLACES, SAYS, STOPS } from '../client/src/trekbank';
import { EXAMPLE, LEVERS, PARTS_OF, STATIONS, Tune, answers, costOf, kmBetween, parOf, pieces, slow, solves, stops, total, trekBook, trekDone, trekOf, trekOpen, trekSeen, withLevers } from '../client/src/trek';
import { setup } from '../shared/test/helpers';
const mem = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
beforeEach(() => mem.clear());
const add = (l: number[]) => l.reduce((a, b) => a + b, 0);
describe('the packet', () => {
  it('stops and pieces are two views of the same time', () => { for (const w of [EXAMPLE.way, ...LEVELS.map((v) => v.way)]) { expect(add(STATIONS.map((k) => stops(w)[k]))).toBeCloseTo(total(w), 6); expect(add(PARTS_OF.map((k) => pieces(w)[k]))).toBeCloseTo(total(w), 6); expect(Object.values(stops(w)).every((n) => n >= 0)).toBe(true); } });
  it('slow motion counts a billionth of a second as one', () => { expect(slow(0.0001)).toEqual({ n: 2, u: 'min' }); expect(slow(0.01)).toEqual({ n: 3, u: 'h' }); expect(slow(10)).toEqual({ n: 4, u: 'mon' }); expect(slow(1000)).toEqual({ n: 32, u: 'y' }); expect(slow(0.00005)).toEqual({ n: 50, u: 's' }); expect(slow(1)).toEqual({ n: 12, u: 'd' }); });
  it('all words are there in both languages', () => {
    const two = (x: unknown, at: string) => { const l = typeof x === 'string' ? [x, x] : (x as string[]); expect(l, at).toHaveLength(2); for (const q of l) { expect(q.length, at).toBeGreaterThan(2); expect(q, at).not.toMatch(/ß|\s\s/); } };
    for (const k of STATIONS) if (k !== 'disk') { two(STOPS[k].title, k); two(STOPS[k].text, k); two(STOPS[k].fact, k); } two(STOPS.disk.title, 'disk'); for (const d of Object.values(DISK_TEXT)) { two(d.text, 'disk'); two(d.fact, 'disk'); } for (const v of LEVELS) { const x = SAYS[v.id]; expect(x, v.id).toBeTruthy(); two(x.who, v.id); two(x.ask, v.id); two(x.tip, v.id); } expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
  });
  it('the distances of the workshop are the real ones', () => { for (const v of LEVELS) expect(Math.abs(kmBetween(v.from.at, SITE_GEO.hq!) - v.way.km), v.id).toBeLessThan(100); });
  it('every customer can be helped, few of the choices do it, and nothing works without spending', () => {
    for (const v of LEVELS) { const a = answers(v), all = 2 ** v.levers.length; expect(a.length, v.id).toBeGreaterThan(0); expect(a.length / all, v.id).toBeLessThan(0.2); expect(total(v.way), v.id).toBeGreaterThan(v.goal * 1.5); expect(solves(v, [])).toBe(false); expect(parOf(v)).toBeLessThanOrEqual(v.coins); expect(costOf(v.levers), v.id).toBeGreaterThan(v.coins + 1); expect(new Set(v.levers).size).toBe(v.levers.length); }
    // Not always the same lever.
    const first = LEVELS.map((v) => answers(v)[0].join()); expect(new Set(first).size).toBeGreaterThanOrEqual(6);
  });
  it('levers never make it slower', () => { for (const v of LEVELS) for (const k of v.levers) expect(total(withLevers(v.way, [k]))).toBeLessThanOrEqual(total(v.way) + 1e-9); });
  it('stars: three at the first go for the least money', () => { const v = LEVELS[0], z = new Tune(v); expect(z.flip('edge')).toBe(true); expect(z.flip('ssd')).toBe(false); expect(z.go()!.ok).toBe(false); expect(z.stars).toBe(0); z.flip('edge'); z.flip('ssd'); expect(z.left).toBe(1); expect(z.go()!.ok).toBe(true); expect(z.stars).toBe(2); expect(z.flip('ssd')).toBe(false); const y = new Tune(v); y.flip('ssd'); y.go(); expect(y.stars).toBe(3); const x = new Tune(v); x.flip('ssd'); x.flip('quic'); x.go(); expect(x.stars).toBe(2); expect(x.flip('cable')).toBe(false); expect(Object.keys(LEVERS)).toHaveLength(9); });
  it('the book keeps the best and opens one after the other', () => { expect(trekOpen(0)).toBe(true); expect(trekOpen(1)).toBe(false); trekDone(0, 2); trekDone(0, 1); expect(trekBook().l[0]).toBe(2); expect(trekOpen(1)).toBe(true); trekSeen(); expect(trekBook().seen).toBe(true); mem.set('dcs.trek', '{"l":[9,"x",-1],"seen":1}'); expect(trekBook()).toEqual({ l: [3, 0, 0, 0, 0, 0, 0, 0], seen: false }); mem.set('dcs.trek', 'null'); expect(trekBook().seen).toBe(false); });
  it('a real contract: the disk of its server, the site it stands in', () => { const t = setup({ diff: 0 }), s = t.s; const c = { id: 'c1', cust: 'Nordwind AG', server: null, req: { svc: 'db' } } as never; expect(trekOf(s, c)).toBeNull(); const id = Object.keys(s.racks)[0]; s.servers.x = { id: 'x', name: 'db-1', loc: { t: 'rack', rack: id, u: 1 }, disks: [{ p: 'ssd1', h: 0 }] } as never; const z = trekOf(s, { id: 'c1', cust: 'Nordwind AG', server: 'x', req: { svc: 'db' } } as never)!; expect(z.server).toBe('db-1'); expect(z.way.disk).toBe('ssd'); expect(z.to).toEqual(SITE_GEO.hq); expect(z.way.km).toBe(kmBetween(z.from.at, z.to)); expect(trekOf(s, { id: 'c1', cust: 'Nordwind AG', server: 'x', req: { svc: 'db' } } as never)).toEqual(z); });
});
