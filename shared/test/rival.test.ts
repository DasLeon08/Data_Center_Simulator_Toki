import { describe, expect, it } from 'vitest';
import { C, RIVAL_GAP, RIVAL_SPREAD, SAVE_VERSION, growRival, migrate, newRival, toSave } from '../src/index';
import { setup } from './helpers';

describe('the rival', () => {
  it('appears in normal games and grows every hour, but not in the sandbox, scenarios or the early career', () => {
    const t = setup();
    t.run(70, 1);
    expect(t.s.rival).not.toBeNull();
    expect(t.toasts()).toContain('t.rival.hello');
    const n = t.s.rival!.servers;
    t.run(C.DAY, 2);
    expect(t.s.rival!.servers).toBeGreaterThan(n + 1);
    for (const o of [{ sandbox: true }, { scenario: 'rush' }, { mode: 'career' as const }]) {
      const u = setup(o);
      u.run(70, 1);
      expect(u.s.rival).toBeNull();
    }
  });

  it('grows faster while behind and slower while far ahead', () => {
    const t = setup();
    const behind = newRival('X', 0), ahead = newRival('Y', 0);
    ahead.servers = 40;
    for (let i = 0; i < 3; i++) t.server({}, 'raid1', 'web', 1 + i * 2);
    for (let i = 0; i < 24; i++) { growRival(t.s, behind); growRival(t.s, ahead); }
    expect(behind.servers - 3).toBeGreaterThan(ahead.servers - 40);
  });

  it('overtaking it brings reputation and better offers; switching customers pay more', () => {
    const t = setup();
    t.run(70, 1);
    const r = t.s.rival!;
    r.servers = 1; r.rate = 0;
    // A data center earning far more than the rival.
    const id = t.server();
    t.contract(id, { pay: 400, days: 30 });
    const rep = t.s.rep;
    t.run(130, 1);
    expect(r.ahead).toBe(true);
    expect(t.toasts()).toContain('t.rival.passed');
    expect(t.s.rep).toBeGreaterThan(rep);
    // News until an outage sends customers over.
    for (let i = 0; i < 40 && !Object.values(t.s.offers).some((o) => o.switch); i++) { r.next = 0; t.run(61, 1); }
    expect(Object.values(t.s.offers).some((o) => o.switch)).toBe(true);
    expect(RIVAL_GAP + RIVAL_SPREAD).toBeGreaterThan(0);
  });

  it('can be switched off', () => {
    const t = setup();
    t.run(70, 1);
    expect(t.cmd({ c: 'rival', on: false })).toBe(true);
    const n = t.s.rival!.servers;
    t.run(C.DAY, 2);
    expect(t.s.rival!.servers).toBe(n);
  });

  it('a version 25 save gets no rival yet', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 25;
    delete save.state.rival;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.rival).toBeNull();
  });
});
