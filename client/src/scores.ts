// High-score lists on Toki. Every finished in-game day reports what the data center earned by running, and finishing
// the career reports how many days it took. Toki keeps each player's best result itself; the game only remembers
// the player's own records to show them.
import { C, LAST_STAGE, dayBefore, todayKey, type Ledger, type SimState } from '@dcs/shared';
import { toki } from './toki';

/** Ids of the lists besides the main one, as they are named in toki.json. */
export const BOARD_ENDLESS = 'endless';
export const BOARD_CAREER_DAYS = 'career-days';
/** The daily challenge: a list with "Today" on Toki (day_list in toki.json). */
export const BOARD_TODAY = 'today';
/** The daily build puzzle: CHF spent, lower is better (a day list on Toki). */
export const BOARD_PUZZLE = 'puzzle-day';

/** The storm watch: points of one round. */
export const BOARD_WATCH = 'storm';
/** The endless duty at the firewall: points of one duty. */
export const BOARD_GATE = 'firewall';
/** The service call of the day: the time it took, less is better (a day list on Toki, in milliseconds). */
export const BOARD_CALL = 'call-day';

/** A best daily profit and the in-game day (as the clock shows it) that brought it. */
export interface Best { n: number; day: number }
/** The player's own records: best day in a career and in an endless game, fewest days for a whole career. */
export interface Records { /** The service call of the day: its date, the best time in seconds, its stars, and how many days in a row. */ call?: { date: string; time: number; stars: number; row: number }; /** The best endless duty at the firewall. */ gate?: number; career?: Best; endless?: Best; days?: number; /** The best points of the daily challenge, for its date. */ today?: { date: string; n: number }; /** The lowest spending of the daily puzzle, for its date. */ pday?: { date: string; n: number }; /** The best storm watch: points and the storm it ended in. */ watch?: { n: number; storm: number } }
/** Something worth telling the player: a new personal record. */
export type ScoreNews = { k: 'profit'; n: number; day: number } | { k: 'career'; days: number; best: boolean };

/**
 * What a day earned by running the data center: income minus power, rent, fees and penalties.
 * Purchases are investments and stay out, so that a day on which the player expands does not count against them.
 */
export const dayProfit = (l: Ledger): number => l.inc - l.power - l.rent - l.fees - l.pen - (l.wage ?? 0);

export interface RecordStore { load(): Records; save(r: Records): void }

const KEY = 'dcs.records';
const browserStore: RecordStore = {
  load() {
    try { const r = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return r && typeof r === 'object' ? r : {}; } catch { return {}; }
  },
  save(r) {
    try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* private mode: the lists on Toki still get the score */ }
  },
};

export class Scores {
  private game: unknown = null;
  private day = -1;
  private stage = 0;

  constructor(
    private submit: (n: number, board?: string) => void = (n, board) => toki.score(n, board),
    private store: RecordStore = browserStore,
  ) {}

  records(): Records { return this.store.load(); }

  /** The best points of today's challenge on this device, or null when it was not played today. */
  todayBest(now = Date.now()): number | null {
    const r = this.store.load().today;
    return r && r.date === todayKey(now) ? r.n : null;
  }

  /**
   * The daily challenge of `date` ended with `n` points: sent to Toki's day list only while it is still that day
   * (a saved game from yesterday does not count for today), and kept when it beats today's best.
   */
  today(date: string, n: number, now = Date.now()): { sent: boolean; best: boolean } {
    if (date !== todayKey(now)) return { sent: false, best: false };
    this.submit(n, BOARD_TODAY);
    const rec = this.store.load();
    const best = !rec.today || rec.today.date !== date || n > rec.today.n;
    if (best) { rec.today = { date, n }; this.store.save(rec); }
    return { sent: true, best };
  }

  /** The best storm watch on this device. */
  watchBest(): { n: number; storm: number } | null { return this.store.load().watch ?? null; }
  /** A storm watch ended with `n` points in storm `storm`: sent to Toki, kept when it beats the best. */
  watchDone(n: number, storm: number): { sent: boolean; best: boolean } {
    if (!(n > 0)) return { sent: false, best: false };
    this.submit(n, BOARD_WATCH);
    const rec = this.store.load(), best = n > (rec.watch?.n ?? 0);
    if (best) { rec.watch = { n, storm }; this.store.save(rec); }
    return { sent: true, best };
  }

  /** Today's service call on this device (null: not done yet today), and how many days in a row it was done. */
  callDay(now = Date.now()): { best: { time: number; stars: number } | null; row: number } {
    const r = this.store.load().call, today = todayKey(now); if (!r) return { best: null, row: 0 };
    return r.date === today ? { best: { time: r.time, stars: r.stars }, row: r.row } : { best: null, row: r.date === dayBefore(today) ? r.row : 0 };
  }
  /** The call of `date` done in `time` seconds: sent to Toki while it is still that day, kept when faster; each day makes the row longer. */
  callDayDone(date: string, time: number, stars: number, now = Date.now()): { sent: boolean; best: boolean; row: number } {
    if (date !== todayKey(now) || !(time > 0)) return { sent: false, best: false, row: 0 };
    this.submit(Math.round(time * 1000), BOARD_CALL);
    const rec = this.store.load(), r = rec.call, same = r?.date === date, best = !same || time < r!.time, row = same ? r!.row : r?.date === dayBefore(date) ? r.row + 1 : 1;
    if (best) { rec.call = { date, time, stars, row }; this.store.save(rec); }
    return { sent: true, best, row };
  }

  /** The best endless duty at the firewall on this device. */
  gateBest(): number | null { return this.store.load().gate ?? null; }
  /** An endless duty ended with `n` points: sent to Toki, kept when it beats the best. */
  gateDone(n: number): { sent: boolean; best: boolean } {
    if (!(n > 0)) return { sent: false, best: false };
    this.submit(n, BOARD_GATE);
    const rec = this.store.load(), best = n > (rec.gate ?? 0);
    if (best) { rec.gate = n; this.store.save(rec); }
    return { sent: true, best };
  }

  /** The lowest spending of today's puzzle on this device, or null when it was not solved today. */
  puzzleDayBest(now = Date.now()): number | null {
    const r = this.store.load().pday;
    return r && r.date === todayKey(now) ? r.n : null;
  }

  /** Today's puzzle solved with `n` CHF spent: sent to Toki's day list while it is still that day, kept when lower. */
  puzzleDay(date: string, n: number, now = Date.now()): { sent: boolean; best: boolean } {
    if (date !== todayKey(now)) return { sent: false, best: false };
    this.submit(n, BOARD_PUZZLE);
    const rec = this.store.load();
    const best = !rec.pday || rec.pday.date !== date || n < rec.pday.n;
    if (best) { rec.pday = { date, n }; this.store.save(rec); }
    return { sent: true, best };
  }

  /**
   * Looks at the running game and reports what has just been achieved. `game` tells games apart: a new or loaded game
   * starts the watch afresh, so that a day which ended before loading is not reported a second time.
   */
  watch(game: unknown, s: SimState): ScoreNews[] {
    const news: ScoreNews[] = [];
    if (game !== this.game) { this.game = game; this.day = s.ledgerPrev.day; this.stage = s.stage; return news; }
    // Tutorial, sandbox and scenarios do not count for the leaderboards.
    if (s.mode === 'tutorial' || s.sandbox || s.scenario) return news;
    // A co-op room that was restored from an older copy goes back in time: follow it.
    if (s.ledgerPrev.day < this.day) this.day = s.ledgerPrev.day;
    if (s.ledgerPrev.day > this.day) {
      this.day = s.ledgerPrev.day;
      const n = Math.round(dayProfit(s.ledgerPrev));
      if (n > 0) {
        const endless = s.mode === 'endless', key = endless ? 'endless' : 'career';
        this.submit(n, endless ? BOARD_ENDLESS : undefined);
        const rec = this.store.load();
        if (n > (rec[key]?.n ?? 0)) {
          rec[key] = { n, day: s.ledgerPrev.day + 1 };
          this.store.save(rec);
          news.push({ k: 'profit', n, day: s.ledgerPrev.day + 1 });
        }
      }
    }
    if (s.mode === 'career' && this.stage <= LAST_STAGE && s.stage > LAST_STAGE) {
      const days = Math.floor(s.time / C.DAY) + 1;
      this.submit(days, BOARD_CAREER_DAYS);
      const rec = this.store.load(), best = rec.days === undefined || days < rec.days;
      if (best) { rec.days = days; this.store.save(rec); }
      news.push({ k: 'career', days, best });
    }
    this.stage = s.stage;
    return news;
  }
}

export const scores = new Scores();
