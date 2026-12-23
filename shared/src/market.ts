// The hardware fair (a discount now and then, announced in the calendar) and the used-parts market.
import { CERES_OFF, outpost } from './planets';
import { C, PARTS } from './catalog';
import { buyOff } from './crew';
import { pick, rnd } from './gen';
import type { Fair, PartKind, SimState } from './types';

/** Part kinds a fair can put on special offer. */
export const FAIR_KINDS: PartKind[] = ['cpu', 'ram', 'disk', 'gpu', 'psu', 'case', 'nic'];

/** The fair going on right now, if any. */
export function fairNow(s: SimState): Fair | null {
  const f = s.fair;
  return f && s.time >= f.at && s.time < f.until ? f : null;
}

/** Discount on a part during the fair (0 without one). */
export function fairOff(s: SimState, id: string): number {
  const f = fairNow(s), p = PARTS[id];
  if (!f || !p) return 0;
  return p.kind === f.kind ? C.FAIR_OFF_KIND : C.FAIR_OFF;
}

/** What a part costs in the shop now: the fair's discount, and the buyer's in the office. */
export function partPrice(s: SimState, id: string): number {
  const p = PARTS[id];
  return p ? Math.round(p.price * (1 - fairOff(s, id)) * (1 - buyOff(s)) * (1 - CERES_OFF * outpost(s, 'ceres'))) : 0;
}

/** Shipping of a standard order: free with a buyer in the office. */
export const shipping = (s: SimState) => (s.staff?.buy ? 0 : C.SHIPPING);

/** The next fair: a day's notice, six hours long. */
export function makeFair(s: SimState): Fair {
  const at = s.time + C.DAY;
  return { at, until: at + C.FAIR_LEN, kind: pick(s, FAIR_KINDS) };
}

/** Selling on the used market: about three quarters of the new price, after a few game hours. */
export function listingPrice(s: SimState, id: string, n: number): number {
  return Math.round((PARTS[id]?.price ?? 0) * (C.MARKET_SHARE + rnd(s) * 0.1) * n);
}
export function listingTime(s: SimState): number {
  return s.time + C.MARKET_MIN + Math.round(rnd(s) * C.MARKET_SPREAD);
}
