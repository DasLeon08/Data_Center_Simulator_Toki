// The weather, the seasons and the price of electricity. Pure functions of the game time and state.
import { C, HYDRO_LEVELS, WIND_LEVELS } from './catalog';
import { modMul } from './decisions';
import { SCEN_HEAT, scenRule } from './ownscen';
import { fusionW, megaKwh } from './mega';
import { moonTemp } from './moon';
import { PORT, SEA_PRICE } from './ship';
import type { Energy, Power, SimState, SiteId } from './types';
import { SITE_IDS, siteKind } from './world';

/** 0 spring, 1 summer, 2 autumn, 3 winter. */
export const seasonOf = (time: number): number => Math.floor(time / C.DAY / C.SEASON_DAYS) % 4;
/** Watts on the site's own UPS (the AI campus has one of its own). */
export const upsLoad = (p: Power): number => p.upsW ?? p.itLoad;
export const hourOf = (time: number) => Math.floor((time % C.DAY) / 60);

/** Mean outside temperature of each season. */
export const SEASON_TEMP = [12, 24, 11, 1];
/** How strongly the sun shines in each season. */
export const SEASON_SUN = [0.8, 1, 0.6, 0.35];

/** Outside temperature: the season, warmest at three in the afternoon, plus a heat wave. */
export function outsideTemp(s: SimState): number {
  const h = (s.time % C.DAY) / 60;
  const swing = 5 * Math.cos(((h - 15) / 24) * 2 * Math.PI);
  return Math.round((SEASON_TEMP[seasonOf(s.time)] + swing + (s.energy?.heat ? 12 : 0) + (scenRule(s, 'heat') ? SCEN_HEAT : 0)) * 10) / 10;
}

/** Where a site lies: how much colder or warmer than the headquarters, how much sun, and its electricity price. */
/** `green`: share of the site's grid power that is renewable (counts like own green power). */
const BASE_CLIMATE: Record<string, { dt: number; sun: number; price: number; green?: number }> = {
  hq: { dt: 0, sun: 1, price: 1 },
  dc2: { dt: 0, sun: 1, price: 1 },
  // The cold north: free cooling most of the year and cheap hydro power, but little sun.
  nord: { dt: -9, sun: 0.55, price: 0.7, green: 0.9 },
  // The sunny south: solar roofs pay off, but the heat costs cooling.
  sued: { dt: 5, sun: 1.6, price: 1.05 },
  // Under water: no sun at all; the lake does the cooling.
  see: { dt: -6, sun: 0, price: 1 },
  // The city: a little warmer, dearer power.
  stadt: { dt: 2, sun: 0.7, price: 1.15 },
  // Inside the mountain: cool rock, no sun.
  bunker: { dt: -8, sun: 0, price: 1 },
  // Iceland: very cold and cheap geothermal power.
  island: { dt: -14, sun: 0.4, price: 0.45, green: 1 },
  // The desert: scorching, and the strongest sun.
  wueste: { dt: 14, sun: 2.2, price: 0.9 },
  // The harbour: mild sea air and cheap power from the port.
  hafen: { dt: -2, sun: 0.9, price: 0.75 },
  // The mountain station: cold and sunny, green power from the reservoir.
  alpen: { dt: -10, sun: 1.5, price: 0.7, green: 0.8 },
  // The arctic station: freezing and dark most of the time; power comes a long way.
  arktis: { dt: -22, sun: 0.15, price: 1.25 },
  // The tropics: hot, strong sun, cheap green power from the river.
  tropen: { dt: 9, sun: 1.8, price: 0.55, green: 0.85 },
  // The ship's climate is that of the port it lies in (see climateOf).
  schiff: { dt: 0, sun: 0.8, price: 1 },
  // The moon has no grid to buy from: its power is worked out in moon.ts.
  mond: { dt: 0, sun: 1.4, price: 0, green: 1 },
  // A thin, icy air and a weak sun; the colony's reactor sells dear but clean power.
  mars: { dt: -75, sun: 0.6, price: 3, green: 1 },
};
/** Every site's climate: a twin has the climate of its kind (a second desert is as hot as the first). */
export const SITE_CLIMATE = Object.fromEntries(SITE_IDS.map((id) => [id, BASE_CLIMATE[siteKind(id)]])) as Record<SiteId, { dt: number; sun: number; price: number; green?: number }>;
/** A site's climate now: only the ship's changes, with its port; at sea its engines make the power. */
export function climateOf(s: SimState, site: SiteId): { dt: number; sun: number; price: number; green?: number } {
  if (site !== 'schiff') return SITE_CLIMATE[site];
  const p = PORT[s.ship.port];
  return s.ship.from ? { dt: 0, sun: 1, price: SEA_PRICE } : { dt: p.dt, sun: 0.8, price: p.price };
}
/** How warm it is in a port right now. */
export const portTemp = (s: SimState, port: string) => Math.round((outsideTemp(s) + PORT[port].dt) * 10) / 10;
/** Outside temperature at a site. */
export const siteTemp = (s: SimState, site: SiteId) => site === 'mond' ? moonTemp(s.time) : Math.round((outsideTemp(s) + climateOf(s, site).dt) * 10) / 10;

/** Cooling needs less electricity when it is cool outside and more when it is hot (a factor on its efficiency). */
export const copFactor = (out: number) => Math.max(0.7, Math.min(1.35, 1 + (18 - out) * 0.02));
/** Cooling units lose capacity when it is above 30 °C outside. */
export const capFactor = (out: number) => (out <= 30 ? 1 : Math.max(0.75, 1 - (out - 30) * 0.025));

/** Sun on the panels, 0 to 1: a bow from 6 to 20 o'clock, weaker in winter, times today's clouds. */
export function sunFactor(s: SimState): number {
  const h = (s.time % C.DAY) / 60;
  if (h <= 6 || h >= 20) return 0;
  return Math.sin(((h - 6) / 14) * Math.PI) * SEASON_SUN[seasonOf(s.time)] * (s.energy?.clouds ?? 1);
}

/** Today's wind, 0.15 to 1: drawn from the day number (not from the game's random numbers), and a little stronger at night. */
export function windNow(time: number): number {
  const day = Math.floor(time / C.DAY), base = 0.15 + 0.85 * (Math.abs(Math.sin(day * 78.233 + 1.3) * 43758.5453) % 1);
  return Math.round(base * (0.8 + 0.2 * Math.cos((((time % C.DAY) / 60 - 3) / 24) * 2 * Math.PI)) * 1000) / 1000;
}

/** What the own power plants deliver right now, in watts. */
export function plantPower(s: SimState): number {
  const p = s.plant;
  if (!p) return 0;
  return (WIND_LEVELS[p.wind]?.kw ?? 0) * 1000 * windNow(s.time) + (HYDRO_LEVELS[p.hydro]?.kw ?? 0) * 1000 + fusionW(s);
}

/** The dynamic tariff compared with the fixed price: cheap at night, dear in the evening peak. */
export function dynMult(time: number): number {
  const h = hourOf(time);
  return h >= 22 || h < 6 ? 0.55 : h >= 17 && h < 20 ? 1.6 : 1;
}

/** Price per kWh right now. The energy manager takes the cheaper of the two contracts hour by hour. */
export function priceNow(s: SimState): number {
  const e = s.energy, dyn = C.KWH * dynMult(s.time);
  // A night-load deal from a decision makes power cheaper for a day.
  return (e.manager ? Math.min(C.KWH, dyn) : e.tariff === 'dyn' ? dyn : C.KWH) * modMul(s, 'kwh') * megaKwh(s);
}

export const newEnergy = (): Energy => ({
  tariff: 'fix', manager: false, clouds: 1, heat: false, it: 0, cool: 0, solarKwh: 0, green: false, pueDay: 0, price: C.KWH, out: 15, pue: 1, heatInc: 0,
  plantW: 0, plantKwh: 0, co2: 0, co2Day: 0, greenShare: 0, feedInc: 0,
});
