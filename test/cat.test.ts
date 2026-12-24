// The cat's words, and that its life goes on for hours in any building without getting stuck.
import { describe, expect, it } from 'vitest';
import { CAT_COATS, CAT_GIFTS, newGame } from '@dcs/shared';
import { CAT_COLS, Life } from '../client/src/pix/life';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
describe('the cat on the screen', () => {
  it('has all its words and coats', () => { for (const d of [de, en] as Record<string, string>[]) { for (const g of CAT_GIFTS) expect(d['cat.gift.' + g.id]).toContain('{n}'); for (let i = 1; i <= 5; i++) expect(d['cat.heart.' + i]).toContain('{n}'); for (let i = 0; i < CAT_COATS; i++) expect(d['cat.coat.' + i]).toBeTruthy(); } expect(CAT_COLS).toHaveLength(CAT_COATS); });
  it('uses its things, follows, and stays inside the own rooms', () => {
    const s = newGame({ mode: 'endless', seed: 3 }), life = new Life(), seen = new Set<string>(); for (const r of ['roomA', 'office', 'hall'] as const) s.rooms[r].owned = true; s.cat.love = 50; let i = 0; for (const [k, x, z] of [['catbed', 22, 3.6], ['catbox', 24, 3.6], ['bowl', 26, 3.8], ['yarn', 20.6, 3.8], ['cattree', 27.4, 3.6]] as const) s.furn['c' + i] = { id: 'c' + i++, k, room: 'office', x, z, c: 0 }; life.me = { x: 24, z: 5 };
    for (let n = 0; n < 60 * 60 * 4; n++) { life.update(s, 0.1); const c = (life as unknown as { cat: { mode: string; goal: { k: string } | null; seat: unknown; x: number; z: number } }).cat; if (c.goal && c.mode !== 'walk') seen.add(c.goal.k + (c.seat ? '^' : '')); if (n % 50 === 0) { const at = life.catAt()!; expect(Number.isFinite(at.rect.x + at.rect.y + at.x + at.z)).toBe(true); expect(at.x).toBeGreaterThan(-1); expect(at.x).toBeLessThan(34); } }
    for (const k of ['catbed^', 'catbox^', 'cattree^', 'bowl', 'yarn', 'me']) expect([...seen], k).toContain(k); life.petted(); expect((life as unknown as { hearts: number }).hearts).toBeGreaterThan(1);
  });
});
