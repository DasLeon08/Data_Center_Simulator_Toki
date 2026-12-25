// The container: many parts at once from overseas, a good deal below the list price, on real sea lanes to Hamburg. Three
// ways lead home, each with its price, its time and its troubles; under way the captain calls when something has to be
// decided. Whoever does not answer gets the patient choice.
import { PARTS } from './catalog';
import { calmOpen } from './calm';
import { cityHash } from './city';
import { paperOn } from './paper';
import { km, seaRoute } from './ship';
import type { SimState } from './types';

export const CARGO_OFF = 0.2, CARGO_MIN = 5000, CARGO_MAX = 600_000, CARGO_PIECES = 200, CARGO_SORTS = 12, CARGO_WAIT = 480, CARGO_BUILT = 10;
export type CargoRoute = 'suez' | 'cape' | 'panama';
/** The lanes from Busan to Hamburg: the ports they pass, the freight, and how fast the ships on them go (km per game hour). */
export const CARGO_ROUTES: { id: CargoRoute; via: string[]; freight: number; kmh: number }[] = [
  { id: 'suez', via: ['busan', 'hamburg'], freight: 900, kmh: 290 }, { id: 'cape', via: ['busan', 'kapstadt', 'hamburg'], freight: 450, kmh: 270 }, { id: 'panama', via: ['busan', 'panama', 'hamburg'], freight: 700, kmh: 290 },
];
const paths = new Map<CargoRoute, { path: [number, number][]; km: number }>();
export function cargoPath(id: CargoRoute): { path: [number, number][]; km: number } { let p = paths.get(id); if (!p) { const v = CARGO_ROUTES.find((r) => r.id === id)!.via, path: [number, number][] = []; let sum = 0; for (let i = 1; i < v.length; i++) { const r = seaRoute(v[i - 1], v[i]); path.push(...(i > 1 ? r.path.slice(1) : r.path)); sum += r.km; } paths.set(id, (p = { path, km: sum })); } return p; }
export const cargoTime = (id: CargoRoute) => Math.round((cargoPath(id).km / CARGO_ROUTES.find((r) => r.id === id)!.kmh) * 60);

/** What a choice does: minutes, francs, the chance (`risk`) of losing a share (`loss`) of the goods, reputation, a thing for the office. */
export interface CargoOpt { min: number; cost?: number; risk?: number; loss?: number; rep?: number; furn?: string }
export interface CargoEvent { id: string; on?: CargoRoute; opts: CargoOpt[] }
export const CARGO_EVENTS: CargoEvent[] = [
  { id: 'jam', on: 'suez', opts: [{ min: 780 }, { min: 150, cost: 1100 }] },
  { id: 'convoy', on: 'suez', opts: [{ min: 240 }, { min: 30, cost: 450 }] },
  { id: 'storm', on: 'cape', opts: [{ min: 360 }, { min: 0, risk: 0.4, loss: 0.12 }] },
  { id: 'whales', on: 'cape', opts: [{ min: 90, rep: 0.5 }, { min: 0 }] },
  { id: 'dry', on: 'panama', opts: [{ min: 540 }, { min: 60, cost: 800 }] },
  { id: 'locks', on: 'panama', opts: [{ min: 180 }, { min: 40, cost: 300 }] },
  { id: 'customs', opts: [{ min: 200 }, { min: 30, cost: 280 }] },
  { id: 'ducks', opts: [{ min: 0, furn: 'duck' }, { min: 90, rep: 0.3 }] },
  { id: 'cheese', opts: [{ min: 120 }, { min: 0, rep: -0.3 }] },
  { id: 'wind', opts: [{ min: -200 }] },
  { id: 'label', opts: [{ min: 150 }, { min: 0, risk: 0.35, loss: 0.08 }] },
  { id: 'rescue', opts: [{ min: 240, rep: 1.5 }, { min: 0, cost: 200, rep: 0.3 }] },
];
export const CARGO_EVENT: Record<string, CargoEvent> = Object.fromEntries(CARGO_EVENTS.map((e) => [e.id, e]));
/** Where along the way something can happen. */
const STOPS = [0.3, 0.62];

export interface CargoTrip { parts: Record<string, number>; route: CargoRoute; seed: number; /** What was paid, and what the shop would have asked for (list price). */ paid: number; list: number; /** How far it was at `at` (0 to 1), and when it arrives. */ f: number; at: number; eta: number; /** Waiting for an answer. */ ev: { id: string; until: number } | null; /** What has happened: event, choice, and pieces lost. */ log: [string, number, number][] }
export interface CargoState { cur: CargoTrip | null; n: number; saved: number; /** The last one to arrive, until the next one leaves. */ last: { parts: Record<string, number>; log: [string, number, number][] } | null }
export type CargoNews = { k: 'call' | 'in'; id?: string; n?: number };

export const cargoOpen = (s: SimState) => paperOn(s) && (s.mode === 'career' ? s.stage >= 7 : calmOpen(s, 'decisions')) && s.stats.built >= CARGO_BUILT;
export const cargoPrice = (id: string) => Math.round((PARTS[id]?.price ?? 0) * (1 - CARGO_OFF));
/** The two events of a trip: one of the lane and one of all, in either order. */
export function cargoPlan(route: CargoRoute, seed: number): string[] { const own = CARGO_EVENTS.filter((e) => e.on === route), any = CARGO_EVENTS.filter((e) => !e.on), h = cityHash('cargo' + seed), a = own[h % own.length].id, b = any[(h >>> 5) % any.length].id; return (h >>> 12) % 2 ? [a, b] : [b, a]; }
/** How far the ship is, 0 to 1. */
export const cargoAt = (c: CargoTrip, time: number) => Math.min(1, c.f + (1 - c.f) * Math.max(0, Math.min(1, (time - c.at) / Math.max(1, c.eta - c.at))));
/** A sum that can be ordered: known, researched parts in whole numbers, neither too little nor too much. A string says what is wrong. */
export function cargoSum(s: SimState, parts: unknown): { list: number; price: number; n: number; parts: Record<string, number> } | string {
  if (!parts || typeof parts !== 'object' || Array.isArray(parts)) return 'bad_order'; const l = Object.entries(parts as Record<string, unknown>).filter(([, n]) => n); if (!l.length || l.length > CARGO_SORTS) return 'bad_order'; let list = 0, price = 0, n = 0; const out: Record<string, number> = {};
  for (const [id, q] of l) { const p = Object.hasOwn(PARTS, id) ? PARTS[id] : null; if (!p || !Number.isInteger(q) || (q as number) < 1 || (q as number) > CARGO_PIECES) return 'bad_order'; if (p.research && !s.research.done.includes(p.research)) return 'need_research'; out[id] = q as number; list += p.price * (q as number); price += cargoPrice(id) * (q as number); n += q as number; }
  return n > CARGO_PIECES || list > CARGO_MAX ? 'cargo_much' : list < CARGO_MIN ? 'cargo_little' : { list, price, n, parts: out };
}
/** Sends one off; a string says why not. */
export function cargoGo(s: SimState, parts: unknown, route: unknown): string | null {
  if (!cargoOpen(s)) return 'need_stage'; if (s.cargo?.cur) return 'cargo_busy'; const r = CARGO_ROUTES.find((x) => x.id === route), q = cargoSum(s, parts); if (!r) return 'bad_choice'; if (typeof q === 'string') return q; const cost = q.price + r.freight; if (cost > s.money) return 'no_money';
  const st = (s.cargo ??= { cur: null, n: 0, saved: 0, last: null }); st.last = null; st.cur = { parts: q.parts, route: r.id, seed: (cityHash('box' + Math.floor(s.time) + '.' + st.n) % 1e6) + 1, paid: cost, list: q.list, f: 0, at: s.time, eta: s.time + cargoTime(r.id), ev: null, log: [] }; return null;
}
/** Lets the rest of the way take longer (or shorter); the ship stays where it is. */
function delay(c: CargoTrip, time: number, min: number) { const f = cargoAt(c, time), left = Math.max(5, c.eta - time + min); c.f = f; c.at = time; c.eta = time + left; }
/** Carries out a choice. */
export function cargoPick(s: SimState, i: unknown): boolean {
  const c = s.cargo?.cur, e = c?.ev && CARGO_EVENT[c.ev.id], o = e && Number.isInteger(i) ? e.opts[i as number] : undefined; if (!c || !e || !o) return false; if (o.cost && o.cost > s.money) return false; let lost = 0;
  if (o.cost) { s.money -= o.cost; s.ledger.fees += o.cost; c.paid += o.cost; } if (o.risk && (cityHash('risk' + c.seed + e.id) % 1000) / 1000 < o.risk) for (const id of Object.keys(c.parts)) { const n = Math.min(c.parts[id], Math.ceil(c.parts[id] * (o.loss ?? 0))); c.parts[id] -= n; lost += n; if (!c.parts[id]) delete c.parts[id]; }
  if (o.rep) s.rep = Math.max(0, Math.min(100, s.rep + o.rep)); if (o.furn) s.auction.free[o.furn] = (s.auction.free[o.furn] ?? 0) + 1; delay(c, s.time, o.min); c.log.push([e.id, i as number, lost]); c.ev = null; return true;
}
/** Once a minute. */
export function stepCargo(s: SimState): CargoNews[] {
  const st = s.cargo, c = st?.cur; if (!st || !c || !paperOn(s)) return []; const out: CargoNews[] = [];
  if (c.ev) { if (s.time >= c.ev.until) cargoPick(s, 0); } else { const k = c.log.length, f = cargoAt(c, s.time); if (k < STOPS.length && f >= STOPS[k]) { const id = cargoPlan(c.route, c.seed)[k], e = CARGO_EVENT[id]; if (e.opts.length === 1) { c.ev = { id, until: s.time }; cargoPick(s, 0); } else { c.ev = { id, until: s.time + CARGO_WAIT }; out.push({ k: 'call', id }); } } }
  if (s.time >= c.eta && !c.ev) { let n = 0; for (const [id, q] of Object.entries(c.parts)) { s.inv[id] = (s.inv[id] ?? 0) + q; n += q; } st.n++; st.saved += Math.max(0, c.list - c.paid); st.last = { parts: c.parts, log: c.log }; st.cur = null; out.push({ k: 'in', n }); }
  return out;
}
/** Latitude and longitude at a share of the way. */
export function cargoPlace(route: CargoRoute, f: number): [number, number] {
  const { path, km: total } = cargoPath(route); let left = total * Math.max(0, Math.min(1, f)); for (let i = 1; i < path.length; i++) { const d = km(path[i - 1], path[i]); if (left <= d || i === path.length - 1) { const k = d ? Math.min(1, left / d) : 1, a = path[i - 1], b = path[i]; let dl = b[1] - a[1]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360; const lon = a[1] + dl * k; return [a[0] + (b[0] - a[0]) * k, lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon]; } left -= d; } return path[path.length - 1];
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), partsOk = (p: unknown) => !!p && typeof p === 'object' && !Array.isArray(p) && Object.entries(p as object).every(([k, n]) => Object.hasOwn(PARTS, k) && Number.isInteger(n) && n > 0 && n <= CARGO_PIECES), logOk = (l: unknown) => Array.isArray(l) && l.length <= STOPS.length && l.every((x) => Array.isArray(x) && Object.hasOwn(CARGO_EVENT, x[0]) && Number.isInteger(x[1]) && num(x[2]));
export function cargoValid(v: unknown): v is CargoState { const c = v as CargoState; if (!c || typeof c !== 'object' || !num(c.n) || !num(c.saved)) return false; if (c.last !== null && (!c.last || !partsOk(c.last.parts) || !logOk(c.last.log))) return false; const t = c.cur; return t === null || (!!t && partsOk(t.parts) && CARGO_ROUTES.some((r) => r.id === t.route) && [t.seed, t.paid, t.list, t.f, t.at, t.eta].every(num) && logOk(t.log) && (t.ev === null || (Object.hasOwn(CARGO_EVENT, t.ev?.id) && num(t.ev.until)))); }
