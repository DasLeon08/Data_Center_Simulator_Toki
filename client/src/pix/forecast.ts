// One day of the weather forecast as a small landscape: sky, sun and clouds, rain or snow, a wind turbine that shows how
// hard it blows, and a thermometer. 84 by 58 pixels, drawn in code.
import { SKY_CLEAR, SKY_DULL, type DayCast } from '@dcs/shared';
import { R, line, makeCanvas, type G } from './draw';

export const FC_W = 84, FC_H = 58;
const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const LAND = ['#6aa84f', '#7fb24a', '#a9873f', '#e8eef6'], TREE = ['#4d9a4f', '#2f8f46', '#c2702a', '#94a3b8'];
const cloud = (g: G, x: number, y: number, w: number, c: string) => { R(g, c, x, y + 4, w, 6); R(g, c, x + 3, y + 1, w * 0.45, 4); R(g, c, x + w * 0.45, y - 1, w * 0.35, 6); R(g, mix(c, '#475569', 0.35), x + 1, y + 9, w - 2, 1); };
export function paintDay(g: G, c: Pick<DayCast, 'season' | 'sky' | 'wind' | 'hi' | 'heat'>, now = 1.3) {
  const dull = 1 - (c.sky - 0.3) / 0.7, hi = c.heat ? '#e58a4a' : mix(['#6fb3e8', '#3f9be6', '#8fa9cc', '#8fb0d4'][c.season], '#7d8794', dull), lo = c.heat ? '#fde3a0' : mix(['#d8ecf7', '#bfe3fb', '#f0dcc0', '#e3ebf4'][c.season], '#aab2bc', dull); for (let y = 0; y < 42; y += 3) R(g, mix(hi, lo, y / 42), 0, y, FC_W, 3);
  if (c.sky > SKY_DULL) { const r = c.heat ? 8 : 6, x = 22, y = 14; for (let q = -r; q <= r; q++) { const w = Math.floor(Math.sqrt(r * r - q * q)); R(g, c.heat ? '#fff3b0' : '#fde047', x - w, y + q, w * 2 + 1, 1); } if (c.sky >= SKY_CLEAR) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; R(g, '#fde047', x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), 2, 2); } }
  for (let x = 0; x < FC_W; x += 2) R(g, mix('#6e97a8', lo, 0.4), x, 33 - 5 * Math.sin(x / 15 + c.season), 2, 12); R(g, LAND[c.season], 0, 42, FC_W, 16); R(g, 'rgba(0,0,0,0.12)', 0, 42, FC_W, 1);
  // The own house, a tree, and the turbine: the harder it blows, the more the blades blur and the tree leans.
  R(g, '#3f4a5a', 6, 36, 20, 13); R(g, '#55627a', 6, 36, 20, 2); for (let i = 0; i < 4; i++) { R(g, '#0b1220', 8 + i * 4, 40, 3, 5); R(g, '#4ade80', 9 + i * 4, 41, 1, 1); } if (c.season === 3) R(g, '#f8fafc', 6, 35, 20, 1); const lean = Math.round(c.wind * 3); R(g, '#5f3f22', 34, 42, 2, 7); for (let i = 0; i < 4; i++) R(g, TREE[c.season], 31 + Math.round((lean * (3 - i)) / 3), 32 + i * 3, 8, 3);
  R(g, '#e5e7eb', 58, 18, 2, 32); R(g, '#cbd5e1', 57, 16, 4, 3); const a0 = now * (1 + c.wind * 5); for (let i = 0; i < 3; i++) { const a = a0 + (i * 6.283) / 3; if (c.wind > 0.65) { g.globalAlpha = 0.35; line(g, '#f8fafc', 59, 17, 59 + Math.cos(a - 0.35) * 13, 17 + Math.sin(a - 0.35) * 13); g.globalAlpha = 1; } line(g, '#f8fafc', 59, 17, 59 + Math.cos(a) * 13, 17 + Math.sin(a) * 13); }
  const n = c.sky >= SKY_CLEAR ? 0 : c.sky > SKY_DULL ? 2 : 4; for (let i = 0; i < n; i++) cloud(g, [26, 40, 2, 52][i], [9, 3, 4, 8][i], [22, 26, 24, 26][i], n > 2 ? '#8b95a3' : '#f1f5f9');
  if (c.sky <= SKY_DULL) for (let i = 0; i < 26; i++) { const x = (i * i * 11 + i * 29) % FC_W, y = 14 + ((i * i * 7 + i * 13) % 34); if (c.season === 3) R(g, '#ffffff', x, y, 1 + (i % 3 ? 0 : 1), 1); else line(g, '#bfdbfe', x, y, x - lean, y + 3); }
  if (c.wind > 0.65) for (let i = 0; i < 4; i++) R(g, 'rgba(255,255,255,0.6)', 8 + ((i * 29) % 60), 24 + i * 4, 9, 1);
  R(g, '#0b0f14', 76, 8, 5, 36); R(g, '#f8fafc', 77, 9, 3, 29); const h = Math.max(2, Math.min(28, Math.round((c.hi + 5) * 0.62))), col = c.hi >= 30 ? '#ef4444' : c.hi >= 18 ? '#f59e0b' : c.hi >= 8 ? '#22c55e' : '#38bdf8'; R(g, col, 77, 38 - h, 3, h); R(g, col, 76, 38, 5, 5); R(g, '#ffffff', 77, 39, 1, 1);
}
const done = new Map<string, string>();
export function dayUrl(c: DayCast): string { const k = [c.season, c.sky, c.wind, c.hi, c.heat].join(); let u = done.get(k); if (!u) { const [q, g] = makeCanvas(FC_W, FC_H); paintDay(g, c); if (done.size > 40) done.clear(); done.set(k, (u = q.toDataURL())); } return u; }
