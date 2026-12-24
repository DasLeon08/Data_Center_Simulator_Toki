// Real holidays: on the day itself the company gets a present and the office dresses up a little. Nothing can be missed:
// every present is in the catalogue all the year, one only has to pay for it then. The date is the player's own.
import type { SimState } from './types';

export interface Feast { id: string; /** The piece of furniture that is the present. */ gift: string; who: 'ruth' | 'toni' | 'kim' | 'mara' | 'luca' | 'nina' | 'jonas'; /** First and last day as month * 100 + day, or how to find it. */ on: [number, number] | ((y: number) => [number, number]) }
/** Easter Sunday of a year (the rule of Gauss, in the form of Lichtenberg). */
export function easter(y: number): [month: number, day: number] {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return [Math.floor(n / 31), (n % 31) + 1];
}
const md = (d: Date) => (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
export const FEASTS: Feast[] = [
  { id: 'newyear', gift: 'rocket', who: 'toni', on: [1231, 101] },
  { id: 'pi', gift: 'pie', who: 'jonas', on: [314, 314] },
  { id: 'fools', gift: 'duck', who: 'kim', on: [401, 401] },
  { id: 'easter', gift: 'eggnest', who: 'nina', on: (y) => { const [m, d] = easter(y); return [md(day(y, m, d - 2)), md(day(y, m, d + 1))]; } },
  // The last Friday in July belongs to those who keep the machines running.
  { id: 'admin', gift: 'cake', who: 'luca', on: (y) => { const last = day(y, 7, 31), d = 31 - ((last.getUTCDay() + 2) % 7); return [700 + d, 700 + d]; } },
  { id: 'swiss', gift: 'lampion', who: 'mara', on: [801, 801] },
  { id: 'halloween', gift: 'pumpkin', who: 'kim', on: [1031, 1031] },
  { id: 'samichlaus', gift: 'nutsack', who: 'mara', on: [1206, 1206] },
  { id: 'xmas', gift: 'xmastree', who: 'ruth', on: [1224, 1226] },
];
export const FEAST_BY_ID: Record<string, Feast> = Object.fromEntries(FEASTS.map((f) => [f.id, f]));
/** The feast of a day (`date`: YYYY-MM-DD where the player is), or null. */
export function feastOn(date: string): Feast | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date); if (!m) return null; const y = Number(m[1]), n = Number(m[2]) * 100 + Number(m[3]); if (md(day(y, Number(m[2]), Number(m[3]))) !== n) return null;
  return FEASTS.find((f) => { const [a, b] = typeof f.on === 'function' ? f.on(y) : f.on; return a <= b ? n >= a && n <= b : n >= a || n <= b; }) ?? null;
}
/** The date of a moment where the player is. */
export const localKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The year a present belongs to: New Year's Day still counts for the evening before. */
export const feastYear = (id: string, date: string) => Number(date.slice(0, 4)) - (id === 'newyear' && date.slice(5) === '01-01' ? 1 : 0);
/** Has this company had the present of this feast and year already? */
export const feastHad = (s: SimState, id: string, year: number) => (s.feasts?.[id] ?? 0) >= year;
