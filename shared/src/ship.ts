// The data center ship: a site that sails. In port it has the port's power price and weather and pays an entry fee; every
// port looks for one service for a few days and pays more for customers of that service served from on board. At sea the
// engines make dear power and only a satellite link is left. So the question is always the same: stay, or sail on?
import { servicesUnlocked } from './career';
import { C, SERVICES } from './catalog';
import { megaStage } from './mega';
import { PORTS, type Port } from './ports';
import { SEA_ROUTES } from './searoutes';
import type { CustSvc, ShipState, SimState, SiteId } from './types';
import { siteOf } from './world';

export const SHIP: SiteId = 'schiff';
export const PORT: Record<string, Port> = Object.fromEntries(PORTS.map((p) => [p.id, p]));
/** Great-circle distance in kilometres. */
export function km(a: [number, number], b: [number, number]): number {
  const r = Math.PI / 180, dla = (b[0] - a[0]) * r, dlo = (b[1] - a[1]) * r;
  const h = Math.sin(dla / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dlo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const routes = new Map<string, { path: [number, number][]; km: number }>();
/** The way between two ports over the sea, and how long it is. */
export function seaRoute(from: string, to: string): { path: [number, number][]; km: number } {
  const key = from + '>' + to, hit = routes.get(key);
  if (hit) return hit;
  const there = SEA_ROUTES[key], mid = there ?? [...(SEA_ROUTES[to + '>' + from] ?? [])].reverse();
  const path = [PORT[from].at, ...mid, PORT[to].at];
  const out = { path, km: Math.round(path.reduce((sum, p, i) => (i ? sum + km(path[i - 1], p) : 0), 0)) };
  routes.set(key, out);
  return out;
}
/** Kilometres the ship makes in a game hour, and how long a crossing takes at least (minutes). */
export const SHIP_KMH = 1500, SHIP_MIN = 60;
export const sailTime = (from: string, to: string) => Math.max(SHIP_MIN, Math.round((seaRoute(from, to).km / SHIP_KMH) * 60));

/** Power from the ship's own engines at sea, and the share of the leased bandwidth the satellite link gives; every stage
 *  of the own satellite adds to it. */
export const SEA_PRICE = 1.9, SEA_LINK = 0.1, SEA_LINK_SAT = 0.2;
/** What the ports pay more for the service they look for, and for how long they look for it. */
export const WISH_MIN = 0.3, WISH_MAX = 0.6, WISH_TIME = 3 * C.DAY;

export const newShip = (): ShipState => ({ port: 'hamburg', from: null, at: 0, eta: 0, auto: false, seen: ['hamburg'], trips: 0 });
/** Crossings of at least this many minutes can bring a card, so many of them do. */
export const CARD_MIN = 180, CARD_CHANCE = 0.75;
/** Changes how long the crossing still takes; the ship stays where it is on the map. */
export function shipDelay(s: SimState, left: number) {
  if (!atSea(s)) return;
  const sh = s.ship, f = Math.max(0, Math.min(0.98, (s.time - sh.at) / Math.max(1, sh.eta - sh.at))), rest = Math.max(5, left), all = rest / (1 - f);
  sh.at = s.time - f * all; sh.eta = s.time + rest;
}
/** Under way right now? */
export const atSea = (s: SimState) => !!s.ship?.from;
export const seaLink = (s: SimState) => (atSea(s) ? SEA_LINK + SEA_LINK_SAT * megaStage(s, 'satellite') : 1);
export const shipOpen = (s: SimState) => (s.mode === 'career' ? s.stage >= C.SHIP_STAGE : s.mode === 'endless');

/** The harbour fee of the day: only while the ship lies in port. */
export const portFee = (s: SimState) => (s.rooms[SHIP]?.owned && !atSea(s) ? PORT[s.ship.port].fee : 0);

/** Where the ship is: in port, or somewhere along its way (latitude, longitude). */
export function shipAt(s: SimState): [number, number] {
  const sh = s.ship;
  if (!sh.from) return PORT[sh.port].at;
  const { path, km: total } = seaRoute(sh.from, sh.port), f = Math.max(0, Math.min(1, (s.time - sh.at) / Math.max(1, sh.eta - sh.at)));
  let left = total * f;
  for (let i = 1; i < path.length; i++) {
    const d = km(path[i - 1], path[i]);
    if (left <= d || i === path.length - 1) {
      const k = d ? Math.min(1, left / d) : 1, [a, b] = [path[i - 1], path[i]];
      // The short way round, also over the date line.
      let dl = b[1] - a[1]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      const lon = a[1] + dl * k;
      return [a[0] + (b[0] - a[0]) * k, lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon];
    }
    left -= d;
  }
  return PORT[sh.port].at;
}

const hash = (a: number, b: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;
/** What a port looks for now: a service the player can offer, how much more it pays, and until when. The same for
 *  everybody in the game, and drawn from the calendar, so it can be planned. */
export function wishOf(s: SimState, port: string, time = s.time): { svc: CustSvc; bonus: number; until: number } {
  const i = PORTS.findIndex((p) => p.id === port), shift = Math.floor(hash(i + 1, 7) * WISH_TIME), no = Math.floor((time + shift) / WISH_TIME);
  const can = servicesUnlocked(s), all = SERVICES;
  let k = Math.floor(hash(no, i + 3) * all.length);
  for (let n = 0; n < all.length && !can.includes(all[k]); n++) k = (k + 1) % all.length;
  return { svc: all[k], bonus: Math.round((WISH_MIN + (WISH_MAX - WISH_MIN) * hash(i + 11, no)) * 20) / 20, until: (no + 1) * WISH_TIME - shift };
}
/** What the ship's customers pay more right now, by service. */
export const shipPay = (s: SimState, svc: string) => { if (atSea(s)) return 1; const w = wishOf(s, s.ship.port); return w.svc === svc ? 1 + w.bonus : 1; };

/** Servers on board, and what their customers pay per hour, by service. */
export const shipServers = (s: SimState) => Object.values(s.servers).filter((v) => v.loc.t === 'rack' && siteOf(s, v.id) === SHIP);
export function shipPays(s: SimState): Record<string, number> {
  const ids = new Set(shipServers(s).map((v) => v.id)), out: Record<string, number> = {};
  for (const c of Object.values(s.contracts)) if (c.up && c.server && ids.has(c.server)) out[c.req.svc] = (out[c.req.svc] ?? 0) + c.pay;
  return out;
}
/** What a port brings more per hour than staying at home would, with the customers on board as they are: the bonus of
 *  its wish, less the harbour fee and what its power costs more (or plus what it saves). */
export function portWorth(s: SimState, port: string, pays = shipPays(s), time = s.time): number {
  const w = wishOf(s, port, time);
  return Math.round((pays[w.svc] ?? 0) * w.bonus - PORT[port].fee / 24 - (s.power[SHIP].load / 1000) * C.KWH * (PORT[port].price - 1));
}
/** How far ahead the autopilot looks, the share of their pay the customers on board are taken to lose at sea, how long it
 *  stays in port at least, and by how much another port has to be better (all from experience). */
const PILOT_AHEAD = 48, PILOT_LOSS = 0.25, PILOT_MARGIN = 1.15;
export const PILOT_STAY = 360;
/** The port the autopilot would sail to now, or null when it is best to stay. */
export function bestPort(s: SimState): string | null {
  if (atSea(s)) return null;
  const pays = shipPays(s), total = Object.values(pays).reduce((a, b) => a + b, 0), here = s.ship.port;
  if (!total) return null;
  const hours = (min: number) => min / 60;
  const stay = portWorth(s, here, pays) * Math.min(PILOT_AHEAD, hours(wishOf(s, here).until - s.time));
  let best: string | null = null, most = Math.max(0, stay) * PILOT_MARGIN + total;
  for (const p of PORTS) {
    if (p.id === here) continue;
    const t = sailTime(here, p.id), then = s.time + t;
    const v = portWorth(s, p.id, pays, then) * Math.min(PILOT_AHEAD - hours(t), hours(wishOf(s, p.id, then).until - then)) - total * PILOT_LOSS * hours(t);
    if (v > most) { most = v; best = p.id; }
  }
  return best;
}
