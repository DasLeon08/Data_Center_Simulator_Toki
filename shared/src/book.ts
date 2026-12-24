// The second book of the career's story: it begins some hours after the last stage. Kolb has bought the house with the
// closet in it, and only the people of the town can stop him. Seven chapters, each a scene with something to do before
// the next one; in the middle of it a count of who would vote for this data center, and why. What was decided and done
// long before counts here: friends, customers, clean days, the cat.
import { LAST_STAGE } from './career';
import { catHearts } from './cat';
import { STAFF } from './catalog';
import { FINDS } from './finds';
import { allHearts } from './furn';
import { ENDINGS, heart } from './tale';
import type { SimState } from './types';
import { ROOM } from './world';

export type BookGoal = { k: 'find' | 'build' | 'doors' | 'gym' } | { k: 'votes' | 'furn'; n: number };
/** A chapter: minutes until its scene, what there is to do afterwards, and the thanks: hours of income, at least so much. */
export interface Chapter { gap: number; goals: BookGoal[]; pay: [hours: number, min: number] }
export const BOOK: Chapter[] = [
  { gap: 600, goals: [{ k: 'find' }, { k: 'build' }], pay: [3, 8000] },
  { gap: 600, goals: [{ k: 'votes', n: 40 }], pay: [3, 10_000] },
  { gap: 420, goals: [{ k: 'doors' }, { k: 'votes', n: 52 }], pay: [4, 20_000] },
  { gap: 480, goals: [{ k: 'gym' }], pay: [0, 0] },
  { gap: 45, goals: [], pay: [0, 0] },
  { gap: 120, goals: [{ k: 'furn', n: 5 }], pay: [4, 15_000] },
  { gap: 480, goals: [], pay: [10, 80_000] },
];
export const BOOK_CH = BOOK.length;
export interface BookState {
  /** The chapter (1 to 7; 8: all told), when its scene comes, and whether it has come. */
  ch: number; at: number; told: boolean;
  /** Things found and servers built when the chapter began. */
  from: [number, number];
  /** Open days: votes they have won, how many there were, the day of the last one, and the one going on. */
  doors: number; days: number; last: number; open: { until: number; bad: number; n: number } | null;
  /** The voting machine in the gym: stars for the repair (0: still broken), and when whoever was sent will be done. */
  gym: number; sent: number;
  /** The votes for it in the end. */
  yes: number;
}
export const newBook = (time: number): BookState => ({ ch: 1, at: time + BOOK[0].gap, told: false, from: [0, 0], doors: 0, days: 0, last: -1, open: null, gym: 0, sent: 0, yes: 0 });
/** Has the second book begun, or could it? Only in a career that has seen its ending. */
export const bookReady = (s: SimState) => s.mode === 'career' && !!s.tale && s.stage > LAST_STAGE && !s.sandbox && !s.tale.wait.some((x) => (ENDINGS as readonly string[]).includes(x));
export const bookOf = (s: SimState): BookState | null => s.tale?.book ?? null;
/** The chapter whose scene has been seen and which has something to do now. */
export const chapterOn = (s: SimState): number => { const b = bookOf(s); return b && b.told && b.ch <= BOOK_CH && s.tale!.done.includes('b' + b.ch) ? b.ch : 0; };
export const bookDone = (s: SimState) => (bookOf(s)?.ch ?? 0) > BOOK_CH;

// ------------------------------------------------------------------------------------------------ who would vote for it

export type VoteId = 'rep' | 'cust' | 'clean' | 'calls' | 'team' | 'friends' | 'finds' | 'cosy' | 'cat' | 'green' | 'doors' | 'kolb' | 'sold';
/** The most each reason can bring, out of a hundred people in the gym. */
export const VOTE_MAX: Partial<Record<VoteId, number>> = { rep: 20, cust: 10, clean: 10, calls: 12, team: 8, friends: 10, finds: 8, cosy: 6, cat: 5, green: 5, doors: 18 };
/** What Kolb's posters cost, if he was warned loudly or finds out late, and the list that was once sold to him. */
export const KOLB_LOUD = -14, KOLB_QUIET = -7, KOLB_LIST = -6;
export function votesOf(s: SimState): { id: VoteId; n: number }[] {
  const f = s.tale?.f ?? {}, b = bookOf(s), top = (id: VoteId, n: number) => ({ id, n: Math.max(0, Math.min(VOTE_MAX[id] ?? 0, Math.floor(n + 1e-9))) });
  const mine = STAFF.filter((r) => s.staff[r.id]), mood = mine.length ? mine.reduce((a, r) => a + s.crew.m[r.id].mood, 0) / mine.length : 0;
  let days = 0; for (let h = s.stats.dayHist ?? 0; h; h >>= 1) days += h & 1;
  const list = [
    top('rep', s.rep / 5), top('cust', Object.values(s.contracts).filter((c) => c.up).length / 3), top('clean', days * 2), top('calls', (s.ring?.n ?? 0) * 2),
    top('team', mine.length + (mine.length && mood >= 60 ? 2 : 0) + (mine.length && mood >= 75 ? 2 : 0)), top('friends', heart(f) * 2), top('finds', s.finds.got.length / 2), top('cosy', allHearts(s)), top('cat', catHearts(s.cat.love)),
    top('green', (s.energy.greenShare >= 25 ? 2 : 0) + (s.energy.green ? 1 : 0) + (Object.values(s.power).some((p) => p.heatSale) ? 2 : 0)), top('doors', b?.doors ?? 0),
  ];
  if (s.tale?.done.includes('b2')) list.push({ id: 'kolb', n: f.loud ? KOLB_LOUD : KOLB_QUIET });
  if (f.sold) list.push({ id: 'sold', n: KOLB_LIST });
  return list;
}
export const votes = (s: SimState) => Math.max(0, Math.min(97, votesOf(s).reduce((a, x) => a + x.n, 0)));

// ------------------------------------------------------------------------------------------------------- the open day

/** An open day lasts four hours, from the morning on, once a day and three times at most. */
export const DOORS_LEN = 240, DOORS_FROM = 8 * 60, DOORS_TO = 17 * 60, DOORS_MAX = 3;
/** What sausages, T-shirts and signs cost. */
export const doorsCost = (s: SimState) => Math.round(Math.max(4000, s.rate * 1.2) / 100) * 100;
/** Why no open day can begin now, or null. */
export function doorsBad(s: SimState): string | null {
  const b = bookOf(s), ch = chapterOn(s), m = s.time % 1440;
  if (!b || ch < 2 || ch > 4) return 'bad_choice';
  if (b.open) return 'bk_now';
  if (b.days >= DOORS_MAX) return 'bk_enough';
  if (b.last === Math.floor(s.time / 1440)) return 'bk_today';
  if (m < DOORS_FROM || m > DOORS_TO) return 'bk_hours';
  return s.money < doorsCost(s) ? 'no_money' : null;
}
/** Something visitors would notice: parts that are broken, no power, a cooling unit that stands still. */
export const doorsMess = (s: SimState) => Object.values(s.incidents).some((i) => i.ph === 1 && i.k !== 'heat') || Object.values(s.rooms).some((r) => r.owned && ROOM[r.id].site === 'hq' && r.coolBad > 0);
/** Votes an open day brings: people who had heard of it come in greater numbers, a cosy house helps, faults do not. */
export function doorsVotes(s: SimState, o: { bad: number; n: number }): number {
  const base = 7 + (s.tale?.f.loud ? 3 : 0) + Math.min(2, Math.floor(allHearts(s) / 3));
  return Math.max(2, Math.round(base * (1 - 0.7 * (o.n ? o.bad / o.n : 0))));
}

// ----------------------------------------------------------------------------------------------------- goals and thanks

/** How long somebody from the team needs for the machine in the gym (they are not as quick as one is oneself). */
export const GYM_SENT = 150;
export function bookProgress(s: SimState, g: BookGoal): { cur: number; need: number; done: boolean } {
  const b = bookOf(s), of = (cur: number, need: number) => ({ cur: Math.max(0, Math.min(cur, need)), need, done: cur >= need });
  if (!b) return of(0, 1);
  switch (g.k) {
    // (Whoever has found everything already has something to show.)
    case 'find': return of(s.finds.got.length >= FINDS.length ? 1 : s.finds.got.length - b.from[0], 1);
    case 'build': return of(s.stats.built - b.from[1], 1);
    case 'votes': return of(votes(s), g.n);
    case 'doors': return of(b.days - (b.open ? 1 : 0), 1);
    case 'gym': return of(b.gym ? 1 : 0, 1);
    case 'furn': return of(Object.keys(s.furn).length, g.n);
  }
}
export const chapterPay = (s: SimState, ch: number) => { const [h, min] = BOOK[ch - 1].pay; return min ? Math.round(Math.max(min, s.rate * h) / 1000) * 1000 : 0; };
/** Whose house it is now: no more rent at the headquarters, or a whole town that recommends it. */
export const HOUSE_WORD = 1.04, NOA_JOBS = 1.15;
export const houseOwn = (s: SimState) => !!s.tale?.f.own;
export const housePay = (s: SimState) => (s.tale?.f.share ? HOUSE_WORD : 1);
/** Noa helps with setting up servers. */
export const noaFast = (s: SimState) => (bookDone(s) ? NOA_JOBS : 1);
/** The rent of a room per day, for whoever still pays any. */
export const roomRent = (s: SimState, id: keyof typeof ROOM) => (houseOwn(s) && ROOM[id].site === 'hq' ? 0 : ROOM[id].rent);
/** A saved book that makes sense. */
export const bookValid = (b: unknown): b is BookState => {
  const x = b as BookState; return !!x && typeof x === 'object' && [x.ch, x.at, x.doors, x.days, x.last, x.gym, x.sent, x.yes].every(Number.isFinite) && x.ch >= 1 && x.ch <= BOOK_CH + 1 && Array.isArray(x.from) && x.from.length === 2 && x.from.every(Number.isFinite)
    && typeof x.told === 'boolean' && (x.open === null || (!!x.open && [x.open.until, x.open.bad, x.open.n].every(Number.isFinite)));
};
