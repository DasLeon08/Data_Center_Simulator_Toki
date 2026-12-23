import { describe, expect, it } from 'vitest';
import { ADS_PAY, C, DECISION_GAP, DECISION_SPREAD, DECISION_TTL, SAVE_VERSION, STARTUP_TIME, makeDecision, migrate, modMul, newRival, priceNow, toSave } from '../src/index';
import { setup } from './helpers';

function withDecision(k: Parameters<typeof makeDecision>[2], o: Parameters<typeof setup>[0] = {}) {
  const t = setup({ capital: 200_000, ...o });
  // No rival here: its price war would mix into the measured offer factor.
  t.s.rival = { ...newRival('X', 0), on: false };
  t.s.rate = 1000;
  t.s.decision = makeDecision(t.s, 'd1', k);
  return t;
}

describe('decisions', () => {
  it('come now and then in a normal game, but not in the sandbox, scenarios or early in the career', () => {
    const t = setup({ diff: 2 });
    t.run(DECISION_GAP + DECISION_SPREAD + 30, 1);
    expect(t.toasts()).toContain('t.decNew');
    for (const o of [{ sandbox: true }, { scenario: 'rush' }, { mode: 'career' as const }]) {
      const u = setup(o);
      u.run(DECISION_GAP + DECISION_SPREAD + 30, 1);
      expect(u.toasts()).not.toContain('t.decNew');
    }
  });

  it('an unanswered one runs out without any effect; declining does nothing either', () => {
    const t = withDecision('ads');
    const money = t.s.money;
    t.run(DECISION_TTL + 2, 1);
    expect(t.s.decision).toBeNull();
    expect(t.toasts()).toContain('t.decGone');
    expect(t.s.mods).toHaveLength(0);
    const u = withDecision('school');
    expect(u.cmd({ c: 'decide', id: 'd1', opt: 1 })).toBe(true);
    expect(u.s.decision).toBeNull();
    expect(u.s.money).toBe(200_000);
    expect(money).toBeGreaterThan(0);
  });

  it('a campaign costs money and makes offers pay more for a day', () => {
    const t = withDecision('ads');
    const cost = t.s.decision!.cost;
    expect(cost).toBe(3000);
    expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 })).toBe(true);
    expect(t.s.money).toBe(200_000 - cost);
    expect(modMul(t.s, 'pay')).toBeCloseTo(ADS_PAY);
    t.run(C.DAY + 2, 1);
    expect(modMul(t.s, 'pay')).toBe(1);
    expect(t.s.mods).toHaveLength(0);
  });

  it('needs the money, and an old card cannot be answered', () => {
    const t = withDecision('startup');
    t.s.money = 10;
    expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 })).toBe(false);
    expect(t.cmd({ c: 'decide', id: 'zz', opt: 0 })).toBe(false);
    expect(t.s.decision).not.toBeNull();
  });

  it('the startup pays out after two days: three times the stake or half of it', () => {
    const t = withDecision('startup');
    const cost = t.s.decision!.cost;
    t.cmd({ c: 'decide', id: 'd1', opt: 0 });
    const after = t.s.money;
    t.run(STARTUP_TIME + 2, 1);
    const back = t.s.money - after;
    expect([cost * 3, Math.round(cost * 0.5)].some((x) => Math.abs(back - x) < 400)).toBe(true);
    expect(t.toasts().some((k) => k === 't.decInvestWin' || k === 't.decInvestLoss')).toBe(true);
  });

  it('the bet is won without an SLA breach and lost with one', () => {
    const win = withDecision('bet');
    const gain = win.s.decision!.gain!;
    win.cmd({ c: 'decide', id: 'd1', opt: 0 });
    const m0 = win.s.money;
    win.run(C.DAY + 2, 1);
    expect(win.toasts()).toContain('t.decBetWin');
    expect(win.s.money - m0).toBeGreaterThan(gain - 400);
    const lose = withDecision('bet');
    lose.cmd({ c: 'decide', id: 'd1', opt: 0 });
    lose.run(10, 1);
    lose.s.stats.cleanAt = lose.s.time;
    lose.run(C.DAY, 1);
    expect(lose.toasts()).toContain('t.decBetLoss');
  });

  it('the power deal makes power cheaper and announces a test cut at the headquarters', () => {
    const t = withDecision('power');
    const before = priceNow(t.s);
    t.cmd({ c: 'decide', id: 'd1', opt: 0 });
    expect(priceNow(t.s)).toBeCloseTo(before * 0.7);
    expect(Object.values(t.s.incidents).some((i) => i.k === 'outage' && i.target === 'hq' && i.ph === 0)).toBe(true);
  });

  it('the dealer sells the most used spare part at half price', () => {
    const t = setup({ capital: 200_000 });
    t.server();
    t.s.decision = makeDecision(t.s, 'd1', 'parts');
    const d = t.s.decision;
    expect(d.part).toBe('hdd2');
    const inv = t.s.inv.hdd2 ?? 0;
    t.cmd({ c: 'decide', id: 'd1', opt: 0 });
    expect(t.s.inv.hdd2).toBe(inv + 6);
  });

  it('a version 22 save gets no decision yet', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 22;
    delete save.state.decision; delete save.state.nextDecision; delete save.state.mods;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.decision).toBeNull();
    expect(m.state.mods).toEqual([]);
    expect(m.state.nextDecision).toBeGreaterThan(m.state.time);
  });
});

describe('cards nobody answers (13.4)', () => {
  it('come less and less often, and as before once one is answered', async () => {
    const { setup } = await import('./helpers'), { DECISION_GAP, DECISION_REST } = await import('../src/index'), t = setup({ capital: 100_000 }); t.s.nextInc = 1e9;
    const pass = () => { t.s.decision = { id: 'x', k: 'pizza', until: t.s.time + 2, cost: 10 }; t.s.nextDecision = t.s.time; t.run(4); expect(t.s.decision).toBeNull(); return t.s.nextDecision - t.s.time; };
    const [a, b, c, d] = [pass(), pass(), pass(), pass()]; expect(a).toBeGreaterThan(DECISION_GAP * DECISION_REST - 10); expect(b).toBeGreaterThan(a + 200); expect(c).toBeGreaterThan(b + 200); expect(d).toBeCloseTo(c, -1);
    t.s.decision = { id: 'y', k: 'pizza', until: 1e9, cost: 10 }; t.cmd({ c: 'decide', id: 'y', opt: 1 }); expect(t.s.stats.decSkip).toBe(0); expect(pass()).toBeCloseTo(a, -1);
  });
});
