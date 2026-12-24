// A duel in the time travel: two people play the same chapter with the same seed, each in a room of their own. Nobody
// sends a picture or a score: what travels is only what the hands do, with the number of the step it was done in. Both
// sides work out both rooms from that, so everybody sees the other one play, and a score cannot simply be claimed.
import { ERA_BY_ID, newEra, type EraGame, type EraId } from './era';

/** Seconds in one step of a duel. Both sides count the same steps, however fast their screens are. */
export const DUEL_STEP = 1 / 60;
/** One thing the hands did: the step, and a direction (s), a thing to go to (g), a place to walk to (w), or "use" (a). */
export type DuelIn = [n: number, k: 's' | 'w', x: number, z: number] | [n: number, k: 'g', id: string] | [n: number, k: 'a'];

/** One of the two rooms. Things done are put in with their step and happen when the clock gets there. */
export class DuelRun {
  readonly g: EraGame;
  /** Steps done so far. */
  n = 0;
  log: DuelIn[] = [];
  private at = 0;
  constructor(readonly id: EraId, readonly seed: number) { this.g = newEra(id, seed); }
  steer(x: number, z: number) { this.log.push([this.n, 's', Math.sign(x), Math.sign(z)]); }
  goto(id: string) { this.log.push([this.n, 'g', id]); }
  walk(x: number, z: number) { this.log.push([this.n, 'w', Math.round(x), Math.round(z)]); }
  use() { this.log.push([this.n, 'a']); }
  /** Plays on until this many steps are done. */
  to(n: number) {
    while (this.n < n && !this.g.over) {
      for (; this.at < this.log.length && this.log[this.at][0] <= this.n; this.at++) {
        const i = this.log[this.at];
        if (i[1] === 's') this.g.steer(i[2], i[3]); else if (i[1] === 'w') this.g.walkTo(i[2], i[3]); else if (i[1] === 'g') this.g.goto(i[2]); else this.g.act();
      }
      this.g.step(DUEL_STEP); this.n++;
    }
  }
}
/** The most steps a round can take, with the minute after midnight in 1999. */
export const duelLen = (id: EraId) => Math.ceil((ERA_BY_ID[id].len + 20) / DUEL_STEP);

/** What one side tells the other in round `r`: from entry `i` on the hands did `l`, and `n` steps are done; `s`: the final
 *  score. `h`: how many entries of the other's it has, and `g`: that it knows the other's final score. Everything not
 *  confirmed that way is simply told again, so nothing is lost with a broken line. */
export interface DuelNews { r: number; i: number; l: DuelIn[]; n: number; h: number; s?: number; g?: boolean }
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** Checks what came over the line; null: not something a duel can use. */
export function readDuelNews(v: unknown, id: EraId): DuelNews | null {
  const m = v as DuelNews;
  if (!m || typeof m !== 'object' || !num(m.r, 0, 1e6) || !num(m.i, 0, 20_000) || !num(m.n, 0, duelLen(id)) || !num(m.h, 0, 20_000) || !Array.isArray(m.l) || m.l.length > 20_000 || (m.s !== undefined && !num(m.s, 0, 1e6))) return null;
  for (const x of m.l) if (!Array.isArray(x) || !num(x[0], 0, duelLen(id)) || !(x[1] === 'a' || (x[1] === 'g' && typeof x[2] === 'string' && x[2].length < 9) || ((x[1] === 's' || x[1] === 'w') && num(x[2], -999, 999) && num(x[3], -999, 999)))) return null;
  return { r: m.r, i: m.i, l: m.l, n: m.n, h: m.h, ...(m.s === undefined ? {} : { s: m.s }), ...(m.g === true ? { g: true } : {}) };
}
/** Adds news to the picture one has of the other room. False: something before it is missing, and it will be told again. */
export function hearDuel(run: DuelRun, m: DuelNews): boolean {
  if (m.i > run.log.length) return false;
  for (const x of m.l.slice(run.log.length - m.i)) run.log.push(x);
  return true;
}

// ------------------------------------------------------------------------------------------------ playing against the machine

export type DuelFoe = 'kim' | 'vale' | 'kolb';
/** The three from the story one can challenge: seconds before every move, and how often they do something pointless. */
export const DUEL_FOES: { id: DuelFoe; think: number; slip: number }[] = [
  { id: 'kim', think: 2.7, slip: 0.22 },
  { id: 'vale', think: 1.5, slip: 0.1 },
  { id: 'kolb', think: 0.75, slip: 0.03 },
];
/** Plays a room by the game's own advice, as fast and as carefully as the person can. */
export class DuelBot {
  private wait = 1.4;
  private r: number;
  constructor(readonly run: DuelRun, readonly foe: (typeof DUEL_FOES)[number], seed: number) { this.r = (Math.floor(seed) % 2147483646) + 1; }
  private rnd() { this.r = (this.r * 16807) % 2147483647; return this.r / 2147483647; }
  /** Plays on until this many steps are done. */
  to(n: number) {
    const { run, foe } = this;
    while (run.n < n && !run.g.over) {
      run.to(run.n + 3);
      if (run.g.busy || run.g.heading || (this.wait -= 3 * DUEL_STEP) > 0) continue;
      const a = this.rnd() < foe.slip ? run.g.stations[Math.floor(this.rnd() * run.g.stations.length)].id : run.g.advise();
      if (a) run.goto(a);
      this.wait = foe.think * (0.6 + 0.8 * this.rnd());
    }
  }
}

// ------------------------------------------------------------------------------------------------ codes and messages

/** Duels share the invite links with the co-op rooms; the letters in front tell them apart. */
export const DUEL_PRE = 'DU-';
export const isDuelCode = (c: string) => c.startsWith(DUEL_PRE);
/** What the server says about a duel: who is there, who is ready, and which round it is. */
export interface DuelState { code: string; id: EraId; you: 0 | 1; names: [string, string]; on: [boolean, boolean]; ready: [boolean, boolean]; round: number; /** Is a round being played? */ live: boolean; seed: number }
