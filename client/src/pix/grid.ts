// The valley of the power grid: the lake behind its dam, turbines, solar panels, the battery, the line, and the town with
// its data center; and the chart below, on which the yellow line shows what is needed and the blue one what one gives.
import { GRID_LEN, HOUR, HYDRO, cityHash, type Grid } from '@dcs/shared';
import { nightOf } from './city';
import { R, frame, line, text, textW, tiny, tinyW, type G } from './draw';

export const GZ_W = 420, GZ_H = 92, CHART_H = 96;
const mix = (a: string, b: string, k: number) => { const p = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0')).join(''); };
/** The colour for how far the frequency is off. */
export const hzColor = (f: number) => (Math.abs(f - 50) <= 0.2 ? '#4ade80' : Math.abs(f - 50) <= 0.5 ? '#facc15' : '#ef4444');

export function paintGrid(g: G, z: Grid, now: number, calm: boolean) {
  const W = GZ_W, H = GZ_H, G0 = 78, t = calm ? 0 : now, night = nightOf((z.hour * 60) % 1440), sh = (c: string) => mix(c, '#0b1020', night * 0.6), sun = z.sunAt(z.t), wind = z.windAt(z.t), clear = z.def.sun ? sun / Math.max(1, z.def.sun) : 0.5, snowy = z.def.ev.some((e) => e.k === 'snow' && z.hour > e.at - 0.3 && z.hour < e.at + e.stay + 1.2);
  for (let i = 0; i < 16; i++) R(g, mix(mix('#4f97d1', '#0a1024', night), mix('#cfe8f7', '#25304f', night), i / 15), 0, i * 5, W, 5);
  if (night > 0.4) for (let i = 0; i < 50; i++) { const q = cityHash('gs' + i); R(g, i % 4 ? '#7c8aa5' : '#f8fafc', q % W, (q >>> 9) % 40); }
  const up = (z.hour - 6) / 13; if (up > 0 && up < 1) { const sx = 40 + up * 340, sy = 40 - Math.sin(up * Math.PI) * 30; R(g, '#fef08a', sx - 6, sy - 5, 12, 10); R(g, '#fef08a', sx - 5, sy - 6, 10, 12); }
  // Clouds: as many as there is sun missing.
  const grey = z.def.sun ? 1 - clear / Math.max(0.05, Math.max(0, Math.sin(Math.max(0, Math.min(1, up)) * Math.PI)) ** 1.2) : 0.35; for (let i = 0; i < 7; i++) { const q = cityHash('gc' + i), x = (((q % 460) + t * (3 + wind * 0.25)) % 470) - 40, y = 6 + (q >>> 10) % 22; g.globalAlpha = i < 2 ? 0.7 : Math.max(0, Math.min(0.95, grey)); const c = mix(grey > 0.5 ? '#9aa7b8' : '#ffffff', '#38425e', night * 0.8); R(g, c, x, y + 4, 42, 7); R(g, c, x + 7, y, 18, 6); R(g, c, x + 22, y + 2, 13, 4); g.globalAlpha = 1; }
  // Hills behind.
  for (let x = 0; x < W; x += 2) { const y = 46 - 12 * Math.sin(x / 41 + 2) - 7 * Math.sin(x / 17); R(g, sh('#5d7f8f'), x, y, 2, G0 - y); const y2 = 60 - 7 * Math.sin(x / 33) - 4 * Math.sin(x / 11 + 1); R(g, snowy ? sh('#b8c7d8') : sh('#4f7a52'), x, y2, 2, G0 - y2); }
  R(g, snowy ? sh('#dbe5f0') : sh('#5c8a4f'), 0, G0, W, H - G0); R(g, snowy ? sh('#f1f5f9') : sh('#79a765'), 0, G0, W, 1);
  // The lake up in the mountain, its level, and the dam.
  for (let i = 0; i < 46; i++) R(g, sh(i % 7 === 3 ? '#6b7280' : '#7b8493'), 0, 24 + i, 24 + i * 0.4, 1); for (let i = 0; i < 40; i++) R(g, sh('#8a93a2'), 88, 34 + i, 12 + i * 0.45, 1); R(g, sh('#4b5563'), 14, 34, 76, 36);
  const lv = Math.round(z.lake * 32), top = 68 - lv; if (lv > 0) { R(g, sh('#1d6fa8'), 16, top, 72, lv + 1); R(g, sh('#38bdf8'), 16, top, 72, 1); for (let i = 0; i < 4; i++) R(g, sh('#7dd3fc'), 20 + ((i * 19 + Math.floor(t * 4)) % 64), top + 2 + (i % 3) * 3, 5, 1); } for (let k = 1; k < 4; k++) R(g, '#e5e7eb', 85, 68 - k * 8, 3, 1);
  // Down the pipe when it gives, up again when it pumps.
  line(g, sh('#475569'), 97, 62, 130, 74); line(g, sh('#64748b'), 97, 61, 130, 73); const flow = z.hydro; if (Math.abs(flow) > 1) for (let i = 0; i < 5; i++) { const p = (((calm ? 0.2 : now * (0.5 + Math.abs(flow) / 70)) + i / 5) % 1 + 1) % 1, q = flow > 0 ? p : 1 - p; R(g, flow > 0 ? '#7dd3fc' : '#f0abfc', 97 + q * 33, 61 + q * 12, 2, 2); }
  R(g, sh('#cbd5e1'), 126, 66, 22, 13); R(g, sh('#94a3b8'), 126, 66, 22, 2); R(g, sh('#7f1d1d'), 124, 63, 26, 3); const a = calm ? 0 : now * flow * 0.12; for (let k = 0; k < 3; k++) { const q = a + (k * Math.PI) / 3; line(g, '#1e293b', 137 - Math.cos(q) * 4, 73 - Math.sin(q) * 4, 137 + Math.cos(q) * 4, 73 + Math.sin(q) * 4); } if (flow < -1) tiny(g, 'PUMP', 129, 57, '#f0abfc');
  // Wind turbines; at a cut-out they stand still.
  if (z.def.wind) for (const [x, y, s] of [[168, 62, 1], [190, 66, 0.8], [210, 60, 1.05]] as const) { const h = Math.round(26 * s), cy = y - h; R(g, sh('#e5e7eb'), x, cy, 2, h + 12); const v = now * (0.3 + wind * 0.09), stop = wind < 2.6; for (let k = 0; k < 3; k++) { const q = (calm || stop ? 0.5 : v + x) + (k * 2.094); line(g, sh('#f8fafc'), x + 1, cy, x + 1 + Math.cos(q) * 12 * s, cy + Math.sin(q) * 12 * s); } R(g, stop ? '#ef4444' : sh('#94a3b8'), x, cy - 1, 3, 3); }
  // Solar panels on the slope.
  if (z.def.sun) for (let i = 0; i < 6; i++) { const x = 160 + i * 11, y = 74 - (i % 2) * 5; R(g, snowy ? '#f1f5f9' : mix('#1e3a8a', '#60a5fa', clear * (1 - night)), x, y - 5, 9, 5); R(g, sh('#cbd5e1'), x, y - 5, 9, 1); R(g, sh('#475569'), x + 4, y, 1, 3); }
  // The battery and how full it is.
  if (z.def.batt) { R(g, sh('#334155'), 232, 62, 22, 17); R(g, sh('#475569'), 232, 62, 22, 2); for (let i = 0; i < 5; i++) R(g, i < Math.ceil(z.charge * 5) ? (z.charge < 0.2 ? '#ef4444' : '#4ade80') : '#0f172a', 234 + i * 4, 66, 3, 9); if (Math.abs(z.batt) > 1) { const b = calm || Math.floor(now * 5) % 2; if (b) tiny(g, z.batt > 0 ? '>>' : '<<', 239, 54, z.batt > 0 ? '#facc15' : '#f0abfc'); } }
  // The line to the town, with what flows in it.
  for (const x of [156, 222, 266]) { R(g, sh('#94a3b8'), x, 48, 1, 30); R(g, sh('#94a3b8'), x - 5, 50, 11, 1); R(g, sh('#94a3b8'), x - 3, 54, 7, 1); } for (const [x0, x1] of [[150, 222], [222, 266], [266, 296]]) for (let x = x0; x < x1; x++) R(g, sh('#cbd5e1'), x, 50 + Math.round(3 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI))); if (!calm) for (let i = 0; i < 6; i++) { const p = (now * 0.8 + i / 6) % 1; R(g, hzColor(z.f), 150 + p * 146, 49 + Math.round(3 * Math.sin(p * 9) ** 2), 3, 2); }
  // The town in four districts: dark ones are easy to see.
  for (let d = 0; d < 4; d++) for (let i = 0; i < 2; i++) { const q = cityHash('gd' + d + '.' + i), x = 296 + d * 31 + i * 15 + (d > 1 ? 0 : 0), h = 14 + (q % 22), y = G0 + 1 - h, off = d >= 4 - z.dark, c = sh(['#7d8ca3', '#b45f4d', '#c2a878', '#6f9a7a', '#8a6d5b'][q % 5]); if (d === 0 && i === 0) { R(g, sh('#2f3947'), x - 1, G0 - 25, 15, 26); R(g, '#f59e0b', x - 1, G0 - 22, 15, 1); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) R(g, z.heldAt(z.t) < -2 ? '#14532d' : calm || (Math.floor(t * 4 + r * 3 + k) % 4) ? '#4ade80' : '#14532d', x + 1 + k * 4, G0 - 18 + r * 4, 2, 1); continue; } R(g, off ? '#11151d' : c, x, y, 13, h); for (let r = 0; r < Math.floor((h - 4) / 6); r++) for (let k = 0; k < 2; k++) R(g, off ? '#050608' : night > 0.3 ? ((q >>> (r * 2 + k)) % 4 ? '#fde68a' : '#1f2937') : '#b9dcf0', x + 2 + k * 6, y + 3 + r * 6, 3, 4); if (off && i && (calm || Math.floor(now * 3) % 2)) text(g, '!', x - 3, y - 11, '#f87171'); }
  if (snowy && !calm) for (let i = 0; i < 60; i++) { const q = cityHash('gn' + i); R(g, '#ffffff', ((q % W) + Math.sin(now + i) * 5 + W) % W, ((q >>> 8) + now * (10 + (i % 4) * 4)) % H); }
  // The clock and the needle.
  frame(g, 158, 3, 104, 26, '#0b0f14', hzColor(z.f)); const s = z.f.toFixed(2); text(g, s, 164, 5, hzColor(z.f), 1); tiny(g, 'HZ', 164 + textW(s) + 3, 9, '#94a3b8'); const hh = String(Math.floor(z.hour) % 24).padStart(2, '0') + ':' + String(Math.floor((z.hour % 1) * 6) * 10).padStart(2, '0'); tiny(g, hh, 256 - tinyW(hh), 9, '#cbd5e1');
  const px = (f: number) => 164 + ((Math.max(49, Math.min(51, f)) - 49) / 2) * 92; R(g, '#7f1d1d', 164, 19, 92, 5); R(g, '#a16207', px(49.5), 19, px(50.5) - px(49.5), 5); R(g, '#15803d', px(49.8), 19, px(50.2) - px(49.8), 5); const n = px(z.f); R(g, '#ffffff', n - 1, 17, 2, 9);
}

/** The scale of the chart: megawatts from the bottom to the top. */
export const MW: [number, number] = [HYDRO[0] - 6, HYDRO[1] + 14];
export const chartY = (mw: number) => 4 + ((MW[1] - mw) / (MW[1] - MW[0])) * (CHART_H - 8);
export const chartMw = (y: number) => MW[1] - ((y - 4) / (CHART_H - 8)) * (MW[1] - MW[0]);
const PAST = 13, AHEAD = 25;
/** `mem`: what was needed and given, one entry every tenth of a second. */
export function paintChart(g: G, z: Grid, W: number, mem: [t: number, need: number, give: number][], calm: boolean) {
  const H = CHART_H, k = W / (PAST + AHEAD), at = (t: number) => (t - z.t + PAST) * k, x0 = at(z.t); R(g, '#0b1220', 0, 0, W, H); R(g, 'rgba(56,189,248,0.05)', 0, 0, x0, H);
  for (let h = Math.ceil((z.t - PAST) / HOUR); h * HOUR < z.t + AHEAD; h++) { if (h < 0 || h > 24) continue; const x = Math.round(at(h * HOUR)); R(g, h % 3 ? '#131d30' : '#1e2c46', x, 0, 1, H); if (h % 3 === 0) tiny(g, String(h % 24).padStart(2, '0') + ':00', x + 2, H - 7, '#64748b'); } for (const m of [0, 40, 80]) { R(g, m ? '#17233a' : '#334155', 0, Math.round(chartY(m)), W, 1); tiny(g, String(m), 2, Math.round(chartY(m)) - 6, '#475569'); }
  const need = z.need(z.t); const dots = (f: (t: number) => number, c: string, from: number, to: number, dash: boolean) => { let py: number | null = null; for (let x = Math.max(0, Math.round(at(from))); x <= Math.min(W - 1, at(to)); x++) { const y = Math.round(chartY(f(z.t - PAST + x / k))); if (!dash || Math.floor((x + (calm ? 0 : z.t * k)) / 3) % 2) { if (py === null || Math.abs(py - y) < 2) R(g, c, x, y - 1, 1, 2); else R(g, c, x, Math.min(py, y), 1, Math.abs(py - y) + 1); } py = y; } };
  // What the forecast expects, then what really was.
  dots((t) => z.need(t, true), '#a3811a', z.t, Math.min(GRID_LEN, z.t + AHEAD), true); const past = (i: 1 | 2) => (t: number) => { let a = mem.length - 1; while (a > 0 && mem[a][0] > t) a--; return mem[a]?.[i] ?? need; }; const first = mem[0]?.[0] ?? z.t; dots(past(1), '#facc15', first, z.t, false); dots(past(2), '#38bdf8', first, z.t, false);
  const y = chartY(need), yy = chartY(z.give), ok = Math.abs(z.f - 50) <= 0.2; g.globalAlpha = 0.22; R(g, '#4ade80', x0 - 3, chartY(need + 4), 7, chartY(need - 4) - chartY(need + 4)); g.globalAlpha = 1; R(g, '#334155', Math.round(x0), 0, 1, H); line(g, ok ? '#4ade80' : '#ef4444', x0, y, x0, yy); R(g, '#facc15', x0 - 2, y - 2, 5, 5); R(g, '#38bdf8', x0 - 2, yy - 2, 5, 5); R(g, '#ffffff', x0 - 1, yy - 1, 3, 3);
  for (let x = x0 + 4; x < W; x += 6) R(g, 'rgba(56,189,248,0.35)', x, Math.round(chartY(z.want)), 3, 1);
}
