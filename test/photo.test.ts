// The photo mode: every setting has a name in both languages, sizes fit the format, and only letters the game can draw get into a picture.
import { describe, expect, it } from 'vitest';
import { FILTERS, FRAMES, LIGHTS, POSES, SHAPES, ZOOMS, photoSize, writable, type PhotoSet, type Shape } from '../client/src/pix/photo';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

describe('photo mode', () => {
  it('names every setting, and greets with letters the pictures know', () => {
    for (const d of [de, en] as Record<string, string>[]) {
      for (const [k, l] of [['shape', Object.keys(SHAPES)], ['light', LIGHTS], ['filter', FILTERS], ['frame', FRAMES], ['pose', POSES], ['tab', ['pic', 'who', 'frame', 'album']], ['face', ['down', 'left', 'right', 'up']]] as const) for (const v of l) expect(d[`ph.${k}.${v}`], k + v).toBeTruthy();
      for (const k of ['ph.greet', 'ph.day', 'ph.sample1', 'ph.sample2']) { const s = d[k].replace(/\{\w\}/, 'x'); expect(writable(s), k).toBe(s); expect(s.length).toBeLessThanOrEqual(36); }
    }
  });
  it('has the shape one chose at every distance', () => {
    for (const shape of Object.keys(SHAPES) as Shape[]) for (let zoom = 0; zoom < ZOOMS.length; zoom++) { const [w, h] = photoSize({ shape, zoom } as PhotoSet), [a, b] = SHAPES[shape]; expect(Math.max(w, h)).toBe(ZOOMS[zoom]); expect(Math.abs(w / h - a / b)).toBeLessThan(0.02); }
  });
  it('leaves out what it cannot draw', () => { expect(writable('Grüsse 🚀 aus «Bern» ✨')).toBe('Grüsse  aus «Bern» '); expect(writable('漢字')).toBe(''); });
});
