// The chronicle: the company's history, written down by itself. Every milestone is kept once, with the moment it was
// reached, and every season gets a page with its figures. Nothing in the game depends on it.
import { bookDone } from './book';
import { catHearts } from './cat';
import { LAST_STAGE, RESEARCH } from './career';
import { C, STAFF } from './catalog';
import { FEASTS } from './feasts';
import { FINDS } from './finds';
import { MEGAS } from './mega';
import { paperOn } from './paper';
import { appHere } from './taster';
import { SITE_IDS, siteOwned } from './world';
import type { SimState } from './types';

/** An entry: when (below 0: before the chronicle began), what, and a number or a name that belongs to it. */
export interface ChronEntry { t: number; k: string; n?: number; x?: string }
/** A season that is over: its number since the start, what came in and what was left, how large the company was at its end, and its best day. */
export interface ChronSeason { i: number; inc: number; profit: number; cust: number; srv: number; rep: number; best: number; bestDay: number }
export interface ChronState { l: ChronEntry[]; s: ChronSeason[]; /** How far the seasons are written. */ i: number }
export const CHRON_MAX = 260, SEASON_MIN = C.DAY * C.SEASON_DAYS;
export const chronSeason = (t: number) => Math.floor(Math.max(0, t) / SEASON_MIN);

const steps = (k: string, v: number, l: readonly number[]): ChronEntry[] => l.filter((n) => v >= n).map((n) => ({ t: 0, k, n }));
/** Everything that has been reached at this moment. */
export function reached(s: SimState): ChronEntry[] {
  const o: ChronEntry[] = [], one = (k: string, yes: unknown, x?: string) => { if (yes) o.push({ t: 0, k, ...(x ? { x } : {}) }); }, cust = Object.values(s.contracts).filter((c) => !c.colony).length, st = s.stats;
  one('built1', st.built >= 1); o.push(...steps('built', st.built, [10, 50, 100, 250, 500, 1000])); one('cust1', st.accepted >= 1 || cust >= 1); o.push(...steps('cust', cust, [5, 10, 25, 50, 100]));
  o.push(...steps('money', s.money, [100_000, 1_000_000, 10_000_000, 100_000_000])); o.push(...steps('rep', s.rep, [50, 75, 100])); if (s.mode === 'career') o.push(...steps('stage', Math.min(s.stage, LAST_STAGE), Array.from({ length: LAST_STAGE - 1 }, (_, i) => i + 2)));
  for (const id of SITE_IDS) if (id !== 'hq') one('site', siteOwned(s, id), id); one('office', s.rooms.office?.owned); for (const r of STAFF) one('staff', s.staff[r.id], r.id);
  one('outage', st.outOk >= 1); one('ddos', st.ddosOk >= 1); one('cool', st.coolOk >= 1); one('lost', st.lost >= 1); one('quiet', (st.goodDays ?? 0) >= 7); one('storm', s.storm.n >= 1); one('storm3', s.storm.best >= 3);
  one('robot', Object.keys(s.robots).length); o.push(...steps('research', s.research.done.length, [10, 25])); one('researchAll', s.research.done.length >= RESEARCH.length); one('ai', s.ai.ver >= 1); one('qpu', Object.keys(s.qpus).length);
  one('gold', s.awards.some((a) => a.medal === 3 && a.k === 'season')); one('goldYear', s.awards.some((a) => a.medal === 3 && a.k === 'year')); for (const r of s.subs) one('sub', true, r.name); one('brand', s.brand?.models.length, s.brand?.models[0]?.name);
  for (const m of MEGAS) one('mega', (s.mega[m.id]?.stage ?? 0) >= m.cost.length, m.id); one('space', s.space.n >= 1); one('cat', catHearts(s.cat.love) >= 5); one('finds', s.finds.got.length >= FINDS.length); for (const f of FEASTS) one('feast', s.feasts?.[f.id], f.id);
  one('career', s.mode === 'career' && s.stage > LAST_STAGE); one('book', bookDone(s)); one('app', appHere(s)); return o;
}
const idOf = (e: ChronEntry) => e.k + '|' + (e.n ?? '') + '|' + (e.x ?? '');
/** Once every game hour: what is new is written down, and a season that is over gets its page. */
export function stepChron(s: SimState): ChronEntry[] {
  if (!paperOn(s)) return [];
  const now = Math.floor(s.time), first = !s.chron, c = (s.chron ??= { l: [{ t: now, k: s.time < 1.2 * C.DAY ? 'start' : 'begin' }], s: [], i: chronSeason(now) }), seen = new Set(c.l.map(idOf)), fresh = reached(s).filter((e) => !seen.has(idOf(e))).slice(0, Math.max(0, CHRON_MAX - c.l.length));
  // A company that is older than its chronicle: what it had already reached has no date.
  const old = first && c.l[0].k === 'begin'; for (const e of fresh) c.l.push({ ...e, t: old ? -1 : now });
  const i = chronSeason(now); if (i > c.i) {
    const days = s.hist.d.filter((d) => chronSeason(d.d * C.DAY) === i - 1), top = days.reduce<{ d: number; profit: number } | null>((a, d) => (!a || d.profit > a.profit ? d : a), null);
    if (days.length) c.s.push({ i: i - 1, inc: days.reduce((a, d) => a + d.inc, 0), profit: days.reduce((a, d) => a + d.profit, 0), cust: Object.values(s.contracts).filter((x) => !x.colony).length, srv: Object.keys(s.servers).length, rep: Math.round(s.rep), best: top?.profit ?? 0, bestDay: top?.d ?? 0 }); if (c.s.length > 80) c.s.shift(); c.i = i;
  }
  return old ? [] : fresh;
}
export const chronValid = (v: unknown): v is ChronState => { const c = v as ChronState, num = (x: unknown) => typeof x === 'number' && Number.isFinite(x); return !!c && typeof c === 'object' && num(c.i) && Array.isArray(c.l) && c.l.length <= CHRON_MAX + 5 && c.l.length > 0 && c.l.every((e) => !!e && num(e.t) && typeof e.k === 'string' && (e.n === undefined || num(e.n)) && (e.x === undefined || typeof e.x === 'string')) && Array.isArray(c.s) && c.s.length <= 81 && c.s.every((p) => !!p && [p.i, p.inc, p.profit, p.cust, p.srv, p.rep, p.best, p.bestDay].every(num)); };
