import { describe, expect, it } from 'vitest';
import { C, makeEvent } from '../src/index';
import { setup } from './helpers';

const kindsIn = (season: number) => {
  const t = setup();
  t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
  const out = new Set<string>();
  for (let i = 0; i < 80; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
  return out;
};

describe('seasonal rushes', () => {
  it('Christmas shopping comes in winter and the sports tournament in summer, not otherwise', () => {
    const winter = kindsIn(3), summer = kindsIn(1), spring = kindsIn(0);
    // A rush is announced a day ahead: the last day before winter already counts as winter.
    expect(winter.has('xmas')).toBe(true);
    expect(winter.has('summer')).toBe(false);
    expect(summer.has('summer')).toBe(true);
    expect(summer.has('xmas')).toBe(false);
    expect(spring.has('xmas') || spring.has('summer')).toBe(false);
  });
});
