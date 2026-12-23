// The pace of the game: whatever asks for attention keeps a distance from the last thing that did, and good news that
// comes at the same moment shares one message.
import { describe, expect, it } from 'vitest';
import { newGame, type SimState } from '@dcs/shared';
import { CREW_GAP, Pace, QUIET, SCENE_GAP, SELF_OPENED, handsFull } from '../client/src/pace';
import { CHEER, LOG_ONLY, popsUp } from '../client/src/messages';

describe('the pace', () => {
  it('starts free, keeps quiet after every interruption, and never goes back in time', () => {
    const p = new Pace(); expect(p.free(0)).toBe(true); expect(p.freeForScene(0, true)).toBe(true);
    p.touch(100); expect(p.free(100 + QUIET - 1)).toBe(false); expect(p.free(100 + QUIET)).toBe(true);
    p.touch(50); expect(p.free(100 + QUIET - 1)).toBe(false); p.reset(); expect(p.free(0)).toBe(true);
  });

  it('scenes keep a longer distance from each other, those of the team the longest', () => {
    const p = new Pace(); p.sceneAt(0); expect(p.free(QUIET)).toBe(true); expect(p.freeForScene(QUIET, false)).toBe(false);
    expect(p.freeForScene(SCENE_GAP, false)).toBe(true); expect(p.freeForScene(SCENE_GAP, true)).toBe(false); expect(p.freeForScene(CREW_GAP, true)).toBe(true);
    // Whoever has just been hired need not wait for the quiet, only for the last scene.
    p.touch(CREW_GAP); expect(p.freeForScene(CREW_GAP + 1, true)).toBe(false); expect(p.freeForScene(CREW_GAP + 1, true, true)).toBe(true); p.sceneAt(CREW_GAP + 1); expect(p.freeForScene(CREW_GAP + 9, true, true)).toBe(false); p.reset(); p.sceneAt(0);
    // Something else in between counts as well.
    p.touch(SCENE_GAP - 5); expect(p.freeForScene(SCENE_GAP, false)).toBe(false); expect(QUIET).toBeLessThan(SCENE_GAP); expect(SCENE_GAP).toBeLessThan(CREW_GAP); expect(SELF_OPENED.has('tale')).toBe(true); expect(SELF_OPENED.has('mgmt')).toBe(false);
  });
});

describe('something serious', () => {
  it('is what needs both hands, not what is taken care of or simply lasts', () => {
    const s = newGame({ mode: 'endless', diff: 2, seed: 1 } as never), inc = (k: string, x = {}) => { s.incidents = { a: { id: 'a', k, ph: 1, target: 'closet', at: 0, ...x } } as never; return handsFull(s); };
    for (const k of ['outage', 'ransom', 'thief', 'ddos', 'fiber']) expect(inc(k), k).toBe(true); for (const k of ['heat', 'disk', 'fan']) expect(inc(k), k).toBe(false);
    expect(inc('outage', { ph: 0 })).toBe(false); expect(inc('ddos', { scrub: true })).toBe(false); s.infra.ddosSub = true; expect(inc('ddos')).toBe(false); s.infra.fiber2 = 1 as never; expect(inc('fiber')).toBe(false);
    s.rooms.closet.coolBad = 2; expect(inc('cooling')).toBe(true); s.rooms.closet.coolBad = 3; expect(inc('cooling')).toBe(false);
  });
});

describe('fewer messages (13.4)', () => {
  const game = (n = 0, players = 1): SimState => { const s = newGame({ mode: 'endless', diff: 2, capital: 1000, seed: 1 } as never); for (let i = 0; i < n; i++) s.contracts['k' + i] = { id: 'k' + i, up: true } as never; for (let i = 0; i < players; i++) s.players['p' + i] = { id: 'p' + i } as never; return s; };

  it('one parcel is news, the next ones on the ramp are not, and none is in a big data center', () => {
    const s = game(); const crate = (i: number) => { s.items['c' + i] = { id: 'c' + i, kind: 'crate', parts: {}, loc: { t: 'ramp', i } } as never; };
    crate(0); expect(popsUp('t.delivered', s, false)).toBe(true); crate(1); expect(popsUp('t.delivered', s, false)).toBe(false); expect(popsUp('t.delivered', game(9), false)).toBe(false);
  });

  it('a choice is no news to whoever made it, but it is to the others in a room', () => {
    expect(popsUp('t.decYes', game(0, 1), false)).toBe(false); expect(popsUp('t.decYes', game(0, 2), false)).toBe(true);
  });

  it('what a card or a note says already is not said again, and serious things are never good news', () => {
    for (const k of ['t.stormWarn', 't.rival.hello', 't.dailyOpen', 't.chalOpen']) expect(LOG_ONLY.has(k), k).toBe(true);
    for (const k of CHEER) { expect(k.startsWith('i.'), k).toBe(false); expect(['t.breach', 't.lost', 't.rival.behind'].includes(k), k).toBe(false); }
  });
});
