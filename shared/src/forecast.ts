// The weather station: what the next days bring, and what that means for the data center. Sun and wind of a day come from
// its number, so they can really be foretold; like any forecast it gets vaguer the further it looks ahead.
import { BATTERY_LEVELS, C, COOL_LEVELS, SOLAR_LEVELS, WIND_LEVELS } from './catalog';
import { SEASON_SUN, SEASON_TEMP, capFactor, climateOf, copFactor, seasonOf, windNow } from './energy';
import { SCEN_HEAT, scenRule } from './ownscen';
import type { RoomId, SimState, SiteId } from './types';
import { ROOM, SITE_IDS, siteOwned } from './world';

const frac = (x: number) => x - Math.floor(x), r2 = (v: number) => Math.round(v * 100) / 100, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The sunshine of a day, 0.3 (overcast) to 1 (clear), from its number. */
export const skyOf = (day: number) => r2(0.3 + 0.7 * frac(Math.abs(Math.sin(day * 12.9898 + 4.1) * 43758.5453)));
/** The mean wind of a day, 0 to 1. */
export const windOf = (day: number) => { let w = 0; for (let h = 0; h < 24; h += 3) w += windNow((day * 24 + h) * 60 + 1); return r2(w / 8); };

export const CAST_DAYS = 4, SKY_CLEAR = 0.72, SKY_DULL = 0.48, WINDY = 0.65, CALM_AIR = 0.3;
export interface DayCast {
  day: number; /** Days ahead, 0 is today. */ off: number; season: number; hi: number; lo: number; sky: number; wind: number; heat: boolean;
  /** How sure the forecast is, in percent. */ sure: number;
  /** What the own panels and wind shares should deliver, in kWh. */ sunKwh: number; windKwh: number;
  /** Cooling: its efficiency against a mild day, and what it can still do at the hottest hour at headquarters. */ cop: number; cap: number;
}
const SURE = [99, 92, 80, 66];
/** The day before a heat wave ends still counts as hot. */
function hotDays(s: SimState): [number, number] | null { const i = Object.values(s.incidents).find((x) => x.k === 'heat'); return i ? [Math.floor(i.at / C.DAY), Math.floor(Math.max(i.at, i.until) / C.DAY)] : s.energy.heat ? [0, Math.floor(s.time / C.DAY)] : null; }
export function forecast(s: SimState): DayCast[] {
  const today = Math.floor(s.time / C.DAY), hot = hotDays(s), always = scenRule(s, 'heat') ? SCEN_HEAT : 0;
  return Array.from({ length: CAST_DAYS }, (_, off) => {
    const day = today + off, season = seasonOf(day * C.DAY + 1), heat = !!hot && day >= hot[0] && day <= hot[1], mean = SEASON_TEMP[season] + always + (heat ? 12 : 0), err = off < 2 ? 0 : (off - 1) * 0.07, wob = (k: number) => (frac(Math.abs(Math.sin(day * 3.7 + off * 9.1 + k) * 951.1)) - 0.5) * 2 * err;
    const sky = r2(clamp((off ? skyOf(day) : s.energy.clouds) + wob(1), 0.3, 1)), wind = r2(clamp(windOf(day) + wob(2), 0.08, 1)), hi = mean + 5;
    // A bow over fourteen hours: 28/π hours of full sun on a clear summer's day.
    const sunKwh = SITE_IDS.reduce((a, id) => a + (siteOwned(s, id) && id !== 'mond' && id !== 'mars' ? SOLAR_LEVELS[s.power[id].solar].kw * climateOf(s, id).sun : 0), 0) * (28 / Math.PI) * SEASON_SUN[season] * sky;
    return { day, off, season, hi, lo: mean - 5, sky, wind, heat, sure: SURE[off], sunKwh: Math.round(sunKwh), windKwh: Math.round((WIND_LEVELS[s.plant.wind]?.kw ?? 0) * wind * 24), cop: r2(copFactor(mean)), cap: r2(capFactor(hi)) };
  });
}

export type Tip = { k: 'cool'; off: number; room: RoomId; t: number } | { k: 'storm'; off: number } | { k: 'season'; off: number; season: number } | { k: 'gale'; off: number; n: number } | { k: 'lull'; off: number; n: number } | { k: 'dull'; off: number } | { k: 'bright'; off: number; site: SiteId } | { k: 'fine' };
export const TIPS_MAX = 3;
/** What to make of it: at most three things, the most urgent first. */
export function castTips(s: SimState, cast = forecast(s)): Tip[] {
  const out: Tip[] = [], contain = s.research.done.includes('contain') ? 1.3 : 1;
  // A room that would have hardly any cooling to spare at the hottest hour.
  let worst: { off: number; room: RoomId; t: number; k: number } | null = null;
  for (const c of cast) for (const r of Object.values(s.rooms)) { const d = ROOM[r.id]; if (!r.owned || d.water || d.moon || d.mars || !r.heat) continue; const t = c.hi + climateOf(s, d.site).dt, cap = COOL_LEVELS[r.cool].cap * contain * capFactor(t); if (t > 30 && r.heat > cap * 0.9 && (!worst || r.heat / cap > worst.k)) worst = { off: c.off, room: r.id, t: Math.round(t), k: r.heat / cap }; }
  if (s.storm.cur && !s.storm.cur.base) { const off = Math.floor(s.storm.cur.at / C.DAY) - cast[0].day; if (off >= 0 && off < cast.length) out.push({ k: 'storm', off }); }
  if (worst) out.push({ k: 'cool', off: worst.off, room: worst.room, t: worst.t });
  const turn = cast.find((c, i) => i > 0 && c.season !== cast[i - 1].season); if (turn) out.push({ k: 'season', off: turn.off, season: turn.season });
  if (s.plant.wind) { const next = cast.slice(1), top = next.reduce((a, c) => (c.wind > a.wind ? c : a)), low = next.reduce((a, c) => (c.wind < a.wind ? c : a)); if (top.wind >= WINDY) out.push({ k: 'gale', off: top.off, n: top.windKwh }); else if (low.wind <= CALM_AIR) out.push({ k: 'lull', off: low.off, n: low.windKwh }); }
  const roof = SITE_IDS.find((id) => siteOwned(s, id) && s.power[id].solar > 0); if (roof) { if (cast[1].sky <= SKY_DULL && cast[2].sky <= SKY_DULL + 0.08) out.push({ k: 'dull', off: 1 }); else { const best = cast.slice(1).find((c) => c.sky >= 0.85 && c.season !== 3), bare = SITE_IDS.find((id) => siteOwned(s, id) && s.power[id].solar > 0 && !BATTERY_LEVELS[s.power[id].battery].kwh); if (best && bare) out.push({ k: 'bright', off: best.off, site: bare }); } }
  return out.length ? out.slice(0, TIPS_MAX) : [{ k: 'fine' }];
}
