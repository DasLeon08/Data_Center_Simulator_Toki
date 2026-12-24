// The duel: the same evening for both, a room that can be played again exactly from what the hands did, news that may
// arrive in any pieces, nonsense that is turned away, and opponents of rising strength.
import { describe, expect, it } from 'vitest';
import { DUEL_FOES, DuelBot, DuelRun, ERAS, Mainframe, PhotoSite, duelLen, hearDuel, newEra, readDuelNews, type DuelFoe, type DuelIn, type EraGame, type EraId } from '../src/index';

const foe = (id: DuelFoe) => DUEL_FOES.find((f) => f.id === id)!;
const round = (id: EraId, seed: number, f: DuelFoe, luck = seed) => { const run = new DuelRun(id, seed); new DuelBot(run, foe(f), luck).to(duelLen(id)); return run; };
const look = (g: EraGame) => JSON.stringify(g);

describe('duel', () => {
  it('the same customers and breakdowns for both, whatever they do', () => {
    // 1970: who comes when, with which tape and how much work; one plays well, the other not at all.
    const seen = (play: boolean) => { const g = newEra('y1970', 77) as Mainframe, l: string[] = [], known = new Set<number>(); while (!g.over) { g.step(1 / 60); for (const j of g.jobs) if (!known.has(j.id)) { known.add(j.id); l.push([j.id, j.tape, j.need, j.since.toFixed(2)].join('/')); } if (play && !g.busy && !g.heading) { const a = g.advise(); if (a) g.goto(a); } } return l; };
    const busy = seen(true), idle = seen(false); expect(busy.length).toBeGreaterThan(12); const all = new Set(busy); expect(idle.every((x) => all.has(x))).toBe(true); expect(idle.length).toBeGreaterThan(8);
    // 2007: the same crowds at the same time.
    const rush = (play: boolean) => { const g = newEra('y2007', 5) as PhotoSite, l: string[] = []; let was: unknown = null; while (!g.over) { g.step(1 / 60); if (g.rush && g.rush !== was) l.push(g.rush.k + '@' + g.rush.from.toFixed(2)); was = g.rush; if (play && !g.busy && !g.heading) { const a = g.advise(); if (a) g.goto(a); } } return l; };
    expect(rush(true)).toEqual(rush(false)); expect(rush(true).length).toBeGreaterThan(3);
    // 1999: the same machines with the same faults; another seed is another evening.
    expect(look(newEra('y1999', 9))).toBe(look(newEra('y1999', 9))); expect(look(newEra('y1999', 9))).not.toBe(look(newEra('y1999', 10)));
  });

  it('the other side works out exactly the same round, however the news arrives', () => {
    for (const e of ERAS) for (const seed of [3, 41]) {
      const a = round(e.id, seed, 'vale'), b = new DuelRun(e.id, seed); let heard = 0, i = 0;
      // In pieces of uneven size, some of them told twice, as after a broken line.
      while (heard < a.n) {
        const upto = Math.min(a.n, heard + 7 + (heard % 53)), from = i > 4 && heard % 3 === 0 ? i - 3 : i, l: DuelIn[] = []; for (let k = from; k < a.log.length && a.log[k][0] < upto; k++) l.push(a.log[k]);
        const m = readDuelNews(JSON.parse(JSON.stringify({ r: 1, i: from, l, n: upto, h: 0 })), e.id)!; expect(m).not.toBeNull(); expect(hearDuel(b, m)).toBe(true); i = Math.max(i, from + l.length); heard = upto; b.to(Math.max(0, heard - 6));
      }
      b.to(a.n); expect(b.g.over).toBe(true); a.g.news = b.g.news = []; expect(look(b.g), e.id).toBe(look(a.g)); expect(b.g.score).toBe(a.g.score);
    }
  });

  it('news with a gap waits, nonsense is turned away', () => {
    const run = new DuelRun('y1970', 1); expect(hearDuel(run, { r: 1, i: 2, l: [[5, 'a']], n: 9, h: 0 })).toBe(false); expect(run.log).toHaveLength(0);
    for (const bad of [null, 5, 'x', {}, { r: 1, i: 0, l: 'a', n: 1, h: 0 }, { r: 1, i: 0, l: [[1, 'z']], n: 1, h: 0 }, { r: 1, i: 0, l: [[1, 'g', 7]], n: 1, h: 0 }, { r: 1, i: 0, l: [[1, 's', 1e9, 0]], n: 1, h: 0 }, { r: 1, i: 0, l: [], n: 1e9, h: 0 }, { r: 1, i: 0, l: [], n: 1, h: 0, s: -4 }, { r: 1, i: 0, l: [[NaN, 'a']], n: 1, h: 0 }, { r: 1, i: -1, l: [], n: 1, h: 0 }, { r: 1, i: 0, l: [], n: 1 }]) expect(readDuelNews(bad, 'y1970'), JSON.stringify(bad)).toBeNull();
    expect(readDuelNews({ r: 1, i: 0, l: [[1, 'a']], n: 1, h: 2, s: 5, g: true, x: 'more' }, 'y1970')).toEqual({ r: 1, i: 0, l: [[1, 'a']], n: 1, h: 2, s: 5, g: true });
    // A thing that does not exist and places outside the room do no harm.
    const g = new DuelRun('y1999', 2); g.log.push([0, 'g', 'nirgends'], [3, 'w', 900, -900], [9, 's', 5, -5], [40, 's', 0, 0], [41, 'a']); g.to(600); expect(Number.isFinite(g.g.x + g.g.z)).toBe(true);
  });

  it('Kim is easy, Kolb is hard: the better one wins most rounds in every chapter', () => {
    for (const e of ERAS) {
      let vk = 0, kv = 0; const N = 12;
      for (let s = 1; s <= N; s++) { const kim = round(e.id, s * 313, 'kim', s).g.score, vale = round(e.id, s * 313, 'vale', s + 50).g.score, kolb = round(e.id, s * 313, 'kolb', s + 99).g.score; if (vale > kim) vk++; if (kolb > vale) kv++; }
      expect(vk, e.id + ' Valeria over Kim').toBeGreaterThanOrEqual(N * 0.75); expect(kv, e.id + ' Kolb over Valeria').toBeGreaterThanOrEqual(N * 0.6);
    }
  }, 60000);
});
