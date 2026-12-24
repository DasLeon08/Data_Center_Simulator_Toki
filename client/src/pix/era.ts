// The rooms of the time travel, painted in code: a mainframe hall of 1970 with wallpaper and reels, a bedroom of 1986
// full of telephones, New Year's Eve 1999 in front of ten beige machines, the brick loft of a photo site in 2007, and a hall of 2040 full of plants. The walls and floors are painted
// once; everything that moves is painted every frame from the state of the game.
import { CLAIM_WAIT, POD_BURN, Swarm, BORED, DESK_WAIT, DIRTY, DISKS, DRIVES, ERA_H, ERA_W, MUM_WAIT, Mailbox, Mainframe, Millennium, PAPER, PhotoSite, SLOTS, TAPES, type EraGame, type EraId, type EraItem } from '@dcs/shared';
import { R, dashRect, frame, makeCanvas, text, textW, tiny, type G } from './draw';
import { TECH_H, technician, type Facing } from './sprites';
import { CAT_COLS, cat } from './life';

const WALL = 62;
/** Tapes and discs carry a sign as well as a colour, so nobody has to tell colours apart. */
const SIGNS = [
  ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'], ['...#...', '...#...', '..###..', '..###..', '.#####.', '.#####.', '#######'],
  ['#######', '#######', '#######', '#######', '#######', '#######', '#######'], ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
  ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'], ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'],
];
export const SIGN_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#c084fc', '#f5f5f4'];
export function sign(g: G, i: number, x: number, y: number, c = SIGN_COLORS[i]) { SIGNS[i].forEach((row, j) => { for (let k = 0; k < 7; k++) if (row[k] === '#') R(g, c, x + k, y + j); }); }
const badge = (g: G, i: number, x: number, y: number) => { frame(g, x, y, 11, 11, '#0b0f14', '#0b0f14'); sign(g, i, x + 2, y + 2); };
/** What is carried, drawn 13 by 13. */
function item(g: G, e: EraGame, it: EraItem, x: number, y: number) {
  if (it.k === 'tape') { R(g, '#1f2937', x + 1, y, 11, 13); R(g, '#1f2937', x, y + 1, 13, 11); sign(g, it.n, x + 3, y + 3); }
  else if (it.k === 'deck') { for (let i = 0; i < 4; i++) R(g, i % 2 ? '#e7d8a8' : '#f6ecc9', x + 1, y + 10 - i * 2, 11, 2); const j = (e as Mainframe).jobs.find((q) => q.id === it.n); if (j) badge(g, j.tape, x + 1, y - 2); }
  else if (it.k === 'print' || it.k === 'paper') { R(g, '#f8fafc', x + 1, y + 1, 11, 11); for (let i = 0; i < 4; i++) R(g, it.k === 'print' ? '#475569' : '#bbf7d0', x + 2, y + 3 + i * 2 + (i > 1 ? 1 : 0), it.k === 'print' ? 7 + (i % 2) * 2 : 9, 1); }
  else if (it.k === 'disc') disc(g, it.n, x, y);
  else { R(g, '#0f172a', x - 2, y + 4, 17, 6); R(g, '#334155', x - 1, y + 5, 15, 1); R(g, '#38bdf8', x, y + 7, 2, 1); R(g, '#4ade80', x + 3, y + 7, 2, 1); }
}
function disc(g: G, n: number, x: number, y: number) { R(g, '#111827', x, y, 13, 13); R(g, '#cbd5e1', x + 3, y, 7, 3); R(g, '#111827', x + 7, y, 2, 2); R(g, '#0b0f14', x + 2, y + 4, 9, 9); sign(g, n, x + 3, y + 5); }
const bar = (g: G, x: number, y: number, w: number, p: number, c: string) => { R(g, '#0b0f14', x, y, w, 3); R(g, c, x, y, Math.round(w * Math.max(0, Math.min(1, p))), 3); };
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// ----------------------------------------------------------------------------------------------- walls and floors
const cache = new Map<EraId, HTMLCanvasElement>();
function backdrop(id: EraId): HTMLCanvasElement {
  const old = cache.get(id); if (old) return old;
  const [c, g] = makeCanvas(ERA_W, ERA_H);
  if (id === 'y1970') {
    R(g, '#d6a25e', 0, 0, ERA_W, WALL);
    for (let y = -4; y < WALL; y += 16) for (let x = -4 + ((y + 4) % 32 ? 8 : 0); x < ERA_W; x += 16) { R(g, '#b9713a', x + 2, y, 8, 12); R(g, '#b9713a', x, y + 2, 12, 8); R(g, '#e8c48a', x + 3, y + 3, 6, 6); R(g, '#8a4b22', x + 5, y + 5, 2, 2); }
    R(g, '#6b3f1d', 0, WALL - 4, ERA_W, 4); R(g, '#8a5427', 0, WALL - 4, ERA_W, 1);
    R(g, '#c9bb98', 0, WALL, ERA_W, ERA_H - WALL);
    for (let x = 0; x < ERA_W; x += 20) R(g, '#b5a680', x, WALL, 1, ERA_H); for (let y = WALL; y < ERA_H; y += 20) R(g, '#b5a680', 0, y, ERA_W, 1);
    for (let i = 0; i < 90; i++) R(g, '#beaf8a', Math.floor(hash(i) * ERA_W), WALL + Math.floor(hash(i + 500) * 106), 1, 1);
    // The counter, a rubber plant, and the shelf for the tapes at the front.
    R(g, 'rgba(0,0,0,0.25)', 24, 138, 18, 3); R(g, '#7a4a22', 24, 78, 16, 61); R(g, '#9a6431', 24, 78, 16, 3); R(g, '#a9713a', 26, 81, 12, 55);
    R(g, '#9a3412', 303, 128, 10, 10); R(g, '#7c2d12', 303, 135, 10, 3); for (const [x, y, w, h] of [[300, 112, 6, 9], [308, 106, 7, 12], [304, 100, 5, 10], [311, 118, 6, 6], [298, 121, 6, 5]]) R(g, '#15803d', x, y, w, h); R(g, '#166534', 306, 108, 2, 20);
    R(g, 'rgba(0,0,0,0.25)', 78, 165, 176, 4); R(g, '#6b3f1d', 78, 142, 176, 25); R(g, '#8a5427', 78, 142, 176, 2); for (let i = 0; i <= TAPES; i++) R(g, '#4a2a12', 78 + i * 28 + (i ? 1 : 0), 144, 3, 22);
  } else if (id === 'y1986') {
    // Wallpaper with triangles and squiggles, a window with the moon, and a loud carpet.
    R(g, '#312e55', 0, 0, ERA_W, WALL); for (let i = 0; i < 46; i++) { const x = Math.floor(hash(i) * ERA_W), y = Math.floor(hash(i + 70) * 56), c = ['#ec4899', '#22d3ee', '#fde047', '#4ade80'][i % 4]; if (i % 3 === 0) { R(g, c, x + 2, y); R(g, c, x + 1, y + 1, 3, 1); R(g, c, x, y + 2, 5, 1); } else if (i % 3 === 1) { R(g, c, x, y, 2, 1); R(g, c, x + 2, y + 1, 2, 1); R(g, c, x + 4, y, 2, 1); } else R(g, c, x, y, 2, 2); }
    R(g, '#1e1b3a', 0, WALL - 4, ERA_W, 4); R(g, '#4c4668', 0, WALL, ERA_W, ERA_H - WALL); for (let i = 0; i < 120; i++) R(g, ['#5b5480', '#3f3a5a', '#7c3aed'][i % 3], Math.floor(hash(i + 300) * ERA_W), WALL + Math.floor(hash(i + 900) * 106), i % 3 === 2 ? 3 : 4, i % 3 === 2 ? 1 : 2);
    // The long table for the telephones and the desk of the computer.
    R(g, '#6b4423', 80, 54, 190, 5); R(g, '#8a5a30', 80, 54, 190, 1); R(g, '#4a2e17', 80, 59, 190, 7); R(g, '#4a2e17', 14, 56, 60, 10); R(g, '#8a5a30', 14, 54, 60, 2);
    // A bed in the corner, a box for the disks at the front, the door.
    R(g, 'rgba(0,0,0,0.25)', 0, 166, 58, 4); R(g, '#e5e7eb', 0, 138, 54, 29); R(g, '#be185d', 0, 146, 54, 21); for (let i = 0; i < 5; i++) R(g, '#f472b6', 4 + i * 11, 150 + (i % 2) * 7, 5, 5); R(g, '#f8fafc', 4, 139, 20, 8);
    R(g, 'rgba(0,0,0,0.25)', 72, 166, 156, 3); R(g, '#a16207', 72, 142, 156, 25); R(g, '#ca8a04', 72, 142, 156, 2); for (let i = 0; i <= DISKS; i++) R(g, '#713f12', 72 + i * 38 + (i ? 1 : 0), 144, 3, 22);
    R(g, '#1e1b3a', 296, 74, 24, 70); R(g, '#6b4423', 292, 72, 4, 72); R(g, '#fef3c7', 298, 76, 22, 66); R(g, '#fde68a', 298, 118, 22, 24); R(g, '#6b4423', 296, 72, 24, 3);
  } else if (id === 'y1999') {
    R(g, '#41566b', 0, 0, ERA_W, WALL); for (let x = 0; x < ERA_W; x += 40) R(g, '#3a4d60', x, 0, 1, WALL); R(g, '#2b3a49', 0, WALL - 4, ERA_W, 4);
    R(g, '#59636f', 0, WALL, ERA_W, ERA_H - WALL); for (let i = 0; i < 900; i++) R(g, i % 2 ? '#525c67' : '#606b78', Math.floor(hash(i) * ERA_W), WALL + Math.floor(hash(i + 2000) * 108), 2, 1);
    // A garland over the long table with the machines, and streamers from a party that has to wait.
    for (let x = 0; x < ERA_W; x += 4) { const y = 4 + Math.round(Math.sin((x / ERA_W) * Math.PI * 5) ** 2 * 6); R(g, '#1e293b', x, y, 4, 1); if (x % 12 === 0) R(g, ['#ef4444', '#facc15', '#38bdf8', '#4ade80'][(x / 12) % 4], x, y + 1, 3, 4); }
    R(g, '#8b6b46', 28, 52, 268, 4); R(g, '#a07d54', 28, 52, 268, 1); R(g, '#5c452b', 28, 56, 268, 8);
    R(g, '#6b4f30', 0, 80, 38, 82); R(g, '#8b6b46', 0, 80, 38, 2);
    R(g, 'rgba(0,0,0,0.3)', 138, 164, 48, 3); R(g, '#e5e7eb', 138, 152, 48, 13); R(g, '#cbd5e1', 138, 162, 48, 3); R(g, '#f8fafc', 138, 152, 48, 2);
    R(g, '#6b4f30', 284, 92, 36, 14); R(g, '#8b6b46', 284, 92, 36, 2);
  } else if (id === 'y2040') {
    // White walls with beds of plants, a long window over a green town, and a floor one could eat from.
    R(g, '#e7eef0', 0, 0, ERA_W, WALL); R(g, '#7dd3fc', 0, 2, ERA_W, 12); R(g, '#fde68a', 0, 9, ERA_W, 5); R(g, '#fdba74', 244, 4, 8, 7);
    for (let i = 0; i < 26; i++) { const x = i * 13 - Math.floor(hash(i) * 5), k = 3 + Math.floor(hash(i + 40) * 7); R(g, i % 3 ? '#4d7c6f' : '#5f9384', x, 14 - k, 9, k); R(g, '#86efac', x, 13 - k, 9, 2); if (i % 2) R(g, '#fef9c3', x + 2, 17 - k, 2, 1); }
    R(g, '#cbd5d9', 0, 14, ERA_W, 2); for (let x = 0; x < ERA_W; x += 64) R(g, '#cbd5d9', x, 0, 2, 15); R(g, '#b6c5c9', 0, WALL - 3, ERA_W, 3);
    R(g, '#dbe4e6', 0, WALL, ERA_W, ERA_H - WALL); for (let y = WALL; y < ERA_H; y += 18) R(g, '#c9d5d8', 0, y, ERA_W, 1); for (let x = 0; x < ERA_W; x += 32) R(g, '#c9d5d8', x, WALL, 1, ERA_H - WALL);
    // The tracks on which the robots like to roll, and plants wherever there is a corner.
    R(g, '#bfe3d3', 26, 97, 270, 3); for (const x of [52, 84, 236]) R(g, '#bfe3d3', x - 1, 97, 3, 38);
    for (const [x, y] of [[4, 138], [302, 140], [270, 146], [98, 150], [212, 150]] as const) { R(g, 'rgba(0,0,0,0.12)', x - 1, y + 21, 17, 3); R(g, '#f8fafc', x, y + 12, 14, 10); R(g, '#d5dde0', x, y + 19, 14, 3); for (let i = 0; i < 9; i++) R(g, ['#15803d', '#22c55e', '#4ade80'][i % 3], x - 2 + Math.floor(hash(i + x) * 15), y + Math.floor(hash(i + x + 9) * 11), 4, 3); }
    for (const x of [2, 60, 108, 156, 204, 252, 306]) for (let i = 0; i < 6; i++) R(g, i % 2 ? '#22c55e' : '#16a34a', x + (i % 3) * 3, 17 + i * 6, 4, 5);
  } else {
    R(g, '#8c4a36', 0, 0, ERA_W, WALL); for (let y = 0; y < WALL; y += 5) { R(g, '#6d3728', 0, y, ERA_W, 1); for (let x = (y / 5) % 2 ? 6 : 0; x < ERA_W; x += 12) { R(g, '#6d3728', x, y, 1, 5); if (hash(x + y * 7) > 0.8) R(g, '#9c5a44', x + 1, y + 1, 11, 4); } }
    R(g, '#3b2a22', 0, WALL - 3, ERA_W, 3);
    R(g, '#a9845b', 0, WALL, ERA_W, ERA_H - WALL); for (let y = WALL; y < ERA_H; y += 8) { R(g, '#93714b', 0, y, ERA_W, 1); for (let x = Math.floor(hash(y) * 40); x < ERA_W; x += 46) R(g, '#93714b', x, y, 1, 8); }
    // A carpet, a bean bag and the door to the stairs.
    R(g, '#2563eb', 110, 100, 100, 44); R(g, '#3b82f6', 113, 103, 94, 38); R(g, '#60a5fa', 118, 108, 84, 28); R(g, '#3b82f6', 121, 111, 78, 22);
    R(g, 'rgba(0,0,0,0.25)', 64, 160, 30, 3); R(g, '#f97316', 66, 146, 26, 14); R(g, '#f97316', 70, 142, 18, 4); R(g, '#fb923c', 70, 146, 14, 5); R(g, '#c2410c', 66, 157, 26, 3);
    R(g, '#1f2937', 298, 84, 22, 62); R(g, '#374151', 300, 87, 20, 56); R(g, '#facc15', 303, 114, 3, 3);
  }
  cache.set(id, c);
  return c;
}

// ------------------------------------------------------------------------------------------------------------- 1970
const COATS = ['#7c3aed', '#0f766e', '#b45309', '#be123c', '#1d4ed8', '#4d7c0f', '#0e7490', '#a21caf'];
function reel(g: G, x: number, y: number, a: number, c: string) {
  R(g, c, x + 2, y, 5, 9); R(g, c, x, y + 2, 9, 5); R(g, c, x + 1, y + 1, 7, 7); R(g, '#111827', x + 3, y + 3, 3, 3);
  const k = Math.floor(a) % 4; R(g, '#f8fafc', x + [4, 7, 4, 1][k], y + [1, 4, 7, 4][k]); R(g, '#f8fafc', x + [4, 1, 4, 7][k], y + [7, 4, 1, 4][k]);
}
function y1970(g: G, e: Mainframe, now: number, calm: boolean, list: [number, () => void][]) {
  const blink = calm ? 0 : Math.floor(now * 5);
  // The card reader: its hopper holds the deck.
  R(g, '#94a3b8', 44, 42, 32, 24); R(g, '#cbd5e1', 44, 42, 32, 2); R(g, '#475569', 47, 48, 18, 12); R(g, '#0b0f14', 49, 50, 14, 3);
  if (e.reader) { const n = Math.ceil(e.reader.left * 2.4) + 1; for (let i = 0; i < n; i++) R(g, i % 2 ? '#e7d8a8' : '#f6ecc9', 50, 41 - i, 12, 1); if (e.reader.jam) { R(g, '#f6ecc9', 48, 53, 9, 2); R(g, '#e7d8a8', 55, 55, 8, 2); R(g, '#f6ecc9', 51, 57, 7, 2); } }
  R(g, e.reader?.jam ? (blink % 2 ? '#ef4444' : '#7f1d1d') : e.reader ? '#4ade80' : '#334155', 69, 49, 4, 3); R(g, '#1d4ed8', 69, 55, 4, 5);
  // The tape drives.
  for (let d = 0; d < DRIVES; d++) {
    const x = 82 + d * 28, tape = e.on(d), run = e.running(d), spin = run ? now * 9 : 0;
    R(g, '#1e3a8a', x, 10, 26, 56); R(g, '#e5e7eb', x + 1, 11, 24, 42); R(g, '#0f172a', x + 2, 13, 22, 26);
    if (tape >= 0) { reel(g, x + 3, 15, spin, SIGN_COLORS[tape]); reel(g, x + 14, 15, spin + 1, '#94a3b8'); R(g, '#78350f', x + 7, 25, 1, 9); R(g, '#78350f', x + 18, 25, 1, 9); R(g, '#78350f', x + 7, 34, 12, 1); badge(g, tape, x + 8, 41); }
    else { R(g, '#1f2937', x + 5, 17, 5, 5); R(g, '#1f2937', x + 16, 17, 5, 5); }
    const dirty = e.dirt[d] >= DIRTY; R(g, dirty ? (blink % 2 ? '#f59e0b' : '#78350f') : run ? '#4ade80' : '#475569', x + 2, 56, 4, 3);
    if (dirty) { for (const [a, b] of [[4, 28], [9, 31], [15, 29], [19, 32], [12, 36]]) R(g, '#a8a29e', x + a, b, 2, 1); }
  }
  // The mainframe: rows of lamps, and a board with the jobs in its memory.
  R(g, '#1e3a8a', 168, 4, 70, 62); R(g, '#e5e7eb', 170, 6, 66, 58);
  const busy = e.job('mem').some((j) => j.drive >= 0);
  for (let i = 0; i < 40; i++) R(g, busy && hash(i * 3 + blink) > 0.5 ? (i % 5 ? '#fbbf24' : '#ef4444') : '#64748b', 173 + (i % 20) * 3, 8 + Math.floor(i / 20) * 3, 2, 2);
  R(g, '#0b0f14', 172, 15, 62, 47);
  for (let i = 0; i < 4; i++) { R(g, '#1f2937', 176, 20 + i * 11, 5, 3); R(g, '#1f2937', 186, 20 + i * 11, 44, 3); }
  e.job('mem').slice(0, 4).forEach((j, i) => { const y = 16 + i * 11; R(g, '#0b0f14', 175, y + 2, 7, 8); sign(g, j.tape, 175, y + 2, j.drive < 0 && !calm && blink % 4 === 0 ? '#f8fafc' : undefined); bar(g, 186, y + 4, 44, j.run / j.need, j.drive >= 0 ? '#4ade80' : '#f59e0b'); });
  // The printer with its folded paper, and the box with more.
  R(g, '#94a3b8', 242, 38, 34, 28); R(g, '#cbd5e1', 242, 38, 34, 2); R(g, '#334155', 245, 42, 28, 5); const out = e.job('out').length, p = e.printing;
  if (p) { const n = Math.round((1 - p.left / 3.5) * 13); R(g, '#f8fafc', 248, 47, 22, n); for (let i = 1; i < n; i += 2) R(g, '#86efac', 249, 47 + i, 20, 1); if (!calm) R(g, '#ef4444', 247 + Math.floor((now * 60) % 22), 44, 3, 2); }
  for (let i = 0; i < Math.min(4, out); i++) { R(g, '#f8fafc', 246 + i * 2, 59 - i * 3, 24, 5); R(g, '#64748b', 249 + i * 2, 61 - i * 3, 14, 1); }
  for (let i = 0; i < PAPER; i++) R(g, i < e.paper ? '#4ade80' : '#7f1d1d', 245 + i * 6, 34, 4, 3);
  R(g, '#a16207', 282, 48, 26, 18); R(g, '#ca8a04', 282, 48, 26, 2); R(g, '#f8fafc', 285, 43, 20, 6); R(g, '#bbf7d0', 285, 45, 20, 1);
  // The queue: decks on the counter, the people behind it.
  e.job('desk').forEach((j, i) => {
    const y = 84 + i * 14, left = 1 - (e.t - j.since) / DESK_WAIT;
    list.push([y + 16, () => { technician(g, 5, y - 6, 'right', 0, COATS[j.cust], COATS[j.cust], j.cust % 3 === 1 ? 'beanie' : 'hair', 'tie'); R(g, '#f6ecc9', 26, y + 4, 11, 6); R(g, '#e7d8a8', 26, y + 9, 11, 1); badge(g, j.tape, 26, y - 1); bar(g, 25, y + 10, 13, left, left > 0.4 ? '#4ade80' : '#ef4444'); }]);
  });
  // The shelf of tapes is in front of everybody.
  list.push([400, () => { for (let i = 0; i < TAPES; i++) { const x = 85 + i * 28; if (e.tapes[i] === 'shelf') { R(g, '#1f2937', x + 3, 145, 17, 19); R(g, '#1f2937', x + 1, 147, 21, 15); R(g, '#374151', x + 3, 147, 17, 1); badge(g, i, x + 6, 149); } else { sign(g, i, x + 8, 151, '#8a5427'); } } }]);
}

// ------------------------------------------------------------------------------------------------------------- 1986
const PHONES = ['#dc2626', '#d6cfb8', '#15803d', '#ea580c'];
function y1986(g: G, e: Mailbox, now: number, calm: boolean, list: [number, () => void][]) {
  const blink = calm ? 0 : Math.floor(now * 4), busy = e.lines.some((l) => e.loading(l));
  // The home computer with its television, and the drive with the disk that is in it.
  R(g, '#292524', 18, 12, 38, 31); R(g, '#44403c', 18, 12, 38, 2); R(g, '#052e16', 21, 16, 28, 23); for (let i = 0; i < 6; i++) { const n = 6 + Math.floor(hash(i + (busy ? Math.floor(now * 3) : 0)) * 17); R(g, '#22c55e', 23, 18 + i * 3, n, 1); } if (blink % 2) R(g, '#4ade80', 23, 36, 3, 2); R(g, '#a8a29e', 51, 18, 3, 3); R(g, '#a8a29e', 51, 24, 3, 3);
  R(g, '#d6c9a8', 16, 45, 40, 9); R(g, '#efe6cd', 16, 45, 40, 1); for (let i = 0; i < 3; i++) R(g, '#57483a', 19 + i, 47 + i * 2, 32 - i * 3, 1); R(g, '#d6c9a8', 58, 34, 14, 20); R(g, '#efe6cd', 58, 34, 14, 1); badge(g, e.drive, 60, 36); R(g, '#1c1917', 60, 49, 10, 2); R(g, busy ? (blink % 2 ? '#ef4444' : '#7f1d1d') : '#14532d', 68, 52, 2, 1);
  e.lines.forEach((l, i) => {
    const x = 84 + i * 46, c = PHONES[i], up = l.st === 'tone' || l.st === 'on' || l.st === 'mum', j = l.st === 'ring' && !calm ? blink % 2 : 0;
    // The telephone, its receiver on the hook or in the rubber cups of the modem.
    R(g, c, x + 1, 46 - j, 17, 9); R(g, 'rgba(255,255,255,0.25)', x + 1, 46 - j, 17, 1); R(g, '#1c1917', x + 6, 48 - j, 7, 6); R(g, '#e5e7eb', x + 8, 50 - j, 3, 2); if (!up) { R(g, c, x, 42 - j, 19, 4); R(g, 'rgba(0,0,0,0.25)', x + 4, 45 - j, 11, 1); }
    R(g, '#1c1917', x + 20, 48, 19, 7); R(g, '#44403c', x + 20, 48, 19, 1); if (up && l.st !== 'mum') { R(g, c, x + 20, 43, 19, 4); R(g, '#0c0a09', x + 21, 46, 5, 3); R(g, '#0c0a09', x + 33, 46, 5, 3); } else { R(g, '#57534e', x + 21, 46, 5, 2); R(g, '#57534e', x + 33, 46, 5, 2); }
    // The little screen above says how the line is doing.
    frame(g, x, 24, 39, 15, '#0b0f14', l.st === 'free' ? '#44403c' : l.st === 'ring' ? '#facc15' : l.st === 'tone' ? '#22d3ee' : '#a8a29e');
    if (l.st === 'ring') { R(g, blink % 2 ? '#facc15' : '#ca8a04', x + 15, 28, 8, 6); R(g, '#facc15', x + 14, 33, 10, 1); R(g, '#facc15', x + 18, 26, 2, 2); R(g, '#facc15', x + 18, 35, 2, 1); bar(g, x + 2, 36, 35, 1 - l.t / 20, '#facc15'); }
    else if (l.st === 'tone') { const n = e.needle(l), q = e.tuned(l); R(g, '#7f1d1d', x + 3, 28, 33, 6); R(g, '#a16207', x + 8, 28, 23, 6); R(g, '#16a34a', x + 14, 28, 11, 6); const nx = Math.round(x + 19 + n * 16); R(g, '#ffffff', nx, 26, 2, 10); R(g, q === 2 ? '#4ade80' : '#f8fafc', nx - 1, 25, 4, 2); }
    else if (l.st === 'on') { const go = e.loading(l); if (l.want >= 0) sign(g, l.want, x + 3, 27, go || blink % 4 ? undefined : '#f8fafc'); else { R(g, '#f8fafc', x + 2, 28, 9, 6); R(g, '#94a3b8', x + 3, 29, 2, 1); R(g, '#94a3b8', x + 5, 30, 3, 1); R(g, '#94a3b8', x + 8, 29, 2, 1); } for (let k = 0; k < 3; k++) R(g, k <= l.q ? '#4ade80' : '#1f2937', x + 13 + k * 4, 27, 3, 3); if (go) bar(g, x + 13, 32, 23, l.run / l.need, '#4ade80'); else bar(g, x + 13, 32, 23, 1 - l.wait / BORED, l.wait > BORED * 0.6 ? '#ef4444' : '#f59e0b'); }
    else if (l.st === 'mum') tiny(g, 'HEDI', x + 12, 29, '#f9a8d4');
    else R(g, '#1f2937', x + 17, 31, 5, 1);
    // Whistling: little waves over the modem.
    if (l.st === 'tone' && !calm) for (let k = 0; k < 3; k++) R(g, '#22d3ee', x + 24 + k * 5, 41 - ((blink + k) % 3), 2, 1);
  });
  // The window, the moon, and the time: it is late.
  R(g, '#0b1026', 60, 2, 20, 20); R(g, '#e5e7eb', 59, 1, 22, 1); R(g, '#e5e7eb', 59, 22, 22, 1); R(g, '#e5e7eb', 59, 1, 1, 22); R(g, '#e5e7eb', 80, 1, 1, 22); R(g, '#e5e7eb', 70, 2, 1, 20); R(g, '#fef9c3', 73, 5, 4, 4); R(g, '#0b1026', 72, 4, 2, 3); R(g, '#f8fafc', 63, 7); R(g, '#f8fafc', 66, 14); R(g, '#f8fafc', 76, 17);
  // The box of disks is in front of everybody.
  list.push([400, () => { for (let i = 0; i < DISKS; i++) { const x = 82 + i * 38; if (e.drive === i || (e.hands?.k === 'disc' && e.hands.n === i)) sign(g, i, x + 3, 150, '#854d0e'); else disc(g, i, x, 147); } }]);
  // Hedi in the door, and the telephone she would like to use.
  const talk = e.lines.some((l) => l.st === 'mum');
  if (e.mum || talk) { list.push([134, () => { technician(g, 299, 112, 'left', 0, '#0f766e', '#0f766e', 'nina', 'plain'); if (talk) { R(g, '#dc2626', 298, 115, 2, 6); if (blink % 3) R(g, '#f8fafc', 292 - (blink % 3), 112, 3, 1); } }]); if (e.mum) { frame(g, 281, 88, 22, 16, '#f8fafc', '#111827'); R(g, '#111827', 299, 104, 2, 3); R(g, '#dc2626', 286, 92, 12, 3); R(g, '#dc2626', 285, 94, 4, 3); R(g, '#dc2626', 295, 94, 4, 3); bar(g, 284, 99, 16, (e.mum - e.t) / MUM_WAIT, (e.mum - e.t) < 7 ? '#ef4444' : '#f59e0b'); } }
}

// ------------------------------------------------------------------------------------------------------------- 1999
function y1999(g: G, e: Millennium, now: number, calm: boolean, list: [number, () => void][]) {
  const after = e.mid >= 0, blink = calm ? 0 : Math.floor(now * 3);
  e.boxes.forEach((b, i) => {
    const x = 33 + i * 26, on = !e.dark, testing = e.busy?.id === 'm' + i || (e.mate.to === i && e.mate.t > 0 && b.st === 'new');
    // The tag above: how much depends on it.
    for (let k = 0; k < b.w; k++) R(g, '#facc15', x + 11 - b.w * 2 + k * 4, 17, 3, 3);
    R(g, '#d6cfb8', x, 22, 22, 19); R(g, '#efe9d6', x, 22, 22, 1); R(g, '#b4ab90', x, 40, 22, 1); R(g, '#0b0f14', x + 2, 24, 18, 14); R(g, '#d6cfb8', x + 6, 41, 10, 2); R(g, '#c8c0a6', x + 1, 43, 20, 9); R(g, '#8f876d', x + 13, 46, 6, 2); R(g, on ? '#4ade80' : '#4b5563', x + 3, 46, 2, 2);
    if (!on) return;
    if (after && b.end) { R(g, b.end > 0 ? '#052e16' : blink % 2 ? '#7f1d1d' : '#450a0a', x + 2, 24, 18, 14); tiny(g, b.end > 0 ? '2000' : '1900', x + 4, 28, b.end > 0 ? '#4ade80' : '#fecaca'); }
    else if (after) tiny(g, '99', x + 7, 28, '#94a3b8');
    else if (testing && b.st === 'new') { for (let k = 0; k < 4; k++) R(g, '#22c55e', x + 4, 26 + k * 3, 4 + Math.floor(hash(k + Math.floor(now * 8)) * 10), 1); }
    else if (b.st === 'new') text(g, '?', x + 9, 26, '#94a3b8');
    else if (b.st === 'bug') { R(g, '#450a0a', x + 2, 24, 18, 14); sign(g, b.bugs[0], x + 7, 27); }
    else { R(g, '#052e16', x + 2, 24, 18, 14); for (const [a, c] of [[5, 31], [6, 32], [7, 33], [8, 34], [9, 33], [10, 32], [11, 31], [12, 30], [13, 29], [14, 28]]) R(g, '#4ade80', x + a, c, 2, 2); }
  });
  for (let i = 0; i < 3; i++) { const y = 82 + i * 27; R(g, '#334155', 5, y + 2, 28, 21); R(g, '#475569', 5, y + 2, 28, 2); if (e.hands?.n === i) R(g, '#1f2937', 12, y + 7, 13, 13); else disc(g, i, 12, y + 7); }
  // The telephone jumps while it rings.
  const j = e.ring && !calm ? blink % 2 : 0; R(g, '#d6cfb8', 292, 84 - j, 20, 9); R(g, '#efe9d6', 290, 81 - j, 24, 4); R(g, '#8f876d', 298, 86 - j, 8, 5); if (e.ring) { R(g, '#ef4444', 308, 87 - j, 2, 2); for (const [a, b] of [[286, 78], [316, 78], [285, 84], [317, 84]]) R(g, blink % 2 ? '#facc15' : '#f59e0b', a, b, 2, 2); }
  R(g, '#9ca3af', 292, 112, 22, 32); R(g, '#d1d5db', 292, 112, 22, 2); R(g, '#facc15', 300, 117, 6, 6); R(g, '#111827', 302, 118, 2, 3); for (let i = 0; i < 3; i++) { R(g, '#1f2937', 295 + i * 6, 127, 4, 10); R(g, e.dark && i === 1 ? '#ef4444' : '#4ade80', 296 + i * 6, e.dark && i === 1 ? 133 : 128, 2, 3); }
  list.push([398, () => { for (const [x, y] of [[146, 142], [157, 145], [170, 143]]) { R(g, '#e0f2fe', x, y, 5, 6); R(g, '#fde68a', x + 1, y + 2, 3, 4); R(g, '#e0f2fe', x + 2, y + 6, 1, 4); R(g, '#e0f2fe', x + 1, y + 10, 3, 1); } R(g, '#14532d', 178, 139, 5, 14); R(g, '#facc15', 178, 137, 5, 4); }]);
  const m = e.mate; list.push([m.z, () => technician(g, Math.round(m.x) - 7, Math.round(m.z) - TECH_H + 1, m.face as Facing, m.walking ? 1 + (Math.floor(now * 7) % 2) : 0, '#0f766e', '#0f766e', 'vale')]);
}
/** What lies over the room: the dark after the fuse blew, and fireworks and confetti after midnight. */
function over1999(g: G, e: Millennium, now: number, calm: boolean) {
  if (e.dark) { g.fillStyle = 'rgba(3,6,14,0.72)'; g.fillRect(0, 0, ERA_W, ERA_H); const x = Math.round(e.x), y = Math.round(e.z) - 12; g.fillStyle = 'rgba(253,230,138,0.16)'; for (const r of [34, 24, 14]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  if (e.mid >= 0 && !calm) for (let i = 0; i < 60; i++) R(g, SIGN_COLORS[i % 6], Math.floor((hash(i) * ERA_W + Math.sin(now * 2 + i) * 4 + ERA_W) % ERA_W), Math.floor((hash(i + 90) * ERA_H + now * (18 + (i % 5) * 6)) % ERA_H), 2, 2);
}

// ------------------------------------------------------------------------------------------------------------- 2007
function y2007(g: G, e: PhotoSite, now: number, calm: boolean, names: string[], list: [number, () => void][]) {
  const blink = calm ? 0 : Math.floor(now * 4);
  e.tiers.forEach((r, i) => {
    const x = 46 + i * 66, p = r.need / Math.max(0.01, r.cap), hot = e.rush?.k === i;
    R(g, '#0b0f14', x, 4, 58, 62); R(g, '#1f2937', x + 1, 5, 56, 60); R(g, '#0b0f14', x + 3, 17, 52, 47);
    // Pictures rain into the racks, more of them the more people there are.
    if (!calm) for (let q = 0, n = Math.min(12, 1 + Math.round(Math.log10(e.users / 200) * (hot ? 4.5 : 2.5))); q < n; q++) { const yy = (hash(q + i * 31) * 17 + now * (14 + (q % 4) * 5)) % 20; R(g, SIGN_COLORS[(q + i) % 5], x + 30 + Math.floor(hash(q * 7 + i) * 24), Math.floor(yy) - 8, 3, 3); }
    tiny(g, names[i], x + 4, 7, '#e2e8f0');
    // The bar: what is asked of it, against what it can do.
    R(g, '#0b0f14', x + 3, 13, 52, 3); R(g, p > 1 ? (blink % 2 ? '#ef4444' : '#b91c1c') : p > 0.8 ? '#f59e0b' : '#4ade80', x + 3, 13, Math.round(52 * Math.min(1, p)), 3);
    if (hot && (calm || blink % 2)) dashRect(g, '#38bdf8', { x: x - 2, y: 2, w: 62, h: 66 });
    for (let k = 0; k < SLOTS; k++) {
      const y = 57 - k * 8;
      if (k >= r.n) { R(g, '#111827', x + 5, y, 48, 6); continue; }
      const down = k >= r.n - r.down;
      R(g, down ? '#3f1d1d' : '#334155', x + 5, y, 48, 6); R(g, down ? '#7f1d1d' : '#475569', x + 5, y, 48, 1);
      for (let q = 0; q < 6; q++) R(g, down ? (blink % 2 && q < 2 ? '#ef4444' : '#450a0a') : hash(q + k * 9 + i * 50 + Math.floor(now * 6)) < Math.min(0.95, p) && !calm ? '#38bdf8' : '#0e7490', x + 8 + q * 4, y + 3, 2, 1);
      if (e.virt && !down) R(g, '#c084fc', x + 46, y + 2, 2, 2); if (e.virt > 1 && !down) R(g, '#c084fc', x + 50, y + 2, 2, 2);
    }
  });
  // The terminal for virtual machines, below the television that knows what is coming.
  R(g, '#0b0f14', 246, 4, 40, 20); R(g, '#1e293b', 248, 6, 36, 16);
  if (e.rush) { const soon = e.t < e.rush.from; tiny(g, names[e.rush.k], 250, 8, '#38bdf8'); tiny(g, soon ? '-' + Math.ceil(e.rush.from - e.t) : '!!!', 250, 15, soon ? '#facc15' : blink % 2 ? '#ef4444' : '#fca5a5'); } else { for (let i = 0; i < 8; i++) R(g, '#334155', 250 + i * 4, 18 - Math.round(i * 1.3), 3, 2 + Math.round(i * 1.3)); }
  const v = e.does('virt')!; R(g, '#cbd5e1', 250, 34, 28, 19); R(g, '#0b0f14', 252, 36, 24, 14); R(g, '#94a3b8', 260, 53, 8, 4); R(g, '#8b5e34', 246, 57, 36, 9);
  for (let i = 0; i < 2; i++) { R(g, i < e.virt ? '#c084fc' : v.go && i === e.virt && blink % 2 ? '#a855f7' : '#334155', 255 + i * 10, 40, 8, 6); }
  // Boxes with new servers.
  R(g, 'rgba(0,0,0,0.25)', 4, 136, 38, 3); R(g, '#a16207', 4, 130, 38, 7); for (const [x, y] of [[6, 116], [22, 116], [6, 102], [22, 102], [14, 90]]) { R(g, '#d6a05b', x, y, 16, 14); R(g, '#b7803d', x, y + 12, 16, 2); R(g, '#eab676', x, y, 16, 1); R(g, '#8a5a24', x + 7, y, 2, 13); }
  if (e.guest) list.push([128, () => { technician(g, 288, 109, 'left', 0, '#111827', '#111827', 'hair', 'tie'); R(g, '#bbf7d0', 279, 114 - (blink % 4 === 0 ? 1 : 0), 12, 7); R(g, '#15803d', 281, 116 - (blink % 4 === 0 ? 1 : 0), 8, 1); R(g, '#15803d', 281, 118 - (blink % 4 === 0 ? 1 : 0), 5, 1); }]);
}

/** Clothes of the time: a lab coat, a work jacket with bare head, a headset. */
const WEAR: Record<EraId, [string, string, string]> = { y2040: ['#f1f5f9', 'noa', 'plain'], y1970: ['#64748b', 'hair', 'coat'], y1986: ['#f59e0b', 'hair', 'plain'], y1999: ['#2563eb', 'hair', 'vest'], y2007: ['#16a34a', 'headset', 'plain'] };
// ------------------------------------------------------------------------------------------------------------- 2040
const BOT_COLS = ['#0ea5e9', '#f472b6', '#facc15'];
function y2040(g: G, e: Swarm, now: number, calm: boolean, list: [number, () => void][]) {
  const blink = calm ? 0 : Math.floor(now * 4), sway = (n: number) => (calm ? 0 : Math.round(Math.sin(now * 1.4 + n)));
  // Six pods: a glass cabinet with boards in light green, a thermometer and a number on top.
  e.pods.forEach((p, i) => {
    const x = 23 + i * 48, temp = e.shown(i), c = p.st === 'dead' ? '#ef4444' : p.st === 'hang' ? '#a78bfa' : temp >= 80 ? '#f97316' : '#34d399', asked = e.claim?.pod === i;
    R(g, 'rgba(0,0,0,0.15)', x + 1, 63, 34, 3); R(g, '#f8fafc', x, 28, 34, 36); R(g, '#cbd5e1', x, 60, 34, 4); R(g, '#0f172a', x + 3, 31, 28, 28); for (let k = 0; k < 4; k++) { const y = 33 + k * 6, off = p.st === 'dead' && k === 1; R(g, off ? '#1f2937' : '#134e4a', x + 5, y, 24, 5); if (off) { if (blink % 2) R(g, '#ef4444', x + 15, y + 1, 3, 3); continue; } for (let q = 0; q < 6; q++) R(g, p.st === 'hang' ? (q === blink % 6 ? '#a78bfa' : '#312e81') : hash(q + k * 7 + i * 31 + (calm ? 0 : Math.floor(now * 2.5))) > 0.4 ? c : '#0f766e', x + 6 + q * 4, y + 2, 2, 1); }
    frame(g, x, 16, 34, 12, '#0b1026', asked ? (blink % 2 ? '#38bdf8' : '#f8fafc') : c); tiny(g, String(i + 1), x + 3, 19, '#94a3b8'); tiny(g, temp + '°', x + 15, 19, temp >= 80 ? '#fb923c' : temp < 30 ? '#7dd3fc' : '#d1fae5');
    if (p.st === 'hot') { bar(g, x + 3, 25, 28, (p.temp - 50) / (POD_BURN - 50), '#f97316'); if (!calm) for (let k = 0; k < 3; k++) R(g, 'rgba(255,255,255,0.7)', x + 8 + k * 8, 26 - ((blink + k * 2) % 7), 2, 3); }
    if (p.st !== 'ok' && p.bot < 0) { const y = 4 + (calm ? 0 : blink % 2); R(g, '#0b1026', x + 11, y - 1, 13, 12); if (p.st === 'dead') { R(g, '#ef4444', x + 14, y + 1, 7, 7); R(g, '#0b1026', x + 16, y + 3, 3, 3); } else if (p.st === 'hot') { R(g, '#f97316', x + 16, y, 3, 8); R(g, '#f97316', x + 14, y + 3, 7, 4); R(g, '#fde047', x + 16, y + 4, 3, 3); } else { R(g, '#c4b5fd', x + 14, y + 1, 7, 1); R(g, '#c4b5fd', x + 14, y + 7, 7, 1); R(g, '#c4b5fd', x + 15, y + 2, 5, 1); R(g, '#c4b5fd', x + 17, y + 3, 1, 3); R(g, '#c4b5fd', x + 15, y + 6, 5, 1); } }
  });
  // The tank with coolant on the left, the printer that makes new boards on the right.
  R(g, '#cbd5e1', 2, 84, 18, 34); R(g, '#0ea5e9', 4, 90 + sway(1), 14, 26 - sway(1)); R(g, '#7dd3fc', 4, 90 + sway(1), 14, 1); for (let k = 0; k < 3; k++) R(g, '#e0f2fe', 7 + k * 4, 112 - ((blink * 2 + k * 9) % 20), 2, 2); R(g, '#94a3b8', 2, 84, 18, 3);
  R(g, '#f1f5f9', 300, 86, 20, 34); R(g, '#94a3b8', 300, 116, 20, 4); R(g, '#0f172a', 302, 90, 17, 18); R(g, '#34d399', 304, 105, 13, 2); R(g, '#a7f3d0', 304 + (calm ? 5 : Math.floor((Math.sin(now * 3) + 1) * 5)), 92, 3, 12); R(g, '#34d399', 303, 110, 5, 3);
  // The table with the face of the artificial intelligence and its two buttons.
  list.push([146, () => {
    R(g, 'rgba(0,0,0,0.15)', 112, 166, 96, 3); R(g, '#f8fafc', 112, 142, 96, 25); R(g, '#d5dde0', 112, 160, 96, 7); const c = e.claim, on = !!c;
    for (const [x, t2, col, lo] of [[118, 'OK', '#22c55e', '#166534'], [166, 'X', '#ef4444', '#7f1d1d']] as const) { R(g, '#94a3b8', x, 144, 36, 20); R(g, on ? col : lo, x + 2, 145, 32, 15); R(g, on ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.1)', x + 2, 145, 32, 2); text(g, t2, x + 18 - (textW(t2) >> 1), 148, on ? '#ffffff' : '#9ca3af'); }
    R(g, '#e2e8f0', 154, 124, 12, 14); R(g, '#0b1026', 155, 126, 10, 10); const eye = on ? '#38bdf8' : '#1e40af'; R(g, eye, 157, 129, 2, blink % 9 === 4 ? 1 : 3); R(g, eye, 161, 129, 2, blink % 9 === 4 ? 1 : 3); R(g, eye, 158, 134, 4, 1); R(g, '#94a3b8', 159, 138, 2, 5);
    if (c) { const s = c.pod + 1 + ': ' + c.said + '° ?', w = Math.max(44, textW(s) + 10); frame(g, 160 - (w >> 1), 106, w, 15, '#ffffff', '#0b1026'); text(g, s, 160 - (textW(s) >> 1), 109, '#0b1026'); R(g, '#0b1026', 158, 121, 4, 2); bar(g, 160 - (w >> 1) + 2, 102, w - 4, (c.until - e.t) / CLAIM_WAIT, '#38bdf8'); }
  }]);
  // Three robots, with a mat each to rest on.
  e.bots.forEach((b, i) => {
    R(g, '#94a3b8', b.home[0] - 9, b.home[1] + 2, 18, 3); R(g, BOT_COLS[i], b.home[0] - 9, b.home[1] + 2, 18, 1);
    list.push([b.z, () => {
      const x = Math.round(b.x) - 8, y = Math.round(b.z) - 17, c = BOT_COLS[i], bob = b.roll && !calm ? blink % 2 : 0;
      R(g, 'rgba(0,0,0,0.18)', x, y + 18, 17, 3); R(g, '#334155', x + 1, y + 15, 15, 4); for (let k = 0; k < 4; k++) R(g, '#94a3b8', x + 2 + ((k * 4 + (b.roll ? blink : 0)) % 13), y + 16, 2, 2);
      R(g, '#f8fafc', x + 2, y + 6 - bob, 13, 9); R(g, c, x + 2, y + 12 - bob, 13, 2); R(g, '#f8fafc', x + 3, y - 1 - bob, 11, 7); R(g, '#0b1026', x + 4, y - bob, 9, 5); const ex = b.left ? 0 : 1;
      if (b.flat) { R(g, '#64748b', x + 5, y + 2 - bob, 2, 1); R(g, '#64748b', x + 10, y + 2 - bob, 2, 1); } else { R(g, c, x + 5 + ex, y + 1 - bob, 2, 2); R(g, c, x + 9 + ex, y + 1 - bob, 2, 2); }
      if (b.load) { R(g, b.load === 'mod' ? '#134e4a' : '#0ea5e9', x - 1, y + 7 - bob, 6, 8); R(g, b.load === 'mod' ? '#34d399' : '#e0f2fe', x, y + 9 - bob, 4, 1); }
      if (b.leg === 'work' && !calm) for (let k = 0; k < 3; k++) R(g, k % 2 ? '#fde047' : '#ffffff', x + 4 + ((blink * 5 + k * 7) % 11), y - 6 - ((blink + k) % 4), 2, 1);
      // The battery on its back, always to be seen; red when it is nearly empty.
      R(g, '#0b1026', x + 3, y + 7 - bob, 11, 4); R(g, b.bat > 0.45 ? '#4ade80' : b.bat > 0.18 ? '#facc15' : '#ef4444', x + 4, y + 8 - bob, Math.max(1, Math.round(9 * b.bat)), 2);
      if (b.flat && (calm || blink % 3)) { frame(g, x + 1, y - 17, 15, 12, '#ffffff', '#0b1026'); R(g, '#ef4444', x + 4, y - 13, 8, 4); R(g, '#ef4444', x + 12, y - 12, 1, 2); R(g, '#ffffff', x + 6, y - 12, 5, 2); }
      if (b.shy) { frame(g, x - 2, y - 17, 20, 12, '#ffffff', '#0b1026'); for (let k = 0; k < 3; k++) R(g, k <= blink % 3 ? '#0b1026' : '#cbd5e1', x + 2 + k * 5, y - 12, 3, 2); }
    }]);
  });
  // The cat has found the warmest place, as cats do in every year.
  cat(g, 285, 55, 'left', 0, 'sleep', CAT_COLS[1], calm ? 0 : now, false);
}
/** The drone that gives the orders. */
function drone(g: G, x: number, z: number, now: number, calm: boolean, left: boolean, col: string) {
  const y = z - 27 + (calm ? 0 : Math.round(Math.sin(now * 3.2) * 2)), spin = calm ? 0 : Math.floor(now * 22) % 2;
  R(g, 'rgba(0,0,0,0.16)', x - 7, z, 15, 3); for (const dx of [-13, 6]) { R(g, spin ? 'rgba(15,23,42,0.55)' : 'rgba(15,23,42,0.25)', x + dx, y - 1, 8, 1); R(g, spin ? 'rgba(15,23,42,0.2)' : 'rgba(15,23,42,0.5)', x + dx + 2, y - 1, 4, 1); R(g, '#475569', x + dx + 3, y, 2, 3); }
  R(g, '#475569', x - 9, y + 2, 19, 2); R(g, '#f8fafc', x - 6, y + 1, 13, 8); R(g, col, x - 6, y + 7, 13, 2); R(g, '#0b1026', x - 4, y + 3, 9, 4); R(g, '#38bdf8', x + (left ? -3 : 2), y + 4, 2, 2); R(g, '#64748b', x - 5, y + 9, 2, 3); R(g, '#64748b', x + 4, y + 9, 2, 3);
}

export interface EraFloat { text: string; x: number; y: number; at: number; c: string }
export function paintEra(g: G, e: EraGame, now: number, v: { near: string | null; arrow: string | null; calm: boolean; names: string[]; floats: EraFloat[]; /** Another colour for the clothes: the other one in a duel. */ col?: string }) {
  g.drawImage(backdrop(e.def.id), 0, 0);
  const list: [number, () => void][] = [];
  if (e instanceof Mainframe) y1970(g, e, now, v.calm, list); else if (e instanceof Mailbox) y1986(g, e, now, v.calm, list); else if (e instanceof Millennium) y1999(g, e, now, v.calm, list); else if (e instanceof PhotoSite) y2007(g, e, now, v.calm, v.names, list); else if (e instanceof Swarm) y2040(g, e, now, v.calm, list);
  const x = Math.round(e.x), z = Math.round(e.z), [own, head, wear] = WEAR[e.def.id], col = v.col ?? own;
  const fly = e instanceof Swarm;
  if (fly) list.push([ERA_H + 1, () => drone(g, x, z, now, v.calm, e.face === 'left', v.col ?? '#16a34a')]);
  else list.push([z, () => technician(g, x - 7, z - TECH_H + 1, e.face, e.walking ? 1 + (Math.floor(now * 9) % 2) : 0, col, '#fde047', head, wear)]);
  for (const [, draw] of list.sort((a, b) => a[0] - b[0])) draw();
  if (e instanceof Millennium) over1999(g, e, now, v.calm);
  // What one carries floats over the head, and the bar of what one is doing.
  if (e.hands) { const y = z - TECH_H - 17; R(g, '#e5e7eb', x - 9, y - 1, 18, 17); R(g, '#e5e7eb', x - 1, y + 16, 3, 2); R(g, '#cbd5e1', x - 8, y, 16, 15); item(g, e, e.hands, x - 6, y + 1); }
  if (e.busy) { const y = z - TECH_H - (e.hands ? 23 : 6); R(g, '#e5e7eb', x - 11, y - 1, 22, 5); bar(g, x - 10, y, 20, e.busy.t / e.busy.s, '#facc15'); }
  const near = v.near ? e.station(v.near) : null;
  if (near) { const [a, b, w, h] = near.box; dashRect(g, '#facc15', { x: a - 1, y: b - 1, w: w + 2, h: h + 2 }, v.calm ? 0 : Math.floor(now * 4)); }
  const to = v.arrow ? e.station(v.arrow) : null;
  if (to) { const ax = Math.round(to.box[0] + to.box[2] / 2), ay = Math.max(1, to.box[1] - 9 - (v.calm ? 0 : Math.round(Math.abs(Math.sin(now * 4)) * 3))); for (let i = 0; i < 5; i++) { R(g, '#0b0f14', ax - 5 + i, ay + i, 11 - i * 2, 2); } for (let i = 0; i < 4; i++) R(g, '#facc15', ax - 4 + i, ay + i, 9 - i * 2, 1); }
  for (const f of v.floats) { const k = now - f.at, w = textW(f.text); if (k > 1.6) continue; const fx = Math.max(2, Math.min(ERA_W - w - 2, Math.round(f.x - w / 2))), fy = Math.max(1, Math.round(f.y - (v.calm ? 0 : k * 12))); R(g, 'rgba(11,15,20,0.8)', fx - 2, fy - 1, w + 4, 11); text(g, f.text, fx, fy, f.c); }
}
