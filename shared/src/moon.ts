// The moon base: the last site, with rules of its own. There is no power grid and no air up there: electricity comes
// from the sun, a battery and a small reactor, heat leaves through radiators, parts arrive by rocket into a store of
// their own, and the signal to the earth takes more than a second. When power runs short the base computer sends
// servers to sleep one by one and wakes them again, so a dark night is a pause and never a crash.
import { BATTERY_LEVELS, C, SOLAR_LEVELS } from './catalog';
import { MEGA_STAGES, megaOpen, megaStage } from './mega';
import type { MoonState, SimState, SiteId } from './types';
import { siteOf } from './world';

export const MOON: SiteId = 'mond';
/** The small reactor: one is there from the start and keeps the first dozen servers running through any night. More of
 *  them need sun and a battery (47 storage servers draw 9 kW); the bigger reactors are for racks full of graphics cards. */
export const REACTOR_LEVELS = [{ kw: 3, price: 0 }, { kw: 20, price: 150_000 }, { kw: 80, price: 500_000 }];
/** The shield against solar storms and micrometeorites. */
export const SHIELD_PRICE = 250_000;
/** Everything built up there comes by rocket: racks, radiators, panels and batteries cost this much more. */
export const MOON_PRICE = 3;
/** Without an atmosphere the panels deliver more than anywhere on the earth, at full strength the whole lunar day. */
export const MOON_SUN = 1.4;
/** A lunar day in the game: one day of light, one day of darkness. */
export const MOON_PHASE = C.DAY;
/** A cargo flight: parts it carries, its price, how long it takes, and the same for the express rocket. */
export const CARGO = { max: 20, price: 12_000, time: 240, fast: 30_000, fastTime: 80 };
/** What the automatic supply keeps in the moon store of every part that can break up there. */
export const CARGO_KEEP = 2;
export const CARGO_KINDS = ['disk', 'psu', 'gpu', 'switch'] as const;

/** Services that do not mind the long way: a second there, a second back. */
export const isMoonSvc = (svc: string) => svc === 'storage' || svc === 'backup' || svc === 'weather' || svc === 'train';

export const newMoon = (): MoonState => ({ reactor: 0, shield: false, stock: {}, ship: null, auto: false, flare: false, step: 0, night: 0, told: -1, hits: 0 });

/** The base opens once the own satellite is finished and robots can be sent ahead (in the sandbox at once). */
export const moonOpen = (s: SimState) => !!s.sandbox || (megaOpen(s) && megaStage(s, 'satellite') >= MEGA_STAGES && s.research.done.includes('robots'));
/** Whether the base is worth showing in lists: from the time megaprojects are open. */
export const moonShown = (s: SimState) => !!s.rooms.mond?.owned || !!s.sandbox || megaOpen(s);

export const moonDay = (time: number) => Math.floor(time / MOON_PHASE) % 2 === 0;
/** Minutes until the sun sets or rises. */
export const moonLeft = (time: number) => MOON_PHASE - (time % MOON_PHASE);

/** What the panels and the reactor deliver right now, in watts. */
export const moonSun = (s: SimState) => (moonDay(s.time) ? SOLAR_LEVELS[s.power.mond.solar].kw * 1000 * MOON_SUN : 0);
export const reactorW = (s: SimState) => REACTOR_LEVELS[s.moon.reactor].kw * 1000;
export const moonSupply = (s: SimState) => moonSun(s) + reactorW(s);
/** What the battery can add for the moment. */
export const moonBatteryW = (s: SimState) => (s.power.mond.bat > 0.01 ? BATTERY_LEVELS[s.power.mond.battery].kw * 1000 : 0);
/** Too much for the base: more than it can deliver now, or (by night) more than the battery lasts until sunrise. `wake`:
 *  before a server is woken by day the battery has to last until sunset too, or it would go straight back to sleep. */
export function moonLacks(s: SimState, load: number, wake = false): boolean {
  const have = moonSupply(s);
  if (load > have + moonBatteryW(s)) return true;
  return (wake || !moonDay(s.time)) && ((load - have) * moonLeft(s.time)) / 60000 > s.power.mond.bat;
}
/** Kilowatt-hours a load takes from the battery during a whole night. */
export const nightNeed = (s: SimState, load: number) => (Math.max(0, load - reactorW(s)) * MOON_PHASE) / 60000;

/** The radiators work better in the cold shade than in the sun. */
export const moonCool = (time: number) => (moonDay(time) ? 0.8 : 1.15);
/** Outside temperature in the sun and in the dark. */
export const moonTemp = (time: number) => (moonDay(time) ? 110 : -150);
/** The laser link to the earth in Mbit/s: a solar storm drowns it, the shield keeps half of it. */
export const moonLink = (s: SimState) => C.MOON_MBPS * (s.moon.flare ? (s.moon.shield ? 0.5 : 0.1) : 1);

/** What something costs at a site: up there everything has to be flown in. */
export const sitePrice = (site: SiteId, price: number) => (site === MOON || site === 'mars' ? price * MOON_PRICE : price);

export const moonServers = (s: SimState) => Object.values(s.servers).filter((v) => v.loc.t === 'rack' && siteOf(s, v.id) === MOON);
/** Customers a server on the moon serves right now. */
export const moonCustomers = (s: SimState) => {
  const ids = new Set(moonServers(s).map((v) => v.id));
  return Object.values(s.contracts).filter((c) => c.up && c.server && ids.has(c.server)).length;
};

/** The build-up plan: five steps that lead from the first server to a finished base, each with a reward. */
export const MOON_STEPS: { id: 'server' | 'power' | 'cust' | 'night' | 'full'; reward: number }[] = [
  { id: 'server', reward: 50_000 }, { id: 'power', reward: 50_000 }, { id: 'cust', reward: 100_000 }, { id: 'night', reward: 150_000 }, { id: 'full', reward: 300_000 },
];
export const MOON_CUST = 3, MOON_CUST_FULL = 10;
/** How far the running step is: a number out of a number. */
export function moonProgress(s: SimState): { cur: number; max: number } {
  switch (MOON_STEPS[s.moon.step]?.id) {
    case 'server': return { cur: Math.min(1, moonServers(s).filter((v) => v.pw === 'on').length), max: 1 };
    case 'power': return { cur: (s.power.mond.solar > 0 ? 1 : 0) + (s.power.mond.battery > 0 ? 1 : 0), max: 2 };
    case 'cust': return { cur: Math.min(MOON_CUST, moonCustomers(s)), max: MOON_CUST };
    case 'night': return { cur: s.moon.night === 2 ? 1 : 0, max: 1 };
    case 'full': return { cur: Math.min(MOON_CUST_FULL, moonCustomers(s)) + (s.moon.shield ? 1 : 0), max: MOON_CUST_FULL + 1 };
    default: return { cur: 1, max: 1 };
  }
}
