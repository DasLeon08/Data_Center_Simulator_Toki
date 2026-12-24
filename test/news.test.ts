// The news: every entry has its words, a picture of its own and a place, the versions fall, and the count is honest.
import { beforeEach, describe, expect, it } from 'vitest';
import { NEWS, newsCount } from '../client/src/ui/news';
import { NEWS_PICS } from '../client/src/pix/newspic';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
const mem = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
beforeEach(() => mem.clear());
describe('what is new', () => {
  it('words, pictures and versions', () => {
    expect(new Set(NEWS.map((x) => x.id)).size).toBe(NEWS.length); expect([...NEWS_PICS].sort()).toEqual(NEWS.map((x) => x.id).sort()); const v = NEWS.map((x) => Number(x.v.split('.')[1])); expect([...v].sort((a, b) => b - a)).toEqual(v);
    for (const d of [de, en] as Record<string, string>[]) for (const x of NEWS) for (const k of ['t', 'd', 'p']) { expect(d[`nw.${k}.${x.id}`], k + x.id).toBeTruthy(); expect(d[`nw.${k}.${x.id}`].length).toBeLessThan(115); }
  });
  it('counts what came since the last look', () => { expect(newsCount(true)).toBe(NEWS.length); expect(newsCount(false)).toBe(0); mem.set('dcs.news', NEWS[0].id); expect(newsCount(true)).toBe(0); mem.set('dcs.news', NEWS[4].id); expect(newsCount(true)).toBe(4); mem.set('dcs.news', 'gone'); expect(newsCount(true)).toBe(NEWS.length); });
});
