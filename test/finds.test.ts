// The finds' words and pictures: name, year, story and memory in both languages, and a drawing of its own for each.
import { describe, expect, it } from 'vitest';
import { FINDS, FIND_SETS } from '@dcs/shared';
import { FIND_H, FIND_PIC, FIND_W } from '../client/src/pix/finds';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

describe('finds on the screen', () => {
  it('every thing has its words', () => { for (const d of [de, en] as Record<string, string>[]) { for (const f of FINDS) for (const [k, max] of [['fi.', 24], ['fi.y.', 26], ['fi.f.', 190], ['fi.m.', 130]] as const) { expect(d[k + f.id], k + f.id).toBeTruthy(); expect(d[k + f.id].length, k + f.id).toBeLessThanOrEqual(max); } for (const s of FIND_SETS) expect(d['fi.set.' + s]).toBeTruthy(); expect(new Set(FINDS.map((f) => d['fi.' + f.id])).size).toBe(24); } });
  it('every thing has its picture, inside the frame', () => {
    expect(Object.keys(FIND_PIC).sort()).toEqual(FINDS.map((f) => f.id).sort());
    for (const f of FINDS) { let n = 0; const g = new Proxy({}, { get: (_, k) => k === 'fillRect' ? (x: number, y: number, w: number, h: number) => { n++; expect(x >= 0 && y >= 0 && x + w <= FIND_W && y + h <= FIND_H, `${f.id} ${x},${y},${w},${h}`).toBe(true); } : () => undefined, set: () => true }) as CanvasRenderingContext2D; FIND_PIC[f.id](g); expect(n, f.id).toBeGreaterThan(8); }
  });
});
