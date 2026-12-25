// The pictures of the cookbook of mishaps: one scene for each case, 200 by 120 pixels, drawn in code. Every scene has a
// bad state and a good one; `k` says how far things have been put right (0 at the beginning, 1 at the end).
import { R, frame, line, makeCanvas, sprite, text, textW, tiny, tinyW, type G } from './draw';

export const PN_W = 200, PN_H = 120;
export interface PanneView { k: number; now: number; calm: boolean }
const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const sky = (g: G, a: string, b: string, h: number) => { for (let y = 0; y < h; y += 4) R(g, mix(a, b, y / h), 0, y, PN_W, 4); };
const stars = (g: G, h: number) => { for (let i = 0; i < 40; i++) R(g, i % 5 ? '#64748b' : '#f8fafc', (i * 53) % PN_W, (i * 29) % h, 1, 1); };
/** A person seen from behind or from the front, 8 by 18. */
function body(g: G, x: number, y: number, coat: string, hair: string, back = true) { R(g, hair, x + 1, y, 6, 5); if (!back) { R(g, '#eec1a0', x + 1, y + 2, 6, 4); R(g, '#111827', x + 2, y + 3, 1, 1); R(g, '#111827', x + 5, y + 3, 1, 1); } R(g, coat, x, y + 6, 8, 7); R(g, '#1f2937', x + 1, y + 13, 2, 5); R(g, '#1f2937', x + 5, y + 13, 2, 5); }
const centre = (g: G, s: string, x: number, y: number, c: string, k = 1) => text(g, s, Math.round(x - textW(s, k) / 2), y, c, k);
/** A rack with lights: `lit` how many of its rows are on. */
function rack(g: G, x: number, y: number, h: number, lit: number, c: string, now: number, seed: number) { R(g, '#111827', x, y, 14, h); R(g, '#1f2937', x + 1, y + 1, 12, h - 2); const n = Math.floor((h - 4) / 4); for (let i = 0; i < n; i++) { R(g, '#0b1220', x + 2, y + 3 + i * 4, 10, 3); const on = i / n < lit; R(g, on ? c : '#2b3340', x + 3, y + 4 + i * 4, 1, 1); if (on) R(g, (Math.floor(now * 4) + i + seed) % 3 ? '#38bdf8' : '#1e3a5f', x + 6, y + 4 + i * 4, 3, 1); } }

const SCENE: Record<string, (g: G, v: PanneView) => void> = {
  // The map of the network: node computers, lines, and the messages that go round and round.
  arpa: (g, { k, now }) => {
    R(g, '#0c1a14', 0, 0, PN_W, PN_H); for (let x = 0; x < PN_W; x += 10) R(g, '#10241b', x, 0, 1, PN_H); for (let y = 0; y < PN_H; y += 10) R(g, '#10241b', 0, y, PN_W, 1);
    const N: [number, number][] = [[22, 30], [18, 58], [30, 86], [58, 24], [62, 60], [70, 94], [100, 38], [108, 76], [138, 26], [146, 60], [140, 94], [176, 40], [180, 76]], E: [number, number][] = [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [2, 5], [4, 5], [3, 6], [6, 7], [5, 7], [6, 8], [8, 9], [7, 9], [7, 10], [9, 11], [8, 11], [11, 12], [10, 12]];
    for (const [a, b] of E) line(g, k > 0.9 ? '#22c55e' : '#3f6212', N[a][0], N[a][1], N[b][0], N[b][1]);
    const many = Math.round(18 * (1 - k)); for (let i = 0; i < Math.max(2, many * 2); i++) { const [a, b] = E[i % E.length], p = (now * (k > 0.9 ? 0.35 : 0.9) + i * 0.37) % 1, q = i % 2 ? p : 1 - p; R(g, k > 0.9 ? '#bbf7d0' : ['#fbbf24', '#fb923c', '#f87171'][i % 3], N[a][0] + (N[b][0] - N[a][0]) * q - 1, N[a][1] + (N[b][1] - N[a][1]) * q - 1, 3, 3); }
    N.forEach(([x, y], i) => { const bad = i / N.length >= k; R(g, '#0b0f14', x - 6, y - 8, 12, 16); R(g, bad ? '#7f1d1d' : '#14532d', x - 5, y - 7, 10, 14); R(g, '#94a3b8', x - 5, y - 7, 10, 2); for (let j = 0; j < 3; j++) R(g, bad ? ((Math.floor(now * 6) + i + j) % 2 ? '#fca5a5' : '#ef4444') : '#4ade80', x - 3 + j * 3, y - 2, 2, 2); R(g, bad ? '#ef4444' : '#22c55e', x - 3, y + 3, 6, 1); });
  },
  // A pole, a transformer and somebody with a bushy tail; behind it the house of the exchange.
  squirrel: (g, { k, now, calm }) => {
    sky(g, '#7fb2de', '#dcebf5', 88); for (let i = 0; i < 3; i++) R(g, '#ffffff', 18 + i * 62, 14 + (i % 2) * 9, 26, 5); R(g, '#7a8f63', 0, 88, PN_W, 32); R(g, '#6c8157', 0, 88, PN_W, 2);
    R(g, '#8d97a5', 104, 30, 86, 60); R(g, '#a9b3c0', 104, 30, 86, 4); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) R(g, k > 0.6 ? '#fde68a' : k > 0.2 && (r * 3 + c) % 3 === 0 ? '#fde68a' : '#2b3440', 109 + c * 10, 46 + r * 10, 6, 6); R(g, '#0b0f14', 108, 35, 78, 8); const s = k > 0.6 ? 'ABC 41+  XYZ 12-  NUT 99+   ' : '- - - - - - - - - - - - - - ', off = Math.floor(now * 14) % tinyW(s); g.save(); g.beginPath(); g.rect(109, 35, 76, 8); g.clip(); for (let x = 110 - off; x < 186; x += tinyW(s)) tiny(g, s, x, 37, k > 0.6 ? '#4ade80' : '#ef4444'); g.restore();
    R(g, '#5b4128', 40, 14, 5, 80); R(g, '#5b4128', 22, 22, 42, 4); for (const x of [25, 34, 50, 59]) R(g, '#cbd5e1', x, 18, 3, 4); for (const [x, y] of [[25, 17], [60, 17]]) line(g, '#1f2937', x + 1, y, x < 40 ? 0 : 104, x < 40 ? 26 : 40); R(g, '#6b7280', 47, 34, 18, 24); R(g, '#9ca3af', 47, 34, 18, 3); R(g, '#4b5563', 50, 42, 2, 12); R(g, '#4b5563', 55, 42, 2, 12); R(g, '#4b5563', 60, 42, 2, 12); if (k > 0.9) { R(g, '#facc15', 44, 29, 24, 4); R(g, '#ca8a04', 44, 33, 24, 1); } else if (!calm && Math.floor(now * 5) % 3 === 0) for (let i = 0; i < 5; i++) R(g, i % 2 ? '#fef08a' : '#ffffff', 52 + ((i * 7) % 13), 26 + ((i * 5) % 9), 2, 2);
    const hop = calm ? 0 : Math.abs(Math.sin(now * 3)) * 3, x = k > 0.9 ? 74 : 16, y = (k > 0.9 ? 74 : 4) - (k > 0.9 ? hop : 0); g.save(); g.translate(x, y); g.scale(2, 2); sprite(g, ['..rr......', '.rrrr..rr.', 'rr.rr.rrkr', 'rr....rrrr', 'rrr..rrrw.', '.rrrrrrrw.', '..rrrrrrr.', '..rrrrrr..', '...rr.rr..'], 0, 0, { r: '#b45309', k: '#111827', w: '#fde8c8' }); R(g, '#7c4a1d', 10, 5, 2, 2); g.restore(); for (let i = 0; i < 6; i++) R(g, '#5f7549', 8 + i * 33, 96 + ((i * 7) % 16), 6, 1);
  },
  // Four terminals of a computer room, and what crawls from one to the next.
  worm: (g, { k, now }) => {
    R(g, '#1c2230', 0, 0, PN_W, PN_H); R(g, '#262d3d', 0, 0, PN_W, 6); R(g, '#141925', 0, 96, PN_W, 24); R(g, '#5b4636', 0, 84, PN_W, 6); R(g, '#3f3026', 0, 90, PN_W, 3);
    for (let i = 0; i < 4; i++) { const x = 8 + i * 48; R(g, '#c9c2ae', x, 36, 40, 34); R(g, '#a39c88', x, 66, 40, 4); R(g, '#04110a', x + 4, 40, 32, 24); R(g, '#a39c88', x + 12, 70, 16, 6); R(g, '#c9c2ae', x + 4, 78, 32, 6); for (let j = 0; j < 9; j++) R(g, '#8f8873', x + 6 + j * 3, 80, 2, 2); const clean = i / 4 < k; for (let r = 0; r < 5; r++) R(g, clean ? '#22c55e' : '#14532d', x + 6, 43 + r * 4, 6 + ((r * 7 + i * 5) % 18), 1); }
    if (k < 0.95) { const n = 16, from = k * 192; for (let j = n; j >= 0; j--) { const p = from + 14 + ((now * 16) % Math.max(20, 180 - from)) - j * 4, y = 52 + Math.round(Math.sin((p + now * 30) / 9) * 5); if (p < 4 || p > PN_W - 4) continue; R(g, j ? (j % 2 ? '#84cc16' : '#65a30d') : '#bef264', p - 2, y - 2, 5, 5); if (!j) { R(g, '#111827', p + 1, y - 1, 1, 1); R(g, '#111827', p + 1, y + 1, 1, 1); } } }
    body(g, 92, 98, k > 0.9 ? '#16a34a' : '#7c3aed', '#5b3a1c'); if (k > 0.9) centre(g, 'OK', 96, 10, '#4ade80', 2); else centre(g, 'login:', 100, 14, '#64748b');
  },
  // The wall of the network centre: a map of exchanges that go down in waves.
  phone: (g, { k, now, calm }) => {
    R(g, '#101723', 0, 0, PN_W, PN_H); frame(g, 8, 6, 184, 76, '#0a1322', '#334155'); const pts: [number, number][] = []; for (let i = 0; i < 40; i++) { const x = 18 + ((i * 47) % 164), y = 14 + ((i * 31) % 60), e = ((x - 100) / 88) ** 2 + ((y - 44) / 34) ** 2; if (e < 1) pts.push([x, y]); }
    pts.forEach(([x, y], i) => { const q = pts[(i + 3) % pts.length]; line(g, '#1e293b', x, y, q[0], q[1]); }); const t = calm ? 0 : now; pts.forEach(([x, y], i) => { const wave = Math.sin(t * 2.4 - Math.hypot(x - 150, y - 30) / 14), bad = i / pts.length >= k && wave > -0.35 + k; R(g, bad ? '#ef4444' : i / pts.length >= k ? '#f59e0b' : '#22c55e', x - 1, y - 1, 4, 4); if (bad) { g.globalAlpha = 0.3; R(g, '#ef4444', x - 3, y - 3, 8, 8); g.globalAlpha = 1; } });
    R(g, '#1f2937', 0, 88, PN_W, 32); for (let i = 0; i < 4; i++) { const x = 14 + i * 48; R(g, '#374151', x, 92, 34, 8); for (let j = 0; j < 7; j++) R(g, (Math.floor(t * 3) + i + j) % 4 ? '#64748b' : k > 0.9 ? '#4ade80' : '#f87171', x + 3 + j * 4, 94, 2, 2); body(g, x + 13, 98, ['#2563eb', '#b45309', '#0f766e', '#9d174d'][i], ['#3b2412', '#8a5a33', '#111827', '#6b7280'][i]); }
  },
  // A clock that shows a second there should not be, and racks that glow.
  leap: (g, { k, now, calm }) => {
    sky(g, '#0a1024', '#1f3260', PN_H); stars(g, 60); const hot = 1 - k; for (let i = 0; i < 9; i++) rack(g, 6 + i * 22, 62, 50, 1, hot > 0.5 && i % 2 ? '#ef4444' : '#4ade80', calm ? 0 : now * (hot > 0.5 && i % 2 ? 3 : 1), i); if (hot > 0.3) for (let i = 1; i < 9; i += 2) for (let j = 0; j < 3; j++) { const p = ((calm ? 0.4 : now * 0.8) + j / 3 + i * 0.13) % 1; g.globalAlpha = (1 - p) * 0.55 * hot; R(g, '#fb923c', 10 + i * 22 + Math.sin(p * 6 + j) * 3, 60 - p * 20, 3, 4); } g.globalAlpha = 1;
    frame(g, 46, 14, 108, 28, '#05070c', '#475569'); const blink = calm || Math.floor(now * 2) % 2; centre(g, k > 0.9 ? '00:00:00' : '23:59:60', 100, 17, k > 0.9 ? '#4ade80' : blink ? '#ef4444' : '#7f1d1d', 2); R(g, '#1b2230', 0, 112, PN_W, 8);
  },
  // Two windows that look the same, a tired person between them, and a folder that is nearly empty.
  wrongdb: (g, { k, now, calm }) => {
    R(g, '#161b26', 0, 0, PN_W, PN_H); R(g, '#0a1024', 8, 6, 40, 26); for (let i = 0; i < 9; i++) R(g, i % 3 ? '#64748b' : '#f8fafc', 11 + ((i * 17) % 34), 9 + ((i * 7) % 20), 1, 1); R(g, '#e5e7eb', 36, 10, 6, 6); R(g, '#3a2c20', 0, 94, PN_W, 6); R(g, '#241b14', 0, 100, PN_W, 20);
    for (const [i, x] of [[0, 10], [1, 112]]) { R(g, '#374151', x, 40, 78, 48); R(g, '#04110a', x + 3, 43, 72, 42); R(g, '#1f2937', x + 3, 43, 72, 7); tiny(g, 'DB', x + 6, 44, '#94a3b8'); tiny(g, k > 0.9 ? String(i + 1) : '?', x + 16, 44, k > 0.9 ? '#facc15' : '#94a3b8'); if (k > 0.9) R(g, i ? '#2563eb' : '#dc2626', x + 3, 43, 72, 1); for (let r = 0; r < 4; r++) R(g, '#22c55e', x + 6, 55 + r * 6, 12 + ((r * 23 + i * 11) % 40), 1); R(g, '#374151', x + 32, 88, 14, 6); if (calm || Math.floor(now * 2) % 2) R(g, '#4ade80', x + 6, 79, 3, 4); }
    const fill = k > 0.9 ? 1 : 0.015 + k * 0.6; frame(g, 58, 22, 84, 12, '#0b0f14', '#475569'); R(g, k > 0.9 ? '#22c55e' : '#ef4444', 60, 24, Math.max(1, Math.round(80 * fill)), 8); const gb = k > 0.9 ? '300 GB' : k > 0.05 ? Math.round(300 * fill) + ' GB' : '4,5 GB'; centre(g, gb, 100, 7, k > 0.9 ? '#4ade80' : '#fca5a5'); body(g, 96, 76, '#475569', '#6b4423'); R(g, '#e2e8f0', 86, 90, 5, 4); R(g, '#7c2d12', 87, 91, 3, 1);
  },
  // Rows of servers that go dark like dominoes, and a board that calls it all fine.
  typo: (g, { k, now, calm }) => {
    R(g, '#141a26', 0, 0, PN_W, PN_H); R(g, '#1d2534', 0, 104, PN_W, 16); const n = 12, dark = (1 - k) * n; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const wave = calm ? 0 : Math.sin(now * 1.5 + i) * 0.4; rack(g, 6 + i * 16, 42 + r * 32, 28, i + wave < n - dark ? 1 : i === Math.floor(n - dark) ? 0.4 : 0, '#4ade80', now, i + r); }
    frame(g, 52, 4, 96, 30, '#0b0f14', '#475569'); const lie = k < 0.6; for (let i = 0; i < 8; i++) { const c = lie ? '#22c55e' : k > 0.9 ? '#22c55e' : '#ef4444'; R(g, c, 58 + i * 11, 10, 8, 8); if (lie || k > 0.9) { R(g, '#052e16', 60 + i * 11, 14, 1, 2); R(g, '#052e16', 61 + i * 11, 15, 1, 2); R(g, '#052e16', 62 + i * 11, 13, 1, 2); R(g, '#052e16', 63 + i * 11, 12, 1, 2); } else { R(g, '#ffffff', 61 + i * 11, 11, 2, 4); R(g, '#ffffff', 61 + i * 11, 16, 2, 1); } } centre(g, lie ? '100 %' : k > 0.9 ? '100 %' : '! ! !', 100, 20, lie || k > 0.9 ? '#4ade80' : '#f87171');
  },
  // Night at the river: five storeys, flames, and two fire engines.
  fire: (g, { k, now, calm }) => {
    sky(g, '#0b1026', k > 0.9 ? '#f3b27a' : '#3b1d1d', 84); stars(g, 40); const t = calm ? 1 : now; R(g, '#0f2036', 0, 98, PN_W, 22); for (let i = 0; i < 12; i++) R(g, k > 0.9 ? '#f3c79a' : i % 2 ? '#b45309' : '#1e3a5f', (i * 37 + Math.floor(t * 6)) % PN_W, 101 + ((i * 5) % 17), 10, 1); R(g, '#1f2a1f', 0, 84, PN_W, 14);
    const burn = 1 - k; R(g, '#2f3a4a', 56, 26, 72, 58); for (let r = 0; r < 5; r++) { R(g, '#3f4c60', 56, 26 + r * 12, 72, 1); for (let c = 0; c < 8; c++) { const f = !calm && Math.sin(t * 7 + c * 2 + r * 3) > 0; R(g, burn > 0.15 ? (f ? '#fbbf24' : '#f97316') : '#0b0f14', 60 + c * 8.5, 30 + r * 12, 5, 6); } } R(g, '#2a3341', 134, 44, 48, 40); for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) R(g, k > 0.9 ? '#fde68a' : '#0b0f14', 138 + c * 9, 50 + r * 11, 5, 5);
    if (burn > 0.05) for (let i = 0; i < 26; i++) { const p = (t * 0.9 + i * 0.137) % 1, x = 56 + ((i * 29) % 72) + Math.sin(p * 7 + i) * 3, h = 26 * burn; R(g, p < 0.35 ? '#fef08a' : p < 0.7 ? '#fb923c' : '#b91c1c', x, 28 - p * h, 4 - p * 3, 5 - p * 3); } for (let i = 0; i < 8; i++) { const p = (t * 0.25 + i / 8) % 1; g.globalAlpha = (1 - p) * 0.5; R(g, k > 0.9 ? '#cbd5e1' : '#4b5563', 70 + i * 6 + p * 34, 20 - p * 22, 8 + p * 8, 5); } g.globalAlpha = 1;
    for (const x of [10, 30]) { R(g, '#dc2626', x, 78, 18, 9); R(g, '#e5e7eb', x, 83, 18, 1); R(g, '#bfdbfe', x + 13, 79, 4, 4); R(g, Math.floor(t * 4 + x) % 2 ? '#38bdf8' : '#1e3a8a', x + 5, 76, 4, 2); R(g, '#111827', x + 2, 86, 4, 4); R(g, '#111827', x + 12, 86, 4, 4); } if (burn > 0.05) for (let i = 0; i < 14; i++) { const p = i / 14; R(g, '#7dd3fc', 28 + p * 40, 76 - Math.sin(p * 2.2) * 34 + (Math.floor(t * 9 + i) % 2), 2, 2); }
  },
  // A door, a badge reader that shakes its head, and people with a tool box in front of it.
  locked: (g, { k, now, calm }) => {
    R(g, '#b7bec8', 0, 0, PN_W, 92); for (let x = 0; x < PN_W; x += 25) R(g, '#a7afba', x, 0, 1, 92); R(g, '#6b7280', 0, 92, PN_W, 28); const open = k > 0.6; R(g, '#374151', 78, 14, 46, 78); if (open) { R(g, '#0b1220', 81, 17, 40, 75); for (let i = 0; i < 2; i++) rack(g, 85 + i * 17, 34, 56, k > 0.9 ? 1 : 0.2, '#4ade80', now, i); R(g, '#64748b', 121, 14, 8, 82); } else { R(g, '#64748b', 81, 17, 40, 75); R(g, '#94a3b8', 81, 17, 40, 2); R(g, '#475569', 87, 24, 28, 22); R(g, '#1f2937', 114, 56, 3, 9); }
    R(g, '#111827', 134, 48, 15, 22); const no = !open && (calm || Math.floor(now * 2) % 2); R(g, open ? '#22c55e' : no ? '#ef4444' : '#7f1d1d', 137, 51, 9, 4); for (let i = 0; i < 9; i++) R(g, '#475569', 137 + (i % 3) * 3, 58 + Math.floor(i / 3) * 3, 2, 2);
    // The world on the wall, cut off.
    frame(g, 14, 12, 48, 34, '#0b1220', '#475569'); g.fillStyle = k > 0.9 ? '#22c55e' : '#334155'; for (let y = -11; y <= 11; y++) { const w = Math.floor(Math.sqrt(121 - y * y)); g.fillRect(38 - w, 29 + y, w * 2 + 1, 1); } R(g, '#0b1220', 27, 29, 23, 1); R(g, '#0b1220', 38, 18, 1, 23); R(g, '#0b1220', 32, 20, 1, 19); R(g, '#0b1220', 44, 20, 1, 19); if (k < 0.9) { line(g, '#ef4444', 26, 17, 50, 41); line(g, '#ef4444', 27, 17, 51, 41); }
    for (const [i, x] of [[0, 56], [1, 66], [2, 146]]) body(g, x, 84 + (i % 2) * 4, ['#2563eb', '#f59e0b', '#16a34a'][i], ['#3b2412', '#111827', '#8a5a33'][i]); R(g, '#b91c1c', 158, 98, 14, 8); R(g, '#7f1d1d', 158, 98, 14, 2); R(g, '#9ca3af', 162, 95, 6, 3);
  },
  // The hall of an airport: blue boards, a queue, and somebody with a flip chart.
  blue: (g, { k, now, calm }) => {
    sky(g, '#a9c7e2', '#e3edf5', 60); R(g, '#cbd5e1', 0, 60, PN_W, 6); R(g, '#d6d3cb', 0, 66, PN_W, 54); for (let x = 0; x < PN_W; x += 20) { R(g, '#c5c1b6', x, 66, 1, 54); } for (let x = 24; x < PN_W; x += 50) R(g, '#94a3b8', x, 0, 3, 66); const p = calm ? 0.4 : (now * 0.05) % 1.3; if (k > 0.4) { const x = p * 240 - 20, y = 52 - p * 44; R(g, '#f8fafc', x, y, 20, 4); R(g, '#dc2626', x, y - 4, 4, 5); R(g, '#e2e8f0', x + 7, y + 3, 7, 2); }
    for (let i = 0; i < 3; i++) { const x = 14 + i * 60, blue = (i + 0.5) / 3 > k; R(g, '#111827', x, 10, 52, 32); R(g, blue ? '#1d4ed8' : '#0b0f14', x + 2, 12, 48, 28); if (blue) { text(g, ':(', x + 6, 13, '#ffffff', 1); for (let r = 0; r < 3; r++) R(g, '#bfdbfe', x + 6, 28 + r * 4, 34 - r * 9, 1); } else for (let r = 0; r < 5; r++) { R(g, '#facc15', x + 5, 15 + r * 5, 14 + ((r * 7 + i * 3) % 9), 2); R(g, r === (Math.floor(now) + i) % 5 ? '#4ade80' : '#94a3b8', x + 36, 15 + r * 5, 10, 2); } }
    R(g, '#475569', 118, 74, 70, 12); R(g, '#64748b', 118, 74, 70, 2); for (const x of [124, 150, 174]) { R(g, '#111827', x, 66, 10, 8); R(g, (x - 118) / 70 < k ? '#4ade80' : '#1d4ed8', x + 1, 67, 8, 6); } R(g, '#5b4128', 100, 72, 1, 26); R(g, '#5b4128', 112, 72, 1, 26); R(g, '#ffffff', 98, 66, 17, 20); for (let r = 0; r < 4; r++) R(g, '#1f2937', 101, 69 + r * 4, 11 - (r % 2) * 4, 1);
    const n = Math.round(11 - k * 6); for (let i = 0; i < n; i++) { const x = 90 - i * 9, y = 82 + (i % 3) * 5; body(g, x, y, ['#dc2626', '#2563eb', '#16a34a', '#a855f7', '#f59e0b', '#0f766e'][i % 6], ['#3b2412', '#8a5a33', '#111827', '#d4a35a'][i % 4]); R(g, ['#78350f', '#1e3a8a', '#374151'][i % 3], x - 5, y + 11, 5, 7); R(g, '#9ca3af', x - 3, y + 8, 1, 3); }
  },
};
export const PANNE_SCENES = Object.keys(SCENE);
export function paintPanne(g: G, id: string, v: PanneView) { SCENE[id]?.(g, v); }
const still = new Map<string, string>();
/** A still picture for the page: as bad as it was, or as good as one has made it. */
export function panneUrl(id: string, good: boolean): string { const key = id + good; let u = still.get(key); if (!u) { const [c, g] = makeCanvas(PN_W, PN_H); paintPanne(g, id, { k: good ? 1 : 0, now: 2.3, calm: true }); still.set(key, (u = c.toDataURL())); } return u; }
