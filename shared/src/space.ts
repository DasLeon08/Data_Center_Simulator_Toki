// Expeditions into the solar system. The planets really move (a year of the earth passes in three game days), so there are
// good and bad times to leave: whoever waits for the window flies shorter and cheaper. What is packed decides how good the
// outpost gets; one module may break on the way, and only a robot on board repairs it. Nothing is ever lost for good: a
// weak outpost can be made better by the next flight.
import { C } from './catalog';
import { MODULE, MODULES, NEEDS, PLANET, PLANETS, TITAN_FAST, outpost, outposts, type Needs } from './planets';
import type { ModuleId, Mission, PlanetId, SimState, SpaceState } from './types';

export const newSpace = (): SpaceState => ({ out: {}, fly: [], n: 0, saved: 0 });
/** Three flights at once, a year of the earth in minutes, the chance that something breaks, and that a card turns up. */
export const FLIGHTS = 3, YEAR = 3 * C.DAY, BREAK = 0.5, SPACE_CARD = 0.6, SPACE_CARD_MIN = 300;
/** Every tank makes the flight this much shorter. */
export const TANK = 0.12;
/** The share of the needs that is covered, for one, two and three stars. */
export const SPACE_STARS = [0.45, 0.7, 1];
/** The reward for the first outpost at a place, as a share of the price of the flight at three stars, and its reputation. */
export const SPACE_PRIZE = 0.6, SPACE_REP = 4;
/** Steps of the moon base's plan that have to be done: the rockets start from there. */
export const SPACE_STEP = 3;

/** The launch pad on the moon is ready. */
export const spaceOpen = (s: SimState) => !!s.sandbox || (!!s.rooms.mond?.owned && s.moon.step >= SPACE_STEP);
/** Worth showing: from the moon base on, or with a base on Mars. */
export const spaceShown = (s: SimState) => spaceOpen(s) || !!s.rooms.mond?.owned || !!s.rooms.mars?.owned || outposts(s) > 0;
export const planetOpen = (s: SimState, id: PlanetId) => spaceOpen(s) && outposts(s) >= PLANET[id].after;

/** The angle of a place on its orbit at a time (radians); the earth starts at 0. */
export const angleOf = (id: PlanetId | 'erde', time: number) => 2 * Math.PI * (id === 'erde' ? time / YEAR : PLANET[id].at + time / (YEAR * PLANET[id].year));
/** Distance from the earth in distances of the earth from the sun. */
export function distOf(id: PlanetId, time: number): number {
  const a = angleOf('erde', time) - angleOf(id, time), r = PLANET[id].au;
  return Math.sqrt(1 + r * r - 2 * r * Math.cos(a));
}
export const distMin = (id: PlanetId) => Math.abs(PLANET[id].au - 1), distMax = (id: PlanetId) => PLANET[id].au + 1;
/** How bad the moment is: 0 when the two are next to each other, 1 when the sun stands between them. */
export const windowOf = (id: PlanetId, time: number) => (distOf(id, time) - distMin(id)) / (distMax(id) - distMin(id));
/** Up to this much of it counts as a good window. */
export const GOOD_WINDOW = 0.2;
/** When the two stand next to each other again. */
export function nextWindow(id: PlanetId, time: number): number {
  const w = (2 * Math.PI) / YEAR, dw = w - w / PLANET[id].year, full = 2 * Math.PI;
  let gap = (angleOf(id, time) - angleOf('erde', time)) % full;
  if (dw > 0 && gap < 0) gap += full; if (dw < 0 && gap > 0) gap -= full;
  return time + gap / dw;
}
/** Minutes a radio signal takes one way. */
export const lightMin = (id: PlanetId, time: number) => distOf(id, time) * 8.317;
/** Kilometres in millions. */
export const mioKm = (id: PlanetId, time: number) => distOf(id, time) * 149.6;

/** How long a flight takes that starts at a time. */
export const flightTime = (s: SimState, id: PlanetId, time: number, mods: ModuleId[] = []) =>
  Math.round((180 + 330 * Math.pow(distOf(id, time), 0.72)) * (1 - TITAN_FAST * outpost(s, 'titan')) * Math.pow(1 - TANK, mods.filter((m) => m === 'tank').length));
/** What it costs: fuel by the distance, and the modules. */
export const flightPrice = (id: PlanetId, time: number, mods: ModuleId[] = []) => Math.round((PLANET[id].price * (0.85 + 0.3 * windowOf(id, time)) + mods.reduce((a, m) => a + MODULE[m].price, 0)) / 1000) * 1000;
/** Places on board: six at first, one more after three and after six outposts. */
export const cargoSlots = (s: SimState) => 6 + Math.min(2, Math.floor(outposts(s) / 3));

/** What the modules are worth at a place. */
export function carried(id: PlanetId, mods: ModuleId[]): Needs {
  const out: Needs = { p: 0, f: 0, s: 0, r: 0 };
  for (const m of mods) { if (m === 'solar') out.p += PLANET[id].sun; for (const k of NEEDS) out[k] += MODULE[m]?.gives[k] ?? 0; }
  return out;
}
/** The share of the needs that is covered: the mean of the four. */
export function covered(id: PlanetId, mods: ModuleId[]): number {
  const have = carried(id, mods), need = PLANET[id].need;
  return NEEDS.reduce((a, k) => a + Math.min(1, have[k] / need[k]), 0) / NEEDS.length;
}
export const starsFor = (share: number) => SPACE_STARS.filter((x) => share >= x - 1e-9).length;
/** What is left to work with on arrival: without a robot the broken module is gone. */
export const arrived = (m: Pick<Mission, 'mods' | 'broke'>): ModuleId[] => {
  if (!m.broke || m.mods.includes('bot')) return m.mods;
  const i = m.mods.indexOf(m.broke);
  return m.mods.filter((_, k) => k !== i);
};
/** A sensible load: everything that is needed, a robot as a reserve, and tanks into what is left. */
export function suggest(id: PlanetId, slots: number): ModuleId[] {
  const need = PLANET[id].need, out: ModuleId[] = [], fill = (m: ModuleId, each: number, n: number) => { for (let k = 0; k < n && out.length < slots; k += each) out.push(m); };
  if (PLANET[id].sun >= 2) fill('solar', PLANET[id].sun, need.p); else fill('rtg', 2, need.p);
  fill('dish', 2, need.f); fill('shield', 2, need.s); fill('cpu', 2, need.r);
  if (out.length < slots) out.push('bot');
  while (out.length < slots) out.push('tank');
  return out;
}
export const isModule = (x: unknown): x is ModuleId => typeof x === 'string' && MODULES.some((m) => m.id === x);
/** On its way right now (not waiting for its window)? */
export const inFlight = (s: SimState, m: Mission) => s.time >= m.at;
export const missionTo = (s: SimState, id: PlanetId): Mission | undefined => s.space.fly.find((m) => m.to === id);
/** Changes how long a flight still takes, without a jump on the map. */
export function flightDelay(s: SimState, m: Mission, left: number) {
  const f = Math.max(0, Math.min(0.98, (s.time - m.at) / Math.max(1, m.eta - m.at))), rest = Math.max(5, left), all = rest / (1 - f);
  m.at = s.time - f * all; m.eta = s.time + rest;
}
export const allPlanets = PLANETS.length, allStars = PLANETS.length * 3;
