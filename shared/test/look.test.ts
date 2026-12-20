// The figure's look (10.4): only pieces that exist; carried in the player's state for everybody to see.
import { describe, expect, it } from 'vitest';
import { LOOK_DEFAULT, LOOK_JACKETS, sameLook, validLook } from '../src/index';
import { setup } from './helpers';

describe('figure look', () => {
  it('knows which looks are made of real pieces', () => {
    expect(validLook(LOOK_DEFAULT)).toBe(true);
    expect(validLook({ jacket: LOOK_JACKETS - 1, head: 'crown', wear: 'coat' })).toBe(true);
    for (const bad of [null, {}, { jacket: LOOK_JACKETS, head: 'cap', wear: 'vest' }, { jacket: 0, head: 'tophat', wear: 'vest' }, { jacket: 0, head: 'cap', wear: 'cape' }, { jacket: 1.5, head: 'cap', wear: 'vest' }]) expect(validLook(bad), JSON.stringify(bad)).toBe(false);
    expect(sameLook(null, LOOK_DEFAULT)).toBe(true);
    expect(sameLook({ jacket: 2, head: 'cap', wear: 'tie' }, LOOK_DEFAULT)).toBe(false);
  });

  it('is set by the person, only to real pieces', () => {
    const t = setup();
    expect(t.cmd({ c: 'look', look: { jacket: 5, head: 'beanie', wear: 'tie' } })).toBe(true);
    expect(t.s.players.p1.look).toEqual({ jacket: 5, head: 'beanie', wear: 'tie' });
    expect(t.cmd({ c: 'look', look: { jacket: 5, head: 'beanie', wear: 'tie', extra: 'x' } as never })).toBe(true);
    expect(t.s.players.p1.look).toEqual({ jacket: 5, head: 'beanie', wear: 'tie' });
    expect(t.cmd({ c: 'look', look: { jacket: 99, head: 'beanie', wear: 'tie' } })).toBe(false);
    expect(t.s.players.p1.look?.jacket).toBe(5);
  });
});
