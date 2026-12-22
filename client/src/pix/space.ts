// The solar system in pixels: the planets on their orbits with the flights between them, and a picture of every landing
// place for the moment an expedition arrives.
import { PLANETS, YEAR, angleOf, outpost, planetOpen, windowOf, GOOD_WINDOW, type PlanetId, type SimState } from '@dcs/shared';
import { R, tiny, tinyW, type G } from './draw';
import { earthBall, rocket, stars } from './moon';
import { CO_COLORS, calmNow } from './pal';

export const SPACE_W = 420, SPACE_H = 206;
const CX = SPACE_W / 2, CY = SPACE_H / 2, FLAT = 0.47;
type Place = PlanetId | 'erde';
/** The orbits stand at even distances: at the true ones the inner planets would all sit inside the sun's picture. */
const RING: Record<Place, number> = { merkur: 25, venus: 39, erde: 55, mars: 72, ceres: 91, europa: 113, titan: 137, uranus: 160, neptun: 182, pluto: 203 };
const SIZE: Record<Place, number> = { merkur: 3, venus: 4, erde: 5, mars: 4, ceres: 2, europa: 8, titan: 7, uranus: 5, neptun: 5, pluto: 2 };

/** Where a place is on the picture at a time. */
export function spotOf(id: Place, time: number): [number, number] {
  const a = angleOf(id, time), r = RING[id];
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r * FLAT];
}
/** The place next to a point of the picture, if one is near enough to have been meant. */
export function placeAt(x: number, y: number, time: number): PlanetId | null {
  const near = PLANETS.map((p) => { const [a, b] = spotOf(p.id, time); return { id: p.id, d: Math.hypot(a - x, b - y) - SIZE[p.id] }; }).sort((a, b) => a.d - b.d)[0];
  return near.d < 9 ? near.id : null;
}

const disc = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
/** A planet as a small ball, lit from the left upper side. For Europa and Titan it is their planet, with the moon beside it. */
export function planetBall(g: G, id: Place, x: number, y: number, r: number, now = 0) {
  const c: Record<Place, [string, string, string]> = {
    merkur: ['#9c948b', '#c9c1b6', '#6d665f'], venus: ['#e0b35a', '#f7dc9a', '#b9853a'], erde: ['#2563eb', '#7dd3fc', '#1e3a8a'], mars: ['#c1502e', '#ee8a5f', '#7f2f18'], ceres: ['#8b8d93', '#c7c9ce', '#5d5f65'],
    europa: ['#d9a877', '#f2d3ab', '#a06a43'], titan: ['#dcc07a', '#f5e3ae', '#a78943'], uranus: ['#7fd8d8', '#c5f4f4', '#4a9ea3'], neptun: ['#3b5fd9', '#8fa8ff', '#223a94'], pluto: ['#cdb79f', '#efe2d0', '#8f7a64'],
  };
  const [mid, hi, lo] = c[id];
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
  R(g, mid, Math.floor(x - r), Math.floor(y - r), Math.ceil(r * 2) + 1, Math.ceil(r * 2) + 1);
  if (id === 'europa') { for (const [k, h, col] of [[-0.6, 0.18, '#b98357'], [-0.15, 0.2, '#f0dcc0'], [0.3, 0.22, '#b3754a']] as [number, number, string][]) R(g, col, x - r, y + k * r, r * 2 + 1, Math.max(1, h * r)); disc(g, x + r * 0.35, y + r * 0.42, Math.max(1, r * 0.2), '#c2410c'); }
  if (id === 'titan') for (const k of [-0.5, 0.1, 0.6]) R(g, '#c3a45e', x - r, y + k * r, r * 2 + 1, Math.max(1, r * 0.15));
  if (id === 'erde') { disc(g, x - r * 0.3, y - r * 0.2, r * 0.5, '#4d8a48'); disc(g, x + r * 0.5, y + r * 0.4, r * 0.35, '#4d8a48'); }
  if (id === 'mars' && r > 5) { R(g, '#fff7ed', x - r * 0.4, y - r, r * 0.8, r * 0.22); disc(g, x + r * 0.1, y + r * 0.2, r * 0.3, '#a43f20'); }
  if (id === 'neptun') disc(g, x + r * 0.2, y - r * 0.1, Math.max(1, r * 0.25), '#223a94');
  g.globalAlpha = 0.55; disc(g, x + r * 0.75, y + r * 0.75, r * 0.95, lo); g.globalAlpha = 0.6; disc(g, x - r * 0.45, y - r * 0.45, r * 0.35, hi); g.globalAlpha = 1;
  g.restore();
  if (id === 'titan') { g.strokeStyle = '#e8d5a3'; g.lineWidth = Math.max(1, r / 5); g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.5, -0.25, 0.25, Math.PI - 0.25); g.stroke(); g.strokeStyle = '#a89057'; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.5, -0.25, Math.PI + 0.55, -0.55); g.stroke(); }
  if (id === 'uranus') { g.strokeStyle = 'rgba(197,244,244,0.6)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r * 0.45, r * 1.6, 0.2, 0, Math.PI * 2); g.stroke(); }
  // The moon that is meant.
  if (id === 'europa' || id === 'titan') { const a = now * 0.5, m = Math.max(1.5, r * 0.22); disc(g, x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 0.8, m, id === 'europa' ? '#e8f1f8' : '#e89a3c'); }
}

/** A flight's place between the earth and its goal, on a bow, and the direction it points. */
function flightAt(s: SimState, to: PlanetId, f: number): [number, number, number] {
  const at = (k: number): [number, number] => { const [ax, ay] = spotOf('erde', s.time), [bx, by] = spotOf(to, s.time), len = Math.hypot(bx - ax, by - ay) || 1, up = Math.sin(k * Math.PI) * Math.min(26, len * 0.25); return [ax + (bx - ax) * k + ((by - ay) / len) * up, ay + (by - ay) * k - ((bx - ax) / len) * up]; };
  const [x, y] = at(f), [nx, ny] = at(Math.min(1, f + 0.02));
  return [x, y, Math.atan2(ny - y, nx - x) + Math.PI / 2];
}

/** The map: sun, orbits, asteroid belt, planets, outposts and flights; the chosen place has a frame and a line to the earth. */
export function spaceMap(g: G, s: SimState, sel: PlanetId | null, now: number) {
  const W = SPACE_W, H = SPACE_H, calm = calmNow();
  R(g, '#05070d', 0, 0, W, H);
  stars(g, 0, 0, W, H, 170, 7);
  g.lineWidth = 1;
  for (const id of ['merkur', 'venus', 'erde', 'mars', 'europa', 'titan', 'uranus', 'neptun', 'pluto'] as Place[]) {
    g.strokeStyle = id === 'erde' ? 'rgba(125,211,252,0.35)' : id === sel ? 'rgba(250,204,21,0.45)' : 'rgba(148,163,184,0.2)';
    g.beginPath(); g.ellipse(CX, CY, RING[id], RING[id] * FLAT, 0, 0, Math.PI * 2); g.stroke();
  }
  // The belt drifts slowly along its orbit.
  for (let i = 0; i < 150; i++) { const a = i * 2.39996 + (s.time / (YEAR * 4.6)) * 2 * Math.PI, r = RING.ceres - 6 + ((i * 37) % 13); R(g, i % 4 ? '#4b5563' : '#78716c', CX + Math.cos(a) * r, CY + Math.sin(a) * r * FLAT); }
  // The sun.
  g.globalAlpha = 0.18; disc(g, CX, CY, 17 + (calm ? 0 : Math.sin(now * 1.3)), '#fde047'); g.globalAlpha = 0.35; disc(g, CX, CY, 13, '#fb923c'); g.globalAlpha = 1;
  disc(g, CX, CY, 10, '#facc15'); disc(g, CX - 2, CY - 2, 6, '#fef08a');
  // The way to the chosen place: green while the window is good.
  if (sel) {
    const [ax, ay] = spotOf('erde', s.time), [bx, by] = spotOf(sel, s.time);
    g.strokeStyle = windowOf(sel, s.time) <= GOOD_WINDOW ? '#4ade80' : 'rgba(248,113,113,0.7)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
  }
  for (const id of (['erde', ...PLANETS.map((p) => p.id)] as Place[]).sort((a, b) => spotOf(a, s.time)[1] - spotOf(b, s.time)[1])) {
    const [x, y] = spotOf(id, s.time), r = SIZE[id], own = id === 'erde' ? 0 : outpost(s, id), open = id === 'erde' || own > 0 || planetOpen(s, id);
    g.globalAlpha = open ? 1 : 0.4; planetBall(g, id, x, y, r, calm ? 1 : now); g.globalAlpha = 1;
    for (let i = 0; i < own; i++) R(g, '#facc15', Math.round(x) - 4 + i * 3, Math.round(y) + r + 3, 2, 2);
    if (id === sel) {
      const q = r + 5 + (id === 'titan' || id === 'europa' ? 5 : 0), X = Math.round(x), Y = Math.round(y);
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { R(g, '#ffffff', X + dx * q - (dx > 0 ? 3 : 0), Y + dy * q, 4, 1); R(g, '#ffffff', X + dx * q, Y + dy * q - (dy > 0 ? 3 : 0), 1, 4); }
    }
  }
  for (const m of s.space.fly) {
    if (s.time < m.at) continue;
    const f = Math.max(0, Math.min(1, (s.time - m.at) / Math.max(1, m.eta - m.at)));
    for (let k = Math.max(0, f - 0.3); k < f; k += 0.025) { const [x, y] = flightAt(s, m.to, k); R(g, 'rgba(253,224,71,0.55)', x, y); }
    const [x, y, dir] = flightAt(s, m.to, f); rocket(g, x, y, dir, true, now, 0.55);
  }
}
/** Names of the places, written next to them where the picture is large enough to read them. */
export function spaceNames(g: G, s: SimState, name: (id: PlanetId | 'erde') => string) {
  for (const id of ['erde', ...PLANETS.map((p) => p.id)] as Place[]) {
    const [x, y] = spotOf(id, s.time), n = name(id), w = tinyW(n), X = Math.max(1, Math.min(SPACE_W - w - 1, Math.round(x - w / 2))), Y = Math.round(y) - SIZE[id] - 9;
    R(g, 'rgba(5,7,13,0.6)', X - 1, Y - 1, w + 2, 7); tiny(g, n, X, Y, id === 'erde' ? '#7dd3fc' : '#cbd5e1');
  }
}

export const LAND_W = 320, LAND_H = 96;
interface Look { sky: string[]; ground: [string, string, string]; sun: number; float?: boolean }
const LOOK: Record<PlanetId, Look> = {
  merkur: { sky: ['#030407'], ground: ['#5f5750', '#8d8379', '#b5aa9d'], sun: 17 }, venus: { sky: ['#a8692a', '#c98a3a', '#e0ad58', '#f0cb80'], ground: ['#b98a45', '#d8ad64', '#f3d595'], sun: 9, float: true },
  mars: { sky: ['#8d5a44', '#b67a5a', '#d9a07a', '#eec39d'], ground: ['#7f2f18', '#b5532d', '#dd7c50'], sun: 5 }, ceres: { sky: ['#030407'], ground: ['#3f4146', '#5f6167', '#85878d'], sun: 3 },
  europa: { sky: ['#030407'], ground: ['#a9c0d1', '#d3e2ec', '#f8fcff'], sun: 2 }, titan: { sky: ['#7c4a14', '#9d6420', '#c08333', '#d79b48'], ground: ['#4a2f12', '#6d471d', '#94652e'], sun: 0 },
  uranus: { sky: ['#4a9ea3', '#6cc4c7', '#93dedf', '#c2f2f2'], ground: ['#4f9fa8', '#7ccdd3', '#b5eeee'], sun: 1, float: true }, neptun: { sky: ['#13236b', '#22399b', '#3454c9', '#5b7ae8'], ground: ['#16277a', '#2a44b3', '#4d6be0'], sun: 1, float: true },
  pluto: { sky: ['#030407'], ground: ['#7d6a57', '#b8a48d', '#e9dccb'], sun: 1 },
};
/** A landing place: its sky and its ground, the outpost with a lamp for every star, and the company's flag. */
export function landing(g: G, id: PlanetId, starsN: number, color: number, time: number, now: number) {
  const W = LAND_W, H = LAND_H, L = LOOK[id], gy = 66, n = L.sky.length, calm = calmNow();
  L.sky.forEach((c, i) => R(g, c, 0, Math.floor((gy + 8) * (i / n)), W, Math.ceil((gy + 8) / n) + 1));
  if (n === 1) { stars(g, 0, 0, W, gy - 4, 90, 11); if (id !== 'merkur') earthBall(g, 34, 14, 2, time); }
  if (L.sun) { g.globalAlpha = 0.25; disc(g, 262, 22, L.sun * 1.6 + 1, '#fef3c7'); g.globalAlpha = 1; disc(g, 262, 22, L.sun, '#fffbeb'); }
  // What stands in the sky: Jupiter over Europa, a pale Saturn over Titan, Charon over Pluto.
  if (id === 'europa') planetBall(g, 'europa', 214, 26, 21, -4);
  if (id === 'titan') { g.globalAlpha = 0.4; planetBall(g, 'titan', 228, 24, 15, -4); g.globalAlpha = 1; }
  if (id === 'pluto') { disc(g, 222, 24, 9, '#9ca3af'); disc(g, 219, 21, 3, '#c7c9ce'); }
  if (id === 'neptun') { g.fillStyle = '#13236b'; g.beginPath(); g.ellipse(236, 30, 24, 8, 0.1, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0d1a54'; g.beginPath(); g.ellipse(236, 30, 14, 4, 0.1, 0, Math.PI * 2); g.fill(); }
  const [lo, mid, hi] = L.ground, drift = L.float && !calm ? now * 6 : 0;
  // The ground, or on the gas planets and over Venus the tops of the clouds.
  for (let layer = 0; layer < 3; layer++) for (let x = 0; x < W; x++) {
    const v = L.float ? Math.sin((x + drift * (layer + 1)) * 0.05 + layer * 2) * 4 + Math.sin((x - drift) * 0.13 + layer) * 2 : Math.sin(x * 0.035 + layer * 1.7 + id.length) * 3 + Math.sin(x * 0.11 + layer) * 1.4;
    const y = Math.round(gy + layer * 9 + v); R(g, [lo, mid, lo][layer], x, y, 1, H - y); R(g, layer === 1 ? hi : mid, x, y);
  }
  if (id === 'merkur' || id === 'ceres') for (const [x, y, r] of [[40, 86, 11], [98, 80, 6], [230, 84, 13], [292, 78, 7]]) { g.fillStyle = lo; g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI * 2); g.fill(); R(g, hi, x - r + 2, y + Math.round(r * 0.4), r * 2 - 4, 1); }
  if (id === 'ceres') for (const [x, y] of [[230, 83], [235, 85], [226, 85]]) R(g, '#ffffff', x, y, 4, 1);
  if (id === 'mars') for (let i = 0; i < 26; i++) { const x = (i * 71) % W, y = 76 + ((i * 29) % 18); R(g, lo, x, y, 3 + (i % 3), 2); R(g, hi, x, y - 1, 2, 1); }
  if (id === 'europa') { g.strokeStyle = '#a9714a'; g.lineWidth = 1; for (const [a, b, c, d] of [[0, 80, 120, 94], [60, 74, 210, 92], [190, 78, 320, 86], [250, 95, 300, 72]]) { g.beginPath(); g.moveTo(a, b); g.lineTo((a + c) / 2, (b + d) / 2 + 3); g.lineTo(c, d); g.stroke(); } }
  if (id === 'titan') { g.fillStyle = '#1f1408'; g.beginPath(); g.ellipse(238, 85, 58, 7, 0, 0, Math.PI * 2); g.fill(); for (let i = 0; i < 7; i++) R(g, '#8a5a22', 196 + i * 13, 83 + (i % 3) * 2 + (calm ? 0 : Math.round(Math.sin(now + i))), 7, 1); }
  if (id === 'pluto') { disc(g, 236, 84, 7, '#fff7ed'); disc(g, 248, 84, 7, '#fff7ed'); g.fillStyle = '#fff7ed'; g.beginPath(); g.moveTo(229, 87); g.lineTo(255, 87); g.lineTo(242, 96); g.fill(); }
  if (id === 'uranus') for (let i = 0; i < 22; i++) { const y = ((i * 41 + (calm ? 0 : now * 34)) % (gy + 10)), x = (i * 53) % W; R(g, '#ffffff', x, y, 1, 3); R(g, '#e0ffff', x - 1, y + 1, 3, 1); }
  // The outpost: on legs, or under a balloon where there is no ground.
  const bob = L.float && !calm ? Math.round(Math.sin(now * 1.2) * 2) : 0, x = 128, y = (L.float ? 52 : gy + 5) + bob;
  if (L.float) { g.fillStyle = '#e5e7eb'; g.beginPath(); g.ellipse(x + 22, y - 32, 26, 15, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + 15, y - 37, 12, 5, -0.2, 0, Math.PI * 2); g.fill(); for (const k of [4, 22, 40]) R(g, '#9ca3af', x + k, y - 19, 1, 8); }
  else for (const k of [3, 21, 39]) { R(g, '#6b7280', x + k, y, 2, 7); R(g, '#9ca3af', x + k - 1, y + 7, 4, 1); }
  R(g, '#cbd5e1', x, y - 12, 44, 12); R(g, '#f1f5f9', x, y - 12, 44, 2); R(g, '#94a3b8', x, y - 1, 44, 1);
  for (let i = 0; i < 4; i++) R(g, '#38bdf8', x + 5 + i * 6, y - 8, 4, 3);
  R(g, '#1f2937', x + 32, y - 9, 7, 9);
  // Lamps for the stars, and the antenna that looks home.
  for (let i = 0; i < 3; i++) R(g, i < starsN ? '#facc15' : '#475569', x + 5 + i * 6, y - 3, 4, 2);
  R(g, '#9ca3af', x + 50, y - 16, 2, 16 + (L.float ? -4 : 5)); g.strokeStyle = '#e5e7eb'; g.lineWidth = 2; g.beginPath(); g.arc(x + 48, y - 21, 7, 0.2, 2.4); g.stroke(); R(g, '#ef4444', x + 47, y - 24, 2, 2);
  // Panels where the sun is strong enough.
  if (L.sun >= 5) for (let i = 0; i < 3; i++) { R(g, '#1d4ed8', x - 34 + i * 11, y - 7 + (i % 2), 10, 7); R(g, '#93c5fd', x - 34 + i * 11, y - 7 + (i % 2), 10, 1); }
  if (!L.float) { const c = CO_COLORS[color] ?? CO_COLORS[0]; R(g, '#d1d5db', x + 74, y - 22, 1, 28); R(g, c, x + 75, y - 22, 14, 8); R(g, '#ffffff', x + 77, y - 19, 4, 2); }
}
