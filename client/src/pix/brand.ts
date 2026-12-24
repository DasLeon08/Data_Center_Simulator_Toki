// The front of a server of one's own brand: eight designs, eight paints, five kinds of lights, one to four units high,
// with the company's sign on it.
import { BAYS, PARTS, type Design } from '@dcs/shared';
import { R, logoMark, makeCanvas, type G } from './draw';

export const FRONT_W = 112, frontH = (form: number) => form * 13 + 1;
/** Paint: the metal, its light edge, its shadow. */
export const PAINT: [string, string, string][] = [['#2b3440', '#4b5a6b', '#161c24'], ['#e2e8f0', '#ffffff', '#a8b4c2'], ['#b91c1c', '#ef4444', '#7f1313'], ['#1d4ed8', '#5b8bff', '#122f86'], ['#15803d', '#3ec46f', '#0c4d24'], ['#ea580c', '#ffa05c', '#96370a'], ['#7c3aed', '#b18cff', '#4c1d95'], ['#ca9a04', '#fde047', '#7d5f03']];
export const LED: string[][] = [['#4ade80'], ['#38bdf8'], ['#fbbf24'], ['#f472b6'], ['#ef4444', '#fbbf24', '#4ade80', '#38bdf8', '#a78bfa']];
export type Front = Pick<Design, 'form' | 'front' | 'col' | 'led' | 'disk' | 'disks'>;

/** Paints it with the top left corner at 0, 0. `t`: seconds, for the lights (0: they stand still). */
export function serverFront(g: G, d: Front, logo: number, sign: string, t = 0) {
  const H = frontH(d.form), [a, hi, lo] = PAINT[d.col], led = LED[d.led], light = (i: number) => (t && Math.sin(t * (3 + (i % 3)) + i * 1.9) < -0.55 ? '#111827' : led[(i + (led.length > 1 ? Math.floor(t * 4) : 0)) % led.length]);
  // The ears with their handles, the body, and what the front is made of.
  R(g, '#94a3b8', 0, 0, FRONT_W, H); for (const x of [0, FRONT_W - 6]) { R(g, '#cbd5e1', x, 0, 6, 1); R(g, '#475569', x + 2, 3, 2, 2); R(g, '#475569', x + 2, H - 5, 2, 2); if (d.form > 1) { R(g, '#64748b', x + 1, H / 2 - 5, 4, 11); R(g, '#e2e8f0', x + 1, H / 2 - 5, 1, 11); } }
  const x0 = 7, w = FRONT_W - 14, h = H - 2, y0 = 1; R(g, lo, x0, y0, w, h); R(g, a, x0, y0, w, h - 1); R(g, hi, x0, y0, w, 1);
  const fx = x0 + 24, fw = w - 27, fy = y0 + 2, fh = h - 5, wood = d.front === 4;
  if (d.front === 0) {
    // Trays for the disks, as many as fit; those with a disk have a light.
    const cols = 4, rows = d.form === 1 ? 1 : d.form === 2 ? 2 : 4, tw = Math.floor(fw / cols), th = Math.floor(fh / rows), n = Math.min(cols * rows, Math.ceil((d.disks / BAYS[d.form]) * cols * rows));
    for (let i = 0; i < cols * rows; i++) { const x = fx + (i % cols) * tw, y = fy + Math.floor(i / cols) * th; R(g, '#0b0f14', x, y, tw - 1, th - 1); if (i < n) { R(g, PARTS[d.disk]?.kind === 'disk' && d.disk.startsWith('hdd') ? '#64748b' : '#334155', x + 1, y + 1, tw - 3, th - 3); R(g, hi, x + 1, y + 1, 2, th - 3); R(g, light(i), x + tw - 5, y + 2, 2, 2); } }
  } else if (d.front === 1) { R(g, '#0b0f14', fx, fy, fw, fh); for (let y = 0; y < fh; y += 2) for (let x = y % 4 ? 0 : 2; x < fw; x += 4) R(g, a, fx + x, fy + y, 2, 1); for (let i = 0; i < d.form * 3; i++) R(g, light(i), fx + 4 + ((i * 23) % (fw - 8)), fy + 1 + ((i * 7) % Math.max(1, fh - 2)), 1, 1); }
  else if (d.front === 2) { for (let y = 1; y + 5 <= fh + 1; y += 7) for (let x = 1; x + 5 < fw; x += 7) { R(g, lo, fx + x, fy + y, 5, 5); R(g, '#0b0f14', fx + x + 1, fy + y, 3, 5); R(g, '#0b0f14', fx + x, fy + y + 1, 5, 3); if ((x / 7 + y / 7) % 4 < 0.3) R(g, light(x + y), fx + x + 2, fy + y + 2, 1, 1); } }
  else if (d.front === 3) { for (let x = 0; x < fw - 1; x += 4) { R(g, '#0b0f14', fx + x, fy, 2, fh); R(g, hi, fx + x + 2, fy, 1, fh); } R(g, light(0), fx + fw - 8, fy + fh - 2, 6, 1); }
  else if (wood) { R(g, '#7c4a21', fx, fy, fw, fh); for (let y = 0; y < fh; y += 3) { R(g, '#8f5a2c', fx, fy + y, fw, 1); for (let x = (y * 13) % 17; x < fw; x += 19) R(g, '#5e3516', fx + x, fy + y + 1, 7, 1); } R(g, '#d9b98a', fx, fy, fw, 1); R(g, '#e7d3ad', fx + fw - 12, fy + fh - 4, 9, 2); R(g, light(0), fx + fw - 11, fy + fh - 4, 2, 2); }
  else if (d.front === 5) { R(g, '#05070a', fx, fy, fw, fh); R(g, 'rgba(255,255,255,0.10)', fx + 6, fy, 14, fh); R(g, 'rgba(255,255,255,0.06)', fx + 24, fy, 5, fh); for (let x = 2; x < fw - 2; x += 3) R(g, light(x), fx + x, fy + fh - 2, 2, 1); for (let i = 0; i < d.form; i++) R(g, 'rgba(255,255,255,0.18)', fx + fw - 14, fy + 2 + i * 9, 10, 1); }
  else if (d.front === 6) { R(g, lo, fx, fy, fw, fh); for (let y = 0; y < fh; y++) { const x = Math.round((fh - y) * 0.8); R(g, hi, fx + 12 + x, fy + y, 9, 1); R(g, '#f8fafc', fx + 24 + x, fy + y, 3, 1); } R(g, light(1), fx + fw - 9, fy + 2, 2, 2); R(g, light(2), fx + fw - 6, fy + 2, 2, 2); }
  else { R(g, '#0b0f14', fx, fy, fw, fh); const c = led[0], m = fx + (fw >> 1), ey = fy + Math.max(1, (fh >> 1) - 3 - (d.form > 1 ? 2 : 0)), s = d.form > 1 ? 4 : 2, blink = t && t % 3.4 < 0.14; for (const x of [m - 12, m + 12 - s]) R(g, c, x, blink ? ey + (s >> 1) : ey, s, blink ? 1 : s); const my = ey + s + (d.form > 1 ? 4 : 2); R(g, c, m - 7, my, 14, 1); R(g, c, m - 9, my - 1, 2, 1); R(g, c, m + 7, my - 1, 2, 1); }
  // The company's sign and the switch at the left.
  const by = y0 + (h >> 1) - 5; R(g, lo, x0 + 3, by, 11, 11); R(g, '#0b0f14', x0 + 3, by, 11, 10); logoMark(g, x0 + 5, by + 1, 8, logo, sign); R(g, light(7), x0 + 17, by + 2, 3, 3); R(g, '#0b0f14', x0 + 17, by + 6, 3, 2);
}
/** A picture of it, enlarged by whoever shows it. */
export function frontPic(d: Front, logo: number, sign: string, t = 0): HTMLCanvasElement { const [c, g] = makeCanvas(FRONT_W, frontH(d.form)); serverFront(g, d, logo, sign, t); return c; }
