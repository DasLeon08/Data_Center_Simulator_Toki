// Which holiday it is today where the player is. Asked often (for every hat on every picture), so it only looks at the
// calendar once a minute.
import { feastOn, feastYear, localKey, type Feast } from '@dcs/shared';
let at = -1e9, now: Feast | null = null, key = '', pinned: string | null = null;
function look() { const t = Date.now(); if (Math.abs(t - at) < 60_000) return; at = t; key = pinned ?? localKey(new Date(t)); now = feastOn(key); }
export const feastNow = (): Feast | null => { look(); return now; };
/** The year the present of today's holiday belongs to. */
export const feastNowYear = (): number => { look(); return now ? feastYear(now.id, key) : 0; };
/** For the checks: another date (YYYY-MM-DD), or null for the real one. */
export function feastPin(date: string | null) { pinned = date; at = -1e9; }
