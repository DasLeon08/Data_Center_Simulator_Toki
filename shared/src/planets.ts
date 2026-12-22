// Where the rockets go: nine places between the sun and Pluto. Each has an orbit, a price, what an expedition needs there,
// and one thing an outpost brings for good – every star of the outpost a little more of it.
import type { ModuleId, PlanetId, SimState } from './types';

/** What an expedition has to bring along, in points: energy, radio, protection, computing. */
export interface Needs { p: number; f: number; s: number; r: number }
export const NEEDS = ['p', 'f', 's', 'r'] as const;
export interface PlanetDef {
  id: PlanetId;
  /** Distance from the sun (in distances of the earth), and the length of its year (in years of the earth). */
  au: number; year: number;
  /** Where on its orbit it stands when the calendar starts (0 to 1). */
  at: number;
  /** Price of the flight at an ordinary time; the modules come on top. */
  price: number;
  /** How many outposts elsewhere it takes before somebody dares to go there. */
  after: number;
  /** What one module of solar panels is worth there. */
  sun: number;
  need: Needs;
}
export const PLANETS: PlanetDef[] = [
  { id: 'merkur', au: 0.39, year: 0.241, at: 0.1, price: 200_000, after: 1, sun: 4, need: { p: 4, f: 2, s: 4, r: 2 } },
  { id: 'venus', au: 0.72, year: 0.615, at: 0.55, price: 150_000, after: 0, sun: 3, need: { p: 3, f: 2, s: 4, r: 2 } },
  { id: 'mars', au: 1.52, year: 1.881, at: 0.2, price: 250_000, after: 0, sun: 2, need: { p: 4, f: 2, s: 2, r: 2 } },
  { id: 'ceres', au: 2.77, year: 4.6, at: 0.7, price: 300_000, after: 1, sun: 1, need: { p: 2, f: 4, s: 2, r: 2 } },
  { id: 'europa', au: 5.2, year: 11.86, at: 0.42, price: 450_000, after: 3, sun: 0, need: { p: 2, f: 4, s: 4, r: 2 } },
  { id: 'titan', au: 9.54, year: 29.46, at: 0.83, price: 550_000, after: 3, sun: 0, need: { p: 4, f: 4, s: 2, r: 2 } },
  { id: 'uranus', au: 19.2, year: 84, at: 0.3, price: 700_000, after: 4, sun: 0, need: { p: 2, f: 6, s: 2, r: 2 } },
  { id: 'neptun', au: 30.1, year: 164.8, at: 0.62, price: 850_000, after: 6, sun: 0, need: { p: 2, f: 6, s: 4, r: 2 } },
  { id: 'pluto', au: 39.5, year: 248, at: 0.95, price: 1_000_000, after: 6, sun: 0, need: { p: 4, f: 6, s: 2, r: 2 } },
];
export const PLANET: Record<string, PlanetDef> = Object.fromEntries(PLANETS.map((p) => [p.id, p]));

/** What goes on board. The robot protects a little and repairs whatever breaks first; a tank makes the flight shorter. */
export interface ModuleDef { id: ModuleId; price: number; gives: Partial<Needs> }
export const MODULES: ModuleDef[] = [
  { id: 'solar', price: 20_000, gives: {} }, { id: 'rtg', price: 60_000, gives: { p: 2 } }, { id: 'dish', price: 30_000, gives: { f: 2 } }, { id: 'shield', price: 30_000, gives: { s: 2 } },
  { id: 'cpu', price: 30_000, gives: { r: 2 } }, { id: 'bot', price: 50_000, gives: { s: 1 } }, { id: 'tank', price: 25_000, gives: {} },
];
export const MODULE: Record<string, ModuleDef> = Object.fromEntries(MODULES.map((m) => [m.id, m]));

/** Stars of the outpost at a place, 0 while there is none. */
export const outpost = (s: SimState, id: PlanetId): number => s.space?.out[id] ?? 0;
export const outposts = (s: SimState): number => Object.keys(s.space?.out ?? {}).length;
export const spaceStars = (s: SimState): number => Object.values(s.space?.out ?? {}).reduce((a, b) => a + b, 0);

/** What every star brings: money for measurements an hour, and at each place its own. Mercury: green power from the solar
 *  furnace. Venus: cooling with less power. Mars: a cheaper base. Ceres: cheaper hardware. Europa: faster research. Titan:
 *  shorter flights. Uranus: fewer hardware failures. Neptune: earlier warnings. Pluto: a reputation that cannot fall lower. */
export const STAR_PAY = 300, MERCURY_W = 600_000, VENUS_COOL = 0.05, MARS_OFF = 0.1, CERES_OFF = 0.03, EUROPA_RES = 0.08, TITAN_FAST = 0.08, URANUS_SAVE = 0.08, NEPTUNE_WARN = 20, PLUTO_REP = 15;
