// The test report: how far somebody got, where the time went, what was refused and what went wrong. It is counted on
// this device only and sent nowhere; the player may copy it as a text and pass it on. No names, no room codes.
import { ROOM, SHIP, type SimState } from '@dcs/shared';
import { hasKey, t } from './i18n';

/** Where a game stood: its kind, difficulty, stage, day, money, reputation, servers, customers served and lost. */
export interface GameSum { k: string; d: number; st: number; day: number; m: number; r: number; sv: number; up: number; lo: number; /** People in the room. */ p: number }
/** One sitting: how long, the last game, the window it ended in and the last refusal or trouble. */
export interface Sitting { on: string; s: number; g?: GameSum; w: string; x?: string }
export interface Rep {
  v: 1;
  /** Seconds in games, on how many days (and the last of them), in how many sittings. */
  s: number; days: number; last: string; n: number;
  where: Record<string, number>; kinds: Record<string, number>; no: Record<string, number>; bad: Record<string, number>;
  /** When something was reached for the first time, in seconds played; -1: before the counting began. */
  marks: Record<string, number>;
  /** Games known already, so that one from before is not taken for quick progress. */
  games: string[];
  sits: Sitting[]; errs: string[];
  /** Pictures shown, and those that came late. */
  fr: number; slow: number;
  /** The player's own words: would they play on (1 to 5, 0: not said), what was fun, what was not. */
  a: { again: number; fun: string; bad: string };
}
export const newRep = (): Rep => ({ v: 1, s: 0, days: 0, last: '', n: 0, where: {}, kinds: {}, no: {}, bad: {}, marks: {}, games: [], sits: [], errs: [], fr: 0, slow: 0, a: { again: 0, fun: '', bad: '' } });
/** Sittings kept, longest answer, a pause that starts a new sitting (ms), and how old a game may be when first seen (game minutes; a new one starts at eight in the morning). */
export const SITS = 6, ANSWER = 600, GAP = 30 * 60e3, OLD = 540;

/** What is being played. */
export function kindOf(s: SimState): string {
  if (s.mode === 'tutorial') return 'tut';
  if (s.call) return 'call';
  if (s.watch) return 'watch';
  if (s.puzzle && !s.puzzle.done) return 'puzzle';
  if (s.scenario) return s.scenario.id === 'today' ? 'today' : 'sc:' + s.scenario.id;
  return s.sandbox ? 'sandbox' : s.mode;
}
export function sumOf(s: SimState): GameSum {
  return { k: kindOf(s), d: s.diff, st: s.stage, day: Math.floor(s.time / 1440) + 1, m: Math.round(s.money), r: Math.round(s.rep), sv: Object.keys(s.servers).length,
    up: Object.values(s.contracts).filter((c) => c.up).length, lo: s.stats.lost, p: Object.keys(s.players).length };
}
/** What this game has reached: the steps of a real game, or which of the quick modes was tried. */
export function marksOf(s: SimState): string[] {
  const k = kindOf(s);
  if (k !== 'career' && k !== 'endless') return [k.startsWith('sc:') ? 'sc' : k];
  const sv = Object.values(s.servers), up = Object.values(s.contracts).filter((c) => c.up).length, own = Object.values(s.rooms).filter((r) => r.owned).map((r) => r.id as string);
  const out = [k];
  if (s.stats.accepted > 0) out.push('accept');
  if (sv.length) out.push('built');
  if (sv.some((v) => v.pw === 'on')) out.push('on');
  for (const n of [1, 5, 10, 25, 50]) if (up >= n) out.push('cust' + n);
  if (s.research.cur || s.research.done.length) out.push('res');
  if (own.length > 1) out.push('room2');
  if (own.some((r) => ROOM[r]?.site !== 'hq')) out.push('site2');
  if (own.includes(SHIP)) out.push('ship');
  if (own.includes('mond')) out.push('moon');
  if (Object.keys(s.space.out).length) out.push('space');
  if (own.includes('mars')) out.push('mars');
  if (k === 'career') for (let n = 2; n <= Math.min(17, s.stage); n++) out.push('st:' + n);
  return out;
}

const KEY = 'dcs.report';
export interface RepStore { load: () => unknown; save: (r: Rep) => void }
const local: RepStore = {
  load: () => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } },
  save: (r) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* storage full or blocked: the report is just shorter */ } },
};
const day = (ms: number) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const add = (o: Record<string, number>, k: string, n = 1) => { o[k] = Math.round(((o[k] ?? 0) + n) * 100) / 100; };

export class Reporter {
  r: Rep;
  private sit: Sitting | null = null;
  private seen = 0;
  private look = 0;
  private unsaved = 0;
  private gid = '';
  constructor(private store: RepStore = local) {
    const r = store.load() as Rep | null;
    this.r = r && r.v === 1 && r.where && r.marks && Array.isArray(r.sits) ? { ...newRep(), ...r } : newRep();
  }
  /** A piece of time in a game: how long, where (a window, the open rack, on foot or waiting), and which game. */
  tick(dt: number, place: string, s: SimState, gid: string, now = Date.now()) {
    const r = this.r;
    if (!this.sit || now - this.seen > GAP) {
      this.sit = { on: day(now), s: 0, w: place }; r.n++;
      r.sits.push(this.sit); if (r.sits.length > SITS) r.sits.shift();
      if (r.last !== this.sit.on) { r.last = this.sit.on; r.days++; }
      this.look = 0;
    }
    this.seen = now;
    // Another game is looked at right away, however short the visit.
    if (gid !== this.gid) { this.gid = gid; this.look = 0; }
    r.s = Math.round((r.s + dt) * 100) / 100; this.sit.s = Math.round((this.sit.s + dt) * 100) / 100;
    add(r.where, place, dt); add(r.kinds, kindOf(s), dt);
    // (The pause menu, the settings and this report are how one leaves, not where one was.)
    if (!LEAVING.has(place)) this.sit.w = place;
    if ((this.look -= dt) <= 0) {
      this.look = 2; this.sit.g = sumOf(s);
      const old = !r.games.includes(gid) && s.time > OLD && kindOf(s) !== 'tut';
      if (!r.games.includes(gid)) { r.games.push(gid); if (r.games.length > 30) r.games.shift(); }
      for (const m of marksOf(s)) this.mark(m, old);
    }
    if ((this.unsaved += dt) >= 10) this.save();
  }
  /** Something reached for the first time. */
  mark(id: string, before = false) { this.r.marks[id] ??= before ? -1 : Math.round(this.r.s); }
  /** A message of the game: refusals and troubles are counted. */
  toast(key: string, lvl: string) {
    const no = key.startsWith('r.');
    if (!no && lvl !== 'bad') return;
    add(no ? this.r.no : this.r.bad, key);
    if (this.sit) this.sit.x = key;
  }
  frame(dt: number) { this.r.fr++; if (dt > 0.05) this.r.slow++; }
  error(msg: string) {
    const m = msg.replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 160);
    if (m && !this.r.errs.includes(m) && this.r.errs.length < 5) { this.r.errs.push(m); this.save(); }
  }
  save() { this.unsaved = 0; if (this.r.n || this.r.errs.length || this.r.a.again || this.r.a.fun || this.r.a.bad) this.store.save(this.r); }
  /** Starts counting anew (for the next person on the same device). */
  reset() { this.r = newRep(); this.sit = null; this.look = 0; this.store.save(this.r); }
}
const LEAVING = new Set(['pause', 'settings', 'report', 'access']);

// ---- The text ----

/** Seconds as somebody would say them. */
export const long = (s: number) => (s < 60 ? Math.floor(s) + ' s' : s < 600 ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + ' min' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round((s % 3600) / 60) + ' min');
/** A message without what was filled in. */
const plain = (key: string) => t(key).replace(/\{\w+\}/g, '…');
export function placeName(p: string): string {
  const i = p.indexOf('.');
  if (i > 0) return t('mg.title') + ' «' + t('mg.tab.' + p.slice(i + 1)) + '»';
  return hasKey('rp.w.' + p) ? t('rp.w.' + p) : t('rp.w.other', { w: p });
}
export function kindName(k: string): string { return k.startsWith('sc:') ? t('rp.k.sc') + ' «' + t('sc.name.' + k.slice(3)) + '»' : t('rp.k.' + k); }
export function markName(m: string): string {
  if (m.startsWith('st:')) return t('car.stage', { n: Math.min(16, Number(m.slice(3))) }) + (m === 'st:17' ? ' ✓' : '');
  if (m.startsWith('tut:')) return t('rp.m.tutStep', { s: t('tut.' + m.slice(4) + '.t') });
  return hasKey('rp.m.' + m) ? t('rp.m.' + m) : t('rp.m.tried', { k: kindName(m) });
}
const gameLine = (g: GameSum, money: (n: number) => string) => [kindName(g.k), g.k === 'career' || g.k === 'endless' ? t('menu.diff.' + g.d) : '', g.k === 'career' ? t('car.stage', { n: Math.min(16, g.st) }) : '', t('hud.day', { d: g.day }),
  money(g.m), t('rp.rep', { n: g.r }), t('rp.srv', { n: g.sv }), t('rp.cust', { n: g.up, l: g.lo }), g.p > 1 ? t('rp.coop', { n: g.p }) : ''].filter(Boolean).join(' · ');
const top = (o: Record<string, number>, n: number) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

export interface RepEnv { version: string; device: string; money: (n: number) => string }
/** The whole report as a text to copy. */
export function reportText(r: Rep, env: RepEnv): string {
  const out: string[] = [], part = (title: string, lines: string[]) => { if (lines.length) out.push('', title.toUpperCase(), ...lines); };
  out.push(t('rp.head') + ' · Data Center Simulator ' + env.version, env.device, t('rp.played', { t: long(r.s), n: r.n, d: r.days }));
  part(t('rp.words'), [r.a.again ? t('rp.again') + ' ' + r.a.again + ' / 5' : '', r.a.fun.trim() ? t('rp.fun') + ' ' + r.a.fun.trim() : '', r.a.bad.trim() ? t('rp.bad') + ' ' + r.a.bad.trim() : ''].filter(Boolean));
  const at = Object.entries(r.marks).filter(([, s]) => s >= 0).sort((a, b) => a[1] - b[1]), before = Object.entries(r.marks).filter(([, s]) => s < 0).map(([m]) => m);
  const lines = at.filter(([m]) => !m.startsWith('tut:')).map(([m, s]) => long(s).padStart(9) + '  ' + markName(m));
  if (before.length) lines.unshift(t('rp.before', { m: before.filter((m) => !m.startsWith('st:')).concat(before.filter((m) => m.startsWith('st:')).slice(-1)).map(markName).join(', ') }));
  part(t('rp.reached'), lines);
  // The tutorial: the steps that took longest, and after which one somebody gave up.
  const steps = at.filter(([m]) => m.startsWith('tut')).map(([m, s], i, l) => ({ m, t: i ? s - l[i - 1][1] : 0 })).filter((x) => x.m.startsWith('tut:'));
  if (steps.length) part(t('rp.tut'), [...steps.slice().sort((a, b) => b.t - a.t).slice(0, 4).filter((x) => x.t >= 10).map((x) => long(x.t).padStart(9) + '  «' + t('tut.' + x.m.slice(4) + '.t') + '»'),
    ...(r.marks.tutDone === undefined ? [t('rp.tutLast', { s: t('tut.' + steps[steps.length - 1].m.slice(4) + '.t') })] : [])]);
  // Where nothing new was reached for a long time: the likely places to get stuck or bored.
  const gaps = at.slice(1).map(([m, s], i) => ({ a: at[i][0], b: m, t: s - at[i][1] })).filter((g) => g.t >= 120).sort((a, b) => b.t - a.t).slice(0, 3).map((g) => long(g.t).padStart(9) + '  ' + markName(g.a) + ' → ' + markName(g.b));
  if (at.length && r.s - at[at.length - 1][1] >= 120) gaps.push(long(r.s - at[at.length - 1][1]).padStart(9) + '  ' + t('rp.since', { m: markName(at[at.length - 1][0]) }));
  part(t('rp.gaps'), gaps);
  const pct = (o: Record<string, number>, n: number, name: (k: string) => string) => top(o, n).filter(([, s]) => s >= 1).map(([k, s]) => (Math.round((s / Math.max(1, r.s)) * 100) + ' %').padStart(6) + '  ' + name(k) + ' (' + long(s) + ')');
  part(t('rp.where'), pct(r.where, 10, placeName));
  if (Object.keys(r.kinds).length > 1) part(t('rp.kinds'), pct(r.kinds, 6, kindName));
  const count = (o: Record<string, number>, n: number) => top(o, n).map(([k, c]) => (c + '×').padStart(5) + '  ' + plain(k));
  part(t('rp.refused'), count(r.no, 8));
  part(t('rp.trouble'), count(r.bad, 8));
  part(t('rp.sits'), r.sits.slice().reverse().map((x) => x.on + ' · ' + long(x.s) + (x.g ? ' · ' + gameLine(x.g, env.money) : '') + ' · ' + t('rp.end', { w: placeName(x.w) }) + (x.x ? ' · «' + plain(x.x) + '»' : '')));
  part(t('rp.tech'), [t('rp.slow', { p: (r.fr ? (r.slow / r.fr) * 100 : 0).toFixed(1) }), r.errs.length ? t('rp.errs') : t('rp.noErrs'), ...r.errs.map((e) => '  ' + e)]);
  return out.join('\n');
}
