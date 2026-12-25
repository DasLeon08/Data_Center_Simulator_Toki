// The rules of the cookbook of mishaps: three decisions, each adding minutes of outage and moving the trust of the
// customers. Three stars for whoever comes close to the best way through and keeps that trust.
import { PANNEN, PANNE_BY_ID, type Fx, type Panne } from './pannenbank';

export const TRUST0 = 70, GOLD_TRUST = 80, SILVER_TRUST = 50, GOLD_SLACK = 1.15;
/** What a way of three choices comes to. */
export function walk(p: Panne, way: number[]): { min: number; tr: number; fx: Fx[]; late: boolean } {
  const know = new Set<string>(), fx: Fx[] = []; let min = 0, tr = TRUST0;
  const add = (x: Fx) => { fx.push(x); min += x.min; tr = Math.max(0, Math.min(100, tr + x.tr)); };
  way.forEach((k, i) => { const o = p.steps[i].opts[k]; add(o.alt && know.has(o.alt.if) ? o.alt : o); if (o.set) know.add(o.set); });
  const late = way.length === p.steps.length && !!p.late && know.has(p.late.if); if (late) add(p.late!); return { min, tr, fx, late };
}
export const WAYS: number[][] = Array.from({ length: 27 }, (_, i) => [Math.floor(i / 9), Math.floor(i / 3) % 3, i % 3]);
const best = new Map<string, number>();
/** The shortest outage that also keeps the trust. */
export function bestOf(p: Panne): number { let b = best.get(p.id); if (b === undefined) best.set(p.id, (b = Math.min(...WAYS.map((w) => walk(p, w)).filter((r) => r.tr >= GOLD_TRUST).map((r) => r.min)))); return b; }
export function starsOf(p: Panne, way: number[]): number { const r = walk(p, way); return r.min <= bestOf(p) * GOLD_SLACK && r.tr >= GOLD_TRUST ? 3 : r.min <= p.par && r.tr >= SILVER_TRUST ? 2 : 1; }

export class Shift {
  way: number[] = []; /** Shows what the last decision led to. */ told = false;
  /** For every step the choices in the order in which they are offered: shuffled, so that no place is the right one. */
  readonly order: number[][];
  constructor(readonly p: Panne, seed = 1 + Math.floor(Math.random() * 2e9)) { let r = (Math.floor(Math.abs(seed)) % 2147483646) + 1; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647; rnd(); rnd(); this.order = p.steps.map(() => { const o = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }); }
  get step() { return this.p.steps[Math.min(this.p.steps.length - 1, this.told ? this.way.length - 1 : this.way.length)]; }
  get now() { return walk(this.p, this.way); }
  get done() { return this.way.length >= this.p.steps.length && !this.told; }
  pick(k: number): boolean { if (this.told || this.way.length >= this.p.steps.length || !this.p.steps[0].opts[k]) return false; this.way.push(k); this.told = true; return true; }
  next() { this.told = false; }
}

const KEY = 'dcs.pannen';
/** The stars of every case read so far. */
export function panneBook(): Record<string, number> { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; return Object.fromEntries(Object.entries(v).filter(([k, n]) => Object.hasOwn(PANNE_BY_ID, k) && (n === 1 || n === 2 || n === 3))) as Record<string, number>; } catch { return {}; } }
export function panneDone(id: string, stars: number): Record<string, number> { const b = panneBook(); b[id] = Math.max(b[id] ?? 0, stars); try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; }
export const panneStars = (b = panneBook()) => Object.values(b).reduce((a, n) => a + n, 0);
export const PANNE_MAX = PANNEN.length * 3;
