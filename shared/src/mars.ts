// The colony on Mars: a small town that lives off the servers of the base. It asks for services one after the other;
// while all of them run it grows, and when one is missing it simply waits. Nobody comes to harm. Its people are right
// next door, so their services need no line to the earth, while customers on the earth have to put up with the long way.
import { isMoonSvc } from './moon';
import { MARS_OFF, outpost } from './planets';
import type { Contract, MarsState, Req, Server, SimState, SiteId } from './types';
import { siteOf } from './world';

export const MARS: SiteId = 'mars';
export const MARS_PRICE = 2_000_000;
/** What a customer on the earth pays more for a place on Mars, and the line there in Mbit/s. */
export const MARS_PAY = 1.3, MARS_MBPS = 4000;
/** What the base costs, with the outpost's head start. */
export const marsPrice = (s: SimState) => Math.round((MARS_PRICE * (1 - MARS_OFF * outpost(s, 'mars'))) / 1000) * 1000;
export const marsOpen = (s: SimState) => !!s.sandbox || outpost(s, 'mars') > 0;

export const newMars = (): MarsState => ({ lvl: 0, prog: 0 });
/** The levels of the colony: people, how long everything has to run until the next one (game minutes), and what the space
 *  agency pays when it is reached. */
export const COLONY: { pop: number; time: number; prize: number }[] = [
  { pop: 0, time: 0, prize: 0 },
  { pop: 12, time: 480, prize: 0 }, { pop: 80, time: 720, prize: 100_000 }, { pop: 300, time: 1080, prize: 150_000 },
  { pop: 1200, time: 1440, prize: 250_000 }, { pop: 5000, time: 2160, prize: 400_000 }, { pop: 20000, time: 0, prize: 800_000 },
];
export const COLONY_MAX = COLONY.length - 1;
/** What the colony asks for: from which level, the service, how much of a server, and what it pays an hour at first. */
export const COLONY_NEEDS: { id: string; name: string; lvl: number; pay: number; req: Req }[] = [
  { id: 'air', name: 'Ares Habitat', lvl: 1, pay: 400, req: { svc: 'db', cores: 4, ram: 8, tb: 1, tol: 1 } },
  { id: 'data', name: 'Ares Archive', lvl: 1, pay: 300, req: { svc: 'storage', cores: 2, ram: 4, tb: 4, tol: 1 } },
  { id: 'farm', name: 'Ares Greenhouse', lvl: 2, pay: 450, req: { svc: 'web', cores: 4, ram: 8, tb: 0.5 } },
  { id: 'radio', name: 'Ares Radio', lvl: 2, pay: 400, req: { svc: 'mail', cores: 2, ram: 8, tb: 1 } },
  { id: 'clinic', name: 'Ares Clinic', lvl: 3, pay: 700, req: { svc: 'backup', cores: 4, ram: 8, tb: 8, tol: 1 } },
  { id: 'school', name: 'Ares School', lvl: 3, pay: 600, req: { svc: 'web', cores: 8, ram: 16, tb: 1 } },
  { id: 'cinema', name: 'Ares Cinema', lvl: 4, pay: 1000, req: { svc: 'stream', cores: 8, ram: 16, tb: 4 } },
  { id: 'arcade', name: 'Ares Arcade', lvl: 5, pay: 1100, req: { svc: 'game', cores: 8, ram: 32, ghz: 3.5 } },
  { id: 'market', name: 'Ares Market', lvl: 5, pay: 1200, req: { svc: 'db', cores: 12, ram: 32, tb: 2, tol: 1 } },
  { id: 'uni', name: 'Ares University', lvl: 6, pay: 1700, req: { svc: 'storage', cores: 16, ram: 64, tb: 16, tol: 1 } },
];
/** With every level more people use it: so much more than at first for each. */
export const COLONY_MORE = 0.2;
export const colonyId = (need: string) => 'mars_' + need;
export const colonyPay = (n: { pay: number; lvl: number }, lvl: number) => Math.round(n.pay * (1 + COLONY_MORE * Math.max(0, lvl - n.lvl)));
export const colonyNeeds = (s: SimState) => COLONY_NEEDS.filter((n) => n.lvl <= s.mars.lvl);
export const colonyUp = (s: SimState) => colonyNeeds(s).filter((n) => s.contracts[colonyId(n.id)]?.up).length;
/** People living there right now: between two levels it is somewhere in between. */
export function colonyPop(s: SimState): number {
  const m = s.mars, a = COLONY[m.lvl], b = COLONY[m.lvl + 1];
  return b && a.time ? Math.round(a.pop + (b.pop - a.pop) * Math.min(1, m.prog / a.time)) : a.pop;
}
export function colonyContract(n: (typeof COLONY_NEEDS)[number], s: SimState): Contract {
  return { id: colonyId(n.id), cust: n.name, req: { ...n.req }, sla: 0.9, pay: colonyPay(n, s.mars.lvl), days: 999, traffic: 0, tier: 1, start: s.time, end: 1e12, server: null, server2: null, grace: 1e12, D: 0, breach: false, earned: 0, ddos: 1, up: false, colony: true };
}
/** May this server serve that customer at all? The colony only from Mars, others from there only what does not mind the wait. */
export function placeOk(s: SimState, sv: Server, c: Pick<Contract, 'colony' | 'req'>): 'colony_site' | 'mars_lag' | null {
  const there = siteOf(s, sv.id) === MARS;
  return c.colony ? (there ? null : 'colony_site') : there && !isMoonSvc(c.req.svc) ? 'mars_lag' : null;
}
export const marsServers = (s: SimState) => Object.values(s.servers).filter((v) => v.loc.t === 'rack' && siteOf(s, v.id) === MARS);
export const marsCustomers = (s: SimState) => { const ids = new Set(marsServers(s).map((v) => v.id)); return Object.values(s.contracts).filter((c) => c.up && c.server && ids.has(c.server)).length; };
/** In a dust storm the panels lie in the dark. */
export const marsSun = (s: SimState) => (s.power.mars.grid ? 1 : 0.1);
