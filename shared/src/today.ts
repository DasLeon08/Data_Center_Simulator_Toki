// The daily challenge: on the same UTC day every player gets the same task (start money, research, focus, season,
// one twist and the same random start), plays one game day and scores income minus contract penalties. The best
// score of the day goes to a list of its own on Toki, which shows "Today" for it.
import { C } from './catalog';
import type { CustSvc, NewGameOpts, SimState } from './types';

/** Game days a challenge lasts (one game day: 24 real minutes at normal speed, less in time-lapse). */
export const TODAY_DAYS = 1;
export type TodayTwist = 'none' | 'cheap' | 'dear' | 'pay' | 'rep';
export interface TodayDef { date: string; seed: number; focus: CustSvc | [CustSvc, CustSvc]; capital: number; research: string[]; season: number; twist: TodayTwist }

const DAY_MS = 86_400_000;
/** The UTC day of a moment as YYYY-MM-DD: a new challenge starts at 00:00 UTC, as Toki's "Today" list does. */
export const todayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Milliseconds until the next challenge. */
export const todayLeftMs = (ms: number) => DAY_MS - (((ms % DAY_MS) + DAY_MS) % DAY_MS);

/** The focus of the day: one service, or two that belong together. */
const FOCUS: (CustSvc | [CustSvc, CustSvc])[] = ['web', 'db', 'storage', 'backup', 'game', 'mail', 'stream', ['web', 'mail'], ['web', 'db'], ['db', 'backup'], ['stream', 'game'], ['storage', 'backup']];
/** Research each focus needs from the start, as in the scenarios of that service. */
const NEEDS: Record<string, string[]> = {
  web: [], db: ['ssd', 'raid5', 'ram32', 'cpu12'], storage: ['raid5', 'hddBig', 'chassis4u', 'jbod'], backup: ['raid5', 'hddBig'],
  game: ['cpu12', 'ram32', 'net10'], mail: ['raid5', 'cpu12'], stream: ['net10', 'cpu12', 'ram32', 'platform2'],
};
/** One more research from these, so days with the same focus still differ. */
const EXTRA = ['monitor', 'psuR', 'ssd', 'ram32', 'cpu12', 'raid5'];
const TWISTS: TodayTwist[] = ['none', 'cheap', 'dear', 'pay', 'rep'];
/** What the twists do: power price, pay of new offers, reputation at the start. */
export const TODAY_CHEAP = 0.8, TODAY_DEAR = 1.25, TODAY_PAY = 1.1, TODAY_REP = 30;

/** A small hash of the date, the same in every browser. */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** The task of a day. */
export function todayDef(date: string): TodayDef {
  let x = hash('dcs-today-' + date) || 1;
  const next = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  const focus = FOCUS[Math.floor(next() * FOCUS.length)];
  const capital = 60_000 + Math.floor(next() * 10) * 10_000;
  const season = Math.floor(next() * 4);
  const twist = TWISTS[Math.floor(next() * TWISTS.length)];
  const research = [...new Set([...(Array.isArray(focus) ? focus : [focus]).flatMap((f) => NEEDS[f] ?? []), EXTRA[Math.floor(next() * EXTRA.length)]])];
  return { date, seed: hash('dcs-seed-' + date) | 0, focus, capital, research, season, twist };
}

/** The options for a new game of the day's challenge: always the same start for the same date. */
export const todayOpts = (date: string): NewGameOpts => ({ mode: 'endless', diff: 2, seed: todayDef(date).seed, today: date });

/** Sets up a new game for the challenge of a day. */
export function applyToday(s: SimState, date: string) {
  const d = todayDef(date);
  s.money = d.capital;
  s.diff = 2;
  for (const r of d.research) if (!s.research.done.includes(r)) s.research.done.push(r);
  s.time += d.season * C.SEASON_DAYS * C.DAY;
  s.stats.cleanAt = s.time;
  s.ledger.day = Math.floor(s.time / C.DAY);
  const end = s.time + TODAY_DAYS * C.DAY;
  if (d.twist === 'cheap') s.mods.push({ k: 'kwh', v: TODAY_CHEAP, until: end, from: s.time });
  if (d.twist === 'dear') s.mods.push({ k: 'kwh', v: TODAY_DEAR, until: end, from: s.time });
  if (d.twist === 'pay') s.mods.push({ k: 'pay', v: TODAY_PAY, until: end, from: s.time });
  if (d.twist === 'rep') s.rep = TODAY_REP;
  s.scenario = { id: 'today', until: end, done: false, failed: false, date, focus: d.focus };
}

/** Points so far: everything earned minus every contract penalty paid, since the start. */
export const todayScore = (s: SimState) => Math.max(0, Math.round(s.stats.earned - (s.stats.pens ?? 0)));
