// The little stage of the quiz evening: Ruth at her desk, the racks that fill up, the fuses, and people who came to watch.
import { FUSES, UNITS, type Player } from '../quiz';
import { R, frame, text, textW, type G } from './draw';
import { TECH_H, technician } from './sprites';

export const QUIZ_W = 176, QUIZ_H = 132;
export interface QuizShow { players: Player[]; turn: number; mood: 'ask' | 'ok' | 'no' | 'end'; /** Seconds since the mood changed. */ since: number; calm: boolean; me: string }
const HEADS = ['#2a1a3f', '#24163a', '#2f1d47'], LAMPS = ['#fde047', '#f97316'];

function rack(g: G, x: number, y: number, w: number, p: Player, on: boolean, now: number, s: QuizShow) {
  const h = UNITS * 6 + 4, blink = s.calm || Math.floor(now * 2.5) % 2 === 0;
  if (on) { R(g, 'rgba(253,224,71,0.12)', x - 5, y - 5, w + 10, h + 26); R(g, 'rgba(253,224,71,0.10)', x - 3, y - 3, w + 6, h + 22); }
  R(g, 'rgba(0,0,0,0.35)', x + 2, y + h, w, 3); R(g, '#0b0f14', x, y, w, h); R(g, on ? '#64748b' : '#3b4452', x, y, 2, h); R(g, on ? '#64748b' : '#3b4452', x + w - 2, y, 2, h); R(g, on ? '#94a3b8' : '#4b5563', x, y, w, 1);
  for (let i = 0; i < UNITS; i++) {
    const uy = y + h - 7 - i * 6; if (i === p.units && on && s.mood === 'ask' && blink) { R(g, '#854d0e', x + 3, uy, w - 6, 1); R(g, '#854d0e', x + 3, uy + 4, w - 6, 1); }
    if (i >= p.units) continue;
    // The newest one slides in from the side.
    const fresh = on && i === p.units - 1 && s.mood === 'ok' && !s.calm ? Math.max(0, 1 - s.since * 3) : 0, ux = x + 3 + Math.round(fresh * 30), lit = blink || (i + Math.floor(now * 3)) % 3 > 0;
    R(g, '#334155', ux, uy, w - 6, 5); R(g, '#475569', ux, uy, w - 6, 1); for (let k = 0; k < 4; k++) R(g, '#0f172a', ux + 7 + k * 4, uy + 2, 3, 1); R(g, lit ? '#4ade80' : '#166534', ux + 2, uy + 2); R(g, i < 4 ? '#38bdf8' : i < 8 ? '#facc15' : '#f472b6', ux + 4, uy + 2);
  }
  // The fuses below: glass with a wire, or black from the bang.
  for (let i = 0; i < FUSES; i++) {
    const fx = x + Math.floor((w - FUSES * 9 + 2) / 2) + i * 9, fy = y + h + 6, ok = i < p.fuses; R(g, '#a16207', fx, fy, 7, 11); R(g, ok ? '#e0f2fe' : '#1c1917', fx + 1, fy + 2, 5, 7); if (ok) { R(g, '#f59e0b', fx + 3, fy + 2, 1, 7); R(g, '#ffffff', fx + 1, fy + 3, 1, 3); } else { R(g, '#57534e', fx + 2, fy + 4, 1, 2); R(g, '#57534e', fx + 4, fy + 6, 1, 2); }
    if (!ok && i === p.fuses && on && s.mood === 'no' && !s.calm && s.since < 1.4) { const k = s.since * 9; g.globalAlpha = Math.max(0, 0.7 - s.since * 0.5); R(g, '#9ca3af', fx + 1, fy - 2 - k, 4, 3); R(g, '#d1d5db', fx + 3, fy - 5 - k * 1.3, 3, 2); g.globalAlpha = 1; if (s.since < 0.18) { R(g, '#fef08a', fx - 2, fy, 11, 9); R(g, '#ffffff', fx, fy + 2, 7, 5); } }
  }
}

export function paintQuiz(g: G, s: QuizShow, now: number) {
  const W = QUIZ_W, H = QUIZ_H, t = s.calm ? 0 : now, happy = s.mood === 'ok' || s.mood === 'end';
  R(g, '#1b1030', 0, 0, W, 102); for (let x = 0; x < W; x += 11) R(g, '#21143a', x, 0, 5, 102); R(g, '#5b3a1c', 0, 102, W, 14); R(g, '#7c5228', 0, 102, W, 2); for (let x = 4; x < W; x += 22) R(g, '#4a2f16', x, 104, 1, 12); R(g, '#2a1a0c', 0, 116, W, H - 116);
  // A beam of light on whoever it is about, and the curtains at the sides.
  g.fillStyle = 'rgba(253,230,138,0.09)'; g.beginPath(); g.moveTo(38, 0); g.lineTo(46, 0); g.lineTo(72, 108); g.lineTo(12, 108); g.fill();
  for (const [x, d] of [[0, 1], [W - 13, -1]] as const) for (let i = 0; i < 13; i++) { const k = d > 0 ? i : 12 - i; R(g, ['#7f1d1d', '#991b1b', '#b91c1c', '#991b1b'][k % 4], x + i, 0, 1, 104 - (k > 9 ? (k - 9) * 9 : 0)); }
  for (let x = 0; x < W; x += 1) R(g, x % 14 < 7 ? '#b91c1c' : '#991b1b', x, 0, 1, 5 + Math.round(3 * Math.sin(((x % 14) / 14) * Math.PI)));
  // The sign with its lamps.
  frame(g, 22, 12, 46, 18, '#3b0764', '#facc15'); text(g, 'QUIZ', 45 - Math.round(textW('QUIZ', 2) / 2), 14, '#fde047', 2); for (let i = 0; i < 12; i++) for (const y of [10, 31]) R(g, LAMPS[(i + (y > 20 ? 1 : 0) + Math.floor(t * (happy ? 7 : 2))) % 2], 23 + i * 4, y, 2, 2);
  // Ruth, twice as large as in the office, behind a desk.
  g.save(); g.translate(31, 104 - TECH_H * 2 - (s.mood === 'ok' && !s.calm && s.since < 0.5 ? Math.round(Math.abs(Math.sin(s.since * 12)) * 3) : 0)); g.scale(2, 2); technician(g, 0, 0, 'down', 0, '#1d4ed8', '#1d4ed8', 'ruth', 'plain', 0, s.mood === 'ok' ? 'cheer' : s.mood === 'no' ? 'folded' : ''); g.restore();
  R(g, 'rgba(0,0,0,0.3)', 18, 108, 56, 3); R(g, '#8b5e34', 17, 88, 56, 20); R(g, '#a97a48', 15, 85, 60, 4); R(g, '#5f3f22', 17, 104, 56, 4); text(g, '?', 42, 91, '#fde047', 2); R(g, '#e2e8f0', 60, 82, 9, 3); R(g, '#cbd5e1', 60, 82, 9, 1); R(g, '#1f2937', 22, 78, 1, 7); R(g, '#374151', 21, 75, 3, 4);
  const n = s.players.length, w = n > 1 ? 32 : 40; s.players.forEach((p, i) => rack(g, n > 1 ? 84 + i * 42 : 104, 8, w, p, i === s.turn, now, s));
  // The people in the first row, and the cat.
  for (let i = 0; i < 10; i++) { const x = 5 + i * 17, up = happy && !s.calm && s.since < 2.4 ? Math.round(Math.abs(Math.sin(now * 7 + i * 1.3)) * 4) : 0, y = 119 - up + (i % 2) * 2, c = HEADS[i % 3]; if (i === 6) { R(g, '#09090b', x + 1, y + 1, 8, 6); R(g, '#09090b', x + 1, y - 2, 2, 3); R(g, '#09090b', x + 7, y - 2, 2, 3); R(g, '#09090b', x, y + 7, 10, 12); continue; } R(g, c, x + 1, y, 8, 8); R(g, c, x + 2, y - 1, 6, 1); R(g, c, x - 2, y + 9, 14, 10); if (up > 1) { R(g, c, x - 3, y + 1, 2, 9); R(g, c, x + 11, y + 1, 2, 9); } }
  if (happy && !s.calm && s.since < 2.2) for (let i = 0; i < 34; i++) { const y = ((s.since * (46 + (i % 5) * 9) + i * 13) % 130) - 10; if (s.since * 60 + 6 > y) R(g, ['#fde047', '#f472b6', '#4ade80', '#38bdf8', '#fb923c'][i % 5], 8 + ((i * 37) % 162) + Math.round(Math.sin(now * 4 + i) * 2), y, 2, 1 + (i % 2)); }
}
