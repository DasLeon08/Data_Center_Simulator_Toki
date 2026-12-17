// High-score lists on Toki. Every finished in-game day reports what the data center earned by running, and finishing
// the career reports how many days it took. Toki keeps each player's best result itself; the game only remembers
// the player's own records to show them.
import { C, LAST_STAGE, type Ledger, type SimState } from '@dcs/shared';
import { toki } from './toki';

/** Ids of the lists besides the main one, as they are named in toki.json. */
export const BOARD_ENDLESS = 'endless';
export const BOARD_CAREER_DAYS = 'career-days';

/** A best daily profit and the in-game day (as the clock shows it) that brought it. */
export interface Best { n: number; day: number }
/** The player's own records: best day in a career and in an endless game, fewest days for a whole career. */
export interface Records { career?: Best; endless?: Best; days?: number }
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
