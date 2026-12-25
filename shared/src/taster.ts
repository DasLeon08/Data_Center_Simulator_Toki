// The taster day: now and then somebody from a school stands at the door and would like to spend a day here. Whoever says
// yes is followed around, and asked about what they are just doing. How well one explains decides what the visitor takes
// home. After three days that were a real success, one of them comes back as an apprentice.
import { C } from './catalog';
import { cityHash } from './city';
import { paperOn } from './paper';
import type { Cmd, SimState } from './types';

/** `on`: what one has to be doing for it to be asked; without it, it can come at any quiet moment. */
export const TASTER_ASKS: { id: string; on?: string }[] = [
  { id: 'rack1', on: 'rack' }, { id: 'cable1', on: 'cable' }, { id: 'cable2', on: 'cable' }, { id: 'power1', on: 'power' }, { id: 'raid1', on: 'raid' }, { id: 'os1', on: 'os' }, { id: 'svc1', on: 'svc' }, { id: 'order1', on: 'order' }, { id: 'accept1', on: 'accept' }, { id: 'swap1', on: 'swap' },
  { id: 'research1', on: 'research' }, { id: 'room1', on: 'room' }, { id: 'cool1', on: 'cool' }, { id: 'ups1', on: 'ups' }, { id: 'bench1', on: 'bench' }, { id: 'coffee1', on: 'coffee' }, { id: 'cat1', on: 'cat' }, { id: 'furn1', on: 'furn' }, { id: 'robot1', on: 'robot' }, { id: 'sun1', on: 'sun' },
  { id: 'cloud' }, { id: 'full' }, { id: 'worst' }, { id: 'maths' }, { id: 'hack' }, { id: 'dunno' }, { id: 'bore' }, { id: 'loud' },
];
export const TASTER_NAMES = ['Nik', 'Toni', 'Jona', 'Elia', 'Noé', 'Charlie', 'Mika', 'Lou', 'Sidney', 'Remy', 'Ari', 'Jules', 'Yuki', 'Bente', 'Flo', 'Kerem', 'Ilay', 'Zoe'];
/** How long somebody waits at the door, how long the day is, how long they wait to say goodbye, and the time between two visits. */
export const TASTER_WAIT = C.DAY, TASTER_DAY = 600, TASTER_BYE = 240, TASTER_REST: [number, number] = [4 * C.DAY, 6.5 * C.DAY];
/** Between two questions, a question at a quiet moment, how long one stays in the air, and how many there are at most. */
export const TASTER_GAP = 45, TASTER_IDLE = 95, TASTER_HANG = 240, TASTER_MAX = 8;
/** What a good explanation and a passable one are worth; the marks for that. */
export const TASTER_KNOW = [2, 1, 0], TASTER_MARKS = [4, 9];
/** Days with the best mark until somebody comes back as an apprentice, how long that takes, and how much faster work goes then. */
export const APP_DAYS = 3, APP_AFTER = 2 * C.DAY, APP_FAST = 1.05;

export interface TasterDay { seed: number; pid: string; from: number; until: number; know: number; fun: number; /** Questions so far, and the choice for each (-1: none). */ said: [string, number][]; q: string | null; last: number; /** The day is over: they would like to say goodbye. */ end: boolean }
export interface TasterPast { seed: number; day: number; mark: 1 | 2 | 3; n: number; fun: number }
export interface TasterState { off?: boolean; next: number; ask: { seed: number; until: number } | null; cur: TasterDay | null; l: TasterPast[]; app?: { seed: number; from: number; /** The start has been announced. */ told?: boolean } }
export type TasterEvent = { k: 'come' | 'ask' | 'end' | 'home' | 'app'; seed: number; mark?: number; id?: string };

export const tasterName = (seed: number) => TASTER_NAMES[seed % TASTER_NAMES.length];
export const tasterAge = (seed: number) => 13 + (Math.floor(seed / 7) % 3);
export const tasterOpen = (s: SimState) => paperOn(s) && !!s.rooms.office?.owned && Object.values(s.servers).filter((v) => v.loc.t === 'rack').length >= 3;
export const tasterMark = (know: number): 1 | 2 | 3 => (know >= TASTER_MARKS[1] ? 3 : know >= TASTER_MARKS[0] ? 2 : 1);
/** The apprentice is here. */
export const appHere = (s: SimState) => !!s.taster?.app && s.time >= s.taster.app.from;
export const appFast = (s: SimState) => (appHere(s) ? APP_FAST : 1);
const rest = (s: SimState, n: number) => Math.round(s.time + TASTER_REST[0] + (cityHash('taster' + n + '.' + Math.floor(s.time)) % (TASTER_REST[1] - TASTER_REST[0])));

/** What somebody is doing, seen by the visitor. */
export function tasterTopic(cmd: Cmd): string | null {
  switch (cmd.c) {
    case 'rackInsert': return 'rack'; case 'cableEnd': return 'cable'; case 'power': return 'power'; case 'setRaid': return 'raid'; case 'installOs': return 'os'; case 'installSvc': return 'svc'; case 'order': return 'order'; case 'accept': return 'accept'; case 'swap': return 'swap'; case 'research': return 'research'; case 'buyRoom': return 'room';
    case 'upgrade': return cmd.what === 'cool' || cmd.what === 'liquid' ? 'cool' : cmd.what === 'ups' ? 'ups' : cmd.what === 'uplink' ? 'cable' : null; case 'benchAdd': case 'benchTest': case 'planBuild': return 'bench'; case 'coffee': return 'coffee'; case 'cat': return cmd.a === 'pet' ? 'cat' : null; case 'furn': return cmd.a === 'put' ? 'furn' : null; case 'buyRobot': return 'robot'; case 'energy': return cmd.what === 'solar' || cmd.what === 'wind' || cmd.what === 'battery' ? 'sun' : null;
    default: return null;
  }
}
function put(s: SimState, d: TasterDay, on: string | null): TasterEvent | null {
  if (d.q || d.end || d.said.length >= TASTER_MAX) return null; const l = TASTER_ASKS.filter((x) => (x.on ?? null) === on && !d.said.some((y) => y[0] === x.id)); if (!l.length) return null;
  const q = l[cityHash('ask' + d.seed + '.' + d.said.length) % l.length]; d.q = q.id; d.last = s.time; d.said.push([q.id, -1]); return { k: 'ask', seed: d.seed, id: q.id };
}
/** Something was done: perhaps it raises a question. */
export function tasterSees(s: SimState, pid: string, cmd: Cmd): TasterEvent | null {
  const d = s.taster?.cur; if (!d || d.q || s.time - d.last < TASTER_GAP) return null; if (d.pid !== pid && s.players[d.pid]?.on) return null;
  const on = tasterTopic(cmd); return on ? put(s, d, on) : null;
}
export function tasterYes(s: SimState, pid: string): boolean { const t = s.taster; if (!t?.ask || t.cur) return false; t.cur = { seed: t.ask.seed, pid, from: s.time, until: s.time + TASTER_DAY, know: 0, fun: 0, said: [], q: null, last: s.time - TASTER_GAP + 12, end: false }; t.ask = null; return true; }
export function tasterNo(s: SimState): boolean { const t = s.taster; if (!t?.ask) return false; t.ask = null; t.next = rest(s, t.l.length); return true; }
/** An answer: 0 the good one, 1 the short one, 2 the joke. */
export function tasterSay(s: SimState, i: unknown): boolean { const d = s.taster?.cur; if (!d?.q || (i !== 0 && i !== 1 && i !== 2)) return false; d.said[d.said.length - 1][1] = i; d.know += TASTER_KNOW[i]; if (i === 2) d.fun++; d.q = null; d.last = s.time; return true; }
/** They go home, with what they have learned. */
export function tasterHome(s: SimState): TasterEvent[] {
  const t = s.taster!, d = t.cur!, mark = tasterMark(d.know); t.cur = null; t.l.unshift({ seed: d.seed, day: Math.floor(s.time / C.DAY), mark, n: d.said.filter((x) => x[1] >= 0).length, fun: d.fun }); t.l = t.l.slice(0, 40); t.next = rest(s, t.l.length); s.rep = Math.min(100, s.rep + mark * 0.5);
  s.auction.free.drawing = (s.auction.free.drawing ?? 0) + 1; if (!t.app && t.l.filter((x) => x.mark === 3).length >= APP_DAYS) t.app = { seed: d.seed, from: Math.round(s.time + APP_AFTER) }; return [{ k: 'home', seed: d.seed, mark }];
}
/** Once a minute. */
export function stepTaster(s: SimState): TasterEvent[] {
  if (!paperOn(s)) return []; const t = s.taster; if (!t) { if (tasterOpen(s)) s.taster = { next: Math.round(s.time + 300 + (cityHash('first' + Math.floor(s.time)) % 500)), ask: null, cur: null, l: [] }; return []; }
  const out: TasterEvent[] = []; if (t.app && !t.app.told && s.time >= t.app.from) { t.app.told = true; out.push({ k: 'app', seed: t.app.seed }); }
  const d = t.cur; if (d) {
    if (d.end) { if (s.time >= d.until + TASTER_BYE) out.push(...tasterHome(s)); return out; }
    if (s.time >= d.until) { d.end = true; d.q = null; out.push({ k: 'end', seed: d.seed }); return out; }
    if (d.q && s.time - d.last > TASTER_HANG) { d.q = null; d.last = s.time; } else if (!d.q && s.time - d.last > TASTER_IDLE) { const e = put(s, d, null); if (e) out.push(e); } return out;
  }
  if (t.ask) { if (s.time >= t.ask.until) tasterNo(s); return out; }
  const h = (s.time % C.DAY) / 60; if (!t.off && s.time >= t.next && h >= 8 && h < 16 && tasterOpen(s)) { t.ask = { seed: (cityHash('who' + Math.floor(s.time) + '.' + t.l.length) % 90_000) + 1, until: s.time + TASTER_WAIT }; out.push({ k: 'come', seed: t.ask.seed }); }
  return out;
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), seedOk = (v: unknown) => Number.isInteger(v) && (v as number) > 0 && (v as number) < 1e6;
export function tasterValid(v: unknown): v is TasterState {
  const t = v as TasterState; if (!t || typeof t !== 'object' || !num(t.next) || !Array.isArray(t.l) || t.l.length > 40 || t.l.some((x) => !x || !seedOk(x.seed) || !num(x.day) || ![1, 2, 3].includes(x.mark) || !num(x.n) || !num(x.fun))) return false;
  if (t.ask !== null && (!t.ask || !seedOk(t.ask.seed) || !num(t.ask.until))) return false; if (t.app !== undefined && (!t.app || !seedOk(t.app.seed) || !num(t.app.from))) return false; const d = t.cur; if (d === null) return true;
  const known = (id: unknown) => TASTER_ASKS.some((x) => x.id === id); return !!d && seedOk(d.seed) && typeof d.pid === 'string' && [d.from, d.until, d.know, d.fun, d.last].every(num) && typeof d.end === 'boolean' && (d.q === null || known(d.q)) && Array.isArray(d.said) && d.said.length <= TASTER_MAX && d.said.every((x) => Array.isArray(x) && known(x[0]) && [-1, 0, 1, 2].includes(x[1]));
}
