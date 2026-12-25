// The taster day: somebody comes to the door, watches, asks what fits, learns from good answers, and goes home. After three
// real successes one of them comes back.
import { describe, expect, it } from 'vitest';
import { APP_DAYS, C, OFFICE, SAVE_VERSION, TASTER_ASKS, TASTER_BYE, TASTER_DAY, TASTER_MAX, appFast, appHere, migrate, reached, tasterMark, tasterSay, tasterTopic, type Cmd } from '../src/index';
import { setup } from './helpers';

function start() {
  const t = setup({ diff: 0 }), s = t.s; s.rooms.office.owned = true; s.nextInc = s.nextDecision = s.finds.next = s.paper.next = s.auction.next = 1e12; for (let i = 0; i < 3; i++) { const id = t.build(); t.rackIt(id, i + 1); } const tell = () => t.events.filter((e) => e.e === 'taster') as { k: string; id?: string; mark?: number }[]; return { ...t, tell };
}
const cup = (t: ReturnType<typeof start>) => { t.s.players.p1.x = OFFICE.coffee.x; t.s.players.p1.z = OFFICE.coffee.z - 0.6; };
const come = (t: ReturnType<typeof start>) => { t.run(3, 1); t.s.taster!.next = t.s.time; t.s.time = Math.ceil(t.s.time / C.DAY) * C.DAY + 600; t.run(3, 1); };
describe('the taster day', () => {
  it('nobody comes to a company that has only just begun, then somebody stands at the door for a day', () => {
    const e = setup({ diff: 0 }); e.run(1500, 1); expect(e.s.taster).toBeUndefined(); const t = start(); come(t); expect(t.s.taster!.ask).toBeTruthy(); expect(t.tell().map((x) => x.k)).toEqual(['come']); t.run(C.DAY + 5, 1); expect(t.s.taster!.ask).toBeNull(); expect(t.s.taster!.next).toBeGreaterThan(t.s.time + 3 * C.DAY); expect(t.cmd({ c: 'taster', a: 'yes' })).toBe(false);
  });
  it('asks about what one is doing, one question at a time, each only once', () => {
    const t = start(); come(t); expect(t.cmd({ c: 'taster', a: 'yes' })).toBe(true); const d = () => t.s.taster!.cur!; expect(d().q).toBeNull(); expect(t.cmd({ c: 'taster', a: 'say', i: 0 })).toBe(false); t.run(15, 1); cup(t); expect(t.cmd({ c: 'coffee' })).toBe(true); expect(d().q).toBe('coffee1'); expect(t.tell().at(-1)).toMatchObject({ k: 'ask', id: 'coffee1' });
    t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false }); expect(d().q).toBe('coffee1'); expect(t.cmd({ c: 'taster', a: 'say', i: 7 as never })).toBe(false); expect(t.cmd({ c: 'taster', a: 'say', i: 0 })).toBe(true); expect(d()).toMatchObject({ know: 2, fun: 0, q: null }); t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false }); expect(d().q).toBeNull(); t.run(46, 1); t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false }); expect(d().q).toBe('order1'); t.cmd({ c: 'taster', a: 'say', i: 2 }); expect(d()).toMatchObject({ know: 2, fun: 1 });
    // At a quiet moment something general; never the same twice, and not without end.
    for (let i = 0; i < 700 && t.s.taster!.cur && !d().end; i++) { t.run(1, 1); if (t.s.taster!.cur && d().q) t.cmd({ c: 'taster', a: 'say', i: 1 }); } const ids = d().said.map((x) => x[0]); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThan(5); expect(ids.length).toBeLessThanOrEqual(TASTER_MAX);
  });
  it('ends after a day, waits to say goodbye, leaves a drawing and a page in the album', () => {
    const t = start(); come(t); t.cmd({ c: 'taster', a: 'yes' }); expect(t.cmd({ c: 'taster', a: 'bye' })).toBe(false); t.run(TASTER_DAY + 3, 1); expect(t.s.taster!.cur!.end).toBe(true); t.s.taster!.cur!.know = 10; const rep = t.s.rep; expect(t.cmd({ c: 'taster', a: 'bye' })).toBe(true); expect(t.s.taster!.cur).toBeNull(); expect(t.s.taster!.l[0]).toMatchObject({ mark: 3 }); expect(t.s.rep).toBeCloseTo(rep + 1.5); expect(t.s.auction.free.drawing).toBe(1); expect(t.tell().at(-1)).toMatchObject({ k: 'home', mark: 3 }); expect(t.cmd({ c: 'taster', a: 'bye' })).toBe(false);
    // Whoever is not said goodbye to goes home alone.
    come(t); t.cmd({ c: 'taster', a: 'yes' }); t.run(TASTER_DAY + TASTER_BYE + 5, 1); expect(t.s.taster!.cur).toBeNull(); expect(t.s.taster!.l).toHaveLength(2); expect(t.s.taster!.l[0].mark).toBe(1);
  });
  it('after three real successes one of them comes back, and work goes a little faster', () => {
    const t = start(); for (let i = 0; i < APP_DAYS; i++) { expect(appHere(t.s)).toBe(false); come(t); t.cmd({ c: 'taster', a: 'yes' }); t.s.taster!.cur!.know = 12; t.s.taster!.cur!.until = t.s.time; t.run(2, 1); t.cmd({ c: 'taster', a: 'bye' }); } expect(t.s.taster!.app).toBeTruthy(); expect(appFast(t.s)).toBe(1); t.run(2 * C.DAY + 5, 1); expect(appHere(t.s)).toBe(true); expect(appFast(t.s)).toBeGreaterThan(1); expect(t.tell().filter((x) => x.k === 'app')).toHaveLength(1); expect(reached(t.s).some((e) => e.k === 'app')).toBe(true);
  });
  it('one can do without', () => { const t = start(); come(t); expect(t.cmd({ c: 'taster', a: 'off', on: true })).toBe(true); expect(t.s.taster!.ask).toBeNull(); t.s.taster!.next = 0; t.run(2 * C.DAY, 1); expect(t.s.taster!.ask).toBeNull(); t.cmd({ c: 'taster', a: 'off', on: false }); t.run(C.DAY, 1); expect(t.s.taster!.ask).toBeTruthy(); });
  it('every subject can come up, and marks follow what was learned', () => {
    const l: Cmd[] = [{ c: 'rackInsert', rack: 'x', u: 1 }, { c: 'cableEnd', dev: 'x' }, { c: 'power', server: 'x', on: true }, { c: 'setRaid', server: 'x', level: 'raid1' }, { c: 'installOs', server: 'x', os: 'linux' }, { c: 'installSvc', server: 'x', svc: 'web' }, { c: 'order', parts: {}, express: false }, { c: 'accept', offer: 'x' }, { c: 'swap', server: 'x' }, { c: 'research', id: 'x' }, { c: 'buyRoom', room: 'roomA' }, { c: 'upgrade', what: 'cool' }, { c: 'upgrade', what: 'ups' }, { c: 'benchTest', server: 'x' }, { c: 'coffee' }, { c: 'cat', a: 'pet' }, { c: 'furn', a: 'put', k: 'sofa', x: 1, z: 1 }, { c: 'buyRobot', site: 'hq' }, { c: 'energy', what: 'solar' }]; const got = new Set(l.map(tasterTopic)); for (const q of TASTER_ASKS) if (q.on) expect(got.has(q.on), q.id).toBe(true); expect(tasterTopic({ c: 'ping', x: 0, y: 0, z: 0 })).toBeNull(); expect([0, 3, 4, 8, 9, 16].map(tasterMark)).toEqual([1, 1, 2, 2, 3, 3]);
  });
  it('lies in the save, and nonsense is thrown away', () => {
    const t = start(); come(t); t.cmd({ c: 'taster', a: 'yes' }); t.run(15, 1); cup(t); t.cmd({ c: 'coffee' }); expect(tasterSay(t.s, 1)).toBe(true); const save = (f: (s: typeof t.s) => void = () => {}) => { const c = JSON.parse(JSON.stringify(t.s)); f(c); return migrate({ v: SAVE_VERSION, meta: {}, state: c } as never).state; }; expect(save().taster).toEqual(t.s.taster); expect(save((s) => { s.taster!.cur!.q = 'nope'; }).taster).toBeUndefined(); expect(save((s) => { s.taster!.l = 7 as never; }).taster).toBeUndefined(); expect(save((s) => { s.taster!.cur!.said = [['coffee1', 9]]; }).taster).toBeUndefined();
  });
});
