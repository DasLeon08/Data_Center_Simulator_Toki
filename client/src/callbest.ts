// The service calls done on this device: the most stars of each fixed one with its best time, and how many random ones.
import { CALLS } from '@dcs/shared';

const KEY = 'dcs.calls';
export interface CallBest { stars: number; time: number }
export interface CallBook { fixed: Record<string, CallBest>; /** Random calls done, and the highest level of them. */ n: number; lvl: number }

export function callBook(): CallBook {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { fixed: v && typeof v.fixed === 'object' && v.fixed ? v.fixed : {}, n: Number(v?.n) || 0, lvl: Number(v?.lvl) || 0 };
  } catch { return { fixed: {}, n: 0, lvl: 0 }; }
}
const store = (b: CallBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage full or blocked: the result is just not kept */ } };

/** Keeps a result when it has more stars, or as many in less time. True when a fixed call has a new best. */
export function callRecord(id: string, lvl: number, stars: number, time: number): boolean {
  const b = callBook();
  if (!CALLS.some((c) => c.id === id)) { b.n++; b.lvl = Math.max(b.lvl, lvl); store(b); return false; }
  const old = b.fixed[id];
  if (old && (old.stars > stars || (old.stars === stars && old.time <= time))) return false;
  b.fixed[id] = { stars, time };
  store(b);
  return true;
}
/** The first call is open, every other one once the one before it is done. */
export const callOpen = (i: number, b = callBook()) => i === 0 || !!b.fixed[CALLS[i - 1]?.id];
export const callStarSum = (b = callBook()) => CALLS.reduce((a, c) => a + (b.fixed[c.id]?.stars ?? 0), 0);
