// The high-score lists: what is reported to Toki, and when.
import { describe, expect, it } from 'vitest';
import { C, LAST_STAGE, type Ledger, type SimState } from '@dcs/shared';
import { BOARD_CAREER_DAYS, BOARD_ENDLESS, BOARD_TODAY, Scores, dayProfit, type Records } from '../client/src/scores';

const ledger = (day: number, inc = 0, costs = 0, buy = 0): Ledger => ({ day, inc, power: costs, rent: 0, fees: 0, pen: 0, buy });
/** Only what the score watch reads. */
const state = (mode: SimState['mode'], prev: Ledger, stage = 1, time = (prev.day + 1) * C.DAY + 5): SimState =>
  ({ mode, ledgerPrev: prev, ledger: ledger(prev.day + 1), stage, time }) as unknown as SimState;

function setup() {
  const sent: [number, string | undefined][] = [];
  let rec: Records = {};
  const scores = new Scores((n, board) => sent.push([n, board]), { load: () => JSON.parse(JSON.stringify(rec)), save: (r) => { rec = r; } });
  return { scores, sent, records: () => rec };
}

describe('high scores', () => {
  it('counts what a day earned by running, without purchases', () => {
    expect(dayProfit({ day: 3, inc: 1000, power: 100, rent: 50, fees: 20, pen: 30, buy: 5000 })).toBe(800);
  });

  it('reports each finished career day to the main list and tells about records only', () => {
    const { scores, sent, records } = setup(), game = {};
    expect(scores.watch(game, state('career', ledger(-1)))).toEqual([]);
    expect(scores.watch(game, state('career', ledger(-1)))).toEqual([]);
    expect(scores.watch(game, state('career', ledger(0, 900.4, 100)))).toEqual([{ k: 'profit', n: 800, day: 1 }]);
    // The same day is not reported twice.
    expect(scores.watch(game, state('career', ledger(0, 900.4, 100)))).toEqual([]);
    // A weaker day still goes to Toki (for the list of the week) but is no record.
    expect(scores.watch(game, state('career', ledger(1, 500, 100)))).toEqual([]);
    expect(scores.watch(game, state('career', ledger(2, 2000, 100)))).toEqual([{ k: 'profit', n: 1900, day: 3 }]);
    expect(sent).toEqual([[800, undefined], [400, undefined], [1900, undefined]]);
    expect(records()).toEqual({ career: { n: 1900, day: 3 } });
  });

  it('keeps endless games on their own list and leaves the tutorial out', () => {
    const { scores, sent, records } = setup(), game = {};
    scores.watch(game, state('endless', ledger(4)));
    expect(scores.watch(game, state('endless', ledger(5, 700)))).toEqual([{ k: 'profit', n: 700, day: 6 }]);
    const tut = {};
    scores.watch(tut, state('tutorial', ledger(-1)));
    expect(scores.watch(tut, state('tutorial', ledger(0, 700)))).toEqual([]);
    expect(sent).toEqual([[700, BOARD_ENDLESS]]);
    expect(records()).toEqual({ endless: { n: 700, day: 6 } });
  });

  it('does not report a day without profit', () => {
    const { scores, sent } = setup(), game = {};
    scores.watch(game, state('career', ledger(-1)));
    expect(scores.watch(game, state('career', ledger(0, 100, 400)))).toEqual([]);
    expect(scores.watch(game, state('career', ledger(1, 0, 0)))).toEqual([]);
    expect(sent).toEqual([]);
  });

  it('does not report again what ended before a game was loaded', () => {
    const { scores, sent } = setup();
    const a = {}, b = {};
    scores.watch(a, state('career', ledger(6, 5000)));
    // Loading the same save again: day 7 has ended long ago.
    expect(scores.watch(b, state('career', ledger(6, 5000)))).toEqual([]);
    expect(scores.watch(b, state('career', ledger(6, 5000)))).toEqual([]);
    expect(sent).toEqual([]);
    // A room restored from an older copy goes back in time; the days after it count again.
    scores.watch(b, state('career', ledger(4, 100)));
    expect(scores.watch(b, state('career', ledger(5, 300)))).toEqual([{ k: 'profit', n: 300, day: 6 }]);
    expect(sent).toEqual([[300, undefined]]);
  });

  it('reports the days a whole career took, fewer being better', () => {
    const { scores, sent, records } = setup(), game = {};
    scores.watch(game, state('career', ledger(8), LAST_STAGE, 9 * C.DAY + 100));
    expect(scores.watch(game, state('career', ledger(8), LAST_STAGE + 1, 9 * C.DAY + 200))).toEqual([{ k: 'career', days: 10, best: true }]);
    expect(scores.watch(game, state('career', ledger(8), LAST_STAGE + 1, 9 * C.DAY + 300))).toEqual([]);
    // A slower second career is reported but is no record; a finished career that is loaded is not reported.
    const slow = {};
    scores.watch(slow, state('career', ledger(20), LAST_STAGE, 21 * C.DAY + 1));
    expect(scores.watch(slow, state('career', ledger(20), LAST_STAGE + 1, 21 * C.DAY + 2))).toEqual([{ k: 'career', days: 22, best: false }]);
    const loaded = {};
    scores.watch(loaded, state('career', ledger(30), LAST_STAGE + 1, 31 * C.DAY));
    expect(scores.watch(loaded, state('career', ledger(30), LAST_STAGE + 1, 31 * C.DAY + 9))).toEqual([]);
    expect(sent).toEqual([[10, BOARD_CAREER_DAYS], [22, BOARD_CAREER_DAYS]]);
    expect(records()).toEqual({ days: 10 });
  });

  it('sends the daily challenge to the day list only on its own UTC day and keeps the best of the day', () => {
    const { scores, sent, records } = setup();
    const noon = Date.UTC(2026, 11, 20, 12), next = Date.UTC(2026, 11, 21, 0, 5);
    expect(scores.todayBest(noon)).toBeNull();
    expect(scores.today('2026-12-20', 4000, noon)).toEqual({ sent: true, best: true });
    expect(scores.today('2026-12-20', 3000, noon)).toEqual({ sent: true, best: false });
    expect(scores.todayBest(noon)).toBe(4000);
    // A save of yesterday's challenge finished after midnight: not for today's list.
    expect(scores.today('2026-12-20', 9000, next)).toEqual({ sent: false, best: false });
    expect(scores.todayBest(next)).toBeNull();
    expect(sent).toEqual([[4000, BOARD_TODAY], [3000, BOARD_TODAY]]);
    expect(records().today).toEqual({ date: '2026-12-20', n: 4000 });
    expect(scores.today('2026-12-21', 1000, next)).toEqual({ sent: true, best: true });
    expect(records().today).toEqual({ date: '2026-12-21', n: 1000 });
  });
});
