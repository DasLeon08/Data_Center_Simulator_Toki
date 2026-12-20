// Which pieces of the figure the badges unlock, and what is worn when a chosen piece is locked.
import { describe, expect, it } from 'vitest';
import { LOOK_DEFAULT } from '@dcs/shared';
import { HEAD_UNLOCK, JACKET_UNLOCK, PIECES, WEAR_UNLOCK, open, wearable } from '../client/src/look';
import { BADGES } from '../client/src/badges';

const earned = (n: number, extra: string[] = []) => Object.fromEntries([...BADGES.slice(0, n).map((b) => b.id), ...extra].map((id) => [id, 1]));

describe('figure pieces', () => {
  it('has a rule for every piece, and the rules name real badges', () => {
    expect(JACKET_UNLOCK).toHaveLength(PIECES.jacket.length);
    for (const id of PIECES.head) expect(id in HEAD_UNLOCK, id).toBe(true);
    for (const id of PIECES.wear) expect(id in WEAR_UNLOCK, id).toBe(true);
    const ids = new Set(BADGES.map((b) => b.id));
    for (const u of [...JACKET_UNLOCK, ...Object.values(HEAD_UNLOCK), ...Object.values(WEAR_UNLOCK)]) if (u?.badge) expect(ids.has(u.badge), u.badge).toBe(true);
    // Some pieces are free from the start, so there is something to choose on the first day.
    expect(PIECES.head.filter((id) => !HEAD_UNLOCK[id]).length).toBeGreaterThanOrEqual(3);
  });

  it('opens pieces by number of badges or by one badge', () => {
    expect(open({ n: 5 }, earned(4))).toBe(false);
    expect(open({ n: 5 }, earned(5))).toBe(true);
    expect(open({ badge: 'gold' }, earned(0))).toBe(false);
    expect(open({ badge: 'gold' }, earned(0, ['gold']))).toBe(true);
    expect(open(null, {})).toBe(true);
  });

  it('wears the default for pieces that are locked', () => {
    const want = { jacket: 9, head: 'crown', wear: 'coat' };
    expect(wearable(want, earned(0))).toEqual(LOOK_DEFAULT);
    expect(wearable(want, earned(60, ['gold', 'researchprize']))).toEqual(want);
    expect(wearable({ jacket: 2, head: 'hair', wear: 'plain' }, {})).toEqual({ jacket: 2, head: 'hair', wear: 'plain' });
    expect(wearable('nonsense', {})).toEqual(LOOK_DEFAULT);
  });
});

describe('headwear pictures', () => {
  it('paints only the head: its colours never take the letters of the face and body', async () => {
    const { HEADWEAR } = await import('../client/src/pix/sprites');
    // s skin, e eyes, h hair, j jacket, v vest, p pants, b boots; y/Y are the hard hat's own colours and may change.
    for (const [id, hw] of Object.entries(HEADWEAR)) {
      for (const k of Object.keys(hw.pal)) expect('sehjvpb'.includes(k), `${id} uses ${k}`).toBe(false);
      for (const row of [...(hw.rows ?? []), ...(hw.side ?? [])]) expect(row, id).toHaveLength(14);
    }
  });
});
