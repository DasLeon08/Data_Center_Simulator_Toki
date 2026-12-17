// The rival: another data center company that grows alongside. It never hurts the player directly: overtaking it
// brings reputation and better offers, its outages send customers over, and a price war fails against a better name.
import { C } from './catalog';
import type { Rival, SimState } from './types';

export const RIVAL_NAMES = ['NordCloud AG', 'Alpenrechner AG', 'Bitwerk AG', 'Datenhafen AG'];
/** From this career stage (and in normal endless games). */
export const RIVAL_STAGE = 4;
/** While ahead of the rival, offers pay this much more; customers who switch over pay this much more. */
export const RIVAL_LEAD = 1.05, RIVAL_SWITCH = 1.2;
/** Game minutes between two pieces of news about the rival. */
export const RIVAL_GAP = 420, RIVAL_SPREAD = 300;

export function rivalOpen(s: SimState): boolean {
  if (s.sandbox || s.scenario || s.mode === 'tutorial') return false;
  return s.mode === 'endless' || s.stage >= RIVAL_STAGE;
}
export const rivalOn = (s: SimState) => !!s.rival?.on && rivalOpen(s);

export const newRival = (name: string, time: number): Rival => ({ on: true, name, servers: 3, cust: 2, rep: 15, rate: 0, next: time + RIVAL_GAP, ahead: false, flip: -1e9 });

/** Servers the player runs in racks: the yardstick of the race. */
export const myServers = (s: SimState) => Object.values(s.servers).filter((v) => v.loc.t === 'rack').length;

/** The rival is clearly bigger than the player. */
export const rivalFar = (s: SimState, r: Rival) => r.servers > myServers(s) * 1.25 + 3;

/** One game hour of the rival's growth: steady, a little faster while behind, slower while far ahead. */
export function growRival(s: SimState, r: Rival) {
  const mine = myServers(s), day = s.time / C.DAY;
  const pace = mine > r.servers ? 1.4 : rivalFar(s, r) ? 0.4 : 1;
  r.servers = Math.round((r.servers + 0.12 * pace) * 100) / 100;
  r.cust = Math.round(r.servers * 0.8);
  r.rep = Math.round((r.rep + (Math.min(95, 20 + r.servers * 0.6) - r.rep) * 0.05) * 10) / 10;
  // Income per server rises with time as the customers get bigger: slowly at first, like the player's.
  const perServer = Math.min(260, 12 + 0.35 * day * day);
  r.rate = Math.round(Math.floor(r.servers) * perServer * (0.8 + r.rep / 250));
}
