// Scenarios somebody has made: a start, a goal, a deadline and up to three rules of its own. They travel as a code.
// Whatever comes in from outside is checked here first. Rules hold while the scenario runs; once it is over, one can
// play on without them.
import { C } from './catalog';
import { fromB64, fromUtf8, toB64, utf8 } from './puzzles';
import { SCEN_REACH, SCEN_SVC } from './scenreach';
import type { Cmd, CustSvc, SimState } from './types';

export const SCEN_NAME = 26, SCEN_TEXT = 160, SCEN_RULES_MAX = 3, SCEN_DAYS: [number, number] = [1, 9];
export const SCEN_CAPS = [10_000, 25_000, 50_000, 80_000, 120_000, 180_000, 300_000] as const;
/** What is known at the start: nothing, the basics, or a good deal. */
export const SCEN_KNOW: string[][] = [[], ['cpu12', 'ram32', 'raid5'], ['cpu12', 'ram32', 'raid5', 'ssd', 'platform2', 'hddBig', 'net10', 'chassis4u', 'pdu2', 'cool2', 'monitor']];
/** Research without which a service could not be offered at all, or hardly. */
const FOCUS_NEEDS: Partial<Record<CustSvc, string[]>> = { db: ['ssd'], storage: ['hddBig'], backup: ['hddBig'], stream: ['net10'], gpu: ['cpu12', 'ram32', 'platform2', 'dual', 'chassis4u', 'pdu2', 'cool2', 'gpu'], bank: ['ssd', 'raid5', 'cpu12', 'ram32', 'platform2'], weather: ['cpu12', 'ram32', 'platform2', 'dual', 'pdu2', 'cool2'] };
export const SCEN_FOCUS: readonly CustSvc[] = ['web', 'mail', 'db', 'storage', 'backup', 'game', 'stream', 'gpu', 'weather', 'bank'];

/**
 * The goals. They are counted as in the scenarios of the game with the same id (`svc`: customers of the chosen
 * service). `steps`: what can be asked for; `min`: days it takes at least.
 */
export interface ScenGoal { id: string; steps: number[]; min?: number }
export const SCEN_GOALS: ScenGoal[] = [
  { id: 'contracts', steps: [3, 5, 8, 10, 12, 15, 20, 25, 30, 40] },
  { id: 'svc', steps: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20] },
  { id: 'midsize', steps: [2, 4, 6, 8, 10, 12, 15, 20] },
  { id: 'longterm', steps: [2, 3, 5, 7, 9, 12, 15] },
  { id: 'flawless', steps: [3, 5, 8, 10, 13, 16, 20], min: 3 },
  { id: 'mixed', steps: [2, 3, 4, 5, 6, 7] },
  { id: 'reviews', steps: [2, 4, 6, 8, 10, 15, 20], min: 3 },
  { id: 'deliver', steps: [2, 4, 6, 8, 10, 15, 20], min: 3 },
  { id: 'rush', steps: [50, 100, 200, 320, 500, 750, 1000, 1500] },
  { id: 'recordday', steps: [1000, 2500, 5000, 8000, 12_000, 17_000, 25_000] },
  { id: 'revenue', steps: [5000, 10_000, 20_000, 40_000, 70_000, 100_000, 150_000] },
  { id: 'reputation', steps: [20, 30, 40, 50, 60, 75] },
  { id: 'farm', steps: [5, 10, 15, 20, 30, 40] },
  { id: 'cores', steps: [40, 80, 120, 160, 220, 300, 400] },
  { id: 'datenflut', steps: [10, 20, 40, 60, 80, 120] },
  { id: 'traffic', steps: [200, 500, 1000, 1500, 2500, 4000] },
];
export const SCEN_GOAL: Record<string, ScenGoal> = Object.fromEntries(SCEN_GOALS.map((g) => [g.id, g]));

/** The rules, with what they add to how hard it is. The first two pairs exclude each other. */
export const SCEN_RULES = ['dear', 'cheap', 'poor', 'rich', 'heat', 'rooms', 'study', 'alone', 'cash', 'post', 'strict'] as const;
export type ScenRule = (typeof SCEN_RULES)[number];
const WEIGHT: Record<ScenRule, number> = { dear: 0.4, cheap: -0.2, poor: 0.6, rich: -0.4, heat: 0.3, rooms: 0.3, study: 0.3, alone: 0.2, cash: 0.2, post: 0.4, strict: 0.8 };
const OPPOSITE: Partial<Record<ScenRule, ScenRule>> = { dear: 'cheap', cheap: 'dear', poor: 'rich', rich: 'poor' };
export const scenOpposite = (r: ScenRule) => OPPOSITE[r] ?? null;
export const SCEN_DEAR = 1.6, SCEN_CHEAP = 0.5, SCEN_POOR = 0.8, SCEN_RICH = 1.2, SCEN_HEAT = 10;

export interface OwnScen {
  name: string; text: string;
  /** Index into SCEN_CAPS and SCEN_KNOW. */
  cap: number; know: number;
  /** Faults: 0 none to 3 many. */
  diff: number; days: number; season: number;
  /** The service many customers ask for; '' for all kinds. */
  focus: CustSvc | '';
  goal: string; need: number; rules: ScenRule[];
  /** Who made it or holds the best time, and that time in game minutes (none: nobody has done it yet). */
  by?: string; best?: number;
}

const line = (v: unknown, max: number) => (typeof v === 'string' ? [...v.replace(/[<>\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim() : '');
const whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
/** A sound scenario from whatever this is, or null. */
export function checkScen(v: unknown): OwnScen | null {
  const o = v as OwnScen; if (!o || typeof o !== 'object' || typeof o.goal !== 'string' || !Object.hasOwn(SCEN_GOAL, o.goal)) return null;
  const g = SCEN_GOAL[o.goal]; if (!whole(o.cap, 0, SCEN_CAPS.length - 1) || !whole(o.know, 0, SCEN_KNOW.length - 1) || !whole(o.diff, 0, 3) || !whole(o.season, 0, 3) || !whole(o.days, Math.max(SCEN_DAYS[0], g.min ?? 0), SCEN_DAYS[1]) || !whole(o.need, g.steps[0], g.steps[g.steps.length - 1])) return null;
  if (o.focus !== '' && !SCEN_FOCUS.includes(o.focus)) return null; if (g.id === 'svc' && !o.focus) return null;
  if (!Array.isArray(o.rules) || o.rules.length > SCEN_RULES_MAX || o.rules.some((r) => !SCEN_RULES.includes(r)) || new Set(o.rules).size !== o.rules.length || o.rules.some((r) => OPPOSITE[r] && o.rules.includes(OPPOSITE[r]!))) return null;
  const by = line(o.by, 16), best = Number(o.best);
  return { name: line(o.name, SCEN_NAME), text: line(o.text, SCEN_TEXT), cap: o.cap, know: o.know, diff: o.diff, days: o.days, season: o.season, focus: o.focus, goal: o.goal, need: o.need, rules: SCEN_RULES.filter((r) => o.rules.includes(r)), ...(by ? { by } : {}), ...(Number.isFinite(best) && best >= 1 && best <= o.days * C.DAY ? { best: Math.round(best) } : {}) };
}
/** What makes two scenarios the same, whoever has done them in whatever time. */
export const scenKey = (o: OwnScen) => JSON.stringify([o.name, o.text, o.cap, o.know, o.diff, o.days, o.season, o.focus, o.goal, o.need, o.rules]);
/** Goals a focus on certain customers helps with. */
const BOOST: Record<string, Partial<Record<CustSvc, number>>> = { traffic: { stream: 2, weather: 2 }, datenflut: { storage: 2, backup: 2.5 } };
/** What a practised player gets done with this start in this time, without any rules. */
export function scenReach(o: Pick<OwnScen, 'goal' | 'cap' | 'know' | 'days' | 'focus'>): number {
  const at = (l: number[]) => (o.days > l.length ? l[l.length - 1] * 1.1 : l[o.days - 1]), rows = o.goal === 'svc' ? SCEN_SVC[o.focus || 'web'] : o.know === 2 ? [SCEN_REACH[o.goal][1], SCEN_REACH[o.goal][3]] : [SCEN_REACH[o.goal][0], SCEN_REACH[o.goal][2]];
  const a = at(rows[0]), b = at(rows[1]), n = (o.cap < 3 ? a : o.cap === 3 ? Math.sqrt(a * b) : b) * (o.focus ? BOOST[o.goal]?.[o.focus] ?? 1 : 1);
  return n < 100 ? Math.round(n) : Math.round(n / 10 ** (String(Math.round(n)).length - 2)) * 10 ** (String(Math.round(n)).length - 2);
}
/** How hard it looks, 1 to 5: what is asked for against what a practised player gets done, the faults and the rules. */
export const scenLevel = (o: OwnScen): number => Math.max(1, Math.min(5, Math.round(3 + 1.9 * Math.log2(o.need / Math.max(0.1, scenReach(o) * 0.72)) + (o.diff - 1) * 0.25 + o.rules.reduce((a, r) => a + WEIGHT[r], 0))));

/** Whether a rule holds right now. */
export const scenRule = (s: SimState, r: ScenRule): boolean => { const c = s.scenario; return !!c?.own && !c.done && !c.failed && c.own.rules.includes(r); };
/** Whether a rule of the scenario forbids this. */
export function scenLock(s: SimState, cmd: Cmd): boolean {
  if (!s.scenario?.own) return false;
  switch (cmd.c) {
    case 'buyRoom': return scenRule(s, 'rooms');
    case 'research': return scenRule(s, 'study');
    case 'hire': return cmd.on === true && scenRule(s, 'alone');
    case 'buyRobot': return scenRule(s, 'alone');
    case 'loan': return cmd.a === 'take' && scenRule(s, 'cash');
    case 'order': return cmd.express === true && scenRule(s, 'post');
    default: return false;
  }
}
/** Game minutes since a scenario began. */
export const scenTime = (s: SimState) => (s.scenario?.own ? Math.round(s.time - (s.scenario.until - s.scenario.own.days * C.DAY)) : 0);

/** Sets up a new game for one (called by newGame). */
export function applyScen(s: SimState, o: OwnScen) {
  s.money = SCEN_CAPS[o.cap]; s.diff = o.diff;
  for (const r of [...SCEN_KNOW[o.know], ...(o.focus ? FOCUS_NEEDS[o.focus] ?? [] : [])]) if (!s.research.done.includes(r)) s.research.done.push(r);
  if (o.focus === 'bank') s.security.sub = true;
  s.time += o.season * C.SEASON_DAYS * C.DAY; s.stats.cleanAt = s.time; s.ledger.day = Math.floor(s.time / C.DAY);
  const until = s.time + o.days * C.DAY, mod = (k: 'kwh' | 'pay', v: number) => s.mods.push({ k, v, until, from: s.time });
  if (o.rules.includes('dear')) mod('kwh', SCEN_DEAR); if (o.rules.includes('cheap')) mod('kwh', SCEN_CHEAP);
  if (o.rules.includes('poor')) mod('pay', SCEN_POOR); if (o.rules.includes('rich')) mod('pay', SCEN_RICH);
  s.scenario = { id: 'own', until, done: false, failed: false, own: o, ...(o.focus ? { focus: o.focus } : {}) };
}

/** One drawn by lot: always playable, and neither a gift nor hopeless. */
export function randomScen(seed: number): OwnScen {
  let x = (seed | 0) || 7; const r = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }, of = <T>(l: readonly T[]) => l[Math.floor(r() * l.length)];
  for (let i = 0; i < 400; i++) {
    const g = of(SCEN_GOALS), rules: ScenRule[] = []; for (let n = Math.floor(r() * 3.2); n > 0; n--) { const q = of(SCEN_RULES); if (!rules.includes(q) && !(OPPOSITE[q] && rules.includes(OPPOSITE[q]!))) rules.push(q); }
    const o = checkScen({ name: '', text: '', cap: Math.floor(r() * SCEN_CAPS.length), know: Math.floor(r() * 3), diff: 1 + Math.floor(r() * 2), days: Math.max(g.min ?? 2, 2 + Math.floor(r() * 5)), season: Math.floor(r() * 4), focus: g.id === 'svc' || r() < 0.3 ? of(SCEN_FOCUS) : '', goal: g.id, need: of(g.steps), rules });
    if (o && scenLevel(o) >= 2 && scenLevel(o) <= 4) return o;
  }
  return checkScen({ name: '', text: '', cap: 3, know: 1, diff: 1, days: 4, season: 0, focus: '', goal: 'contracts', need: 10, rules: [] })!;
}

const PREFIX = 'DCS-S1.';
export const scenCode = (o: OwnScen): string => PREFIX + toB64(utf8(JSON.stringify([1, o.name, o.text, o.cap, o.know, o.diff, o.days, o.season, o.focus, o.goal, o.need, o.rules, o.by ?? '', o.best ?? 0])));
/** The scenario in a code, wherever in the text it stands; null for anything that is not a sound one. */
export function scenFromCode(text: string): OwnScen | null {
  const m = /DCS-S1\.([A-Za-z0-9_-]{8,3000})/.exec(String(text)); if (!m) return null;
  try {
    const b = fromB64(m[1]), a = b && JSON.parse(fromUtf8(b)); if (!Array.isArray(a) || a[0] !== 1) return null;
    return checkScen({ name: a[1], text: a[2], cap: a[3], know: a[4], diff: a[5], days: a[6], season: a[7], focus: a[8], goal: a[9], need: a[10], rules: a[11], by: a[12], best: a[13] });
  } catch { return null; }
}
