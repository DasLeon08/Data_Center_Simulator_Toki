// The newspaper's words: every story in every wording, every small ad, letter, number, horoscope and weather line, in both
// languages, short enough for a column, and with nothing left to fill in that the rules do not provide.
import { describe, expect, it } from 'vitest';
import { PAPER_KINDS, PAPER_POOL } from '@dcs/shared';
import { readFileSync } from 'node:fs';
import { writable } from '../client/src/pix/photo';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const src = readFileSync(new URL('../shared/src/paper.ts', import.meta.url), 'utf8');
describe('words of the Serverpost', () => {
  it('has every text, in columns that fit', () => {
    for (const d of [de, en] as Record<string, string>[]) {
      const has = (k: string, max: number, fill: string[] = []) => { const x = d[k]; expect(x, k).toBeTruthy(); expect(x.length, k).toBeLessThanOrEqual(max); for (const f of x.match(/\{(\w+)\}/g) ?? []) expect(fill, k + ' ' + f).toContain(f.slice(1, -1)); };
      for (const [k, x] of Object.entries(PAPER_KINDS)) {
        // The parameters a kind of story brings, as the rules add it.
        const call = src.match(new RegExp(`'${k}'(?: : 'behind')?, \\{ (\\w+):`)) ?? (k === 'behind' || k === 'ahead' ? ['', 'c'] : null), fill = call ? [call[1]] : [];
        for (const v of k === 'award' ? ['.1', '.2', '.3'] : x.v ? Array.from({ length: x.v }, (_, i) => '.' + i) : ['']) has('np.h.' + k + v, 46, fill);
        for (const v of x.v ? Array.from({ length: x.v }, (_, i) => '.' + i) : ['']) has('np.b.' + k + v, 215, fill); has('np.fx.' + x.tone, 40);
        expect(d[`np.h.${k}.${k === 'award' ? 4 : x.v ?? 0}`], k).toBeUndefined();
      }
      for (const k of ['ad', 'let', 'num', 'hor'] as const) { for (let i = 0; i < PAPER_POOL[k]; i++) { has(`np.${k}.${i}`, 170); expect(writable(d[`np.${k}.${i}`]), `np.${k}.${i}`).toBe(d[`np.${k}.${i}`]); } expect(d[`np.${k}.${PAPER_POOL[k]}`]).toBeUndefined(); }
      for (let i = 0; i < 4 * PAPER_POOL.wx; i++) has('np.wx.' + i, 120, ['t']);
    }
  });
});
