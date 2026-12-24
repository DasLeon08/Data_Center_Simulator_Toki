// The words of the people in the office: every scene, saying, reason and specialisation in both languages, short enough
// for the window, and nothing written that is never said.
import { describe, expect, it } from 'vitest';
import { CREW_SCENES as ONES, DUO_SCENES, STAFF, crewWho } from '@dcs/shared';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const CREW_SCENES = [...ONES, ...DUO_SCENES];
describe('words of the team', () => {
  it('scenes: both languages, short, nobody without a name, and nothing left over', () => {
    const used = new Set(CREW_SCENES.flatMap((sc) => [...sc.lines, ...(sc.choice ?? []).flatMap((o) => [...o.then, o])].map((x) => `tale.${sc.id}.${x.k}`)));
    for (const d of [de, en] as Record<string, string>[]) {
      for (const sc of CREW_SCENES) { expect(d['tale.t.' + sc.id], sc.id).toBeTruthy(); for (const o of sc.choice ?? []) { expect(d[`tale.${sc.id}.${o.k}`].length).toBeLessThan(80); if (o.fx.hours) expect(d[`tale.${sc.id}.${o.k}`]).toContain('{m}'); } }
      for (const k of used) { expect(d[k], k).toBeTruthy(); expect(d[k].length, k).toBeLessThan(150); expect(d[k].replace('{m}', '')).not.toMatch(/[{}ß]/); }
      for (const k of Object.keys(d)) if (/^tale\.((mara|luca|nina|jonas)\d|duo[a-h])\./.test(k)) expect(used.has(k), k).toBe(true);
      for (const { id } of STAFF) expect(d['tale.who.' + crewWho(id)]).toBeTruthy();
    }
  });

  it('sayings for every moment, reasons for every mood, and both specialisations', () => {
    for (const d of [de, en] as Record<string, string>[]) {
      for (const { id } of STAFF) {
        for (const k of ['new', 'bye', 'gift', 'good', 'low', 'work', 'night', '1', '2', '3', '4']) { const x = d[`cw.say.${id}.${k}`]; expect(x, id + k).toBeTruthy(); expect(x.length, id + k).toBeLessThan(110); }
        for (const n of [1, 2]) { expect(d[`cw.perk.${id}.${n}`]).toBeTruthy(); expect(d[`cw.perkd.${id}.${n}`]).toBeTruthy(); }
        expect(d['cw.like.' + id]).toBeTruthy(); expect(d['cw.fx.' + id]).toContain('{n}');
      }
      for (const k of ['calm', 'faults', 'famous', 'known', 'unknown', 'till', 'tight', 'debt', 'busy', 'idle', 'teach']) expect(d['cw.why.' + k], k).toBeTruthy();
    }
  });
});
