// The words of the chronicle: every milestone the rules know has a sentence, an icon and, where somebody scribbles, a note.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHRON_KINDS, CHRON_NOTES, chronText } from '../client/src/ui/chron';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
import { FEASTS, MEGAS, SITE_IDS } from '@dcs/shared';
describe('the chronicle in words', () => {
  it('knows every kind of entry', () => {
    const src = readFileSync(new URL('../shared/src/chron.ts', import.meta.url), 'utf8'), used = new Set([...src.matchAll(/(?:one|steps)\('(\w+)'/g)].map((m) => m[1]).concat('start', 'begin')); expect(used.size).toBeGreaterThan(28); expect([...used].sort()).toEqual([...CHRON_KINDS].sort());
    for (const d of [de, en] as Record<string, string>[]) { for (const k of used) expect(d['ck.' + k], k).toBeTruthy(); for (const [k, w] of Object.entries(CHRON_NOTES)) { expect(d['ck.n.' + k], k).toBeTruthy(); expect(d['tale.who.' + w], w).toBeTruthy(); } for (const x of Object.keys(d)) if (x.startsWith('ck.n.')) expect(CHRON_NOTES[x.slice(5)], x).toBeTruthy(); }
  });
  it('puts names in where they belong', () => {
    const l = [...SITE_IDS.map((x) => ({ t: 1, k: 'site', x })), ...MEGAS.map((m) => ({ t: 1, k: 'mega', x: m.id as string })), ...FEASTS.map((f) => ({ t: 1, k: 'feast', x: f.id })), ...['tech', 'sales', 'buy', 'res'].map((x) => ({ t: 1, k: 'staff', x })), ...Array.from({ length: 15 }, (_, i) => ({ t: 1, k: 'stage', n: i + 2 })), { t: 1, k: 'money', n: 100_000 }, { t: 1, k: 'sub', x: 'CloudKolb' }];
    for (const e of l) expect(chronText(e), JSON.stringify(e)).not.toMatch(/\{\w\}|undefined|(site|mega|fe|stage|tale|ck)\.\w/); expect(chronText({ t: 1, k: 'money', n: 100_000 })).toMatch(/100/);
  });
});
