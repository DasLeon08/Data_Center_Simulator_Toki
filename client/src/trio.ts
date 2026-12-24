// The three-part contest of the day: one round for the head, one on duty and one at the arcade machine, the same for
// everybody on the same day. Every part brings up to a hundred points, and the first result of a part counts.
import { cityHash, dayBefore } from '@dcs/shared';

export const PARTS = { head: ['quiz', 'hot', 'knot'], shift: ['gate', 'grid'], arcade: ['cable', 'wall', 'stack'] } as const;
export type PartId = (typeof PARTS)[keyof typeof PARTS][number];
export interface TrioPart { id: PartId; seed: number; /** The shift at the firewall, or the size of the tangle. */ lvl: number }
/** What a round is told when it is played as a part of the contest: its seed, and whom to tell how it went (null: left early). */
export interface Trial { seed: number; lvl: number; done: (points: number | null) => void }
export const MEDALS = [150, 210, 265];

/** The three parts of a day (`date`: YYYY-MM-DD, the same day that everything daily goes by). */
export function trioOf(date: string): TrioPart[] {
  const n = (k: string) => cityHash('trio.' + date + '.' + k), pick = <T,>(l: readonly T[], k: string): T => l[n(k) % l.length], groups = [PARTS.head, PARTS.shift, PARTS.arcade] as const, first = n('order') % 3;
  return [0, 1, 2].map((i) => { const g = (first + i) % 3, id = pick(groups[g] as readonly PartId[], 'g' + g); return { id, seed: 1 + (n('s' + g) % 900_000), lvl: id === 'gate' ? 3 + (n('l') % 3) : id === 'knot' ? 11 + (n('l') % 5) : 0 }; });
}
export const clampPoints = (x: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(x) ? x : 0)));
export const medalOf = (sum: number) => MEDALS.filter((m) => sum >= m).length;

const KEY = 'dcs.trio';
export interface TrioBook { date: string; /** Points of the parts, null: not finished yet. */ p: (number | null)[]; /** How often each was begun. */ tries: number[]; /** Days in a row that were finished, and the last of them. */ row: number; last: string; best: number; days: number; medals: [number, number, number] }
const empty = (date: string): TrioBook => ({ date, p: [null, null, null], tries: [0, 0, 0], row: 0, last: '', best: 0, days: 0, medals: [0, 0, 0] });
const day = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x), num = (x: unknown, hi: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(hi, Math.floor(x))) : 0);
/** The book, opened at a day: what was played on another one is kept only in the sums. */
export function trioBook(date: string): TrioBook {
  const b = empty(date); try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; b.best = num(v.best, 300); b.days = num(v.days, 1e6); b.medals = [0, 1, 2].map((i) => num(v.medals?.[i], 1e6)) as [number, number, number]; b.last = day(v.last) ? v.last : ''; b.row = b.last === date || b.last === dayBefore(date) ? num(v.row, 1e6) : 0;
    if (v.date === date) { b.p = [0, 1, 2].map((i) => (typeof v.p?.[i] === 'number' ? clampPoints(v.p[i]) : null)); b.tries = [0, 1, 2].map((i) => num(v.tries?.[i], 1e6)); }
  } catch { /* nothing kept yet, or unreadable */ } return b;
}
const store = (b: TrioBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; };
export function trioBegin(date: string, i: number) { const b = trioBook(date); if (b.p[i] === null) b.tries[i]++; return store(b); }
export const trioSum = (b: TrioBook) => b.p.reduce<number>((a, x) => a + (x ?? 0), 0), trioFull = (b: TrioBook) => b.p.every((x) => x !== null);
/** Writes a result down. Only the first one of a part counts; with the third the day is done. */
export function trioDone(date: string, i: number, points: number): TrioBook {
  const b = trioBook(date); if (b.p[i] !== null) return b; b.p[i] = clampPoints(points);
  if (trioFull(b)) { const sum = trioSum(b), m = medalOf(sum); b.row = b.last === dayBefore(date) ? b.row + 1 : 1; b.last = date; b.best = Math.max(b.best, sum); b.days++; if (m) b.medals[m - 1]++; } return store(b);
}
const SIGN: Record<PartId, string> = { quiz: '🎤', hot: '☎️', knot: '🪢', gate: '🛡️', grid: '⚡', cable: '🐍', wall: '🧱', stack: '🗼' };
/** Five boxes, one for every twenty points. */
export const boxes = (p: number) => { const n = Math.round(p / 20); return (p >= 90 ? '🟩' : p >= 50 ? '🟨' : '🟥').repeat(n) + '⬛'.repeat(5 - n); };
/** The result without giving anything away, to send to somebody. */
export function trioShare(b: TrioBook, words: { title: string; row: string; link: string }): string { const parts = trioOf(b.date), again = (i: number) => (b.tries[i] > 1 ? ' (' + b.tries[i] + ')' : ''); return [words.title, ...parts.map((x, i) => SIGN[x.id] + ' ' + boxes(b.p[i] ?? 0) + ' ' + (b.p[i] ?? 0) + again(i)), ['', '🥉 ', '🥈 ', '🥇 '][medalOf(trioSum(b))] + trioSum(b) + ' / 300' + (b.row > 1 ? ' · ' + words.row : ''), words.link].join('\n'); }
