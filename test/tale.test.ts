// The words of the story: every line in both languages, short enough for a phone, and nobody speaks without a name.
import { describe, expect, it } from 'vitest';
import { TALES, linesOf } from '@dcs/shared';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

describe('words of the story', () => {
  it('are there in both languages, short, and fill in only what they know', () => {
    for (const d of [de, en] as Record<string, string>[]) for (const sc of TALES) {
      expect(d['tale.t.' + sc.id], sc.id).toBeTruthy();
      const keys = new Set([...sc.lines, ...(sc.after ?? []), ...(sc.choice ?? []).flatMap((o) => o.then)].map((x) => x.k));
      for (const o of sc.choice ?? []) { const x = d[`tale.${sc.id}.${o.k}`]; expect(x, sc.id + o.k).toBeTruthy(); expect(x.length).toBeLessThan(80); if (o.fx.hours) expect(x).toContain('{m}'); }
      for (const k of keys) { const x = d[`tale.${sc.id}.${k}`]; expect(x, `${sc.id}.${k}`).toBeTruthy(); expect(x.length, `${sc.id}.${k}`).toBeLessThan(215); expect(x.replace(/\{[rnmvwp]\}/g, '')).not.toMatch(/[{}ß]/); }
      for (const l of [...sc.lines]) if (l.who) expect(d['tale.who.' + l.who]).toBeTruthy();
    }
    // Nothing is written that is never said.
    const used = new Set(TALES.flatMap((sc) => [...sc.lines, ...(sc.after ?? []), ...(sc.choice ?? []).flatMap((o) => [...o.then, o])].map((x) => `tale.${sc.id}.${x.k}`)));
    for (const k of Object.keys(de)) if (/^tale\.(st\d+|warm|good|cold|back|lost|broke|moon|mars|b\d)\./.test(k)) expect(used.has(k), k).toBe(true);
    expect(linesOf(TALES[0], {})).toHaveLength(4);
  });
});
