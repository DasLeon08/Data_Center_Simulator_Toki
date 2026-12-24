// The second book: it begins after the career, waits for what a chapter asks, counts votes from what was really done,
// and can be won with every past.
import { describe, expect, it } from 'vitest';
import { BOOK, BOOK_CH, C, DOORS_LEN, DOORS_MAX, FINDS, GYM_CALL, HOUSE_PRICE, HOUSE_SHARE, KOLB_LOUD, KOLB_QUIET, NOA_JOBS, ROOM, SAVE_VERSION, TALE_BY_ID, VOTE_MAX, bookDone, bookProgress, chapterOn, doorsBad, doorsCost, doorsVotes, housePay, linesOf, migrate, newBook, newGame, noaFast, printPaper, ringPay, roomRent, toSave, votes, votesOf } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
/** A career that has just seen its ending. */
const after = (f: Record<string, number> = {}): T => { const t = setup({ mode: 'career', diff: 1, seed: 4 }); const s = t.s; s.stage = 17; s.nextInc = s.nextDecision = 1e9; s.finds.next = 1e9; s.nextOffer = 1e9; s.offers = {}; s.money = 500_000; s.rep = 90; s.tale = { wait: [], done: ['st16', 'good'], f }; return t; };
const wait = (t: T, id: string, max = 3000) => { let n = 0; while (!t.s.tale!.wait.includes(id) && n++ < max) t.run(1); expect(t.s.tale!.wait, id).toContain(id); };
const see = (t: T, id: string, opt?: 0 | 1) => { wait(t, id); t.cmd({ c: 'tale', id, ...(opt === undefined ? {} : { opt }) }); };

describe('the second book', () => {
  it('has seven chapters with a scene each, and something new to do in every one', () => {
    expect(BOOK_CH).toBe(7); for (let i = 1; i <= BOOK_CH; i++) { const sc = TALE_BY_ID['b' + i]; expect(sc, 'b' + i).toBeTruthy(); for (const f of [{}, { kim: 1, vale: 1, sold: 1, mercy: 1 }] as Record<string, number>[]) for (const o of sc.choice ? [0, 1] : [undefined]) { const n = linesOf(sc, f, o).length; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(6); } }
    expect(new Set(BOOK.flatMap((c) => c.goals.map((g) => g.k))).size).toBe(6); expect(BOOK[2].goals).toContainEqual({ k: 'votes', n: 52 });
  });

  it('only begins in a career that is over, some hours later, and waits for each chapter', () => {
    const early = setup({ mode: 'career', seed: 4 }); early.run(30); expect(early.s.tale!.book).toBeUndefined(); const free = setup({ mode: 'endless', seed: 4 }); free.run(30); expect(free.s.tale).toBeNull();
    const t = after(), s = t.s; t.run(5); expect(s.tale!.book).toMatchObject({ ch: 1, told: false }); expect(t.cmd({ c: 'book', a: 'doors' })).toBe(false); const at = s.time; wait(t, 'b1'); expect(s.time - at).toBeGreaterThan(400);
    expect(chapterOn(s)).toBe(0); see(t, 'b1'); expect(chapterOn(s)).toBe(1); t.run(800); expect(s.tale!.book!.ch).toBe(1);
    // Something old and something new.
    s.finds.got.push('chip'); t.run(3); expect(bookProgress(s, { k: 'find' }).done).toBe(true); expect(s.tale!.book!.ch).toBe(1); const m = s.money; s.stats.built++; t.run(2); expect(s.tale!.book).toMatchObject({ ch: 2, told: false }); expect(s.money - m).toBeGreaterThan(7000);
    // Nothing left to find is no dead end.
    const u = after(); u.s.finds.got = FINDS.map((x) => x.id); see(u, 'b1'); expect(bookProgress(u.s, { k: 'find' }).done).toBe(true);
  });

  it('counts votes for what is really there, within limits, and Kolb takes some away', () => {
    const t = after(), s = t.s; s.tale!.done.push('b1'); s.tale!.book = { ...newBook(0), ch: 2, told: true }; const of = (id: string) => votesOf(s).find((x) => x.id === id)?.n;
    expect(of('rep')).toBe(18); expect(of('kolb')).toBeUndefined(); s.tale!.done.push('b2'); expect(of('kolb')).toBe(KOLB_QUIET); s.tale!.f.loud = 1; expect(of('kolb')).toBe(KOLB_LOUD); expect(of('sold')).toBeUndefined(); s.tale!.f.sold = 1; expect(of('sold')).toBeLessThan(0);
    const was = votes(s); s.cat.love = 100; s.ring.n = 40; s.finds.got = FINDS.map((x) => x.id); s.stats.dayHist = 31; s.tale!.f = { kim: 1, help: 1, vale: 1 }; expect(of('cat')).toBe(5); expect(of('calls')).toBe(VOTE_MAX.calls); expect(of('clean')).toBe(10); expect(of('friends')).toBe(10); expect(votes(s)).toBeGreaterThan(was + 30);
    for (const x of votesOf(s)) expect(x.n).toBeLessThanOrEqual(VOTE_MAX[x.id] ?? 0); expect(Object.values(VOTE_MAX).reduce((a, b) => a + b!, 0)).toBeGreaterThan(100); expect(votes(s)).toBeLessThanOrEqual(97);
  });

  it('an open day costs something, needs daylight, and faults cost votes', () => {
    const t = after(), s = t.s; s.tale!.done.push('b1', 'b2', 'b3'); s.tale!.book = { ...newBook(0), ch: 3, told: true }; s.time = Math.ceil(s.time / C.DAY) * C.DAY + 60; expect(doorsBad(s)).toBe('bk_hours'); expect(t.cmd({ c: 'book', a: 'doors' })).toBe(false);
    s.time += 9 * 60; const m = s.money, cost = doorsCost(s); expect(t.cmd({ c: 'book', a: 'doors' })).toBe(true); expect(m - s.money).toBe(cost); expect(doorsBad(s)).toBe('bk_now'); expect(bookProgress(s, { k: 'doors' }).done).toBe(false); t.run(DOORS_LEN + 2); const b = s.tale!.book!; expect(b.open).toBeNull(); expect(b.doors).toBeGreaterThanOrEqual(7); expect(bookProgress(s, { k: 'doors' }).done).toBe(true); expect(doorsBad(s)).toBe('bk_today');
    expect(doorsVotes(s, { bad: 200, n: 240 })).toBeLessThan(doorsVotes(s, { bad: 0, n: 240 })); expect(doorsVotes(s, { bad: 240, n: 240 })).toBeGreaterThanOrEqual(2); s.tale!.f.loud = 1; expect(doorsVotes(s, { bad: 0, n: 1 })).toBe(10);
    for (let i = 0; i < 4; i++) { s.time = (Math.floor(s.time / C.DAY) + 1) * C.DAY + 600; t.cmd({ c: 'book', a: 'doors' }); t.run(DOORS_LEN + 2); } expect(b.days).toBe(DOORS_MAX); expect(b.doors).toBeLessThanOrEqual(VOTE_MAX.doors!);
  });

  it('is won in the end, alone or together, with an empty past as well as with a rich one', () => {
    for (const [f, opt] of [[{ sold: 1, pub: 1 }, 1], [{ kim: 1, vale: 1, help: 1 }, 0]] as [Record<string, number>, 0 | 1][]) {
      const t = after({ ...f }), s = t.s; see(t, 'b1'); s.finds.got.push('chip'); s.stats.built++; see(t, 'b2', opt); if (f.sold) expect(votes(s)).toBeLessThan(40);
      s.ring.n = 5; s.stats.dayHist = 31; s.cat.love = 70; s.finds.got = FINDS.slice(0, 12).map((x) => x.id); s.tale!.book!.from = [0, 0]; for (const r of ['tech', 'sales', 'buy', 'res'] as const) { s.staff[r] = true as never; s.crew.m[r].mood = 80; }
      see(t, 'b3'); for (let d = 0; d < 3 && s.tale!.book!.ch === 3; d++) { s.time = (Math.floor(s.time / C.DAY) + 1) * C.DAY + 600; s.stats.dayHist = 31; s.rep = 90; t.cmd({ c: 'book', a: 'doors' }); t.run(DOORS_LEN + 3); }
      expect(s.tale!.book!.ch, JSON.stringify(votesOf(s))).toBe(4); see(t, 'b4'); expect(chapterOn(s)).toBe(4);
      if (opt) { expect(t.cmd({ c: 'book', a: 'send' })).toBe(true); expect(t.cmd({ c: 'book', a: 'send' })).toBe(false); t.run(200); expect(s.tale!.book!.gym).toBe(1); } else { const m = s.money; t.cmd({ c: 'book', a: 'gym', stars: 0 }); expect(s.tale!.book!.gym).toBe(0); t.cmd({ c: 'book', a: 'gym', stars: 3 }); expect(s.money - m).toBe(ringPay(s, GYM_CALL.lvl, 3)); expect(t.cmd({ c: 'book', a: 'gym', stars: 3 })).toBe(false); }
      wait(t, 'b5'); const yes = s.tale!.book!.yes; expect(yes).toBeGreaterThan(50); const m = s.money, rent = roomRent(s, 'closet'); t.cmd({ c: 'tale', id: 'b5', opt }); expect(m - s.money).toBe(opt ? HOUSE_SHARE : HOUSE_PRICE); expect(roomRent(s, 'closet')).toBe(opt ? rent : 0); expect(roomRent(s, 'dc2')).toBe(ROOM.dc2.rent); expect(housePay(s)).toBe(opt ? 1.04 : 1);
      see(t, 'b6', 0); expect(noaFast(s)).toBe(1); for (let i = 0; i < 5; i++) s.furn['x' + i] = { id: 'x' + i, k: 'cactus', room: 'closet', x: 1 + i, z: 1, c: 0 }; see(t, 'b7', opt); t.run(2); expect(bookDone(s)).toBe(true); expect(noaFast(s)).toBe(NOA_JOBS); expect(s.auction.free.keyframe).toBe(1);
      const done = s.tale!.done.length; t.run(3000); expect(s.tale!.done.length).toBe(done); expect(s.tale!.wait).toEqual([]);
    }
  });

  it('the gym is a call of its own that no random call can lead to', () => { const s = newGame({ mode: 'endless', call: 'gym' } as never); expect(s.call).toMatchObject({ id: 'gym', theme: 'gym' }); expect(s.call!.faults).toHaveLength(4); });

  it('the key is a present: not for sale, and it comes back when it is taken down', () => {
    const t = after(), s = t.s; const put = () => t.cmd({ c: 'furn', a: 'put', k: 'keyframe', x: 5.9, z: 0, col: 0 } as never); s.players[Object.keys(s.players)[0]].x = 5.9; s.players[Object.keys(s.players)[0]].z = 1.2; expect(put()).toBe(false); s.auction.free.keyframe = 1; const m = s.money; let ok = false; for (let x = 1; x < 7 && !ok; x += 0.25) ok = t.cmd({ c: 'furn', a: 'put', k: 'keyframe', x, z: 0, col: 0 } as never); expect(ok).toBe(true); expect(s.money).toBe(m); const id = Object.keys(s.furn)[0]; expect(s.auction.free.keyframe).toBeUndefined(); t.cmd({ c: 'furn', a: 'sell', id }); expect(s.auction.free.keyframe).toBe(1); expect(s.money).toBe(m);
  });

  it('is in the newspaper, is saved, and a broken one begins anew', () => {
    const t = after(), s = t.s; printPaper(s); s.tale!.done.push('b1', 'b2', 'b3', 'b4', 'b5'); s.tale!.book = { ...newBook(0), ch: 5, told: true, yes: 58, days: 1, doors: 8 }; expect(printPaper(s).st[0]).toMatchObject({ k: 'vote', p: { n: '58 : 42' } }); expect(printPaper(s).st.map((x) => x.k)).not.toContain('vote');
    const meta = { gid: 'g', name: 'n', mode: 'career' as const, created: 1, updated: 1, played: 0 }, back = (change: (b: Record<string, unknown>) => void) => { const x = JSON.parse(JSON.stringify(toSave(s, meta))); change(x.state.tale.book); return migrate(x); }; expect(back(() => {}).v).toBe(SAVE_VERSION); expect(back(() => {}).state.tale!.book).toEqual(s.tale!.book); expect(back((b) => { b.ch = 'x'; }).state.tale!.book).toBeUndefined(); expect(back((b) => { b.open = { until: null }; }).state.tale!.book).toBeUndefined();
  });
});
