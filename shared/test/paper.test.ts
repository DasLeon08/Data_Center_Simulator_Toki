// The newspaper: comes every other morning, tells what really happened, always has enough to say, lets the front page be
// chosen once, and does a little for it.
import { describe, expect, it } from 'vitest';
import { C, PAPER_AT, PAPER_DAYS, PAPER_FX, PAPER_KEEP, PAPER_KINDS, PAPER_LEADS, PAPER_POOL, PAPER_STORIES, SAVE_VERSION, migrate, newPaper, paperMark, paperNews, paperOn, toSave } from '../src/index';
import { setup } from './helpers';

const game = () => { const t = setup({ seed: 5, diff: 0 }); t.s.stats.accepted = 1; return t; };
/** Lets the clock run to the minute before the next issue and over it. */
const next = (t: ReturnType<typeof game>) => { const s = t.s; s.time = s.paper.next - 1; for (let i = 0; i < 12; i++) t.sim.step(0.25); return s.paper.issues[0]; };

describe('the Serverpost', () => {
  it('comes in the morning every other day, once there is a business, and keeps the last issues', () => {
    const t = setup({ seed: 5, diff: 0 }), ev: number[] = [], on = t.sim.emit; t.sim.emit = (e) => { if (e.e === 'paper') ev.push(e.no); on(e); };
    expect(t.s.paper.next).toBe(PAPER_DAYS * C.DAY + PAPER_AT); next(t); expect(t.s.paper.no).toBe(0); expect(t.s.paper.next).toBeGreaterThan(t.s.time);
    t.s.stats.accepted = 1; const a = next(t); expect(a.no).toBe(1); expect(a.t % C.DAY).toBeGreaterThanOrEqual(PAPER_AT); expect(a.t % C.DAY).toBeLessThan(PAPER_AT + 5);
    for (let i = 0; i < 9; i++) next(t); expect(ev).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); expect(t.s.paper.issues.map((x) => x.no)).toEqual([10, 9, 8, 7, 6, 5]); expect(t.s.paper.issues).toHaveLength(PAPER_KEEP);
    // A leap in time brings one issue, not ten.
    t.s.time += 20 * C.DAY; for (let i = 0; i < 12; i++) t.sim.step(0.25); expect(t.s.paper.no).toBe(11);
  });

  it('on quiet days there is the cat and something else, never the same filler twice running', () => {
    const t = game(); let was: string[] = []; for (let i = 0; i < 12; i++) { const x = next(t), k = x.st.map((y) => y.k); expect(k.length).toBeGreaterThanOrEqual(3); expect(k.length).toBeLessThanOrEqual(PAPER_STORIES); expect(new Set(k).size).toBe(k.length); for (const y of k) if (y !== 'cat') expect(was, y).not.toContain(y); was = k; }
  });

  it('small ads, letters, numbers and horoscopes do not repeat for a long time', () => {
    const t = game(), seen: Record<string, number[]> = { ad: [], let: [], num: [], hor: [] }; for (let i = 0; i < 10; i++) { const x = next(t); expect(x.ad[0]).not.toBe(x.ad[1]); seen.ad.push(x.ad[0]); seen.let.push(x.let); seen.num.push(x.num); seen.hor.push(x.hor); for (const k of ['let', 'num', 'hor'] as const) expect(x[k]).toBeLessThan(PAPER_POOL[k]); expect(Math.floor(x.wx / PAPER_POOL.wx)).toBeLessThan(4); }
    for (const l of Object.values(seen)) expect(new Set(l).size).toBe(10);
  });

  it('tells what happened, the biggest news first', () => {
    const t = game(), s = t.s, m = paperMark(s); expect(paperNews(s, m).filter((x) => x.k !== 'clean')).toEqual([]);
    s.stats.outOk += 2; s.stats.lost += 1; s.rooms.roomA.owned = true; s.rooms.mond.owned = true; s.staff.sales = true; s.robots.r9 = { id: 'r9' } as never; s.money = 1_200_000; s.stats.fiveRev = 4; s.stats.built += 6;
    const n = paperNews(s, m), k = n.map((x) => x.k); expect(k[0]).toBe('moon'); for (const x of ['out', 'lost', 'room', 'staff', 'robot', 'rich', 'five', 'servers']) expect(k, x).toContain(x); expect(n.find((x) => x.k === 'room')!.p).toEqual({ r: 'roomA' }); expect(n.find((x) => x.k === 'rich')!.p).toEqual({ n: 1_000_000 }); expect(n.find((x) => x.k === 'out')!.p).toEqual({ n: 2 }); expect(k).not.toContain('site');
    for (const x of k) expect(PAPER_KINDS[x], x).toBeTruthy();
    delete s.robots.r9; s.paper.mark = m; const issue = next(t); expect(issue.st[0].k).toBe('moon'); expect(issue.st).toHaveLength(PAPER_STORIES); expect(paperNews(s, s.paper.mark!).map((x) => x.k)).not.toContain('moon');
  });

  it('the front page can be chosen once, and each kind of story does something small', () => {
    const t = game(), s = t.s; s.staff.tech = true; next(t); const is = s.paper.issues[0], put = (k: string) => { is.st = [{ k }, { k: 'cat', v: 0 }, { k: 'coffee', v: 0 }, { k: 'janitor' }]; is.lead = null; };
    const lead = (i: number) => t.cmd({ c: 'paper', a: 'lead', i }); put('out'); let r = s.rep; expect(lead(0)).toBe(true); expect(s.rep - r).toBeCloseTo(PAPER_FX.rep); expect(lead(1)).toBe(false); expect(is.lead).toBe(0); expect(s.paper.read).toBe(is.no);
    put('racks'); s.nextOffer = s.time + 5000; lead(0); expect(s.nextOffer).toBeLessThanOrEqual(s.time + PAPER_FX.jobs); put('out'); const mood = s.crew.m.tech.mood; r = s.rep; lead(1); expect(s.crew.m.tech.mood).toBeGreaterThan(mood); expect(s.rep).toBe(r);
    put('out'); for (const i of [PAPER_LEADS, -1, 0.5, NaN]) expect(lead(i)).toBe(false); expect(is.lead).toBeNull(); s.staff.tech = false; r = s.rep; lead(1); expect(s.rep - r).toBeCloseTo(PAPER_FX.rep); expect(t.cmd({ c: 'paper', a: 'read' })).toBe(true);
  });

  it('stays away from short rounds and comes into older saves without old news', () => {
    const t = game(); expect(paperOn(t.s)).toBe(true); expect(paperOn({ ...t.s, mode: 'tutorial' })).toBe(false); expect(paperOn({ ...t.s, scenario: { id: 'x', until: 1, done: false, failed: false } })).toBe(false);
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))); save.v = 44; delete save.state.paper; const m = migrate(save); expect(m.v).toBe(SAVE_VERSION); expect(m.state.paper).toEqual(newPaper(m.state.rng)); expect(m.state.paper.mark).toBeNull();
  });
});
