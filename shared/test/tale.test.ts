// The story of the career: a scene for every stage, choices that come back later, three endings, and nothing of it in
// any other game.
import { describe, expect, it } from 'vitest';
import { ENDINGS, LAST_STAGE, SAVE_VERSION, TALES, TALE_BY_ID, TONI_PAY, endingOf, heart, linesOf, migrate, modMul, newGame, said, stageScene, toSave, type TaleFlag } from '../src/index';
import { setup } from './helpers';

const FLAGS: TaleFlag[] = ['kim', 'help', 'pub', 'sold', 'vale'];
const all = () => Array.from({ length: 32 }, (_, n) => Object.fromEntries(FLAGS.map((k, i) => [k, (n >> i) & 1])) as Record<string, number>);
const career = () => { const t = setup({ mode: 'career', diff: 2 }); t.s.nextInc = 1e9; return t; };

describe('the story', () => {
  it('has a scene for every stage and an ending, short ones, whatever was decided before', () => {
    for (let n = 1; n <= LAST_STAGE; n++) expect(TALE_BY_ID['st' + n], 'stage ' + n).toBeTruthy();
    expect(new Set(TALES.map((x) => x.id)).size).toBe(TALES.length);
    for (const sc of TALES) for (const f of all()) for (const o of sc.choice ? [undefined, 0, 1] : [undefined]) {
      const l = linesOf(sc, f, o); expect(l.length, sc.id).toBeGreaterThanOrEqual(2); expect(l.length, sc.id).toBeLessThanOrEqual(6);
      // Kim is only in it as somebody who works here, or as somebody who does not.
      if (sc.id !== 'st5') for (const x of l) if (x.who === 'kim' && f.kim === 0) expect(['1r']).toContain(x.k);
    }
    expect(said({ who: 'kim', mood: 'n', k: '1', if: { kim: 1 } }, {})).toBe(false); expect(said({ who: 'kim', mood: 'n', k: '1', if: { kim: 0 } }, {})).toBe(true);
  });

  it('five choices, each with two different consequences, and three endings that all can be reached', () => {
    const ch = TALES.filter((x) => x.choice && !/^b\d$/.test(x.id)); expect(ch).toHaveLength(5);
    expect(new Set(ch.flatMap((x) => x.choice!.map((o) => o.fx.flag)).filter(Boolean))).toEqual(new Set(FLAGS));
    for (const x of ch) expect(JSON.stringify(x.choice![0].fx)).not.toBe(JSON.stringify(x.choice![1].fx));
    expect(new Set(all().map(endingOf))).toEqual(new Set(ENDINGS));
    expect(heart({ kim: 1, help: 1, vale: 1 })).toBe(5); expect(heart({ pub: 1, sold: 1 })).toBe(0); expect(endingOf({})).toBe('good');
    expect(stageScene(LAST_STAGE + 1, { pub: 1, sold: 1 })).toBe('cold');
  });

  it('starts with the career and its first customer, goes on with every stage, and stays out of other games', () => {
    const t = career(); expect(t.s.tale!.wait).toEqual(['st1']); expect(Object.values(t.s.offers).map((o) => o.cust)).toContain('Kurier Flitz');
    for (const m of ['endless', 'tutorial'] as const) expect(newGame({ mode: m }).tale).toBeNull();
    expect(t.cmd({ c: 'tale', id: 'st1' })).toBe(true); expect(t.s.tale).toMatchObject({ wait: [], done: ['st1'] });
    // Seen twice, or never offered: nothing happens.
    t.cmd({ c: 'tale', id: 'st1' }); t.cmd({ c: 'tale', id: 'st13', opt: 1 }); t.cmd({ c: 'tale', id: 'nix' }); expect(t.s.tale!.done).toEqual(['st1']); expect(t.s.tale!.f).toEqual({});
    t.contract(t.server(), { pay: 30 }); t.run(5); expect(t.s.stage).toBe(2); expect(t.s.tale!.wait).toEqual(['st2']);
  });

  it('choices do what they say, once', () => {
    const t = career(), w = (id: string) => { t.s.tale!.wait = [id]; };
    t.s.rep = 50; t.s.rate = 1000; const money = t.s.money;
    w('st5'); t.cmd({ c: 'tale', id: 'st5', opt: 0 }); expect(t.s.tale!.f).toMatchObject({ kim: 1, o_st5: 1 }); expect(modMul(t.s, 'res')).toBeCloseTo(1.1);
    w('st8'); t.cmd({ c: 'tale', id: 'st8', opt: 1 }); expect(t.s.tale!.f.help).toBeUndefined(); expect(t.s.money).toBe(money + 3000);
    w('st13'); t.cmd({ c: 'tale', id: 'st13', opt: 1 }); expect(t.s.money).toBe(money + 3000 + 20000); expect(t.s.rep).toBe(44); expect(t.s.tale!.f.sold).toBe(1);
    t.cmd({ c: 'tale', id: 'st13', opt: 1 }); expect(t.s.rep).toBe(44);
    // Skipped without an answer: no consequences.
    w('st15'); t.cmd({ c: 'tale', id: 'st15' }); expect(t.s.tale!.f.vale).toBeUndefined(); expect(modMul(t.s, 'pay')).toBe(1);
    w('st10'); t.cmd({ c: 'tale', id: 'st10', opt: 7 as never }); expect(t.s.tale!.f.pub).toBeUndefined();
  });

  it('Toni grows and leaves an offer that waits a day', () => {
    const t = career(); t.s.offers = {}; t.s.nextOffer = 1e9; t.s.tale!.wait = ['st6']; t.cmd({ c: 'tale', id: 'st6' });
    const o = Object.values(t.s.offers)[0]; expect(o.cust).toBe('Flitz Express'); expect(o.exp).toBeGreaterThan(t.s.time + 1400); expect(TONI_PAY).toBeGreaterThan(1);
    expect(TALES.filter((x) => x.offer)).toHaveLength(3);
  });

  it('special moments: the first lost customer, an empty till, the moon and Mars, each once', () => {
    const t = career(); t.s.tale!.wait = []; t.s.money = -5; t.run(3); expect(t.s.tale!.wait).toEqual(['broke']); t.cmd({ c: 'tale', id: 'broke' }); t.run(3); expect(t.s.tale!.wait).toEqual([]);
    t.s.money = 5e6; t.s.stage = 16; t.s.tale!.wait = []; t.s.space.out = { mars: 1 }; t.cmd({ c: 'buyRoom', room: 'mars' }); expect(t.s.tale!.wait).toEqual(['mars']);
  });

  it('meets a career under way with an introduction, and is saved with it', () => {
    const meta = { gid: 'g', name: 'n', mode: 'career' as const, created: 1, updated: 1, played: 0 }, t = career(), save = (stage: number, mode = 'career') => { const x = JSON.parse(JSON.stringify(toSave(t.s, meta))); x.v = 41; x.state.stage = stage; x.state.mode = mode; delete x.state.tale; return migrate(x); };
    expect(save(7).v).toBe(SAVE_VERSION); expect(save(7).state.tale!.wait).toEqual(['back']); expect(save(1).state.tale!.wait).toEqual(['st1']); expect(save(7, 'endless').state.tale).toBeNull();
    t.cmd({ c: 'tale', id: 'st1' }); expect(migrate(JSON.parse(JSON.stringify(toSave(t.s, meta)))).state.tale).toEqual(t.s.tale);
  });
});
