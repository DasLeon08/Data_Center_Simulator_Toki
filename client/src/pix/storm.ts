// The storm as pixels: lightning that comes every few seconds, rain on the windows, and the picture in its window.
import { STORM_LEN, STORM_WAVES, type SimState, type StormNight } from '@dcs/shared';
import { R, type G } from './draw';
import { calmNow } from './pal';

const EVERY = 7;
/** The lightning at a moment: its number, and how far it has come (negative: not yet). */
function bolt(now: number): { no: number; d: number } {
  const no = Math.floor(now / EVERY);
  return { no, d: now - no * EVERY - (Math.abs(Math.sin(no * 91.7) * 4375.5) % 1) * (EVERY - 1) };
}
/** Brightness of the flash, 0 to 1: a double flicker. Whoever asked for calm pictures sees none. */
export function lightning(now: number): number {
  if (calmNow()) return 0;
  const { d } = bolt(now);
  return d < 0 ? 0 : d < 0.08 ? 1 : d < 0.16 ? 0.15 : d < 0.28 ? 0.75 : d < 0.45 ? 0.2 : 0;
}
/** The number of the lightning that has struck last: a new one means thunder. */
export const lightningNo = (now: number) => { const { no, d } = bolt(now); return d >= 0 ? no : no - 1; };

/** Rain and flashes in a window of the given size. */
export function rainPane(g: G, x: number, y: number, w: number, h: number, now: number) {
  const f = lightning(now);
  R(g, `rgba(${f > 0.3 ? '226,232,240' : '30,41,59'},${(0.55 + f * 0.4).toFixed(2)})`, x, y, w, h);
  const run = calmNow() ? 0 : now;
  for (let i = 0; i < w / 3; i++) {
    const p = (run * (1.6 + (i % 4) * 0.25) + i * 0.37) % 1;
    R(g, 'rgba(147,197,253,0.75)', x + ((i * 7) % w), y + Math.floor(p * (h - 2)), 1, 2);
  }
}

export const STORM_W = 320, STORM_H = 64;
/** The data center in the storm: lit while the power is there, clouds and rain heavier the closer the night is. */
export function stormBanner(g: G, s: SimState, c: StormNight, now: number) {
  const on = s.time >= c.at, f = on ? lightning(now) : 0, run = calmNow() ? 0 : now, ground = 54;
  const sky = f > 0.3 ? ['#94a3b8', '#64748b'] : on ? ['#0b1220', '#1e293b'] : ['#475569', '#94785a'];
  R(g, sky[0], 0, 0, STORM_W, 26); R(g, sky[1], 0, 26, STORM_W, 38);
  // Clouds drift from left to right.
  for (let i = 0; i < 9; i++) {
    const x = ((i * 47 + run * (4 + (i % 3) * 2)) % (STORM_W + 80)) - 60, y = 2 + (i % 3) * 6;
    const col = f > 0.3 ? '#cbd5e1' : on ? '#334155' : '#64748b';
    R(g, col, x, y + 4, 56, 7); R(g, col, x + 8, y, 30, 6); R(g, on ? '#1e293b' : '#475569', x + 3, y + 10, 50, 2);
  }
  if (f > 0.3) {
    // The bolt itself, somewhere else every time.
    let x = 40 + (lightningNo(now) * 83) % 240, y = 16;
    while (y < ground - 4) { const nx = x + (((y * 13 + x * 7) % 9) - 4); R(g, '#fef9c3', Math.min(x, nx), y, Math.abs(nx - x) + 2, 2); R(g, '#fef9c3', nx, y, 2, 6); x = nx; y += 5; }
  }
  // The city and in front of it the data center; its windows go dark with the power.
  for (let i = 0; i < 16; i++) { const w = 12 + (i * 5) % 9, h = 9 + (i * 7) % 15; R(g, on ? '#111827' : '#334155', i * 21 - 4, ground - h, w, h); if (!on || i % 3) R(g, '#ca8a04', i * 21, ground - h + 4, 2, 2); }
  const grid = s.power.hq.grid, lit = grid ? '#fde68a' : s.power.hq.ups > 0 ? '#f87171' : '#1f2937';
  R(g, '#4b5563', 112, 32, 96, 24); R(g, '#6b7280', 112, 32, 96, 2); R(g, '#374151', 116, 28, 14, 4); R(g, '#374151', 188, 26, 10, 6);
  for (let i = 0; i < 9; i++) { R(g, lit, 118 + i * 10, 37, 6, 4); R(g, lit, 118 + i * 10, 45, 6, 4); }
  R(g, '#0b0d0f', 154, 48, 12, 8);
  R(g, '#111827', 0, ground + 2, STORM_W, 8);
  if (on) for (let i = 0; i < 90; i++) { const p = (run * 1.9 + i * 0.173) % 1; R(g, 'rgba(147,197,253,0.55)', (i * 37 + Math.floor(p * 14)) % STORM_W, Math.floor(p * STORM_H), 1, 3); }
}

/** Which wave is running (index), or -1 before the first and after the last. */
export const waveNow = (s: SimState, c: StormNight) => (s.time < c.at || s.time >= c.at + STORM_LEN ? -1 : Math.min(STORM_WAVES.length, c.wave) - 1);
