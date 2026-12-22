// Small tools for painting pixel art on a canvas: filled rectangles, sprites from text rows, lines and the two fonts.
import { GLYPHS, MISSING, TINY } from './glyphs';

export type G = CanvasRenderingContext2D;
export interface Rect { x: number; y: number; w: number; h: number }

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** A filled rectangle; everything in the game is made of these. */
export function R(g: G, c: string, x: number, y: number, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

/** A box with an edge of one pixel. */
export function frame(g: G, x: number, y: number, w: number, h: number, fill: string, edge: string) {
  R(g, edge, x, y, w, h);
  R(g, fill, x + 1, y + 1, w - 2, h - 2);
}

/** A sprite from rows of letters; each letter picks a colour, "." and unknown letters stay empty. */
export function sprite(g: G, rows: readonly string[], x: number, y: number, pal: Record<string, string | undefined>, flip = false) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j], n = row.length;
    for (let i = 0; i < n; i++) {
      const ch = row[flip ? n - 1 - i : i];
      if (ch === '.') continue;
      // Runs of one colour become one rectangle.
      let m = 1;
      while (i + m < n && row[flip ? n - 1 - i - m : i + m] === ch) m++;
      const c = pal[ch];
      if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, m, 1); }
      i += m - 1;
    }
  }
}

/** A line of single pixels. */
export function line(g: G, c: string, x0: number, y0: number, x1: number, y1: number) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  g.fillStyle = c;
  // Straight lines (most cables) are one rectangle instead of a pixel each.
  if (x0 === x1 || y0 === y1) { g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1); return; }
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (let n = 0; n < 4000; n++) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}

/** A dashed outline; `phase` moves the dashes along. */
export function dashRect(g: G, c: string, r: Rect, phase = 0, dash = 2) {
  g.fillStyle = c;
  const p = ((Math.floor(phase) % (dash * 2)) + dash * 2) % (dash * 2);
  for (let i = -p; i < r.w; i += dash * 2) {
    const a = Math.max(0, i), b = Math.min(r.w, i + dash);
    if (b > a) { g.fillRect(r.x + a, r.y, b - a, 1); g.fillRect(r.x + r.w - b, r.y + r.h - 1, b - a, 1); }
  }
  for (let i = -p; i < r.h; i += dash * 2) {
    const a = Math.max(0, i), b = Math.min(r.h, i + dash);
    if (b > a) { g.fillRect(r.x + r.w - 1, r.y + a, 1, b - a); g.fillRect(r.x, r.y + r.h - b, 1, b - a); }
  }
}

/** Width of a text in the game font. */
export function textW(s: string, scale = 1): number {
  let w = 0;
  for (const ch of s) w += ((GLYPHS[ch] ?? MISSING).w + 1) * scale;
  return Math.max(0, w - scale);
}

/** Writes in the game font; `y` is the top of the cell (capitals start one pixel lower). Returns where the text ends. */
export function text(g: G, s: string, x: number, y: number, c: string, scale = 1): number {
  g.fillStyle = c;
  for (const ch of s) {
    const gl = GLYPHS[ch] ?? MISSING;
    for (const [rx, ry, n] of gl.runs) g.fillRect(x + rx * scale, y + ry * scale, n * scale, scale);
    x += (gl.w + 1) * scale;
  }
  return x;
}

/** What the tiny font can write: capitals without accents, except for the umlauts, which have letters of their own. */
const plain = (s: string) => [...s.toUpperCase()].map((ch) => (TINY[ch] ? ch : ch.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))).join('');
export const tinyW = (s: string) => Math.max(0, [...plain(s)].length * 4 - 1);

/** Writes in the tiny font (capitals only, 5 pixels tall). */
export function tiny(g: G, s: string, x: number, y: number, c: string) {
  g.fillStyle = c;
  for (const ch of plain(s)) {
    for (const [px, py] of TINY[ch] ?? TINY['?']) g.fillRect(x + px, y + py, 1, 1);
    x += 4;
  }
}

/** The company logo, `size` pixels wide: 0 a square ring, 1 a disc, 2 a triangle, 3 a diamond. */
export function logoMark(g: G, x: number, y: number, size: number, shape: number, color: string) {
  g.fillStyle = color;
  const c = (size - 1) / 2;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const dx = px - c, dy = py - c;
    const inside = shape === 1 ? dx * dx + dy * dy <= c * c + 0.5
      : shape === 2 ? py >= size * 0.1 && Math.abs(dx) <= ((py - size * 0.1) / (size * 0.9)) * c + 0.5
        : shape === 3 ? Math.abs(dx) + Math.abs(dy) <= c + 0.5
          : Math.max(Math.abs(dx), Math.abs(dy)) <= c && Math.max(Math.abs(dx), Math.abs(dy)) >= c - Math.max(1, size / 5);
    if (inside) g.fillRect(x + px, y + py, 1, 1);
  }
}

/** Cuts a text so it fits a width in the game font. */
export function fit(s: string, max: number): string {
  if (textW(s) <= max) return s;
  let out = '';
  for (const ch of s) { if (textW(out + ch + '…') > max) break; out += ch; }
  return out + '…';
}

/** A small dark plate with tiny writing and a coloured tab, as on the door signs. Returns its width. */
export function plate(g: G, s: string, x: number, y: number, tab: string, ink = '#e9edf1'): number {
  const w = tinyW(s) + 8;
  frame(g, x, y, w, 9, '#262b32', '#0b0d0f');
  R(g, tab, x + 1, y + 1, 2, 7);
  tiny(g, s, x + 5, y + 2, ink);
  return w;
}

/** A name tag in the game font on a dark plate, centred above a point. */
export function tag(g: G, s: string, cx: number, y: number, ink: string) {
  const w = textW(s) + 6, x = Math.round(cx - w / 2);
  frame(g, x, y, w, 12, '#1b1f25', '#0b0d0f');
  text(g, s, x + 3, y + 1, ink);
}

/** A small generator of repeatable random numbers, so the speckles of a floor stay where they are. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
