// The furniture's words and pictures: every piece has a name, a line about it and a drawing of its own size, whatever
// can be used says what that does, and a reason for every refusal.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { FURN, FURN_GROUPS, FURN_SAYS } from '@dcs/shared';
import { FURN_SIZES, furnPic, furnRect } from '../client/src/pix/furn';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

describe('furniture on the screen', () => {
  it('names, lines, uses and sayings in both languages', () => {
    for (const d of [de, en] as Record<string, string>[]) {
      for (const f of FURN) {
        expect(d['fu.' + f.id], f.id).toBeTruthy(); expect(d['fu.d.' + f.id], f.id).toBeTruthy(); expect(d['fu.d.' + f.id].length, f.id).toBeLessThan(75);
        if (f.use === 'play') expect(d['fu.s.' + f.id]).toContain('{g}'); if (f.use) expect(d[f.use === 'toggle' ? 'fu.u.toggle' : 'fu.u.' + f.id], f.id).toBeTruthy(); if (f.use === 'score') expect(d['fu.s.' + f.id]).toContain('{n}');
        for (let i = 0; i < (FURN_SAYS[f.id] ?? 0); i++) expect(d[`fu.s.${f.id}.${i}`], f.id + i).toBeTruthy(); expect(d[`fu.s.${f.id}.${FURN_SAYS[f.id] ?? 0}`]).toBeUndefined();
      }
      for (const g of ['all', ...FURN_GROUPS]) expect(d['fu.g.' + g]).toBeTruthy();
      for (const [, k] of readFileSync(new URL('../shared/src/furn.ts', import.meta.url), 'utf8').matchAll(/'(fu_\w+)'/g)) expect(d['r.' + k], k).toBeTruthy();
    }
  });

  it('every piece is painted, inside its own picture, in all its colours, on and off', () => {
    // The showcase shows small pictures of its own.
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) });
    for (const f of FURN) for (let c = 0; c < (f.cols ?? 1); c++) for (const on of [true, false]) {
      const [w, h] = FURN_SIZES[f.id]; let n = 0, out = 0, dx = 0, dy = 0;
      const g = new Proxy({}, { get: (_, k) => k === 'fillRect' ? (x: number, y: number, a: number, b: number) => { n++; expect([x, y, a, b].every(Number.isFinite), f.id).toBe(true); if (x < -7 || y < -16 || x + a > w + 7 || y + b > h + 3) out++; } : k === 'translate' ? (x: number, y: number) => { dx = x; dy = y; } : k === 'ellipse' ? () => { n++; } : () => undefined, set: () => true }) as CanvasRenderingContext2D;
      furnPic(g, f.id, 100, 50, { c, on, now: 3.7 }); expect(n, f.id).toBeGreaterThan(3); expect(out, f.id).toBe(0); expect([dx, dy]).toEqual([100, 50]);
    }
  });

  it('stands with its lower edge at the front of what it covers', () => {
    for (const f of FURN) { const r = furnRect({ k: f.id, x: 10, z: 3 }), [w, h] = FURN_SIZES[f.id]; expect([r.w, r.h]).toEqual([w, h]); if (!f.wall) { expect(r.y + r.h).toBe(72 + Math.round((3 + f.hz) * 40)); expect(Math.abs(w - f.hx * 80), f.id).toBeLessThan(6); } }
  });
});
