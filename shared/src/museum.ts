// The house museum: ten places in a small hall by the street, for what one has gathered on the way. What stands where is
// up to the player, and it matters: things that belong together side by side, old before new, and something special in the
// two places under the spotlights. Every day some people come to look, and write into the guest book.
import { C } from './catalog';
import { cityHash } from './city';
import { FIND_BY_ID } from './finds';
import { CUPS } from './furn';
import { paperOn } from './paper';
import { PLANETS, outpost } from './planets';
import type { SimState } from './types';

export const MUSEUM_SLOTS = 10, MUSEUM_SPOTS = [4, 5] as const, MUSEUM_FEE = 1500, MUSEUM_MIN = 5, MUSEUM_ENTRY = 8, MUSEUM_BOOK = 14;
export type MuseumTheme = 'calc' | 'store' | 'link' | 'hand' | 'game' | 'art' | 'space' | 'firm';
export const MUSEUM_THEMES: readonly MuseumTheme[] = ['calc', 'store', 'link', 'hand', 'game', 'art', 'space', 'firm'];
/** Roughly when a thing is from: enough to say which is the older one. */
export const FIND_YEAR: Record<string, number> = {
  abacus: -2300, sliderule: 1620, tube: 1945, transistor: 1947, chip: 1971, calculator: 1972, punchcard: 1928, tapereel: 1951, corememory: 1953, floppy8: 1971, cassette: 1980, floppy3: 1984,
  morse: 1844, telex: 1930, coupler: 1970, coax: 1980, pager: 1985, modem: 1992, typekey: 1875, trackball: 1952, lightpen: 1957, fanfold: 1960, woodmouse: 1964, joystick: 1977,
};
/** Points: for every exhibit; for a group of three, four or more of a kind side by side; for a whole row of six; for each in a
 *  line through time (four finds or more, old before new); for three, four, five and more kinds; for a showpiece in the light. */
export const MUSEUM_PTS = { one: 6, group: [18, 23, 26], row: 48, time: 4, kinds: [12, 24, 36, 46], spot: 12 } as const;
export const MUSEUM_STARS = [30, 65, 100, 135, 165];
export const groupPts = (n: number, row: boolean) => (row ? MUSEUM_PTS.row : MUSEUM_PTS.group[Math.min(n, 5) - 3] ?? 0), kindPts = (n: number) => (n < 3 ? 0 : MUSEUM_PTS.kinds[Math.min(n, 6) - 3]);

export interface GuestNote { d: number; n: number; seed: number; x: string | null; k: number }
export interface MuseumState { slots: (string | null)[]; guests: number; best: number; book: GuestNote[]; last: number }

export function themeOf(id: string): MuseumTheme { const [k, x] = id.split(':'); return k === 'f' ? FIND_BY_ID[x]?.set ?? 'calc' : k === 'c' ? 'game' : k === 'd' ? 'art' : k === 'r' ? 'space' : 'firm'; }
export const yearOf = (id: string | null): number | null => (id?.startsWith('f:') ? FIND_YEAR[id.slice(2)] ?? null : null);
/** Everything this company could show. */
export function exhibits(s: SimState): string[] {
  const o = s.finds.got.filter((x) => FIND_BY_ID[x]).map((x) => 'f:' + x); for (const c of s.cups ?? []) o.push('c:' + c); for (const d of new Set((s.taster?.l ?? []).map((x) => x.seed))) o.push('d:' + d);
  if (s.rooms.mond?.owned) o.push('r:mond'); for (const p of PLANETS) if (outpost(s, p.id) > 0) o.push('r:' + p.id);
  if (s.stats.built >= 1) o.push('b:first'); if (s.paper.no >= 1) o.push('b:paper'); if (s.awards.some((a) => a.medal === 3)) o.push('b:medal'); if (s.brand?.models.length) o.push('b:brand'); return o;
}
export const museumReady = (s: SimState) => paperOn(s) && exhibits(s).length >= MUSEUM_MIN;

export interface MuseumScore { pts: number; stars: number; n: number; groups: { from: number; to: number; theme: MuseumTheme; row: boolean }[]; lines: { from: number; to: number }[]; kinds: number; spots: number[] }
export function museumScore(slots: (string | null)[]): MuseumScore {
  const n = slots.filter(Boolean).length, P = MUSEUM_PTS, groups: MuseumScore['groups'] = [], lines: MuseumScore['lines'] = []; let pts = n * P.one;
  const runs = (join: (a: string, b: string) => boolean, start: (a: string) => boolean, min: number, take: (from: number, to: number) => void) => { let i = 0; while (i < slots.length) { const a = slots[i]; if (!a || !start(a)) { i++; continue; } let j = i; while (j + 1 < slots.length && slots[j + 1] && start(slots[j + 1]!) && join(slots[j]!, slots[j + 1]!)) j++; if (j - i + 1 >= min) take(i, j); i = j + 1; } };
  runs((a, b) => themeOf(a) === themeOf(b), () => true, 3, (from, to) => { const theme = themeOf(slots[from]!), row = to - from >= 5 && slots[from]!.startsWith('f:'); groups.push({ from, to, theme, row }); pts += groupPts(to - from + 1, row); });
  runs((a, b) => yearOf(a)! <= yearOf(b)!, (a) => yearOf(a) !== null, 4, (from, to) => { lines.push({ from, to }); pts += (to - from + 1) * P.time; });
  const kinds = new Set(slots.filter((x): x is string => !!x).map(themeOf)).size; pts += kindPts(kinds);
  const spots = MUSEUM_SPOTS.filter((i) => slots[i] && !slots[i]!.startsWith('f:') && !slots[i]!.startsWith('d:')); pts += spots.length * P.spot;
  return { pts, stars: MUSEUM_STARS.filter((x) => pts >= x).length, n, groups, lines, kinds, spots: [...spots] };
}
/** How many people come in a day. */
export const museumGuests = (s: SimState): number => { const m = s.museum; if (!m) return 0; const r = museumScore(m.slots); return r.n >= 3 ? Math.round(3 + r.pts * 0.25 + s.rep * 0.1) : 0; };

export const newMuseum = (): MuseumState => ({ slots: Array(MUSEUM_SLOTS).fill(null), guests: 0, best: 0, book: [], last: 0 });
const note = (m: MuseumState) => { m.best = Math.max(m.best, museumScore(m.slots).stars); };
/** Puts a thing in a place (what stood there goes back into store; from another place it moves), or clears the place. */
export function museumSet(s: SimState, i: unknown, id: unknown): boolean {
  const m = s.museum; if (!m || !Number.isInteger(i) || (i as number) < 0 || (i as number) >= MUSEUM_SLOTS) return false; const at = i as number; if (id === null) { if (!m.slots[at]) return false; m.slots[at] = null; return true; }
  if (typeof id !== 'string' || !exhibits(s).includes(id)) return false; const old = m.slots.indexOf(id); if (old === at) return false; if (old >= 0) m.slots[old] = m.slots[at]; m.slots[at] = id; note(m); return true;
}
/** Luca sets it up: tidy by kinds, but the years are all over the place, and the light falls on whatever stands there. */
export function museumAuto(s: SimState): boolean {
  const m = s.museum; if (!m) return false; const all = exhibits(s), by = MUSEUM_THEMES.map((th) => all.filter((x) => themeOf(x) === th).sort((a, b) => cityHash('luca' + a) - cityHash('luca' + b))).filter((l) => l.length).sort((a, b) => b.length - a.length);
  m.slots = [...by.flatMap((l) => l.slice(0, 5)), ...by.flatMap((l) => l.slice(5))].slice(0, MUSEUM_SLOTS); while (m.slots.length < MUSEUM_SLOTS) m.slots.push(null); note(m); return true;
}
/** At midnight: what the day brought. The entry money is a present, not income from operations. */
export function museumDay(s: SimState): number {
  const m = s.museum; if (!m) return 0; const n = museumGuests(s); m.last = n; if (!n) return 0; const r = museumScore(m.slots), day = Math.floor(s.time / C.DAY); m.guests += n; s.money += n * MUSEUM_ENTRY; if (r.stars >= 4) s.rep = Math.min(100, s.rep + 0.3);
  const h = cityHash('guest' + day + '.' + m.guests), full = m.slots.filter((x): x is string => !!x), x = h % 4 ? full[(h >>> 3) % full.length] : null; m.book.unshift({ d: day, n, seed: (h % 90_000) + 1, x, k: (h >>> 9) % 3 }); m.book = m.book.slice(0, MUSEUM_BOOK); return n;
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), idOk = (v: unknown) => typeof v === 'string' && (/^f:/.test(v) ? Object.hasOwn(FIND_BY_ID, v.slice(2)) : /^c:/.test(v) ? Object.hasOwn(CUPS, v.slice(2)) : /^d:[1-9]\d{0,5}$/.test(v) || (/^r:/.test(v) && (v === 'r:mond' || PLANETS.some((p) => p.id === v.slice(2)))) || ['b:first', 'b:paper', 'b:medal', 'b:brand'].includes(v));
export function museumValid(v: unknown): v is MuseumState { const m = v as MuseumState; return !!m && typeof m === 'object' && Array.isArray(m.slots) && m.slots.length === MUSEUM_SLOTS && m.slots.every((x) => x === null || idOk(x)) && new Set(m.slots.filter(Boolean)).size === m.slots.filter(Boolean).length && num(m.guests) && num(m.best) && num(m.last) && Array.isArray(m.book) && m.book.length <= MUSEUM_BOOK && m.book.every((b) => !!b && num(b.d) && num(b.n) && num(b.seed) && [0, 1, 2].includes(b.k) && (b.x === null || idOk(b.x))); }
