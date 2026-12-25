// Portraits of people nobody has met before: put together from a number, in the same style as those of the story.
import type { Mood } from '@dcs/shared';
import { R, type G } from './draw';
import { FACE } from './faces';
import { calmNow } from './pal';

const SKIN: [string, string][] = [['#f3d1b8', '#d3a584'], ['#eec1a0', '#cb9774'], ['#d9a07a', '#b57f5b'], ['#b9784f', '#935a38'], ['#8a5a3c', '#6b4229'], ['#efc6a8', '#cd9f80']];
const HAIR: [string, string][] = [['#1c1917', '#0c0a09'], ['#5b2c12', '#3d1c0a'], ['#a16207', '#713f12'], ['#d6d3d1', '#a8a29e'], ['#b4372f', '#7f1d1d'], ['#e8c468', '#b98d2c'], ['#3f3f46', '#27272a']];
const COAT: [string, string][] = [['#0f766e', '#134e4a'], ['#b91c1c', '#7f1d1d'], ['#1d4ed8', '#1e3a8a'], ['#ca8a04', '#854d0e'], ['#7c3aed', '#5b21b6'], ['#4d7c0f', '#365314'], ['#e7e5e4', '#a8a29e'], ['#be185d', '#831843']];
const WALL: [string, string][] = [['#334155', '#3f4d63'], ['#3b2f2f', '#4a3b3b'], ['#14403d', '#1a504c'], ['#422006', '#532a0a'], ['#312e81', '#3b3896'], ['#3f1d38', '#4e2546']];

const young = (h: [string, string], p: boolean): [string, string] => (p && h === HAIR[3] ? HAIR[2] : h), youngStyle = (n: number, p: boolean) => (p && n === 6 ? 3 : n);
/** What somebody from school wears, for the small figure: the jumper, its darker colour, and the kind of head. */
export function pupilLook(seed: number): { coat: string; dark: string; head: string } { let r = (seed % 2147483646) + 1; const n = (k: number) => { r = (r * 48271) % 2147483647; return r % k; }; n(1); n(1); n(WALL.length); n(SKIN.length); n(HAIR.length); const c = COAT[n(COAT.length)], style = youngStyle(n(7), true), extra = n(6); return { coat: c[0], dark: c[1], head: extra === 2 ? 'cap' : style === 2 || style === 5 ? 'nina' : style === 3 ? 'noa' : style === 4 ? 'kim' : 'hair' }; }
/** `pupil`: somebody from school, without a telephone and a beard, with a backpack. */
export function stranger(g: G, seed: number, mood: Mood, t = 0, talking = false, pupil = false) {
  let r = (seed % 2147483646) + 1; const pick = <T>(l: readonly T[]): T => { r = (r * 48271) % 2147483647; return l[r % l.length]; }; pick([0]); pick([0]);
  // (Nobody at school is grey or has lost their hair.)
  const [bg, bg2] = pick(WALL), [skin, shade] = pick(SKIN), [hair, lo] = young(pick(HAIR), pupil), [coat, coat2] = pick(COAT), style = youngStyle(pick([0, 1, 2, 3, 4, 5, 6]), pupil), extra = pick([0, 1, 2, 3, 4, 5]), wide = pick([16, 16, 18]), calm = calmNow(), blink = !calm && (t + (seed % 7)) % 3.9 < 0.13, y = talking && !calm && Math.floor(t * 6) % 2 ? 1 : 0, x = 20 - wide / 2;
  R(g, bg, 0, 0, FACE, FACE); for (let i = 0; i < FACE; i += 8) R(g, bg2, 0, i, FACE, 4); g.save(); g.translate(0, y);
  // Long hair falls behind the head.
  if (style === 2 || style === 5) { R(g, lo, x - 3, 11, wide + 6, style === 2 ? 23 : 16); }
  R(g, coat, 6, 32, 28, 9); R(g, coat, 9, 30, 22, 2); R(g, coat2, 6, 37, 3, 4); R(g, coat2, 31, 37, 3, 4); R(g, shade, 16, 27, 8, 6); if (extra === 4) { R(g, '#f8fafc', 15, 31, 4, 3); R(g, '#f8fafc', 21, 31, 4, 3); } if (extra === 5) for (let i = 0; i < 6; i++) R(g, coat2, 10 + i * 4, 33, 2, 7);
  R(g, skin, x, 10, wide, 17); R(g, skin, x + 1, 27, wide - 2, 1); R(g, skin, x + 3, 28, wide - 6, 1); R(g, shade, x + wide - 2, 12, 2, 14); R(g, shade, x - 1, 17, 1, 4); R(g, skin, x + wide, 17, 1, 4);
  for (const [ex, side] of [[15, -1], [23, 1]] as const) {
    if (blink || mood === 'l') { R(g, shade, ex, 19, 3, 1); if (mood === 'l') { R(g, shade, ex - 1, 20); R(g, shade, ex + 3, 20); } } else { R(g, '#ffffff', ex, 18, 3, 3); R(g, '#1c1917', ex + 1, 18, 2, 3); }
    const tilt = mood === 'a' ? 1 : mood === 'w' ? -1 : 0, by = 15 - (mood === 'l' || mood === 's' ? 1 : 0); R(g, lo, ex, by, 3, 1); if (tilt) R(g, lo, side < 0 ? ex + 3 : ex - 1, by + tilt);
  }
  R(g, shade, 19, 21, 2, 2); const m = '#7c2d12'; if (mood === 'l') { R(g, m, 16, 24, 8, 3); R(g, '#ffffff', 17, 24, 6, 1); } else if (mood === 's') { R(g, m, 17, 25, 6, 1); R(g, m, 16, 24); R(g, m, 23, 24); } else if (mood === 'w') { R(g, m, 17, 25, 6, 1); R(g, m, 16, 26); R(g, m, 23, 26); } else if (mood === 'a') R(g, m, 16, 25, 8, 1); else R(g, m, 17, 25, 6, 1); if (talking && !calm && mood !== 'l' && Math.floor(t * 6) % 2) R(g, m, 18, 25, 4, 2);
  // Hair: short, parted, long, curly, a bun, a bob, and hardly any.
  if (style === 0) { R(g, hair, x, 6, wide, 6); R(g, hair, x - 1, 8, 2, 8); R(g, hair, x + wide - 1, 8, 2, 8); R(g, lo, x + 1, 11, wide - 2, 1); }
  else if (style === 1) { R(g, hair, x - 1, 6, wide + 2, 5); R(g, hair, x - 1, 6, 5, 9); R(g, hair, x + 4, 10, 7, 2); R(g, lo, x + 6, 6, 1, 5); }
  else if (style === 2) { R(g, hair, x - 2, 5, wide + 4, 6); R(g, hair, x - 3, 8, 4, 22); R(g, hair, x + wide - 1, 8, 4, 22); R(g, lo, 19, 5, 1, 5); }
  else if (style === 3) { for (let i = 0; i < 7; i++) { R(g, i % 2 ? hair : lo, x - 3 + i * 3.3, 3 + (i % 2) * 2, 5, 7); } R(g, hair, x - 3, 8, 4, 9); R(g, hair, x + wide - 1, 8, 4, 9); R(g, hair, x, 7, wide, 4); }
  else if (style === 4) { R(g, hair, 16, 1, 8, 6); R(g, lo, 16, 6, 8, 1); R(g, hair, x - 1, 6, wide + 2, 5); R(g, hair, x - 1, 8, 2, 9); R(g, hair, x + wide - 1, 8, 2, 9); }
  else if (style === 5) { R(g, hair, x - 2, 5, wide + 4, 8); R(g, hair, x - 3, 8, 4, 18); R(g, hair, x + wide - 1, 8, 4, 18); R(g, lo, x - 1, 12, wide + 2, 1); }
  else { R(g, shade, x + 2, 10, wide - 6, 1); R(g, hair, x - 1, 13, 2, 7); R(g, hair, x + wide - 1, 13, 2, 7); }
  // One thing of their own: glasses, a beard, a cap, earrings.
  if (extra === 0) { for (const ex of [13, 21]) { R(g, '#0f172a', ex, 16, 7, 1); R(g, '#0f172a', ex, 21, 7, 1); R(g, '#0f172a', ex, 16, 1, 6); R(g, '#0f172a', ex + 6, 16, 1, 6); } R(g, '#0f172a', 20, 18, 1, 1); }
  else if (extra === 1 && pupil) { for (const [fx, fy] of [[15, 22], [17, 23], [23, 22], [25, 23]]) R(g, shade, fx, fy); }
  else if (extra === 1 && style !== 2 && style !== 5) { R(g, hair, x, 23, wide, 6); R(g, hair, x + 2, 29, wide - 4, 2); R(g, skin, 16, 24, 8, 3); R(g, m, 17, 25, 6, 1); if (mood === 'l') R(g, '#ffffff', 17, 24, 6, 1); }
  else if (extra === 2) { R(g, coat, x - 2, 4, wide + 4, 7); R(g, coat2, x - 2, 10, wide + 7, 2); R(g, '#f8fafc', 18, 6, 4, 2); }
  else if (extra === 3) { R(g, '#fbbf24', x - 2, 22, 2, 3); R(g, '#fbbf24', x + wide, 22, 2, 3); }
  if (pupil) { for (const sx of [11, 27]) { R(g, coat2, sx, 30, 3, 11); R(g, 'rgba(255,255,255,0.25)', sx, 33, 3, 1); } g.restore(); return; }
  // The telephone at the ear.
  R(g, '#111827', x + wide, 15, 4, 12); R(g, '#374151', x + wide, 15, 1, 12); R(g, skin, x + wide + 1, 24, 5, 5); R(g, coat, x + wide + 1, 29, 5, 9);
  g.restore();
}
