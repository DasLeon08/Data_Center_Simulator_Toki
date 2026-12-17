// Daily tasks: three small goals each game day, each with a reward, and a bonus for all three.
import { RESEARCH } from './career';
import { C } from './catalog';
import { rnd } from './gen';
import type { Daily, DailyKind, DailyTask, SimState } from './types';

/** Daily tasks count in endless mode and in the career from stage 2. */
export function dailyOpen(s: SimState): boolean {
  return s.mode === 'endless' || (s.mode === 'career' && s.stage >= C.DAILY_STAGE);
}

const running = (s: SimState) => Object.values(s.servers).filter((v) => v.pw === 'on').length;
const serving = (s: SimState) => Object.values(s.contracts).filter((c) => c.up).length;
const stock = (s: SimState) => Object.values(s.inv).reduce((a, n) => a + (n > 0 ? n : 0), 0);

/** The counter a task watches; progress is its rise since the task was made. */
function counter(s: SimState, k: DailyKind): number {
  switch (k) {
    case 'swap': return s.stats.swaps + (s.stats.rswaps ?? 0);
    case 'accept': return s.stats.accepted ?? 0;
    case 'build': return s.stats.built;
    case 'research': return s.research.done.length;
    case 'sell': return s.stats.sold ?? 0;
    // The time of the last SLA breach: the day stays clean while it does not change.
    case 'clean': return s.stats.cleanAt;
    default: return 0;
  }
}

/** Current progress of a task. */
export function dailyProgress(s: SimState, d: Daily, task: DailyTask): { cur: number; need: number; done: boolean } {
  if (task.done) return { cur: task.need, need: task.need, done: true };
  let cur = 0;
  switch (task.k) {
    case 'earn': cur = Math.floor(s.ledger.day === d.day ? s.ledger.inc : 0); break;
    case 'ai': cur = Math.floor(s.ai.users); break;
    case 'online': cur = running(s); break;
    // A clean day is decided at midnight; until then it shows whether it still holds.
    case 'clean': cur = 0; break;
    default: cur = counter(s, task.k) - task.base;
  }
  return { cur: Math.max(0, Math.min(cur, task.need)), need: task.need, done: cur >= task.need };
}

/** True while a clean-day task can still succeed. */
export const cleanHolds = (s: SimState, task: DailyTask) => s.stats.cleanAt === task.base;

/** Today's three tasks, drawn from what makes sense for this data center. */
export function makeDaily(s: SimState, day: number): Daily {
  const pool: [DailyKind, number][] = [];
  const on = running(s);
  const yesterday = s.ledgerPrev?.inc ?? 0;
  pool.push(['earn', Math.max(300, Math.round(Math.max(yesterday * 1.05, s.rate * 18) / 50) * 50)]);
  pool.push(['accept', 1 + Math.floor(rnd(s) * 3)]);
  pool.push(['build', 1]);
  pool.push(['online', on + 1 + Math.floor(rnd(s) * 2)]);
  if (on >= 8 && s.diff > 0) pool.push(['swap', 1]);
  if (RESEARCH.some((r) => !s.research.done.includes(r.id) && r.req.every((q) => s.research.done.includes(q)) && (s.mode !== 'career' || r.stage <= s.stage))) pool.push(['research', 1]);
  if (stock(s) >= 2) pool.push(['sell', 2]);
  if (serving(s) >= 2) pool.push(['clean', 1]);
  if (s.ai.live > 0) pool.push(['ai', Math.round(s.ai.users * 1.15 + 20)]);
  const tasks: DailyTask[] = [];
  while (tasks.length < 3 && pool.length) {
    const [k, need] = pool.splice(Math.floor(rnd(s) * pool.length), 1)[0];
    tasks.push({ k, need, base: counter(s, k), done: false });
  }
  const rate = Math.max(s.rate, yesterday / 24, 20);
  return { day, tasks, reward: Math.max(200, Math.round(rate / 10) * 10), all: false };
}
