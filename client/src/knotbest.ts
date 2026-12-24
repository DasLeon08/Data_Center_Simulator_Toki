// The cable tangles solved on this device: stars of the fixed ones, and the tangle of the day with days in a row.
import { KNOTS, dayBefore, todayKey } from '@dcs/shared';
const KEY = 'dcs.knot';
export interface KnotBook { l: number[]; /** The last tangle of the day that was solved: its date, stars and moves, and how many days in a row. */ day: { date: string; stars: number; moves: number; row: number } | null }
export function knotBook(): KnotBook {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'), d = v?.day; return { l: KNOTS.map((_, i) => Math.max(0, Math.min(3, Math.floor(Number(v?.l?.[i]) || 0)))), day: d && typeof d.date === 'string' && [d.stars, d.moves, d.row].every(Number.isFinite) ? { date: d.date, stars: d.stars, moves: d.moves, row: d.row } : null }; } catch { return { l: KNOTS.map(() => 0), day: null }; }
}
const save = (b: KnotBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } };
/** The first one that is not solved yet is open, and all before it. */
export const knotOpen = (i: number, b = knotBook()) => i === 0 || b.l[i - 1] > 0;
export const knotStars = (b = knotBook()) => b.l.reduce((a, x) => a + x, 0);
export function knotDone(level: number, stars: number) { const b = knotBook(); if (stars > b.l[level - 1]) { b.l[level - 1] = stars; save(b); } return b; }
export function knotDayDone(date: string, stars: number, moves: number): KnotBook { const b = knotBook(), d = b.day, same = d?.date === date; if (date !== todayKey(Date.now())) return b; if (!same || stars > d!.stars || (stars === d!.stars && moves < d!.moves)) { b.day = { date, stars, moves, row: same ? d!.row : d?.date === dayBefore(date) ? d.row + 1 : 1 }; save(b); } return b; }
/** Today's result, and days in a row that still count. */
export const knotToday = (b = knotBook(), now = Date.now()) => { const t = todayKey(now); return { best: b.day?.date === t ? b.day : null, row: b.day && (b.day.date === t || b.day.date === dayBefore(t)) ? b.day.row : 0 }; };
