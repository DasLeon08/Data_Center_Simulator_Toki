// The Serverpost: a small newspaper every other day, about what really happened in this data center. It compares a few
// numbers with those of the last issue, picks the stories worth telling, and leaves the front page to the player. The
// texts are keys with parameters, so everybody in a room reads it in their own language.
import { allHearts } from './furn';
import { markName } from './brand';
import { outsideTemp, seasonOf } from './energy';
import { MOON } from './moon';
import { SHIP } from './ship';
import { C, STAFF } from './catalog';
import { rnd } from './gen';
import { ROOMS } from './world';
import type { SimState } from './types';

/** Days between two issues, and the minute of the day at which the paper comes. */
export const PAPER_DAYS = 2, PAPER_AT = 7 * 60;
/** Issues that are kept, stories in one issue, and how many of them can be put on the front page. */
export const PAPER_KEEP = 6, PAPER_STORIES = 4, PAPER_LEADS = 3;
/** How many small ads, letters, numbers, horoscopes and lines about the weather (per season) there are. */
export const PAPER_POOL = { ad: 20, let: 14, num: 14, hor: 12, wx: 3 } as const;
/** What a front page does: a little reputation, a better mood in the office, or somebody who calls because of it. */
export type PaperTone = 'rep' | 'mood' | 'jobs';
export const PAPER_FX = { rep: 1, mood: 4, jobs: 20 } as const;

export interface PaperStory { k: string; /** Which of its wordings. */ v?: number; p?: Record<string, string | number> }
export interface PaperIssue { no: number; t: number; st: PaperStory[]; /** The story on the front page, once somebody has chosen it. */ lead: number | null; ad: [number, number]; let: number; num: number; hor: number; wx: number; temp: number }
/** The numbers of the last issue. */
export interface PaperMark { out: number; ddos: number; lost: number; built: number; five: number; revN: number; revSum: number; mega: number; swaps: number; stories: number; money: number; rate: number; stage: number; rooms: string[]; staff: string[]; racks: number; robots: number; qpus: number; ai: number; subs: number; awards: number; ahead: boolean; hearts: number; furn: string[] ; /** Scenes of the second book, and open days. */ book?: number; days?: number; /** When the newest model of the own brand came out. */ launch?: number }
export interface PaperState { next: number; no: number; read: number; off: number; mark: PaperMark | null; issues: PaperIssue[] }

export const newPaper = (seed = 0): PaperState => ({ next: PAPER_DAYS * C.DAY + PAPER_AT, no: 0, read: 0, off: Math.abs(Math.floor(seed)) % 997, mark: null, issues: [] });
/** Does this game have a newspaper? Not where a round is short or everything is about one task. */
export const paperOn = (s: SimState) => s.mode !== 'tutorial' && !s.puzzle && !s.watch && !s.call && !s.scenario;

const cust = (s: SimState) => Object.values(s.contracts).filter((c) => c.up).length;
export const paperMark = (s: SimState): PaperMark => ({
  out: s.stats.outOk, ddos: s.stats.ddosOk, lost: s.stats.lost, built: s.stats.built, five: s.stats.fiveRev ?? 0, revN: s.revN, revSum: s.revSum, mega: s.stats.megaDone ?? 0, swaps: s.stats.swaps + s.stats.rswaps, stories: s.stats.stories,
  money: s.money, rate: s.rate, stage: s.stage, rooms: ROOMS.filter((r) => s.rooms[r.id]?.owned).map((r) => r.id), staff: STAFF.filter((r) => s.staff[r.id]).map((r) => r.id), racks: Object.keys(s.racks).length, robots: Object.keys(s.robots).length, qpus: Object.keys(s.qpus).length,
  ai: s.ai.ver, subs: s.subs.length, awards: s.awards.length, ahead: !!s.rival?.ahead, hearts: allHearts(s), furn: [...new Set(Object.values(s.furn).map((f) => f.k))], book: s.tale?.done.filter((x) => /^b\d$/.test(x)).length ?? 0, days: s.tale?.book?.days ?? 0, launch: Math.max(0, ...(s.brand?.models.map((x) => x.at) ?? [])),
});

/** Every kind of story: how it is taken, and how many wordings it has. Those at the end always go. */
export const PAPER_KINDS: Record<string, { tone: PaperTone; v?: number }> = {
  out: { tone: 'rep', v: 2 }, ddos: { tone: 'rep', v: 2 }, lost: { tone: 'mood' }, grow: { tone: 'jobs', v: 2 }, shrink: { tone: 'mood' }, room: { tone: 'jobs' }, site: { tone: 'jobs' }, moon: { tone: 'rep' }, ship: { tone: 'rep' }, mars: { tone: 'rep' },
  racks: { tone: 'jobs' }, servers: { tone: 'jobs', v: 2 }, robot: { tone: 'rep' }, staff: { tone: 'mood' }, five: { tone: 'rep', v: 2 }, poor: { tone: 'mood' }, mega: { tone: 'rep' }, award: { tone: 'rep' }, ahead: { tone: 'rep' }, behind: { tone: 'jobs' }, bought: { tone: 'jobs' },
  ai: { tone: 'rep' }, qpu: { tone: 'rep' }, cosy: { tone: 'mood' }, story: { tone: 'rep' }, rich: { tone: 'jobs' }, stage: { tone: 'rep' }, furn: { tone: 'mood' }, swaps: { tone: 'rep' },
  letter: { tone: 'rep' }, doors: { tone: 'jobs' }, vote: { tone: 'rep' }, noa: { tone: 'mood' },
  testgood: { tone: 'jobs' }, testbad: { tone: 'mood' },
  clean: { tone: 'rep', v: 2 }, cat: { tone: 'mood', v: 4 }, coffee: { tone: 'mood', v: 2 }, nothing: { tone: 'jobs', v: 2 }, janitor: { tone: 'mood' }, printer: { tone: 'mood', v: 2 }, found: { tone: 'jobs' }, plant: { tone: 'rep' }, visit: { tone: 'jobs' },
};
/** What there is to tell when nothing happened. */
const FILLERS = ['coffee', 'nothing', 'janitor', 'printer', 'found', 'plant', 'visit'];
/** What has happened since the last issue, the biggest news first. */
export function paperNews(s: SimState, m: PaperMark): PaperStory[] {
  const n = paperMark(s), out: [number, PaperStory][] = [], add = (w: number, k: string, p?: PaperStory['p']) => { out.push([w, { k, ...(p ? { p } : {}) }]); };
  const site = (id: string) => ROOMS.find((r) => r.id === id)!.site, fresh = n.rooms.filter((r) => !m.rooms.includes(r)), sites = [...new Set(fresh.map(site))].filter((x) => x !== 'hq' && !m.rooms.some((r) => site(r) === x));
  for (const x of sites) if (x === MOON) add(100, 'moon'); else if (x === 'mars') add(99, 'mars'); else if (x === SHIP) add(95, 'ship'); else add(84, 'site', { s: x });
  const room = fresh.find((r) => site(r) === 'hq'); if (room) add(70, 'room', { r: room });
  // The second book of the career: the letter, the open day, the vote.
  const bk = n.book ?? 0, was = m.book ?? bk; if (bk >= 5 && was < 5) add(98, 'vote', { n: s.tale!.book!.yes + ' : ' + (100 - s.tale!.book!.yes) }); else if (bk >= 2 && was < 2) add(96, 'letter'); else if ((n.days ?? 0) > (m.days ?? 0)) add(90, 'doors', { n: s.tale!.book!.doors });
  if (bk >= 7 && was < 7) add(94, 'noa');
  const model = s.brand?.models.find((x) => x.at === n.launch); if (model && (n.launch ?? 0) > (m.launch ?? 0)) { if (model.grades.reduce((a, x) => a + x, 0) / 5 >= 4.3) add(86, 'testgood', { n: markName(model) }); else add(86, 'testbad', { n: markName(model) }); }
  if (n.subs > m.subs) add(92, 'bought', { c: s.subs.at(-1)!.name });
  const medal = s.awards.slice(m.awards).reduce((a, x) => Math.max(a, x.medal), 0); if (medal) add(74 + medal * 4, 'award', { m: medal });
  if (n.mega > m.mega) add(88, 'mega', { n: n.mega - m.mega });
  if (n.qpus > m.qpus) add(83, 'qpu');
  if (n.ai > m.ai) add(66, 'ai', { v: n.ai });
  if (n.stage > m.stage) add(76, 'stage', { n: n.stage });
  if (s.rival && n.ahead !== m.ahead) add(72, n.ahead ? 'ahead' : 'behind', { c: s.rival.name });
  const digits = (x: number) => (x >= 100_000 ? Math.floor(Math.log10(x)) : 0); if (digits(n.money) > digits(m.money)) add(71, 'rich', { n: 10 ** digits(n.money) });
  if (n.out > m.out) add(68, 'out', { n: n.out - m.out });
  if (n.ddos > m.ddos) add(64, 'ddos', { n: n.ddos - m.ddos });
  if (n.lost > m.lost) add(58 + Math.min(20, (n.lost - m.lost) * 4), 'lost', { n: n.lost - m.lost });
  if (m.rate > 5 && n.rate > m.rate * 1.4) add(62, 'grow', { p: Math.min(999, Math.round((n.rate / m.rate - 1) * 100)) }); else if (m.rate > 20 && n.rate < m.rate * 0.75) add(60, 'shrink', { p: Math.round((1 - n.rate / m.rate) * 100) });
  const hired = n.staff.find((r) => !m.staff.includes(r)); if (hired) add(63, 'staff', { w: hired });
  if (n.robots > m.robots) add(61, 'robot', { n: n.robots - m.robots });
  const rev = n.revN - m.revN, avg = rev ? (n.revSum - m.revSum) / rev : 0; if (n.five - m.five >= 3) add(55, 'five', { n: n.five - m.five }); else if (rev >= 4 && avg < 3) add(54, 'poor', { a: Math.round(avg * 10) / 10 });
  if (n.hearts > m.hearts) add(50, 'cosy', { n: n.hearts });
  if (n.stories > m.stories) add(57, 'story', { n: n.stories - m.stories });
  if (n.racks - m.racks >= 2) add(48, 'racks', { n: n.racks - m.racks });
  if (n.built - m.built >= 4) add(46, 'servers', { n: n.built - m.built });
  const piece = n.furn.find((f) => !m.furn.includes(f)); if (piece) add(44, 'furn', { f: piece });
  if (n.swaps - m.swaps >= 5) add(40, 'swaps', { n: n.swaps - m.swaps });
  if ((s.stats.goodDays ?? 0) >= PAPER_DAYS && cust(s) && n.lost === m.lost) add(38, 'clean', { n: cust(s) });
  return out.sort((a, b) => b[0] - a[0]).map(([, x]) => x);
}

/** Prints an issue. */
export function printPaper(s: SimState): PaperIssue {
  const p = s.paper, no = p.no + 1, news = paperNews(s, p.mark ?? paperMark(s)), i = (n: number, step: number, k = 0) => (p.off + (no + k) * step) % n;
  // Quiet days are filled up to three stories: always something about the cat, and nothing twice in a row.
  const last = p.issues[0]?.st.map((x) => x.k) ?? [], other = FILLERS.filter((k) => !last.includes(k)), want = Math.max(Math.min(1, PAPER_STORIES - news.length), 3 - news.length), fill = want > 0 ? ['cat'] : [];
  while (fill.length < want) fill.push(...other.splice(Math.floor(rnd(s) * other.length), 1));
  const st = [...news.slice(0, PAPER_STORIES), ...fill.map((k): PaperStory => ({ k }))].map((x) => { const v = PAPER_KINDS[x.k].v; return v ? { ...x, v: Math.floor(rnd(s) * v) } : x; });
  const issue: PaperIssue = { no, t: s.time, st, lead: null, ad: [i(PAPER_POOL.ad, 7), i(PAPER_POOL.ad, 7, 9)], let: i(PAPER_POOL.let, 5), num: i(PAPER_POOL.num, 3), hor: i(PAPER_POOL.hor, 5), wx: seasonOf(s.time) * PAPER_POOL.wx + Math.floor(rnd(s) * PAPER_POOL.wx), temp: outsideTemp(s) };
  p.no = no; p.mark = paperMark(s); p.issues.unshift(issue); p.issues.length = Math.min(p.issues.length, PAPER_KEEP);
  return issue;
}
/** How many copies are printed: the better known the company, the more. */
export const paperRun = (s: SimState, no: number) => Math.round(40 + s.rep * 11 + no * 6);
