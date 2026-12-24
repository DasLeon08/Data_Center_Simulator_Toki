// The cable tangle on a green cutting mat: cables that are free shine and carry little packets, those that cross another
// one are dull, and a spark sits on every crossing. Plugs that are screwed down lie on a plate with four screws.
import { KNOT_H, KNOT_W, type KnotGame, type KnotSpot } from '@dcs/shared';
import { R, dashRect, makeCanvas, type G } from './draw';

export const CABLE = ['#38bdf8', '#f97316', '#facc15', '#a78bfa', '#f472b6', '#4ade80', '#f8fafc', '#fb7185'];
let mat: HTMLCanvasElement | null = null;
function table(): HTMLCanvasElement {
  if (mat) return mat; const [c, g] = makeCanvas(KNOT_W, KNOT_H); R(g, '#3b2a1c', 0, 0, KNOT_W, KNOT_H); for (let y = 0; y < KNOT_H; y += 5) R(g, y % 10 ? '#45321f' : '#3f2d1d', 0, y, KNOT_W, 2);
  R(g, 'rgba(0,0,0,0.35)', 6, 7, KNOT_W - 10, KNOT_H - 11); R(g, '#14532d', 5, 5, KNOT_W - 10, KNOT_H - 10); R(g, '#166534', 5, 5, KNOT_W - 10, 1); for (let x = 16; x < KNOT_W - 8; x += 16) R(g, x % 80 ? '#175a33' : '#1f7a45', x, 8, 1, KNOT_H - 16); for (let y = 8; y < KNOT_H - 8; y += 16) R(g, (y - 8) % 80 ? '#175a33' : '#1f7a45', 8, y, KNOT_W - 16, 1);
  R(g, '#1f7a45', 8, 8, KNOT_W - 16, 1); R(g, '#1f7a45', 8, KNOT_H - 9, KNOT_W - 16, 1); R(g, '#1f7a45', 8, 8, 1, KNOT_H - 16); R(g, '#1f7a45', KNOT_W - 9, 8, 1, KNOT_H - 16); return (mat = c);
}
/** A line of small squares from one point to another; `skip`: with gaps. */
function line(g: G, a: KnotSpot, b: KnotSpot, c: string, w: number, off = 0, skip = false) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)))), o = Math.floor(w / 2); g.fillStyle = c; for (let i = 0; i <= n; i++) { if (skip && i % 7 > 4) continue; g.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n) - o + off, Math.round(a.y + ((b.y - a.y) * i) / n) - o + off, w, w); }
}
const at = (a: KnotSpot, b: KnotSpot, k: number) => ({ x: Math.round(a.x + (b.x - a.x) * k), y: Math.round(a.y + (b.y - a.y) * k) });
/** What a plug belongs to: seven little things, chosen by its number; whoever has many cables is a switch. */
function plug(g: G, x: number, y: number, i: number, deg: number, on: boolean, blink: boolean) {
  const led = on ? '#4ade80' : blink ? '#ef4444' : '#7f1d1d';
  if (deg >= 5) { R(g, '#0f172a', x - 9, y - 5, 19, 11); R(g, '#334155', x - 9, y - 5, 19, 1); R(g, '#1e293b', x - 8, y - 3, 17, 7); for (let k = 0; k < 4; k++) R(g, on || (k + i) % 3 ? '#4ade80' : led, x - 7 + k * 4, y - 2, 2, 2); R(g, '#475569', x - 7, y + 2, 14, 1); return; }
  const k = i % 7; R(g, '#0b0f14', x - 6, y - 6, 13, 13);
  if (k === 0) { R(g, '#475569', x - 5, y - 5, 11, 11); R(g, '#1e293b', x - 4, y - 4, 9, 3); R(g, '#1e293b', x - 4, y, 9, 3); R(g, led, x + 2, y - 3, 2, 1); R(g, led, x + 2, y + 1, 2, 1); } else if (k === 1) { R(g, '#cbd5e1', x - 5, y - 5, 11, 8); R(g, on ? '#0ea5e9' : '#334155', x - 4, y - 4, 9, 6); R(g, '#94a3b8', x - 1, y + 3, 3, 2); R(g, '#cbd5e1', x - 3, y + 5, 7, 1); }
  else if (k === 2) { R(g, '#1f2937', x - 3, y - 5, 7, 11); R(g, on ? '#a7f3d0' : '#475569', x - 2, y - 4, 5, 8); R(g, '#9ca3af', x, y + 5, 1, 1); } else if (k === 3) { R(g, '#e2e8f0', x - 5, y - 2, 11, 7); R(g, '#f8fafc', x - 3, y - 5, 7, 3); R(g, '#94a3b8', x - 3, y + 1, 7, 1); R(g, led, x + 3, y - 1, 2, 1); }
  else if (k === 4) { R(g, '#374151', x - 5, y - 1, 11, 6); R(g, '#9ca3af', x - 4, y - 5, 1, 4); R(g, '#9ca3af', x + 4, y - 5, 1, 4); for (let q = 0; q < 3; q++) R(g, led, x - 3 + q * 3, y + 1, 1, 1); } else if (k === 5) { R(g, '#fbbf24', x - 5, y - 5, 11, 11); R(g, '#0b0f14', x - 3, y - 3, 3, 3); R(g, '#0b0f14', x + 1, y - 3, 3, 3); R(g, '#0b0f14', x - 2, y + 2, 5, 1); if (on) { R(g, '#0b0f14', x - 3, y + 1); R(g, '#0b0f14', x + 3, y + 1); } }
  else { R(g, '#7c3aed', x - 5, y - 3, 11, 7); R(g, '#a78bfa', x - 5, y - 3, 11, 1); R(g, '#f8fafc', x - 4, y - 1, 3, 1); R(g, '#f8fafc', x - 3, y - 2, 1, 3); R(g, led, x + 2, y - 1, 2, 2); }
}
/** `held`: the plug in the hand; `mark`: the one chosen with the keys; `won`: seconds since it was solved. */
export function paintKnot(g: G, e: KnotGame, now: number, v: { held: number; mark: number; calm: boolean; won: number }) {
  const { cables, fixed } = e.k, deg = e.at.map((_, i) => cables.reduce((a, c) => a + (c[0] === i || c[1] === i ? 1 : 0), 0)), blink = !v.calm && Math.floor(now * 3) % 2 === 0; g.drawImage(table(), 0, 0);
  const order = cables.map((_, i) => i).sort((a, b) => Number(!e.state.bad[a]) - Number(!e.state.bad[b]));
  for (const i of order) line(g, e.at[cables[i][0]], e.at[cables[i][1]], 'rgba(0,0,0,0.3)', 3, 2);
  for (const i of order) { const a = e.at[cables[i][0]], b = e.at[cables[i][1]], c = CABLE[i % CABLE.length]; if (e.state.bad[i]) { line(g, a, b, '#0b2a18', 5); line(g, a, b, '#64748b', 3); line(g, a, b, c, 1, 0, true); } else { line(g, a, b, '#0b2a18', 5); line(g, a, b, c, 3); line(g, a, b, 'rgba(255,255,255,0.35)', 1, -1); const len = Math.hypot(a.x - b.x, a.y - b.y), n = e.done ? 3 : 1; if (!v.calm) for (let q = 0; q < n; q++) { const p = at(a, b, ((now * (e.done ? 90 : 34)) / len + i * 0.37 + q / n) % 1); R(g, '#ffffff', p.x - 1, p.y - 1, 3, 3); } } }
  if (!e.done) for (const p of e.state.spots) { const x = Math.round(p.x), y = Math.round(p.y); R(g, '#7f1d1d', x - 2, y - 2, 5, 5); R(g, blink ? '#fde047' : '#ef4444', x - 1, y - 1, 3, 3); if (!v.calm) { const q = Math.floor(now * 9 + x) % 4; R(g, '#fde047', x + [-4, 4, 0, 0][q], y + [0, 0, -4, 4][q], 1, 1); } }
  const list = e.at.map((_, i) => i).sort((a, b) => Number(a === v.held) - Number(b === v.held) || e.at[a].y - e.at[b].y);
  for (const i of list) {
    const { x, y } = e.at[i], up = i === v.held ? 2 : 0, stuck = fixed[i] || e.shown[i], on = cables.every((c, k) => (c[0] !== i && c[1] !== i) || !e.state.bad[k]);
    if (stuck) { R(g, 'rgba(0,0,0,0.35)', x - 10, y - 9, 22, 20); R(g, e.shown[i] ? '#fcd34d' : '#94a3b8', x - 11, y - 10, 22, 20); R(g, e.shown[i] ? '#fef3c7' : '#cbd5e1', x - 11, y - 10, 22, 1); for (const [a, b] of [[-10, -9], [8, -9], [-10, 7], [8, 7]]) { R(g, '#475569', x + a, y + b, 2, 2); } } else R(g, 'rgba(0,0,0,0.35)', x - 6 + up, y - 4 + up * 2, 14, 12);
    if (i === v.held || i === v.mark) dashRect(g, '#fde047', { x: x - 11, y: y - 11 - up, w: 23, h: 23 }, v.calm ? 0 : Math.floor(now * 5)); plug(g, x, y - up, i, deg[i], on, blink);
  }
  if (v.won > 0 && !v.calm) for (let i = 0; i < 40; i++) { const k = v.won * 0.7 - (i % 8) * 0.06; if (k < 0 || k > 1.3) continue; const a = i * 2.4, r = 20 + k * (60 + (i % 5) * 22); R(g, CABLE[i % CABLE.length], Math.round(KNOT_W / 2 + Math.cos(a) * r * 1.4), Math.round(KNOT_H / 2 + Math.sin(a) * r * 0.75 + k * k * 34), 3, 2); }
}
