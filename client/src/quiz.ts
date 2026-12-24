// The rules of the quiz evening: twelve servers have to go into the rack, one for every right answer, and three fuses may
// blow. The questions get harder the fuller the rack is. Nothing here is against the clock.
import { FINDS } from '@dcs/shared';
import { BANK, type Question, type Topic, type Two } from './quizbank';

export const UNITS = 12, FUSES = 3, STARS = [4, 8, 12];
export const JOKERS = ['half', 'ask', 'swap'] as const;
export type Joker = (typeof JOKERS)[number];
/** Who picks up the telephone for a topic. */
export const EXPERT: Record<Topic, 'mara' | 'luca' | 'nina' | 'jonas' | 'toni' | 'kim'> = { net: 'kim', hard: 'mara', hist: 'toni', safe: 'kim', power: 'mara', num: 'jonas', ai: 'jonas', odd: 'nina' };
/** A question as it stands on the screen: the answers mixed, or a picture of one of the finds. */
export interface Asked {
  id: string; t: Topic; l: 1 | 2 | 3; k: Question['k'] | 'p'; q: Two; x: Two;
  /** What there is to choose from or to put in order (for a picture: the ids of finds), and which of it is right. */
  a: Two[]; right: number[];
  yes?: boolean; e?: { n: number; lo: number; hi: number; tol: number; step: number; u: Two; year: boolean };
  /** Struck out by the first joker (a choice), how many are in place already (an order). */
  out: number[]; fixed: number;
  /** What the person on the telephone says: an answer, and whether they are sure of it. */
  says?: { who: string; v: number; sure: boolean };
}
export type Answer = number | number[];
export interface Player { units: number; fuses: number; right: number; wrong: string[]; jokers: Joker[] }
const nice = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= x * 0.7) ?? x; };
/** Finds that make a good picture question, and how hard they are. */
export const PICTURES: [id: string, l: 1 | 2 | 3][] = [['abacus', 1], ['floppy3', 1], ['cassette', 1], ['joystick', 1], ['punchcard', 2], ['tube', 2], ['transistor', 2], ['coupler', 2], ['trackball', 2], ['morse', 1], ['pager', 2], ['sliderule', 2], ['corememory', 3], ['lightpen', 3], ['telex', 3], ['tapereel', 2]];
export const ALL = [...BANK.map((q) => q.id), ...PICTURES.map(([id]) => 'pic-' + id)];

export class Quiz {
  players: Player[]; turn = 0; q!: Asked; done = false;
  /** Set once the question on the screen has been answered. */
  last: { ok: boolean; a: Answer } | null = null;
  asked: string[] = [];
  private r: number;
  constructor(n: 1 | 2, seed: number, /** Known from the last rounds: these come only when nothing else is left. */ readonly seen: string[] = []) {
    this.r = (Math.floor(Math.abs(seed)) % 2147483646) + 1; this.players = Array.from({ length: n }, () => ({ units: 0, fuses: FUSES, right: 0, wrong: [], jokers: [...JOKERS] })); this.pick();
  }
  private rnd() { this.r = (this.r * 48271) % 2147483647; return this.r / 2147483647; }
  private mix<T>(l: T[]): T[] { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
  get p() { return this.players[this.turn]; }
  static over(p: Player) { return p.units >= UNITS || p.fuses <= 0; }
  level(p = this.p): 1 | 2 | 3 { return p.units < 4 ? 1 : p.units < 8 ? 2 : 3; }
  /** The next question: of the right level, not asked tonight, if possible not known from last time, and with some variety. */
  private pick() {
    const l = this.level(), was = this.asked.at(-1), wk = was ? kindOf(was) : '', wt = was ? topicOf(was) : '', all = ALL.filter((id) => !this.asked.includes(id)), same = all.filter((id) => levelOf(id) === l), pool = same.length ? same : all, fresh = pool.filter((id) => !this.seen.includes(id)), from = fresh.length > 3 ? fresh : pool;
    const varied = from.filter((id) => topicOf(id) !== wt && (kindOf(id) === 'c' || kindOf(id) !== wk)), list = varied.length ? varied : from, id = list[Math.floor(this.rnd() * list.length)];
    this.asked.push(id); this.last = null; this.q = this.make(id);
  }
  private make(id: string): Asked {
    if (id.startsWith('pic-')) { const f = id.slice(4), l = levelOf(id), others = this.mix(FINDS.filter((x) => x.id !== f)).slice(0, 3).map((x) => x.id), a = this.mix([f, ...others]); return { id, t: 'hist', l, k: 'p', q: '', x: '', a, right: [a.indexOf(f)], out: [], fixed: 0 }; }
    const b = BANK.find((x) => x.id === id)!, base = { id, t: b.t, l: b.l, k: b.k, q: b.q, x: b.x, out: [], fixed: 0 };
    if (b.k === 'f') return { ...base, a: [], right: [b.a ? 0 : 1], yes: b.a };
    if (b.k === 'e') return { ...base, a: [], right: [], e: { n: b.n, lo: b.lo, hi: b.hi, tol: b.tol, u: b.u, year: !!b.year, step: b.year ? 1 : nice((b.hi - b.lo) / 100) } };
    let a = this.mix(b.a.map((_, i) => i)); if (b.k === 'o') while (a.every((x, i) => x === i)) a = this.mix(a);
    return { ...base, a: a.map((i) => b.a[i]), right: b.k === 'c' ? [a.indexOf(0)] : b.a.map((_, i) => a.indexOf(i)) };
  }
  /** Is that the right answer to the question on the screen? */
  check(a: Answer): boolean {
    const q = this.q; if (q.e) return typeof a === 'number' && Math.abs(a - q.e.n) <= q.e.tol;
    return Array.isArray(a) ? q.k === 'o' && a.length === q.right.length && a.every((x, i) => x === q.right[i]) : q.right[0] === a;
  }
  answer(a: Answer): boolean {
    if (this.last || this.done) return false;
    const ok = this.check(a), p = this.p; this.last = { ok, a }; if (ok) { p.units++; p.right++; } else { p.fuses--; p.wrong.push(this.q.id); }
    if (this.players.every(Quiz.over)) this.done = true;
    return ok;
  }
  /** On to the next question, which goes to the other one as long as they are still in. */
  next() {
    if (!this.last || this.done) return;
    for (let i = 1; i <= this.players.length; i++) { const k = (this.turn + i) % this.players.length; if (!Quiz.over(this.players[k])) { this.turn = k; break; } }
    this.pick();
  }
  can(j: Joker) { return !this.last && !this.done && this.p.jokers.includes(j) && !(j === 'half' && this.q.k === 'f') && !(j === 'ask' && !!this.q.says); }
  joker(j: Joker): boolean {
    if (!this.can(j)) return false; const q = this.q; this.p.jokers = this.p.jokers.filter((x) => x !== j);
    if (j === 'swap') { this.pick(); return true; }
    if (j === 'half') {
      if (q.k === 'c' || q.k === 'p') q.out = this.mix(q.a.map((_, i) => i).filter((i) => i !== q.right[0])).slice(0, 2);
      else if (q.k === 'o') q.fixed = 2;
      else if (q.e) { const e = q.e, w = (e.hi - e.lo) / 4, off = (this.rnd() - 0.5) * w * 0.8, lo = Math.max(e.lo, Math.round((e.n - w / 2 + off) / e.step) * e.step), hi = Math.min(e.hi, lo + Math.round(w / e.step) * e.step); q.e = { ...e, lo, hi }; }
      return true;
    }
    // Whoever is sure is right. Whoever only thinks so is right in three cases out of five.
    const sure = this.rnd() < 0.62, good = sure || this.rnd() < 0.6, who = EXPERT[q.t], e = q.e;
    if (e) { const v = good ? e.n + (this.rnd() - 0.5) * e.tol : e.n + (this.rnd() < 0.5 ? -1 : 1) * e.tol * (1.6 + this.rnd()); q.says = { who, sure, v: Math.max(e.lo, Math.min(e.hi, Math.round(v / e.step) * e.step)) }; }
    else if (q.k === 'o') q.says = { who, sure: true, v: q.right[0] };
    else { const n = q.k === 'f' ? 2 : q.a.length, wrong = this.mix(Array.from({ length: n }, (_, i) => i).filter((i) => i !== q.right[0] && !q.out.includes(i))); q.says = { who, sure, v: good || !wrong.length ? q.right[0] : wrong[0] }; }
    return true;
  }
  stars(p = this.p) { return STARS.filter((n) => p.units >= n).length; }
  /** Two players: 0 or 1 for the winner, -1 for a draw. The fuller rack wins, then the fuses that are left. */
  winner() { const [a, b] = this.players; if (!b) return 0; const d = a.units - b.units || a.fuses - b.fuses; return d > 0 ? 0 : d < 0 ? 1 : -1; }
}
export const kindOf = (id: string): Asked['k'] => (id.startsWith('pic-') ? 'p' : BANK.find((x) => x.id === id)!.k);
const levelOf = (id: string) => (id.startsWith('pic-') ? PICTURES.find(([x]) => 'pic-' + x === id)![1] : BANK.find((x) => x.id === id)!.l);
const topicOf = (id: string): Topic => (id.startsWith('pic-') ? 'hist' : BANK.find((x) => x.id === id)!.t);

// ------------------------------------------------------------------------------------------------ what this device remembers
const KEY = 'dcs.quiz';
export interface QuizBook { best: number; games: number; /** Answered right at least once. */ ok: string[]; /** Asked in the last rounds. */ seen: string[] }
export function quizBook(): QuizBook {
  const l = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && ALL.includes(x)))] : []), n = (v: unknown, hi: number) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v as number))) : 0);
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; return { best: n(v.best, UNITS), games: n(v.games, 1e6), ok: l(v.ok), seen: l(v.seen) }; } catch { return { best: 0, games: 0, ok: [], seen: [] }; }
}
const store = (b: QuizBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; };
/** Notes a question as it is answered, so that nothing is lost when a round is left early. */
export function quizNote(id: string, ok: boolean) { const b = quizBook(); if (ok && !b.ok.includes(id)) b.ok.push(id); b.seen = [...b.seen.filter((x) => x !== id), id].slice(-48); return store(b); }
export function quizOver(units: number) { const b = quizBook(); b.games++; b.best = Math.max(b.best, units); return store(b); }
