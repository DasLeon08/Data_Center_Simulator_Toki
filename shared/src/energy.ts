// The weather, the seasons and the price of electricity. Pure functions of the game time and state.
import { C } from './catalog';
import type { Energy, SimState, SiteId } from './types';

/** 0 spring, 1 summer, 2 autumn, 3 winter. */
export const seasonOf = (time: number): number => Math.floor(time / C.DAY / C.SEASON_DAYS) % 4;
export const hourOf = (time: number) => Math.floor((time % C.DAY) / 60);

/** Mean outside temperature of each season. */
const SEASON_TEMP = [12, 24, 11, 1];
/** How strongly the sun shines in each season. */
const SEASON_SUN = [0.8, 1, 0.6, 0.35];

/** Outside temperature: the season, warmest at three in the afternoon, plus a heat wave. */
export function outsideTemp(s: SimState): number {
  const h = (s.time % C.DAY) / 60;
  const swing = 5 * Math.cos(((h - 15) / 24) * 2 * Math.PI);
  return Math.round((SEASON_TEMP[seasonOf(s.time)] + swing + (s.energy?.heat ? 12 : 0)) * 10) / 10;
}

/** Where a site lies: how much colder or warmer than the headquarters, how much sun, and its electricity price. */
export const SITE_CLIMATE: Record<SiteId, { dt: number; sun: number; price: number }> = {
  hq: { dt: 0, sun: 1, price: 1 },
  dc2: { dt: 0, sun: 1, price: 1 },
  // The cold north: free cooling most of the year and cheap hydro power, but little sun.
  nord: { dt: -9, sun: 0.55, price: 0.7 },
  // The sunny south: solar roofs pay off, but the heat costs cooling.
  sued: { dt: 5, sun: 1.6, price: 1.05 },
};
/** Outside temperature at a site. */
export const siteTemp = (s: SimState, site: SiteId) => Math.round((outsideTemp(s) + SITE_CLIMATE[site].dt) * 10) / 10;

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

/** The dynamic tariff compared with the fixed price: cheap at night, dear in the evening peak. */
export function dynMult(time: number): number {
  const h = hourOf(time);
  return h >= 22 || h < 6 ? 0.55 : h >= 17 && h < 20 ? 1.6 : 1;
}

/** Price per kWh right now. The energy manager takes the cheaper of the two contracts hour by hour. */
export function priceNow(s: SimState): number {
  const e = s.energy, dyn = C.KWH * dynMult(s.time);
  return e.manager ? Math.min(C.KWH, dyn) : e.tariff === 'dyn' ? dyn : C.KWH;
}

export const newEnergy = (): Energy => ({
  tariff: 'fix', manager: false, clouds: 1, heat: false, it: 0, cool: 0, solarKwh: 0, green: false, pueDay: 0, price: C.KWH, out: 15, pue: 1, heatInc: 0,
});
