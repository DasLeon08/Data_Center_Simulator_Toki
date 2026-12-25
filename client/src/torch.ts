// The night round: which moments wait tonight, where the beam points, and the book of what one has already seen.
import { NIGHT_STOPS, ROOMS, cityHash, nightNo, type SimState } from '@dcs/shared';
import { MOMENTS, MOMENT_BY_ID, type Moment } from './nightbank';

const KEY = 'dcs.night';
export function nightBook(): string[] { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && Object.hasOwn(MOMENT_BY_ID, x)))] : []; } catch { return []; } }
export function nightNote(id: string): string[] { const b = nightBook(); if (!b.includes(id)) b.push(id); try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; }

export interface Stop { m: Moment; x: number; z: number; seen: boolean }
const inHq = (s: SimState, x: number, z: number) => ROOMS.some((r) => r.site === 'hq' && s.rooms[r.id]?.owned && x > r.x0 + 0.15 && x < r.x1 - 0.15 && z > r.z0 + 0.15 && z < r.z1 - 0.15);
/** Tonight's stops: first what one has not met yet, the same all night, never two in the same spot. */
export function stopsFor(s: SimState, book = nightBook(), n = NIGHT_STOPS): Stop[] {
  const day = nightNo(s.time), l = MOMENTS.filter((m) => !m.if || m.if(s)).map((m) => ({ m, at: m.at(s), k: (book.includes(m.id) ? 1e10 : 0) + cityHash('night' + day + m.id) })).filter((q) => q.at && inHq(s, q.at.x, q.at.z)).sort((a, b) => a.k - b.k), out: Stop[] = [];
  for (const q of l) { if (out.length >= n) break; if (out.some((o) => Math.hypot(o.x - q.at!.x, o.z - q.at!.z) < 1)) continue; out.push({ m: q.m, ...q.at!, seen: false }); } return out;
}

export class TorchRound {
  stops: Stop[]; angle = Math.PI / 2; readonly night: number;
  constructor(s: SimState) { this.stops = stopsFor(s); this.night = nightNo(s.time); }
  get left() { return this.stops.filter((q) => !q.seen); }
  get found() { return this.stops.length - this.left.length; }
  /** Turns the beam towards a direction, not in a jump. */
  turn(dx: number, dz: number, dt: number) { if (Math.hypot(dx, dz) < 0.05) return; const to = Math.atan2(dz, dx); let d = to - this.angle; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; this.angle += d * Math.min(1, dt * 10); }
  /** The stop within reach. */
  near(x: number, z: number, reach = 1.5): Stop | null { let best: Stop | null = null, bd = reach; for (const q of this.left) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q; } } return best; }
}
