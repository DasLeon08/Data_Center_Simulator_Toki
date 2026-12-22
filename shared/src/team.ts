// Team jobs: tasks that only two or more people can do together. They are offered in co-op rooms while at least two are
// online, one at a time, and nobody has to take them. Three kinds, and each asks for something else: carrying something
// heavy through the doors in step, standing on marked spots at the same moment, and passing a server on from hand to
// hand. Every few finished jobs make the team better attuned, and that pays a little on every contract.
import type { SimState, TeamJob, TeamKind, TeamState } from './types';

export const TEAM_KINDS: TeamKind[] = ['heavy', 'sync', 'relay'];
/** The first offer comes a little after two people play, the next ones after a pause; an offer waits this long for an
 *  answer, and somebody who asks for a job can do so again after a short rest (all in game minutes, which are seconds). */
export const TEAM_FIRST = 90, TEAM_GAP = 480, TEAM_WAIT = 120, TEAM_REST = 180;
/** How long a job may take, and how fast it has to be for the bonus. */
export const JOB_TIME: Record<TeamKind, number> = { heavy: 200, sync: 180, relay: 600 };
export const TEAM_FAST = 0.5, TEAM_FAST_PAY = 1.5;
/** Somebody alone in the room for this long (a lost connection) ends the job without blame. */
export const TEAM_ALONE = 40;
/** Carrying: both hold on within this reach of the load; it slips when they drift this far apart; it is there when it
 *  comes this close to the mark. Both walk at this share of their pace, and whoever holds it alone hardly moves. */
export const HEAVY_REACH = 1.7, HEAVY_APART = 2.9, HEAVY_GOAL = 0.9, HEAVY_WALK = 0.6, HEAVY_ALONE = 0.12;
/** Spots: so many rounds, everybody has to stand this long at the same time, and this close. */
export const SYNC_ROUNDS = 4, SYNC_HOLD = 3, SYNC_NEAR = 0.7;
/** The reward: hours of income, at least this much, and the reputation. */
export const TEAM_HOURS = 1, TEAM_MIN = 600, TEAM_REP = 1;
/** Finished jobs needed for each level of an attuned team, and what each level pays more on every contract while two or
 *  more play. */
export const TEAM_LEVELS = [1, 3, 6, 10, 15], TEAM_PAY = 0.02;

export const newTeam = (): TeamState => ({ n: 0, next: 0, asked: 0, cur: null, done: { heavy: 0, sync: 0, relay: 0 } });

export const teamOnline = (s: SimState) => Object.values(s.players).filter((p) => p.on);
export const teamLevel = (s: SimState) => TEAM_LEVELS.filter((n) => (s.team?.n ?? 0) >= n).length;
/** What an attuned team adds to every payment: nothing for somebody who plays alone. */
export const teamPay = (s: SimState) => (s.team?.n && teamOnline(s).length >= 2 ? 1 + TEAM_PAY * teamLevel(s) : 1);
export const teamReward = (s: SimState, fast = false) => Math.round((Math.max(TEAM_MIN, s.rate * TEAM_HOURS) * (fast ? TEAM_FAST_PAY : 1)) / 50) * 50;

/** Where the heavy load can go: a mark in every room of the headquarters, the farthest one last. */
const GOALS: [string, number, number][] = [['roomA', 16, 3.5], ['roomB', 8.2, 12], ['hall', 26.6, 12.2]];
export const HEAVY_START = { x: 2.6, z: 5.3 };
/** Free spots of the headquarters to stand on, by room. */
const SPOTS: [string, number, number][] = [
  ['closet', 3.6, 2.3], ['closet', 2.6, 5.4], ['closet', 5.8, 4.4], ['roomA', 8.2, 3.5], ['roomA', 12.4, 3.5], ['roomA', 16, 2.6], ['roomB', 2.6, 9.4], ['roomB', 2.6, 14.6], ['roomB', 8.6, 12],
  ['hall', 13.4, 12.2], ['hall', 19, 12.2], ['hall', 26.6, 9], ['hall', 26.6, 19], ['hall', 19, 17.3], ['office', 24, 5],
];
const own = (s: SimState, room: string) => !!s.rooms[room]?.owned;
export const heavyGoal = (s: SimState) => { const g = GOALS.filter(([r]) => own(s, r)).at(-1); return g ? { x: g[1], z: g[2] } : null; };
/** For tests: every place a job sends people to. */
export const teamPlaces = () => [...GOALS, ...SPOTS, ['closet', HEAVY_START.x, HEAVY_START.z] as [string, number, number]];

const apart = (p: { x: number; z: number }, all: { x: number; z: number }[]) => (all.length ? Math.min(...all.map((o) => Math.hypot(o.x - p.x, o.z - p.z))) : 0);
/** Spots for one round: one per person, well apart, never one of the round before. */
export function syncSpots(s: SimState, n: number, rand: () => number, before: { x: number; z: number }[] = []): { x: number; z: number }[] {
  const free = SPOTS.filter(([r, x, z]) => own(s, r) && !before.some((b) => b.x === x && b.z === z)).map(([, x, z]) => ({ x, z }));
  const out: { x: number; z: number }[] = [];
  while (out.length < n && free.length) {
    // Of three drawn at random the one farthest from those already taken: near ones would be no reason to share.
    const pick = [0, 1, 2].map(() => free[Math.floor(rand() * free.length)]).sort((a, b) => apart(b, out) - apart(a, out))[0];
    out.push(pick); free.splice(free.indexOf(pick), 1);
  }
  return out;
}

/** Which kinds make sense now: carrying needs another room to go to, the spots need enough rooms. */
export function teamKinds(s: SimState): TeamKind[] {
  const spots = SPOTS.filter(([r]) => own(s, r)).length;
  return TEAM_KINDS.filter((k) => (k === 'heavy' ? !!heavyGoal(s) : k === 'sync' ? spots >= teamOnline(s).length * 2 : true));
}
/** Offered at all? Not in the tutorial, in scenarios, puzzles and the sandbox, and only with two people. */
export const teamOpen = (s: SimState) => s.mode !== 'tutorial' && !s.scenario && !s.sandbox && !(s.puzzle && !s.puzzle.done) && teamOnline(s).length >= 2;

/** The server that has come furthest in the relay: how many of its three steps are done by changing hands. */
export function relayBest(j: TeamJob): { id: string; b?: string; r?: string; c?: string } | null {
  const steps = (v: { b?: string; r?: string; c?: string }) => (v.b ? 1 : 0) + (v.r ? 1 : 0) + (v.c ? 1 : 0);
  return Object.entries(j.by ?? {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => steps(b) - steps(a))[0] ?? null;
}
/** Passed on properly: whoever racks it is not the one who built it, and whoever cables it not the one who racked it. */
export const relayOk = (v: { b?: string; r?: string; c?: string }) => !!v.b && !!v.r && !!v.c && v.b !== v.r && v.r !== v.c;
