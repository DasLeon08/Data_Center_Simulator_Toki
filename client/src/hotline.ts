// The rules of the hotline: six calls a shift, one of every complaint. A question costs patience, and wrong advice costs
// more of it. The fewer questions it takes, the more points; how patient somebody is only decides how long one may go on.
import { COMPLAINTS, FIRST, LAST, type Cause, type Complaint } from './hotbank';

export const CALLS_A_SHIFT = COMPLAINTS.length, PATIENCE = { calm: 6, normal: 5, hurry: 4 } as const, WRONG = 2, HOT_STARS = [11, 17, 22];
export type Manner = keyof typeof PATIENCE;
export interface Call { what: Complaint; cause: Cause; name: string; seed: number; manner: Manner; patience: number; /** Which way they put it. */ says: number; /** The causes in the order in which they are offered. */ order: number[]; asked: number[]; /** Advice already given, in vain. */ tried: number[]; over: 'solved' | 'gone' | null; points: number }
export const ALL_CASES = COMPLAINTS.flatMap((c) => c.causes.map((x) => c.id + '.' + x.id));

export class Hotline {
  calls: Call[]; i = 0; done = false; private r: number;
  constructor(seed: number, /** Cases solved already: those one has not met come first. */ known: string[] = []) {
    this.r = (Math.floor(Math.abs(seed)) % 2147483646) + 1; for (let i = 0; i < 4; i++) this.rnd();
    const names = this.mix(LAST), people = this.mix(FIRST); this.calls = this.mix(COMPLAINTS).map((what, i) => { const fresh = what.causes.filter((x) => !known.includes(what.id + '.' + x.id)), from = fresh.length ? fresh : what.causes, cause = from[Math.floor(this.rnd() * from.length)], q = this.rnd(), manner: Manner = i === 0 || q < 0.5 ? 'normal' : q < 0.75 ? 'calm' : 'hurry'; return { what, cause, name: people[i % people.length] + ' ' + names[i % names.length], seed: 1 + Math.floor(this.rnd() * 1e6), manner, patience: PATIENCE[manner], says: Math.floor(this.rnd() * what.says.length), order: this.mix([0, 1, 2, 3]), asked: [], tried: [], over: null, points: 0 }; });
  }
  private rnd() { this.r = (this.r * 48271) % 2147483647; return this.r / 2147483647; }
  private mix<T>(l: readonly T[]): T[] { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
  get call() { return this.calls[this.i]; }
  /** Asks question `q`. The last bit of patience is not spent on asking: one can always still give advice. */
  canAsk(q: number) { const c = this.call; return !this.done && !c.over && q >= 0 && q < c.what.ask.length && !c.asked.includes(q) && c.patience > 1; }
  ask(q: number): boolean { if (!this.canAsk(q)) return false; const c = this.call; c.asked.push(q); c.patience--; return true; }
  /** Advises what helps against cause `k` (its place in the bank). Null: not possible now. */
  advise(k: number): boolean | null {
    const c = this.call; if (this.done || c.over || !c.what.causes[k] || c.tried.includes(k)) return null; const ok = c.what.causes[k] === c.cause;
    if (ok) { c.over = 'solved'; c.points = Math.max(1, 5 - c.asked.length - WRONG * c.tried.length); } else { c.tried.push(k); c.patience = Math.max(0, c.patience - WRONG); if (!c.patience) c.over = 'gone'; } return ok;
  }
  next() { if (!this.call.over || this.done) return; if (this.i + 1 >= this.calls.length) this.done = true; else this.i++; }
  get points() { return this.calls.reduce((a, c) => a + c.points, 0); }
  get solved() { return this.calls.filter((c) => c.over === 'solved').length; }
  stars() { return HOT_STARS.filter((n) => this.points >= n).length; }
}
export const caseId = (c: Call) => c.what.id + '.' + c.cause.id;

const KEY = 'dcs.hotline';
export interface HotBook { best: number; ok: string[]; /** Solved with one question at most. */ sharp: string[] }
export function hotBook(): HotBook { const l = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => ALL_CASES.includes(x as string)))] : []); try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; return { best: Math.max(0, Math.min(CALLS_A_SHIFT * 5, Math.floor(Number(v.best) || 0))), ok: l(v.ok), sharp: l(v.sharp) }; } catch { return { best: 0, ok: [], sharp: [] }; } }
const store = (b: HotBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; };
export function hotNote(c: Call): HotBook { const b = hotBook(), id = caseId(c); if (c.over === 'solved') { if (!b.ok.includes(id)) b.ok.push(id); if (c.asked.length <= 1 && !c.tried.length && !b.sharp.includes(id)) b.sharp.push(id); } return store(b); }
export function hotDone(points: number): HotBook { const b = hotBook(); b.best = Math.max(b.best, points); return store(b); }
