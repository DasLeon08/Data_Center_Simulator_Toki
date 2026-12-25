// The test report: what it counts, what it says, and that it stays short, without names and readable in both languages.
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Sim, newGame, type SimState } from '@dcs/shared';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
import { ANSWER, GAP, Reporter, SITS, kindOf, long, marksOf, newRep, placeName, reportText, type Rep, type RepStore } from '../client/src/report';
import { settings } from '../client/src/settings';
import { loadLang } from '../client/src/i18n';
// The game loads only the language in use; here both are needed.
await loadLang('de'); await loadLang('en');

const env = { version: '1.0', device: 'Test', money: (n: number) => 'CHF ' + n };
function setup(old: unknown = null) {
  let kept: unknown = old;
  const store: RepStore = { load: () => JSON.parse(JSON.stringify(kept)), save: (r) => { kept = JSON.parse(JSON.stringify(r)); } };
  return { rep: new Reporter(store), store, kept: () => kept as Rep };
}
const game = (o: Partial<Parameters<typeof newGame>[0]> = {}): SimState => { const s = newGame({ mode: 'career', seed: 3, ...o }); new Sim(s).addPlayer('p1', 'Geheimname'); return s; };
/** Plays for some seconds in one place. */
const play = (r: Reporter, s: SimState, sec: number, place = 'walk', at = 1e12, gid = 'g1') => { for (let i = 0; i < sec * 4; i++) r.tick(0.25, place, s, gid, at + i * 250); };
afterEach(() => { settings.lang = 'de'; });

describe('test report', () => {
  it('counts time by place and kind of game, and keeps it', () => {
    const { rep, store, kept } = setup(), s = game();
    play(rep, s, 60); play(rep, s, 30, 'mgmt.shop', 1e12 + 60e3); play(rep, s, 10, 'wait', 1e12 + 90e3);
    expect(rep.r.s).toBeCloseTo(100); expect(rep.r.where).toEqual({ walk: 60, 'mgmt.shop': 30, wait: 10 }); expect(rep.r.kinds).toEqual({ career: 100 });
    expect(kept().s).toBeGreaterThan(80); rep.save();
    expect(new Reporter(store).r).toEqual(rep.r);
    // Something else in the storage is not taken for a report.
    for (const x of [null, 'x', { v: 9 }, []]) expect(setup(x).rep.r).toEqual(newRep());
  });

  it('knows sittings and days, and the window somebody left from', () => {
    const { rep } = setup(), s = game(), day = 24 * 3600e3;
    play(rep, s, 20, 'mgmt.shop'); rep.toast('r.no_money', 'warn'); play(rep, s, 5, 'pause', 1e12 + 20e3);
    expect(rep.r.sits).toHaveLength(1); expect(rep.r.sits[0]).toMatchObject({ w: 'mgmt.shop', x: 'r.no_money', s: 25 });
    play(rep, s, 5, 'walk', 1e12 + GAP + 60e3); expect(rep.r.n).toBe(2);
    for (let i = 1; i < 10; i++) play(rep, s, 3, 'walk', 1e12 + i * day);
    expect(rep.r.n).toBe(11); expect(rep.r.days).toBeGreaterThanOrEqual(10); expect(rep.r.sits).toHaveLength(SITS);
  });

  it('notes when something was reached first, and does not take an old game for quick progress', () => {
    const { rep } = setup(), s = game();
    play(rep, s, 30); s.stats.accepted = 1; play(rep, s, 100); s.stage = 3; play(rep, s, 5);
    expect(rep.r.marks.career).toBe(0); expect(rep.r.marks.accept).toBeGreaterThanOrEqual(30); expect(rep.r.marks.accept).toBeLessThan(34); expect(rep.r.marks['st:3']).toBeGreaterThanOrEqual(130);
    const was = rep.r.marks.accept; play(rep, s, 5); expect(rep.r.marks.accept).toBe(was);
    const b = setup().rep; s.time = 9000; s.stage = 6; play(b, s, 5); expect(b.r.marks['st:6']).toBe(-1); s.stage = 7; play(b, s, 5); expect(b.r.marks['st:7']).toBeGreaterThan(0);
    expect(reportText(b.r, env)).toMatch(/Schon vor der Zählung: .*Stufe 6/);
  });

  it('names the slow steps of the tutorial and the last one before giving up', () => {
    const { rep } = setup(), s = game({ mode: 'tutorial' });
    play(rep, s, 5); rep.mark('tut:move'); play(rep, s, 90, 'bench'); rep.mark('tut:boot'); play(rep, s, 15); rep.mark('tutSkip');
    // A game of its own is noticed at once, even for a moment.
    play(rep, game(), 1, 'walk', 1e12 + 200e3, 'g2'); expect(rep.r.marks.career).toBeGreaterThan(100);
    settings.lang = 'de'; const x = reportText(rep.r, env);
    expect(x).toMatch(new RegExp('1:30 min  «' + de['tut.boot.t'] + '»')); expect(x).toContain('Aufgehört nach «' + de['tut.boot.t'] + '»'); expect(x).toContain('Tutorial abgebrochen');
    rep.mark('tutDone'); expect(reportText(rep.r, env)).not.toContain('Aufgehört nach');
  });

  it('counts refusals and troubles, not the rest', () => {
    const { rep } = setup();
    for (const [k, l] of [['r.no_money', 'warn'], ['r.no_money', 'warn'], ['t.breach', 'bad'], ['t.completed', 'good'], ['i.diskWarn', 'warn']]) rep.toast(k, l);
    expect(rep.r.no).toEqual({ 'r.no_money': 2 }); expect(rep.r.bad).toEqual({ 't.breach': 1 });
  });

  it('tells the kinds of games apart', () => {
    expect([game(), game({ mode: 'endless' }), game({ mode: 'tutorial' }), game({ mode: 'endless', sandbox: true }), game({ mode: 'endless', watch: true }), game({ mode: 'endless', call: 'bakery' }), game({ mode: 'endless', scenario: 'rush' }), game({ mode: 'endless', puzzle: 'first' })].map(kindOf))
      .toEqual(['career', 'endless', 'tut', 'sandbox', 'watch', 'call', 'sc:rush', 'puzzle']);
    expect(marksOf(game({ mode: 'endless', scenario: 'rush' }))).toEqual(['sc']);
    expect(marksOf(game({ mode: 'endless', watch: true }))).toEqual(['watch']);
  });

  it('writes a text without names, gaps in it, and in both languages', () => {
    const { rep } = setup(), s = game({ diff: 2 });
    play(rep, s, 40, 'bench'); rep.mark('tut:move'); play(rep, s, 200, 'mgmt.jobs'); s.stats.accepted = 1; play(rep, s, 10, 'server'); play(rep, s, 300, 'wait');
    for (let i = 0; i < 12; i++) rep.toast('r.no_money', 'warn');
    rep.toast('t.lost', 'bad'); rep.frame(0.016); rep.frame(0.09); rep.error('boom at https://x.y/assets/index-1.js:1:2'); rep.error('boom at https://x.y/assets/index-1.js:1:2');
    rep.r.a = { again: 4, fun: ' Kabel stecken ', bad: 'Der Shop' };
    for (const lang of ['de', 'en'] as const) {
      settings.lang = lang; const x = reportText(rep.r, env);
      expect(x).not.toMatch(/undefined|NaN|\{\w+\}|\brp\.|\bmg\.tab|Geheimname|https?:/);
      expect(x).toContain('4 / 5'); expect(x).toContain('Kabel stecken'); expect(x).toMatch(/12×/); expect(x).toMatch(/50\.0 %/); expect(x.match(/boom at index-1\.js/g)).toHaveLength(1);
      expect(x.length).toBeLessThan(3500);
    }
    settings.lang = 'de';
    expect(reportText(rep.r, env)).toMatch(/3:\d\d min\s+Tutorial-Schritt «.*» → Erster Auftrag angenommen/);
    expect(reportText(rep.r, env)).toMatch(/5:\d\d min\s+seit «Erster Auftrag angenommen»/);
    expect(reportText(newRep(), env)).toContain('Gespielt: 0 s');
    rep.reset(); expect(rep.r).toEqual(newRep()); expect(ANSWER).toBeLessThan(1000);
    expect([long(9), long(61), long(1500), long(3725)]).toEqual(['9 s', '1:01 min', '25 min', '1 h 2 min']);
  });

  it('has a name for every page of the tablet and every window that opens during a game', () => {
    const src = readdirSync('client/src/ui').map((f) => readFileSync('client/src/ui/' + f, 'utf8')).join('\n');
    const menuOnly = new Set(['menu', 'newgame', 'slots', 'scenarios', 'gallery', 'coop', 'today', 'pz-codewin', 'pz-workshop', 'share', 'access', 'mgmt', 'offline', 'award', 'takeover', 'call-end', 'puzzle-end', 'scenario-end', 'storm-end', 'today-end', 'watch-end', 'watch-pick']);
    for (const id of new Set([...src.matchAll(/ui\.show\(\{\s*id: '([a-z-]+)'/g)].map((m) => m[1]))) if (!menuOnly.has(id)) for (const d of [de, en]) expect(d as Record<string, string>, id).toHaveProperty(['rp.w.' + id]);
    const tabs = readFileSync('client/src/ui/mgmt.ts', 'utf8').match(/export const GROUPS[^;]*;/)![0].match(/'[a-z]+'/g)!.map((x) => x.slice(1, -1));
    for (const x of tabs) expect(placeName('mgmt.' + x)).not.toMatch(/mg\.tab/);
  });
});
