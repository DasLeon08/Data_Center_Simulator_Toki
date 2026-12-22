// Which messages pop up: what asks for something does, what looks after itself stays in the log.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newGame, type SimState } from '@dcs/shared';
import { LOG_ONLY, calmWarn, popsUp, routine } from '../client/src/messages';
import { de } from '../client/src/lang/de';

const game = (up = 0): SimState => {
  const s = newGame({ mode: 'endless', diff: 2, capital: 1000, seed: 1 } as never);
  for (let i = 0; i < up; i++) s.contracts['k' + i] = { id: 'k' + i, up: true } as never;
  return s;
};

describe('messages', () => {
  it('pop up in a small data center and become routine in a big one', () => {
    for (const k of ['t.completed', 't.autoAssigned', 't.robotSwapped']) {
      expect(popsUp(k, game(2), false), k).toBe(true);
      expect(popsUp(k, game(12), false), k).toBe(false);
    }
  });

  it('leave out a danger the own protection catches, but never one that hits', () => {
    const s = game();
    expect(popsUp('i.ransomWarn', s, false)).toBe(true);
    s.security.sub = true; s.infra.ddosSub = true;
    expect(popsUp('i.ransomWarn', s, false)).toBe(false);
    expect(popsUp('i.ddosWarn', s, false)).toBe(false);
    for (const k of ['i.ransom', 'i.outage', 'i.coolFail', 'i.diskFail', 't.breach', 't.lost', 'i.flare', 'i.meteor', 't.moonNightBad', 't.stormStart']) expect(popsUp(k, s, false), k).toBe(true);
  });

  it('leave the daily rhythm of the moon base out once the player has seen a night through', () => {
    const s = game();
    expect(routine('t.moonSleep', s)).toBe(false);
    s.moon.step = 4; s.moon.auto = true;
    for (const k of ['t.moonSleep', 't.moonNight', 't.moonLaunch', 't.moonCargo']) expect(routine(k, s), k).toBe(true);
  });

  it('do not repeat what the open tablet shows, and do not stop the time-lapse for routine', () => {
    expect(popsUp('t.assigned', game(), true)).toBe(false);
    expect(popsUp('t.assigned', game(), false)).toBe(true);
    expect(calmWarn('t.rival.price', game())).toBe(true);
    expect(calmWarn('i.outageWarn', game())).toBe(false);
  });

  it('names only messages that exist', () => {
    const src = readFileSync('client/src/messages.ts', 'utf8');
    const keys = [...src.matchAll(/'([ti]\.[\w.]+)'/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(25);
    expect(keys.filter((k) => !(k in de))).toEqual([]);
    expect(LOG_ONLY.size).toBeGreaterThan(10);
  });
});
