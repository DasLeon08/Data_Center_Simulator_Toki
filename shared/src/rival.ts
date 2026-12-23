// The rival: another data center company that grows alongside. It never hurts the player directly: overtaking it
// brings reputation and better offers, its outages send customers over, and a price war fails against a better name.
import { calmOpen } from './calm';
import { C } from './catalog';
import type { Rival, SimState } from './types';

export const RIVAL_NAMES = ['NordCloud AG', 'Alpenrechner AG', 'Bitwerk AG', 'Datenhafen AG', 'Gipfelcloud AG', 'Seenetz AG', 'Polaris Daten AG', 'Bergwerk Compute AG',
  'Gletscherdaten AG', 'Föhnwerk AG', 'Talstrom Cloud AG', 'Rheinfall Rechen AG', 'Mittelland Server AG', 'Juradaten AG', 'Sustenrechner AG', 'Bodensee Daten AG'];
/** From this career stage (and in normal endless games). */
export const RIVAL_STAGE = 4;
/** While ahead of the rival, offers pay this much more; customers who switch over pay this much more. */
export const RIVAL_LEAD = 1.05, RIVAL_SWITCH = 1.2;
/** Game minutes between two pieces of news about the rival. */
export const RIVAL_GAP = 420, RIVAL_SPREAD = 300;

export function rivalOpen(s: SimState): boolean {
  if (s.sandbox || s.scenario || s.mode === 'tutorial') return false;
  return (s.mode === 'endless' && calmOpen(s, 'rival')) || (s.mode !== 'endless' && s.stage >= RIVAL_STAGE);
}
export const rivalOn = (s: SimState) => !!s.rival?.on && rivalOpen(s);

/** Game minutes after which the race against a new rival is judged for the first time (not in the minute it appears). */
export const RIVAL_WAIT = 360;
export const newRival = (name: string, time: number): Rival => ({ on: true, born: time, name, servers: 3, cust: 2, rep: 15, rate: 0, next: time + RIVAL_GAP, ahead: false, flip: -1e9, gen: 0 });

/** A takeover: possible when the player earns this many times the rival's income; it costs this many hours of the
 *  rival's income, and afterwards its customers bring this share of it every hour. */
export const TAKEOVER_LEAD = 1.5, TAKEOVER_HOURS = 60, TAKEOVER_SHARE = 0.4, TAKEOVER_MIN = 50_000;
export const takeoverPrice = (r: Rival) => Math.round(Math.max(TAKEOVER_MIN, r.rate * TAKEOVER_HOURS) / 1000) * 1000;
export const canTakeover = (s: SimState, r: Rival | null) => !!r && r.on && r.servers >= 5 && r.rate > 0 && s.rate >= r.rate * TAKEOVER_LEAD;

/** The next rival after a takeover: a little stronger every time, and starting at about 70 % of the player's size. */
export function nextRival(s: SimState, old: Rival): Rival {
  const gen = (old.gen ?? 0) + 1, base = RIVAL_NAMES[(RIVAL_NAMES.indexOf(old.name.replace(/ [IVX]+$/, '')) + 1) % RIVAL_NAMES.length];
  const r = newRival(gen >= RIVAL_NAMES.length ? base + ' ' + ['', 'I', 'II', 'III', 'IV', 'V'][Math.min(5, Math.floor(gen / RIVAL_NAMES.length) + 1)] : base, s.time);
  r.gen = gen;
  r.servers = Math.max(8, Math.round(myServers(s) * 0.7));
  r.rep = Math.max(30, old.rep - 10);
  // Its numbers right away, and the player starts as the leader (without a message about it).
  growRival(s, r);
  r.ahead = s.rate > r.rate;
  r.flip = s.time;
  return r;
}

/** Servers the player runs in racks: the yardstick of the race. */
export const myServers = (s: SimState) => Object.values(s.servers).filter((v) => v.loc.t === 'rack').length;

/** The rival is clearly bigger than the player. */
export const rivalFar = (s: SimState, r: Rival) => r.servers > myServers(s) * 1.25 + 3;

/** One game hour of the rival's growth: steady, a little faster while behind, slower while far ahead. */
export function growRival(s: SimState, r: Rival) {
  const mine = myServers(s), day = s.time / C.DAY;
  const pace = mine > r.servers ? 1.4 : rivalFar(s, r) ? 0.4 : 1;
  // Every rival after a takeover is a little hungrier.
  const gen = r.gen ?? 0;
  r.servers = Math.round((r.servers + 0.12 * pace * (1 + 0.25 * gen)) * 100) / 100;
  r.cust = Math.round(r.servers * 0.8);
  r.rep = Math.round((r.rep + (Math.min(95, 20 + r.servers * 0.6) - r.rep) * 0.05) * 10) / 10;
  // Income per server rises with time as the customers get bigger: slowly at first, like the player's.
  const perServer = Math.min(260, 12 + 0.35 * day * day);
  r.rate = Math.round(Math.floor(r.servers) * perServer * (0.8 + r.rep / 250) * (1 + 0.1 * gen));
}
