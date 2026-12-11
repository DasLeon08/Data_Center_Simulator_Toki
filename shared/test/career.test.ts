// Balancing: an automatic player works through the career. The numbers it reaches guard the pacing.
import { describe, expect, it } from 'vitest';
import { LAST_STAGE, STAGES, Sim, goalProgress, newGame } from '../src/index';
import { Bot } from './bot';

/** BOT_DAYS, BOT_DIFF, BOT_SEED and BOT_TRACE change the run; --silent=false shows the report. */
declare const console: { log(...a: unknown[]): void };
declare const process: { env: Record<string, string | undefined> };
const ENV = process.env;

function play(diff: number, days: number, seed: number) {
  const s = newGame({ mode: 'career', diff, seed });
  const sim = new Sim(s);
  sim.addPlayer('p1', 'Bot');
  const bot = new Bot(sim);
  // BOT_EVENTS=16-19 prints what happened on these game days.
  const [from, to] = (ENV.BOT_EVENTS ?? '').split('-').map(Number);
  if (to) sim.emit = (e) => { const d = s.time / 1440; if (e.e === 'toast' && d >= from && d < to && !/^t\.(assigned|accepted|delivered|ordered|completed)$|^r\./.test(e.key)) console.log(`d${d.toFixed(2)} ${e.key} ${JSON.stringify(e.p ?? {})}`); };
  const reached: Record<number, number> = {};
  let lastStage = 1;
  const DT = 0.5;
  for (let t = 0; t < days * 1440; t += DT) {
    sim.step(DT);
    if (Math.floor(t / 4) !== Math.floor((t - DT) / 4)) bot.tick();
    if (s.stage !== lastStage) { lastStage = s.stage; reached[s.stage] = Math.round((s.time / 1440) * 10) / 10; }
    if (ENV.BOT_TRACE && Math.floor(t / 2880) !== Math.floor((t - DT) / 2880) && s.stage <= LAST_STAGE) {
      console.log(`d${Math.round(s.time / 1440)} stage ${s.stage} ` + STAGES[s.stage - 1].goals.map((g) => { const p = goalProgress(s, g); return `${g.k} ${p.cur}/${p.need}`; }).join(', ') + ` | money ${Math.round(s.money)} rate ${Math.round(s.rate)} rep ${Math.round(s.rep)} servers ${Object.keys(s.servers).length} lost ${s.stats.lost} ups ${s.power.hq.ups} it ${Math.round(s.power.hq.itLoad)}`);
    }
    if (s.stage > LAST_STAGE) break;
  }
  return { s, bot, reached };
}

describe('career pacing', () => {
  it('an automatic player finishes the career on normal difficulty in a sensible time', () => {
    const { s, bot, reached } = play(Number(ENV.BOT_DIFF) || 2, Number(ENV.BOT_DAYS) || 45, Number(ENV.BOT_SEED) || 11);
    const goals = s.stage <= LAST_STAGE ? STAGES[s.stage - 1].goals.map((g) => { const p = goalProgress(s, g); return `${g.k} ${p.cur}/${p.need}`; }) : [];
    console.log(JSON.stringify({
      diff: s.diff, day: Math.round(s.time / 144) / 10, stage: s.stage, reached, money: Math.round(s.money), loan: Math.round(s.loan), rep: Math.round(s.rep), rate: Math.round(s.rate),
      servers: Object.keys(s.servers).length, contracts: Object.keys(s.contracts).length, racks: Object.keys(s.racks).length, research: s.research.done.length,
      stats: s.stats, goals, refused: bot.refused,
    }));
    // The first server pays off quickly, the whole career takes many hours (one game day is 24 real minutes).
    expect(reached[2]).toBeLessThan(1.5);
    expect(reached[5]).toBeLessThan(9);
    expect(s.stage).toBe(LAST_STAGE + 1);
    const days = s.time / 1440;
    expect(days).toBeGreaterThan(12);
    expect(days).toBeLessThan(45);
    // Played carefully, hardly a customer is lost and nobody needs the bank at the end.
    expect(s.stats.lost).toBeLessThan(12);
    expect(s.loan).toBe(0);
    expect(s.stats.outOk).toBeGreaterThan(0);
    expect(s.stats.ddosOk).toBeGreaterThan(0);
  }, 600000);
});
