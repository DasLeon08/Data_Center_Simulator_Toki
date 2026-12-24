// Portraits of the people in the story, 40 by 40 pixels, painted from a few shapes: a head everybody shares, and hair,
// clothes and things of their own. The face changes with the mood, and now and then they blink.
import type { Mood, Who } from '@dcs/shared';
import { R, type G } from './draw';
import { calmNow } from './pal';

export const FACE = 40;
interface Person { bg: [string, string]; skin: string; shade: string; hair: string; hairLo: string; coat: string; coatLo: string; eye?: string }
/** Everybody with a portrait: the people of the career, and those only the time travel meets (Ruth's mother, and Ruth and Valeria when they were young). */
export type Face = Who | 'hedi' | 'ruthy' | 'valey' | 'ruthk' | 'noax' | 'orakel';
const PEOPLE: Record<Exclude<Face, ''>, Person> = {
  hedi: { bg: ['#92400e', '#b45309'], skin: '#eec1a0', shade: '#cb9774', hair: '#2b1d16', hairLo: '#17100c', coat: '#eab308', coatLo: '#a16207' },
  ruthy: { bg: ['#1e3a5f', '#27496d'], skin: '#eec1a0', shade: '#cb9774', hair: '#8a5a33', hairLo: '#613d20', coat: '#1d4ed8', coatLo: '#1e3a8a' },
  ruthk: { bg: ['#3b0764', '#581c87'], skin: '#eec1a0', shade: '#cb9774', hair: '#8a5a33', hairLo: '#613d20', coat: '#f59e0b', coatLo: '#b45309' },
  noax: { bg: ['#14532d', '#1c6b3c'], skin: '#cf9468', shade: '#a96f47', hair: '#7c4a21', hairLo: '#54300f', coat: '#f1f5f9', coatLo: '#cbd5e1' },
  orakel: { bg: ['#172554', '#1e3a8a'], skin: '#0b1026', shade: '#1e293b', hair: '#38bdf8', hairLo: '#7dd3fc', coat: '#e2e8f0', coatLo: '#94a3b8', eye: '#38bdf8' },
  valey: { bg: ['#134e4a', '#115e59'], skin: '#f3d1b8', shade: '#d3a584', hair: '#b4372f', hairLo: '#7f1d1d', coat: '#0f766e', coatLo: '#134e4a', eye: '#065f46' },
  ruth: { bg: ['#334155', '#475569'], skin: '#e8b894', shade: '#c98f6b', hair: '#d6d3d1', hairLo: '#a8a29e', coat: '#1d4ed8', coatLo: '#1e3a8a' },
  toni: { bg: ['#14532d', '#166534'], skin: '#b9784f', shade: '#935a38', hair: '#1c1917', hairLo: '#0c0a09', coat: '#f97316', coatLo: '#c2410c' },
  kim: { bg: ['#4c1d95', '#5b21b6'], skin: '#f1c7a5', shade: '#d49f7a', hair: '#0ea5e9', hairLo: '#0369a1', coat: '#27272a', coatLo: '#18181b' },
  vale: { bg: ['#450a0a', '#641414'], skin: '#f3d1b8', shade: '#d3a584', hair: '#7f1d1d', hairLo: '#4c0f0f', coat: '#e5e7eb', coatLo: '#9ca3af', eye: '#065f46' },
  mara: { bg: ['#7c2d12', '#9a3412'], skin: '#d9a07a', shade: '#b57f5b', hair: '#5b2c12', hairLo: '#3d1c0a', coat: '#f97316', coatLo: '#c2410c' },
  luca: { bg: ['#14532d', '#1b6b3a'], skin: '#d8a27c', shade: '#b47f5c', hair: '#1c1917', hairLo: '#0c0a09', coat: '#16a34a', coatLo: '#15803d' },
  nina: { bg: ['#3b0764', '#4c1183'], skin: '#f0c9a4', shade: '#cfa27c', hair: '#18181b', hairLo: '#09090b', coat: '#7c3aed', coatLo: '#5b21b6' },
  jonas: { bg: ['#164e63', '#1a6078'], skin: '#efc6a8', shade: '#cd9f80', hair: '#e7e5e4', hairLo: '#a8a29e', coat: '#f1f5f9', coatLo: '#cbd5e1' },
  flora: { bg: ['#7c2d12', '#8f3a18'], skin: '#b9784f', shade: '#935a38', hair: '#1c1917', hairLo: '#0c0a09', coat: '#475569', coatLo: '#334155' },
  noa: { bg: ['#0f3d3e', '#155355'], skin: '#cf9468', shade: '#a96f47', hair: '#7c4a21', hairLo: '#54300f', coat: '#facc15', coatLo: '#ca8a04' },
  kolb: { bg: ['#1f2937', '#374151'], skin: '#e9bfa3', shade: '#c4937a', hair: '#57534e', hairLo: '#3f3b37', coat: '#111827', coatLo: '#030712' },
};

/** The artificial intelligence of 2040: a friendly round screen on a stalk that has seen too many adverts. */
function oracle(g: G, mood: Mood, t: number, talking: boolean) {
  const calm = calmNow(), blink = !calm && t % 3.1 < 0.14, c = mood === 'a' ? '#f87171' : mood === 'w' ? '#fbbf24' : '#38bdf8';
  R(g, '#172554', 0, 0, FACE, FACE); for (let i = 0; i < FACE; i += 8) R(g, '#1e3a8a', 0, i, FACE, 4);
  R(g, '#94a3b8', 18, 32, 4, 8); R(g, '#cbd5e1', 12, 37, 16, 3); R(g, '#e2e8f0', 6, 7, 28, 24); R(g, '#e2e8f0', 9, 4, 22, 30); R(g, '#f8fafc', 9, 4, 22, 1); R(g, '#0b1026', 9, 9, 22, 20); R(g, '#0b1026', 11, 7, 18, 24);
  for (const x of [14, 22]) if (blink) R(g, c, x, 17, 4, 1); else if (mood === 'l' || mood === 's') { R(g, c, x, 16, 4, 1); R(g, c, x - 1, 17); R(g, c, x + 4, 17); } else R(g, c, x, 14, 4, 5);
  const open = talking && !calm && Math.floor(t * 8) % 2; if (open) R(g, c, 17, 23, 6, 3); else if (mood === 'w' || mood === 'a') { R(g, c, 16, 24, 8, 1); R(g, c, 15, 25); R(g, c, 24, 25); } else { R(g, c, 16, 24, 8, 1); R(g, c, 15, 23); R(g, c, 24, 23); }
  R(g, '#e2e8f0', 19, 0, 2, 4); R(g, !calm && Math.floor(t * 2) % 2 ? '#4ade80' : '#166534', 18, 0, 4, 2);
}

/** Paints somebody into a square of 40 by 40 at the top left corner. `t`: seconds, for blinking and the small nod while they talk. */
export function face(g: G, who: Face, mood: Mood, t = 0, talking = false) {
  if (!who) { R(g, '#1f2937', 0, 0, FACE, FACE); R(g, '#e7e5e4', 9, 7, 22, 27); R(g, '#ffffff', 9, 7, 22, 2); for (let i = 0; i < 5; i++) R(g, '#78716c', 12, 13 + i * 4, i === 4 ? 9 : 16, 1); return; }
  if (who === 'orakel') { oracle(g, mood, t, talking); return; }
  const p = PEOPLE[who], calm = calmNow(), blink = !calm && (t + who.length) % 3.7 < 0.13, y = talking && !calm && Math.floor(t * 6) % 2 ? 1 : 0;
  R(g, p.bg[0], 0, 0, FACE, FACE); for (let i = 0; i < FACE; i += 8) R(g, p.bg[1], 0, i, FACE, 4);
  g.save(); g.translate(0, y);
  // Shoulders and neck.
  R(g, p.coat, 6, 32, 28, 9); R(g, p.coat, 9, 30, 22, 2); R(g, p.coatLo, 6, 37, 3, 4); R(g, p.coatLo, 31, 37, 3, 4); R(g, p.shade, 16, 27, 8, 6);
  // The head.
  const w = who === 'kolb' ? 18 : 16, x = 20 - w / 2;
  R(g, p.skin, x, 10, w, 17); R(g, p.skin, x + 1, 27, w - 2, 1); R(g, p.skin, x + 3, 28, w - 6, 1); R(g, p.shade, x + w - 2, 12, 2, 14); R(g, p.shade, x - 1, 17, 1, 4); R(g, p.skin, x + w, 17, 1, 4);
  // Eyes and brows.
  const ey = 18, brow = who === 'ruth' ? '#a8a29e' : p.hairLo;
  for (const [ex, side] of [[15, -1], [23, 1]] as const) {
    if (blink || (mood === 'l' && who !== 'kolb')) { R(g, p.shade, ex, ey + 1, 3, 1); if (mood === 'l') { R(g, p.shade, ex - 1, ey + 2); R(g, p.shade, ex + 3, ey + 2); } }
    else { R(g, '#ffffff', ex, ey, 3, 3); R(g, p.eye ?? '#1c1917', ex + 1, ey, 2, 3); }
    // Angry brows fall towards the nose, worried ones rise.
    const tilt = mood === 'a' ? 1 : mood === 'w' ? -1 : 0, by = ey - 3 - (mood === 'l' || mood === 's' ? 1 : 0);
    R(g, brow, ex, by, 3, 1); if (tilt) { const inner = side < 0 ? ex + 3 : ex - 1; R(g, brow, inner, by + tilt); }
  }
  R(g, p.shade, 19, 21, 2, 2);
  // The mouth.
  const m = '#7c2d12';
  if (mood === 'l') { R(g, m, 16, 24, 8, 3); R(g, '#ffffff', 17, 24, 6, 1); } else if (mood === 's') { R(g, m, 17, 25, 6, 1); R(g, m, 16, 24); R(g, m, 23, 24); } else if (mood === 'w') { R(g, m, 17, 25, 6, 1); R(g, m, 16, 26); R(g, m, 23, 26); }
  else if (mood === 'a') R(g, m, 16, 25, 8, 1); else R(g, m, 17, 25, 6, 1);
  if (talking && !calm && mood !== 'l' && Math.floor(t * 6) % 2) R(g, m, 18, 25, 4, 2);
  if (who === 'ruth') {
    // Grey hair in a knot, reading glasses on the forehead, blue overalls with a screwdriver in the pocket.
    R(g, p.hair, 11, 6, 18, 6); R(g, p.hair, 10, 9, 3, 11); R(g, p.hair, 27, 9, 3, 11); R(g, p.hair, 15, 1, 10, 6); R(g, p.hairLo, 15, 6, 10, 1); R(g, p.hairLo, 12, 11, 16, 1);
    R(g, '#0f172a', 13, 12, 6, 3); R(g, '#0f172a', 21, 12, 6, 3); R(g, '#bae6fd', 14, 13, 4, 1); R(g, '#bae6fd', 22, 13, 4, 1); R(g, '#0f172a', 19, 13, 2, 1);
    R(g, p.coatLo, 12, 31, 3, 9); R(g, p.coatLo, 25, 31, 3, 9); R(g, '#fde047', 13, 33); R(g, '#fde047', 26, 33); R(g, '#dc2626', 29, 31, 2, 4); R(g, '#cbd5e1', 29, 28, 1, 3);
    R(g, p.shade, 13, 22); R(g, p.shade, 26, 22);
  } else if (who === 'flora') {
    // Toni's sister: hair parted with a ruler, gold earrings, a grey blazer, the orange scarf of the firm and a calculator.
    R(g, p.hair, 11, 5, 18, 5); R(g, p.hair, 13, 3, 14, 2); R(g, p.hair, 10, 8, 3, 13); R(g, p.hair, 27, 8, 3, 13); R(g, '#57534e', 16, 3, 1, 6); R(g, p.hair, 17, 9, 11, 2); R(g, p.hairLo, 10, 19, 3, 2); R(g, p.hairLo, 27, 19, 3, 2);
    R(g, '#fbbf24', 10, 23, 2, 2); R(g, '#fbbf24', 28, 23, 2, 2); R(g, '#f97316', 14, 28, 12, 4); R(g, '#fdba74', 14, 28, 12, 1); R(g, '#c2410c', 22, 32, 4, 6);
    R(g, p.coatLo, 13, 31, 2, 9); R(g, '#0f172a', 27, 32, 6, 8); R(g, '#a7f3d0', 28, 33, 4, 2); for (const [x, y] of [[28, 36], [30, 36], [28, 38], [30, 38]]) R(g, '#cbd5e1', x, y);
  } else if (who === 'noa') {
    // Noa: curls in all directions, freckles, a yellow hoodie, and a telephone cable worn as a necklace.
    for (const [x, y, w2, h2] of [[11, 4, 18, 7], [14, 1, 6, 4], [21, 2, 7, 4], [8, 6, 5, 6], [27, 6, 5, 6], [8, 12, 4, 6], [28, 12, 4, 6], [10, 9, 4, 4], [26, 9, 4, 4]]) R(g, p.hair, x, y, w2, h2);
    for (const [x, y] of [[13, 5], [18, 3], [24, 5], [9, 9], [30, 9], [16, 8], [22, 8], [9, 15], [30, 14]]) R(g, p.hairLo, x, y, 2, 1);
    for (const [x, y] of [[13, 22], [15, 23], [24, 23], [26, 22]]) R(g, p.shade, x, y);
    R(g, p.coatLo, 10, 29, 4, 3); R(g, p.coatLo, 26, 29, 4, 3); for (let i = 0; i < 7; i++) R(g, i % 2 ? '#e7e5e4' : '#a8a29e', 14 + i * 2 - (i > 3 ? 1 : 0), 31 + (i < 4 ? i : 6 - i), 2, 2); R(g, '#e7e5e4', 18, 36, 4, 3); R(g, '#78716c', 19, 37, 2, 1);
  } else if (who === 'noax') {
    // Noa in 2040: the same curls with a first grey one, tied back; a white jacket with a leaf, and glasses that show things.
    for (const [x, y, w2, h2] of [[11, 4, 18, 6], [14, 1, 6, 4], [21, 2, 7, 4], [9, 6, 4, 6], [27, 6, 4, 6], [15, 0, 9, 2], [29, 9, 5, 7], [31, 14, 4, 6]]) R(g, p.hair, x, y, w2, h2); R(g, '#d6d3d1', 13, 3, 2, 7); R(g, '#d6d3d1', 15, 8, 2, 3);
    for (const [x, y] of [[18, 3], [24, 5], [30, 10], [20, 7]]) R(g, p.hairLo, x, y, 2, 1); for (const [x, y] of [[13, 23], [26, 23]]) R(g, p.shade, x, y);
    R(g, 'rgba(52,211,153,0.45)', 13, 17, 14, 5); R(g, '#34d399', 13, 16, 14, 1); R(g, '#34d399', 12, 17, 1, 2); R(g, '#a7f3d0', 14, 18, 3, 1); R(g, '#16a34a', 28, 33, 3, 3); R(g, '#4ade80', 29, 32, 2, 2); R(g, p.coatLo, 19, 30, 2, 10);
  } else if (who === 'mara') {
    // Mara: a yellow hard hat with her own name label, a brown plait, a safety vest and a pencil behind the ear.
    R(g, p.hair, 11, 11, 2, 9); R(g, p.hair, 27, 11, 2, 9); R(g, p.hair, 28, 18, 4, 4); R(g, p.hair, 29, 22, 4, 4); R(g, p.hair, 28, 26, 4, 4); R(g, '#facc15', 29, 30, 3, 2); R(g, p.hairLo, 29, 21, 4, 1); R(g, p.hairLo, 29, 25, 4, 1);
    R(g, '#fbbf24', 12, 4, 16, 8); R(g, '#fbbf24', 14, 2, 12, 2); R(g, '#d97706', 10, 11, 20, 2); R(g, '#fde68a', 14, 4, 2, 5); R(g, '#f8fafc', 17, 6, 8, 4); R(g, '#475569', 18, 7, 6, 1); R(g, '#475569', 18, 9, 4, 1);
    R(g, '#facc15', 11, 30, 4, 10); R(g, '#facc15', 25, 30, 4, 10); R(g, '#facc15', 11, 36, 18, 2); R(g, '#e5e7eb', 11, 34, 4, 1); R(g, '#e5e7eb', 25, 34, 4, 1); R(g, '#dc2626', 9, 15, 2, 5); R(g, '#fde68a', 9, 20, 2, 1);
  } else if (who === 'luca') {
    // Luca: a wave of black hair, a small moustache, a telephone headset and a loud tie.
    R(g, p.hair, 11, 6, 18, 5); R(g, p.hair, 13, 3, 16, 4); R(g, p.hair, 19, 1, 9, 3); R(g, p.hair, 11, 10, 2, 7); R(g, p.hair, 27, 10, 2, 7); R(g, '#44403c', 15, 5, 10, 1); R(g, '#44403c', 20, 3, 6, 1); R(g, p.hair, 16, 23, 3, 1); R(g, p.hair, 21, 23, 3, 1);
    R(g, '#475569', 29, 15, 2, 6); R(g, '#94a3b8', 28, 20, 1, 5); R(g, '#1f2937', 25, 25, 4, 2);
    R(g, '#f8fafc', 16, 30, 8, 10); for (let i = 0; i < 5; i++) R(g, i % 2 ? '#fde047' : '#dc2626', 18, 30 + i * 2, 4, 2); R(g, p.coatLo, 14, 30, 2, 10); R(g, p.coatLo, 24, 30, 2, 10);
  } else if (who === 'nina') {
    // Nina: a black bob with a straight fringe, round glasses, a pencil in her hair and a polo neck.
    R(g, p.hair, 11, 4, 18, 9); R(g, p.hair, 13, 2, 14, 2); R(g, p.hair, 9, 8, 4, 16); R(g, p.hair, 27, 8, 4, 16); R(g, '#3f3f46', 14, 4, 9, 1); R(g, '#facc15', 26, 3, 8, 2); R(g, '#fda4af', 33, 3, 2, 2); R(g, '#1f2937', 25, 3, 1, 2);
    for (const x of [13, 21]) { R(g, '#f43f5e', x + 1, 16, 5, 1); R(g, '#f43f5e', x + 1, 22, 5, 1); R(g, '#f43f5e', x, 17, 1, 5); R(g, '#f43f5e', x + 6, 17, 1, 5); }
    R(g, p.coatLo, 15, 28, 10, 4); R(g, p.coat, 15, 28, 10, 1);
  } else if (who === 'jonas') {
    // Dr. Jonas: white hair in all directions, glasses that sit a little askew, a lab coat with five pens.
    R(g, p.hair, 10, 6, 20, 6); R(g, p.hair, 12, 3, 6, 4); R(g, p.hair, 20, 2, 5, 5); R(g, p.hair, 26, 4, 5, 4); R(g, p.hair, 7, 8, 5, 5); R(g, p.hair, 28, 9, 6, 4); R(g, p.hair, 9, 13, 3, 6); R(g, p.hair, 28, 13, 3, 6); R(g, p.hair, 6, 15, 4, 2); R(g, p.hair, 30, 16, 4, 2); R(g, p.hairLo, 13, 11, 14, 1); R(g, p.hairLo, 16, 5, 1, 3); R(g, p.hairLo, 23, 5, 1, 3);
    for (const [x, y] of [[13, 17], [21, 16]] as const) { R(g, '#334155', x, y - 1, 7, 1); R(g, '#334155', x, y + 4, 7, 1); R(g, '#334155', x, y, 1, 4); R(g, '#334155', x + 6, y, 1, 4); }
    R(g, '#0ea5e9', 16, 30, 8, 10); R(g, p.coatLo, 14, 30, 2, 10); R(g, p.coatLo, 24, 30, 2, 10); ['#dc2626', '#2563eb', '#16a34a'].forEach((c, i) => R(g, c, 28 + i * 2, 32, 1, 4)); R(g, p.coatLo, 27, 35, 7, 1);
  } else if (who === 'hedi') {
    // A tower of black hair, cat-eye glasses, a mustard blouse with big circles and a wide collar.
    R(g, p.hair, 11, 5, 18, 7); R(g, p.hair, 13, 1, 14, 5); R(g, p.hair, 15, 0, 10, 1); R(g, p.hair, 10, 8, 3, 12); R(g, p.hair, 27, 8, 3, 12); R(g, p.hair, 9, 17, 3, 5); R(g, p.hair, 28, 17, 3, 5); R(g, '#3f2c22', 15, 3, 9, 1); R(g, '#ea580c', 12, 7, 16, 2);
    for (const x of [13, 21]) { R(g, '#0f766e', x, 16, 6, 1); R(g, '#0f766e', x, 21, 6, 1); R(g, '#0f766e', x, 17, 1, 4); R(g, '#0f766e', x + 5, 17, 1, 4); } R(g, '#0f766e', 19, 18, 2, 1); R(g, '#0f766e', 11, 15, 3, 1); R(g, '#0f766e', 26, 15, 3, 1);
    R(g, '#f8fafc', 13, 30, 5, 4); R(g, '#f8fafc', 22, 30, 5, 4); for (const [x, y] of [[8, 34], [15, 35], [24, 35], [30, 34]]) { R(g, '#ea580c', x, y, 4, 4); R(g, '#fde68a', x + 1, y + 1, 2, 2); }
  } else if (who === 'ruthy') {
    // Ruth, thirty years younger: brown hair in the same knot, and already the overalls and the screwdriver.
    R(g, p.hair, 11, 6, 18, 7); R(g, p.hair, 10, 9, 3, 12); R(g, p.hair, 27, 9, 3, 9); R(g, p.hair, 15, 2, 10, 5); R(g, p.hairLo, 15, 6, 10, 1); R(g, p.hair, 13, 13, 5, 1);
    R(g, p.coatLo, 12, 31, 3, 9); R(g, p.coatLo, 25, 31, 3, 9); R(g, '#fde047', 13, 33); R(g, '#fde047', 26, 33); R(g, '#dc2626', 29, 31, 2, 4); R(g, '#cbd5e1', 29, 28, 1, 3); R(g, '#f8fafc', 16, 30, 8, 4);
  } else if (who === 'ruthk') {
    // Ruth in 1986: a cloud of permed hair with a neon band, headphones of foam, braces and a jumper with triangles.
    R(g, p.hair, 9, 4, 22, 9); R(g, p.hair, 12, 1, 16, 4); R(g, p.hair, 6, 9, 7, 17); R(g, p.hair, 27, 9, 7, 17); R(g, p.hair, 13, 12, 14, 2); for (const [x, y] of [[8, 6], [15, 2], [24, 3], [30, 8], [6, 14], [32, 15], [7, 21], [31, 22]]) R(g, p.hairLo, x, y, 2, 1);
    R(g, '#22d3ee', 9, 7, 22, 2); R(g, '#a5f3fc', 11, 7, 6, 1); R(g, '#1f2937', 12, 3, 16, 1); R(g, '#f97316', 9, 16, 3, 6); R(g, '#f97316', 28, 16, 3, 6); for (const x of [14, 16, 24, 26]) R(g, p.shade, x, 22);
    if (mood === 'l') R(g, '#94a3b8', 17, 25, 6, 1); for (const [x, y, c] of [[9, 34, '#22d3ee'], [17, 35, '#ec4899'], [26, 34, '#4ade80']] as const) { R(g, c, x + 2, y); R(g, c, x + 1, y + 1, 3, 1); R(g, c, x, y + 2, 5, 1); } R(g, p.coatLo, 16, 30, 8, 1);
  } else if (who === 'valey') {
    // Valeria as an apprentice: a red ponytail, a party hat on top and a denim jacket.
    R(g, p.hair, 11, 6, 18, 6); R(g, p.hair, 10, 9, 3, 8); R(g, p.hair, 27, 9, 3, 6); R(g, p.hair, 30, 8, 5, 5); R(g, p.hair, 32, 12, 4, 10); R(g, p.hairLo, 29, 9, 1, 3); R(g, p.hair, 13, 12, 9, 1);
    for (let i = 0; i < 7; i++) R(g, i % 2 ? '#facc15' : '#db2777', 20 - Math.ceil(i / 1.4), i, Math.ceil(i / 1.4) * 2 + 1, 1); R(g, '#5eead4', 16, 30, 8, 10); R(g, p.coatLo, 14, 30, 2, 10); R(g, p.coatLo, 24, 30, 2, 10);
  } else if (who === 'toni') {
    // A cycling helmet, a beard and an orange jacket with a strap.
    R(g, '#facc15', 11, 4, 18, 7); R(g, '#facc15', 13, 2, 14, 2); R(g, '#a16207', 14, 4, 2, 6); R(g, '#a16207', 19, 3, 2, 7); R(g, '#a16207', 24, 4, 2, 6); R(g, '#1c1917', 11, 11, 18, 1); R(g, '#1c1917', 11, 12, 1, 15); R(g, '#1c1917', 28, 12, 1, 15);
    R(g, p.hair, 12, 24, 2, 4); R(g, p.hair, 26, 24, 2, 4); R(g, p.hair, 13, 27, 14, 2); R(g, p.hair, 15, 29, 10, 1); R(g, p.hair, 17, 23, 6, 1);
    for (let i = 0; i < 9; i++) R(g, '#1f2937', 9 + i * 2, 31 + i, 4, 1);
  } else if (who === 'kim') {
    // Blue hair that falls over one side, headphones round the neck, a black hoodie with a lamp on it.
    R(g, p.hair, 11, 5, 18, 7); R(g, p.hair, 13, 3, 14, 2); R(g, p.hair, 10, 8, 4, 14); R(g, p.hair, 26, 8, 3, 7); R(g, p.hair, 14, 12, 8, 2); R(g, p.hair, 14, 14, 4, 1); R(g, p.hairLo, 11, 20, 2, 3); R(g, p.hairLo, 16, 5, 1, 6); R(g, p.hairLo, 22, 4, 1, 7);
    R(g, '#e11d48', 9, 27, 4, 5); R(g, '#e11d48', 27, 27, 4, 5); R(g, '#fb7185', 10, 28, 1, 3); R(g, '#3f3f46', 13, 31, 14, 2); R(g, calm || Math.floor(t * 2) % 2 ? '#4ade80' : '#166534', 19, 36, 2, 2); R(g, '#a1a1aa', 14, 23); R(g, '#a1a1aa', 25, 23);
  } else if (who === 'vale') {
    // Dark red hair cut sharp at the chin, earrings, a white suit over black.
    R(g, p.hair, 10, 4, 20, 8); R(g, p.hair, 12, 2, 16, 2); R(g, p.hair, 9, 8, 4, 18); R(g, p.hair, 27, 8, 4, 18); R(g, p.hair, 13, 12, 5, 2); R(g, p.hairLo, 18, 3, 1, 8); R(g, p.hairLo, 9, 24, 3, 2); R(g, p.hairLo, 28, 24, 3, 2);
    R(g, '#fde047', 11, 25, 1, 3); R(g, '#fde047', 28, 25, 1, 3); R(g, '#111827', 16, 31, 8, 9); R(g, p.coatLo, 15, 31, 1, 9); R(g, p.coatLo, 24, 31, 1, 9); if (mood !== 'l') R(g, '#b91c1c', 17, 25, 6, 1);
  } else {
    // Kolb: thinning hair combed over, a moustache, a tie with a pin.
    R(g, p.hair, 11, 7, 18, 3); R(g, p.hair, 11, 10, 2, 8); R(g, p.hair, 27, 10, 2, 8); R(g, p.hairLo, 13, 8, 12, 1); R(g, p.skin, 14, 5, 12, 2); R(g, p.hair, 16, 23, 8, 1); R(g, p.hair, 15, 24, 2, 1); R(g, p.hair, 23, 24, 2, 1);
    R(g, '#f8fafc', 16, 30, 8, 10); R(g, '#7f1d1d', 18, 31, 4, 9); R(g, '#fbbf24', 19, 35, 2, 1); R(g, '#374151', 14, 30, 2, 10); R(g, '#374151', 24, 30, 2, 10);
  }
  g.restore();
}
