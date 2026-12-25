// The rules of «opened up»: five devices a round, each with one fault. A look with a tool costs a little time, the wrong
// screw costs more; whoever thinks first needs few looks.
import { GADGETS, TOOLS, type Fault, type Gadget, type Tool } from './gadgetbank';

export const A_ROUND = 5, LOOKS = 7, GADGET_STARS = [10, 16, 21], GADGET_MAX = A_ROUND * 5;
export const ALL_FAULTS = GADGETS.flatMap((g) => g.faults.map((f) => g.id + '.' + f.id));
export interface Look { tool: Tool; spot: string; /** Something is there. */ hit: boolean }
export interface Job { g: Gadget; f: Fault; looks: Look[]; tried: string[]; over: '' | 'fixed' | 'lost'; points: number }
export class GadgetRound {
  jobs: Job[]; i = 0; done = false; private r: number;
  constructor(seed: number, known: string[] = []) {
    this.r = (Math.floor(Math.abs(seed)) % 2147483646) + 1; for (let i = 0; i < 4; i++) this.rnd(); const l = [...GADGETS]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    // Devices with a fault one has not met yet come first.
    const news = (g: Gadget) => g.faults.some((f) => !known.includes(g.id + '.' + f.id)); this.jobs = [...l.filter(news), ...l.filter((g) => !news(g))].slice(0, A_ROUND).map((g) => { const fresh = g.faults.filter((f) => !known.includes(g.id + '.' + f.id)), from = fresh.length ? fresh : g.faults; return { g, f: from[Math.floor(this.rnd() * from.length)], looks: [], tried: [], over: '', points: 0 }; });
  }
  private rnd() { this.r = (this.r * 48271) % 2147483647; return this.r / 2147483647; }
  get job() { return this.jobs[this.i]; }
  look(tool: Tool, spot: string): Look | null { const j = this.job; if (this.done || j.over || j.looks.length >= LOOKS || !TOOLS.includes(tool) || !j.g.spots.some((q) => q.id === spot) || j.looks.some((q) => q.tool === tool && q.spot === spot)) return null; const l = { tool, spot, hit: !!j.f.read[tool + '.' + spot] }; j.looks.push(l); return l; }
  /** Takes the screwdriver to a place. Null: not possible. */
  fix(spot: string): boolean | null { const j = this.job; if (this.done || j.over || j.tried.includes(spot) || !j.g.spots.some((q) => q.id === spot)) return null; if (spot === j.f.id) { j.over = 'fixed'; j.points = Math.max(1, Math.min(5, 6 - j.looks.length) - 2 * j.tried.length); return true; } j.tried.push(spot); if (j.tried.length >= 2) j.over = 'lost'; return false; }
  next() { if (!this.job.over || this.done) return; if (this.i + 1 >= this.jobs.length) this.done = true; else this.i++; }
  get points() { return this.jobs.reduce((a, j) => a + j.points, 0); }
  get fixed() { return this.jobs.filter((j) => j.over === 'fixed').length; }
  stars() { return GADGET_STARS.filter((n) => this.points >= n).length; }
}
const KEY = 'dcs.gadget';
export interface GadgetBook { best: number; ok: string[] }
export function gadgetBook(): GadgetBook { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; return { best: Math.max(0, Math.min(GADGET_MAX, Number(v.best) || 0)), ok: Array.isArray(v.ok) ? [...new Set((v.ok as unknown[]).filter((x): x is string => ALL_FAULTS.includes(x as string)))] : [] }; } catch { return { best: 0, ok: [] }; } }
const store = (b: GadgetBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; };
export function gadgetNote(j: Job): GadgetBook { const b = gadgetBook(), id = j.g.id + '.' + j.f.id; if (j.over === 'fixed' && !b.ok.includes(id)) b.ok.push(id); return store(b); }
export function gadgetDone(points: number): GadgetBook { const b = gadgetBook(); b.best = Math.max(b.best, points); return store(b); }
