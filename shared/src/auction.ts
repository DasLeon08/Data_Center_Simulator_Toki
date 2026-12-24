// The auction: every few days somebody else's data center is sold off, five lots, against three others in the room. The
// prices are shouted in real time; everybody has a limit nobody else knows, and habits one can learn to use.
import { PARTS, C } from './catalog';
import { unlocked } from './build';
import { calmOpen } from './calm';
import { FURN_BY_ID } from './furn';
import { pick, rnd } from './gen';
import { partPrice } from './market';
import { paperOn } from './paper';
import type { SimState } from './types';

/** Whoever has won something has less money left for the rest: the limit shrinks to this with every lot. */
export const TIRED = 0.7;
export type BidderId = 'rost' | 'luethi' | 'polar' | 'kolb' | 'bit' | 'stille';
/** The others: what part of a lot's worth they pay at most (from, to), and what a bold leap of the price does to that. */
export const BIDDERS: { id: BidderId; lo: number; hi: number; jump: number; /** Rises with every bid of the player's: pride. */ pride?: number; /** For furniture. */ old?: [number, number] }[] = [
  { id: 'rost', lo: 0.36, hi: 0.68, jump: 0.7 },
  { id: 'luethi', lo: 0.34, hi: 0.9, jump: 1.1 },
  { id: 'polar', lo: 0.62, hi: 0.94, jump: 0.86 },
  { id: 'kolb', lo: 0.68, hi: 1.1, jump: 1.06, pride: 0.025 },
  { id: 'bit', lo: 0.25, hi: 0.55, jump: 1, old: [0.8, 1.35] },
  { id: 'stille', lo: 0.4, hi: 1.15, jump: 0.78 },
];
export const BIDDER = Object.fromEntries(BIDDERS.map((b) => [b.id, b])) as Record<BidderId, (typeof BIDDERS)[number]>;

/** ok: tested parts; raw: untested, some are broken; box: a crate without a label; furn: a piece for one's own rooms. */
export type LotKind = 'ok' | 'raw' | 'box' | 'furn';
export interface Lot { k: LotKind; part?: string; n: number; furn?: string; /** What it would cost new (a crate: what one may expect). */ est: number; /** What it is really worth: only known afterwards. */ worth: number }
export interface AuctionResult { /** Players had bid on it as well. */ mine: number; lot: number; who: string | null; price: number; got?: Record<string, number>; furn?: string; worth: number }
export interface Auction {
  lots: Lot[]; ph: 'open' | 'live' | 'done'; until: number;
  i: number; price: number; step: number; lead: string | null; /** Minutes (seconds) until the hammer falls, and of the break between two lots. */ hammer: number; gap: number;
  who: BidderId[]; lim: Record<string, number>; think: Record<string, number>; out: Record<string, boolean>;
  /** Players in the room, hints left, and what the last one said about this lot. */
  in: string[]; asks: number; hint: { who: string | null; r: 0 | 1 | 2; q: 0 | 1 | 2 | null } | null;
  res: AuctionResult[]; bids: number; /** Bids of players on this lot. */ mine: number;
}
export interface AuctionState { next: number; cur: Auction | null; /** Furniture won and not yet set up. */ free: Record<string, number>; won: number; saved: number }
export const AUCTION_FIRST = 2.6 * C.DAY, AUCTION_GAP: [number, number] = [2.2 * C.DAY, 3.4 * C.DAY], AUCTION_OPEN = 8 * 60;
/** Seconds from a bid to the hammer, the break between lots, and what a leap adds in steps. */
export const AUCTION_ASKS = 2, HAMMER = 5, LOT_GAP = 4, JUMP = 3, LOTS = 5;
export const newAuctions = (time = 0): AuctionState => ({ next: time + AUCTION_FIRST, cur: null, free: {}, won: 0, saved: 0 });
export const auctionsOn = (s: SimState) => paperOn(s) && calmOpen(s, 'events');
export const FURN_LOTS = ['tapedrive', 'arcade', 'aquarium', 'train', 'telescope', 'homecomputer', 'vitrine', 'fireplace', 'gong', 'football', 'record'];

const nice = (n: number) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.max(5, Math.round(n / k) * k); };
/** What a lot is worth to the size of this company: a few hours of income. */
export const lotSize = (s: SimState) => Math.max(500, Math.min(30_000, 400 + s.rate * 7));
function parts(s: SimState, worth: number): [string, number] {
  const l = unlocked(s.research.done).filter((p) => p.price <= worth * 1.2 && p.price * 14 >= worth && p.kind !== 'fan'), p = l.length ? pick(s, l) : PARTS.ssd1;
  return [p.id, Math.max(1, Math.min(14, Math.round(worth / p.price)))];
}
export function makeLots(s: SimState): Lot[] {
  const size = lotSize(s), range = (a: number, b: number) => size * (a + rnd(s) * (b - a)), lots: Lot[] = [];
  for (const k of ['ok', 'ok', 'raw'] as const) {
    const [part, n] = parts(s, range(0.6, 1.5)), est = PARTS[part].price * n;
    // Three in ten untested parts are broken.
    let good = n; if (k === 'raw') for (let i = 0; i < n; i++) if (rnd(s) < 0.3) good--;
    lots.push({ k, part, n, est, worth: PARTS[part].price * Math.max(k === 'raw' ? 0 : 1, good) });
  }
  const est = nice(range(0.7, 1.2)), q = rnd(s); lots.push({ k: 'box', n: 1, est, worth: Math.round(est * (q < 0.4 ? 0.2 + rnd(s) * 0.35 : q < 0.8 ? 0.7 + rnd(s) * 0.6 : 1.7 + rnd(s) * 1.1)) });
  const f = FURN_BY_ID[pick(s, FURN_LOTS)]; lots.push({ k: 'furn', furn: f.id, n: 1, est: f.price, worth: f.price });
  for (let i = lots.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [lots[i], lots[j]] = [lots[j], lots[i]]; }
  return lots;
}
/** What the others think a lot is worth: nobody can look into a crate. */
const fair = (l: Lot) => (l.k === 'raw' ? l.est * 0.7 : l.k === 'box' ? l.est * 0.9 : l.est);

export function openAuction(s: SimState): Auction {
  const who = [...BIDDERS.map((b) => b.id)]; for (let i = who.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [who[i], who[j]] = [who[j], who[i]]; }
  // Kolb comes more often than chance would have it.
  if (rnd(s) < 0.5 && who.indexOf('kolb') > 2) { who.splice(who.indexOf('kolb'), 1); who.unshift('kolb'); }
  const a: Auction = { lots: makeLots(s), ph: 'open', until: s.time + AUCTION_OPEN, i: 0, price: 0, step: 0, lead: null, hammer: 0, gap: 0, who: who.slice(0, 3), lim: {}, think: {}, out: {}, in: [], asks: 0, hint: null, res: [], bids: 0, mine: 0 };
  return a;
}
/** The next lot is shown and gets its first price. */
export function startLot(s: SimState, a: Auction) {
  const l = a.lots[a.i], v = fair(l);
  a.price = nice(v * 0.25); a.step = Math.max(5, nice(v * 0.055)); a.lead = null; a.hammer = HAMMER + 3; a.gap = 0; a.hint = null; a.bids = a.mine = 0;
  for (const id of a.who) { const b = BIDDER[id], [lo, hi] = l.k === 'furn' && b.old ? b.old : [b.lo, b.hi]; a.lim[id] = Math.round(v * (lo + rnd(s) * (hi - lo)) * TIRED ** a.res.filter((r) => r.who === id).length); a.think[id] = 1.5 + rnd(s) * 3; a.out[id] = false; }
}
const nextPrice = (a: Auction, steps = 1) => (a.lead === null ? a.price + (steps - 1) * a.step : a.price + steps * a.step);
export const bidPrice = nextPrice;
/** A bid, from a player or one of the others. */
export function placeBid(s: SimState, a: Auction, who: string, steps: number, human: boolean) {
  a.price = nextPrice(a, steps); a.lead = who; a.hammer = HAMMER; a.bids++; if (human) a.mine++;
  for (const id of a.who) {
    const b = BIDDER[id]; if (steps > 1) a.lim[id] = Math.round(a.lim[id] * b.jump); if (human && b.pride) a.lim[id] = Math.round(a.lim[id] * (1 + b.pride));
    if (id !== who) a.think[id] = 0.7 + rnd(s) * (HAMMER - 1.6);
  }
}
/** What the hammer gives to whoever won. */
export function hammerFall(s: SimState, a: Auction, human: boolean): AuctionResult {
  const l = a.lots[a.i], r: AuctionResult = { mine: a.mine, lot: a.i, who: a.lead, price: a.lead ? a.price : 0, worth: l.worth };
  if (human) {
    if (l.k === 'furn') { r.furn = l.furn; s.auction.free[l.furn!] = (s.auction.free[l.furn!] ?? 0) + 1; }
    else {
      const got: Record<string, number> = {}; if (l.k !== 'box') { const n = Math.round(l.worth / PARTS[l.part!].price); if (n) got[l.part!] = n; }
      else { let left = l.worth; for (let i = 0; i < 3 && left > 25; i++) { const w = i === 2 ? left : left * (0.4 + rnd(s) * 0.4), fit = unlocked(s.research.done).filter((p) => p.price <= w); if (!fit.length) break; const dear = fit.sort((x, y) => y.price - x.price).slice(0, 12), p = pick(s, dear), n = Math.max(1, Math.min(8, Math.floor(w / p.price))); got[p.id] = (got[p.id] ?? 0) + n; left -= n * p.price; } }
      for (const [id, n] of Object.entries(got)) s.inv[id] = (s.inv[id] ?? 0) + n; r.got = got;
    }
    s.auction.won++; s.auction.saved += l.worth - a.price;
  }
  a.res.push(r); a.gap = LOT_GAP; return r;
}
/** What Nina notices: how much air the strongest of the others still has (0 hardly any, 1 some, 2 a lot), and how a crate or untested parts sound (0 bad, 2 very good). */
export function ninaHint(a: Auction): NonNullable<Auction['hint']> {
  const l = a.lots[a.i], best = a.who.filter((id) => !a.out[id]).sort((x, y) => a.lim[y] - a.lim[x])[0] ?? null, air = best ? (a.lim[best] - a.price) / Math.max(1, a.step) : 0, k = l.worth / Math.max(1, l.est);
  return { who: best, r: air < 2 ? 0 : air < 6 ? 1 : 2, q: l.k === 'box' ? (k < 0.6 ? 0 : k < 1.4 ? 1 : 2) : l.k === 'raw' ? (k < 0.55 ? 0 : k < 0.85 ? 1 : 2) : null };
}
export type AuctionNews = { k: 'start' | 'bid' | 'out' | 'sold' | 'end'; who?: string | null; n?: number; res?: AuctionResult; steps?: number };
/** A moment of a running auction (dt in minutes of the game, that is seconds at normal speed). `human`: is this a player? */
export function stepAuction(s: SimState, dt: number, human: (id: string) => boolean, pay: (n: number) => void): AuctionNews[] {
  const a = s.auction.cur, out: AuctionNews[] = []; if (!a || a.ph !== 'live') return out;
  if (a.gap > 0) {
    if ((a.gap -= dt) > 0) return out;
    a.i++; if (a.i >= a.lots.length) { a.i = a.lots.length - 1; a.ph = 'done'; out.push({ k: 'end' }); return out; }
    startLot(s, a); out.push({ k: 'start', n: a.i }); return out;
  }
  for (const id of a.who) {
    if (a.out[id] || a.lead === id) continue;
    if ((a.think[id] -= dt) > 0) continue;
    if (nextPrice(a) <= a.lim[id]) { placeBid(s, a, id, 1, false); out.push({ k: 'bid', who: id, n: a.price, steps: 1 }); return out; }
    a.out[id] = true; out.push({ k: 'out', who: id });
  }
  if ((a.hammer -= dt) > 0) return out;
  const mine = !!a.lead && human(a.lead); if (mine) pay(a.price);
  out.push({ k: 'sold', who: a.lead, res: hammerFall(s, a, mine) });
  return out;
}
