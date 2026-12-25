// The night round: every encounter can be met somewhere one can walk to, the night picks new ones first, the beam stops at walls.
import { beforeEach, describe, expect, it } from 'vitest';
import { newGame, ROOMS, type SimState } from '@dcs/shared';
import { allColliders, wallColliders } from '../client/src/colliders';
import { MOMENTS } from '../client/src/nightbank';
import { BEAM, reach } from '../client/src/pix/torch';
import { TorchRound, nightBook, nightNote, stopsFor } from '../client/src/torch';
const mem = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
beforeEach(() => mem.clear());
const rich = (): SimState => { const s = newGame({ mode: 'career', seed: 5 }); for (const r of ROOMS) if (r.site === 'hq') s.rooms[r.id].owned = true; s.rooms.mond.owned = true; s.time = 5 * 1440 + 22 * 60; for (const r of ['tech', 'sales', 'buy', 'res'] as const) s.staff[r] = true; s.museum = { slots: [], guests: 0, best: 0, book: [], last: 0 }; s.taster = { next: 0, ask: null, cur: null, l: [], app: { seed: 4, from: 0 } }; s.robots.a = { id: 'a', site: 'hq' } as never; for (const [i, k] of ['aquarium', 'arcade', 'drawing', 'cactus'].entries()) s.furn['f' + i] = { id: 'f' + i, k, room: 'office', x: 21 + i * 1.6, z: k === 'drawing' ? 0 : 4.4, c: 0 }; for (let i = 0; i < 7; i++) s.servers['s' + i] = { id: 's' + i, loc: { t: 'stock', x: 1, z: 1 } } as never; return s; };
describe('the night round', () => {
  it('every encounter has a place in the headquarters where one can stand near it', () => {
    const s = rich(), box = allColliders(s, wallColliders(s)); s.tale ??= { wait: [], done: [], f: {} } as never; for (const m of MOMENTS) { expect(!m.if || m.if(s), m.id).toBe(true); const at = m.at(s); expect(at, m.id).toBeTruthy(); let ok = false; for (let a = 0; a < 16 && !ok; a++) for (const d of [0, 0.5, 1, 1.35]) { const x = at!.x + Math.cos((a / 16) * 6.283) * d, z = at!.z + Math.sin((a / 16) * 6.283) * d; if (!box.some((c) => x > c.x0 - 0.22 && x < c.x1 + 0.22 && z > c.z0 - 0.22 && z < c.z1 + 0.22) && ROOMS.some((r) => r.site === 'hq' && x > r.x0 + 0.2 && x < r.x1 - 0.2 && z > r.z0 + 0.2 && z < r.z1 - 0.2)) { ok = true; break; } } expect(ok, m.id + ' can be reached').toBe(true); }
  });
  it('tonight\'s five stay the same, are apart, and new ones come first until all are known', () => {
    const s = rich(); s.tale ??= { wait: [], done: [], f: {} } as never; const a = stopsFor(s); expect(a).toHaveLength(5); expect(stopsFor(s).map((q) => q.m.id)).toEqual(a.map((q) => q.m.id)); for (const p of a) for (const q of a) if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(1); let nights = 0; while (nightBook().length < MOMENTS.length && nights < 40) { for (const q of stopsFor(s)) nightNote(q.m.id); s.time += 1440; nights++; } expect(nightBook()).toHaveLength(MOMENTS.length); expect(nights).toBeLessThan(14);
    const young = newGame({ mode: 'endless', seed: 2 }); young.time = 22 * 60; expect(stopsFor(young).length).toBeGreaterThanOrEqual(4);
  });
  it('the beam turns towards where one points, and a wall stops it', () => { const r = new TorchRound(rich()); r.angle = 0; for (let i = 0; i < 60; i++) r.turn(0, 1, 0.05); expect(r.angle).toBeCloseTo(Math.PI / 2, 1); expect(reach(0, 0, 0, [])).toBeCloseTo(BEAM); expect(reach(0, 0, 0, [{ x0: 2, x1: 2.2, z0: -1, z1: 1 }])).toBeCloseTo(2.35); expect(reach(0, 0, Math.PI, [{ x0: 2, x1: 2.2, z0: -1, z1: 1 }])).toBeCloseTo(BEAM); });
  it('the book believes no nonsense', () => { mem.set('dcs.night', '["hum","hum","x",3]'); expect(nightBook()).toEqual(['hum']); mem.set('dcs.night', '{'); expect(nightBook()).toEqual([]); });
});
