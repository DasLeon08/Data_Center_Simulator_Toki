// The journey of a packet: where the time goes between a tap on a telephone and the answer from the server. The figures
// are the usual ones: light in glass covers 200 km in a millisecond, a hard disk needs about ten for one place, and a
// secure connection wants two rounds before the first question may even be asked.
import { PARTS, ROOM, SITE_GEO, km, type Contract, type SimState, type SiteId } from '@dcs/shared';
import { LEVELS, PLACES, type Place } from './trekbank';

export type Radio = 'lte' | 'five' | 'wifi';
export type Store = 'hdd' | 'ssd' | 'nvme' | 'ram';
export interface Way { km: number; radio: Radio; /** Rounds until the answer is there. */ trips: number; /** How much longer the cable is than the straight line. */ detour: number; /** Places looked up in the store, one after the other. */ reads: number; disk: Store; /** Milliseconds of computing. */ work: number }
/** Milliseconds: the radio there and back, one place in the store, and the nodes and the street of one direction. */
export const RADIO: Record<Radio, number> = { lte: 36, five: 12, wifi: 4 }, READ: Record<Store, number> = { hdd: 10, ssd: 0.15, nvme: 0.08, ram: 0.0001 };
export const GLASS = 200, STREET = 1, NODES = 1, GATE = 0.2, SWITCH = 0.01, RAM = 0.0001;
export const PARTS_OF = ['radio', 'light', 'nodes', 'setup', 'work', 'store'] as const;
export type Piece = (typeof PARTS_OF)[number];
const light = (w: Way) => (w.km * w.detour) / GLASS;
/** One round to the server and back. */
export const roundOf = (w: Way) => RADIO[w.radio] + 2 * (light(w) + STREET + NODES);
/** Where the time goes. Everything before the last round is setting up the connection. */
export function pieces(w: Way): Record<Piece, number> { return { radio: RADIO[w.radio], light: 2 * light(w), nodes: 2 * (STREET + NODES) + GATE + SWITCH, setup: (w.trips - 1) * roundOf(w), work: w.work + RAM, store: w.reads * READ[w.disk] }; }
export const total = (w: Way) => Object.values(pieces(w)).reduce((a, b) => a + b, 0);

export const STATIONS = ['phone', 'mast', 'street', 'sea', 'node', 'gate', 'rack', 'cpu', 'ram', 'disk', 'back'] as const;
export type Station = (typeof STATIONS)[number];
/** The time each station takes; together they are the total. */
export function stops(w: Way): Record<Station, number> { const r = RADIO[w.radio] / 2, l = light(w); return { phone: 0, mast: r, street: STREET, sea: l, node: NODES, gate: GATE + (w.trips - 1) * roundOf(w), rack: SWITCH, cpu: w.work, ram: RAM, disk: w.reads * READ[w.disk], back: r + l + STREET + NODES }; }

export const kmBetween = (a: readonly [number, number], b: readonly [number, number]) => Math.round(km([...a], [...b]));
/** In slow motion, a billionth of a second lasts a whole one. */
export type SlowUnit = 's' | 'min' | 'h' | 'd' | 'mon' | 'y';
export function slow(ms: number): { n: number; u: SlowUnit } { const s = ms * 1e6; for (const [u, one, most] of [['s', 1, 90], ['min', 60, 90], ['h', 3600, 48], ['d', 86400, 60], ['mon', 2629800, 24]] as [SlowUnit, number, number][]) if (s / one < most) return { n: Math.max(1, Math.round(s / one)), u }; return { n: Math.round(s / 31557600), u: 'y' }; }

const hash = (t: string) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
export interface Trek { way: Way; from: Place; to: readonly [number, number]; /** Who is asking, and which server answers; empty for the example. */ cust: string; server: string }
/** What a service does with a question: places in the store, milliseconds of computing. */
const DOES: Record<string, [number, number]> = { web: [6, 4], db: [14, 6], storage: [3, 2], backup: [2, 2], game: [1, 5], gpu: [1, 40], mail: [5, 3], stream: [1, 2], bank: [10, 12], weather: [4, 30], train: [2, 60], infer: [1, 60] };
/** A question of a real customer to the real server that has the contract. */
export function trekOf(s: SimState, c: Contract): Trek | null {
  const sv = c.server ? s.servers[c.server] : null; if (!sv || sv.loc.t !== 'rack') return null; const site = ROOM[s.racks[sv.loc.rack]?.room]?.site as SiteId | undefined, to = site ? SITE_GEO[site] : undefined; if (!to || site === 'mond' || site === 'mars') return null;
  const h = hash(c.id + c.cust), from = PLACES[h % PLACES.length], kinds = sv.disks.map((d) => { const p = PARTS[d.p]; return p?.kind === 'disk' ? (p.dtype as Store) : 'hdd'; }), disk: Store = kinds.includes('hdd') || !kinds.length ? 'hdd' : kinds.includes('ssd') ? 'ssd' : 'nvme', [reads, work] = DOES[c.req.svc] ?? [6, 4];
  return { way: { km: kmBetween(from.at, to), radio: (['lte', 'five', 'wifi'] as const)[h % 3], trips: 3, detour: 1.4, reads, disk, work }, from, to, cust: c.cust, server: sv.name };
}
/** The example for whoever has no servers yet. */
export const EXAMPLE: Trek = { way: { km: kmBetween(PLACES[5].at, SITE_GEO.hq!), radio: 'lte', trips: 3, detour: 1.4, reads: 6, disk: 'hdd', work: 4 }, from: PLACES[5], to: SITE_GEO.hq!, cust: '', server: '' };

// ── The workshop: a customer finds it too slow, and there is a little money for improvements ─────────────────────────
export type Lever = 'edge' | 'open' | 'quic' | 'ssd' | 'cache' | 'tidy' | 'code' | 'cable' | 'wifi';
export const LEVERS: Record<Lever, { cost: number; does: (w: Way) => Way }> = {
  edge: { cost: 3, does: (w) => ({ ...w, km: Math.min(w.km, 30) }) }, open: { cost: 2, does: (w) => ({ ...w, trips: 1 }) }, quic: { cost: 1, does: (w) => ({ ...w, trips: Math.min(w.trips, 2) }) },
  ssd: { cost: 2, does: (w) => ({ ...w, disk: 'ssd' }) }, cache: { cost: 2, does: (w) => ({ ...w, reads: w.reads * 0.1 }) }, tidy: { cost: 1, does: (w) => ({ ...w, reads: w.reads * 0.4 }) },
  code: { cost: 2, does: (w) => ({ ...w, work: w.work * 0.4 }) }, cable: { cost: 3, does: (w) => ({ ...w, detour: Math.min(w.detour, 1.15) }) }, wifi: { cost: 1, does: (w) => ({ ...w, radio: 'wifi' }) },
};
export interface Level { id: string; way: Way; from: Place; goal: number; coins: number; levers: Lever[] }
export const withLevers = (w: Way, l: readonly Lever[]) => l.reduce((a, k) => LEVERS[k].does(a), w);
export const costOf = (l: readonly Lever[]) => l.reduce((a, k) => a + LEVERS[k].cost, 0);
export const solves = (v: Level, l: readonly Lever[]) => costOf(l) <= v.coins && l.every((k) => v.levers.includes(k)) && total(withLevers(v.way, l)) <= v.goal;
/** Every choice one can afford that works, the cheapest first. */
export function answers(v: Level): Lever[][] { const o: Lever[][] = []; for (let m = 0; m < 1 << v.levers.length; m++) { const l = v.levers.filter((_, i) => m & (1 << i)); if (solves(v, l)) o.push(l); } return o.sort((a, b) => costOf(a) - costOf(b)); }
export const parOf = (v: Level) => costOf(answers(v)[0] ?? []);
export class Tune {
  on: Lever[] = []; fails = 0; done = false; last: { ms: number; ok: boolean; pieces: Record<Piece, number> } | null = null;
  constructor(readonly v: Level) {}
  get left() { return this.v.coins - costOf(this.on); }
  flip(k: Lever): boolean { if (this.done || !this.v.levers.includes(k)) return false; if (this.on.includes(k)) this.on = this.on.filter((x) => x !== k); else if (LEVERS[k].cost <= this.left) this.on = [...this.on, k]; else return false; return true; }
  /** Tries it out. Whoever needs more than one attempt or more money than necessary loses a star each. */
  go() { if (this.done) return this.last; const w = withLevers(this.v.way, this.on), ms = total(w), ok = ms <= this.v.goal; this.last = { ms, ok, pieces: pieces(w) }; if (ok) this.done = true; else this.fails++; return this.last; }
  get stars() { return this.done ? Math.max(1, 3 - Math.min(2, this.fails) - (costOf(this.on) > parOf(this.v) ? 1 : 0)) : 0; }
}
const KEY = 'dcs.trek';
export interface TrekBook { l: number[]; seen: boolean }
export function trekBook(): TrekBook { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; return { l: LEVELS.map((_, i) => Math.max(0, Math.min(3, Math.floor(Number(v.l?.[i]) || 0)))), seen: v.seen === true }; } catch { return { l: LEVELS.map(() => 0), seen: false }; } }
const keep = (b: TrekBook) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } return b; };
export const trekSeen = () => keep({ ...trekBook(), seen: true });
export function trekDone(i: number, stars: number): TrekBook { const b = trekBook(); b.l[i] = Math.max(b.l[i], stars); return keep(b); }
export const trekOpen = (i: number, b = trekBook()) => i === 0 || b.l[i - 1] > 0;
