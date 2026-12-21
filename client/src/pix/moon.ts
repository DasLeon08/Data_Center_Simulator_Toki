// Everything that is drawn only for the moon base: dust and craters, the windows with the earth outside, the reactor,
// the radiators, the flag, and the picture of the base in its window on the tablet.
import { COOL_LEVELS, MOON, MOON_STEPS, REACTOR_LEVELS, moonCool, moonDay, type Box, type RoomDef, type SimState } from '@dcs/shared';
import { R, logoMark, makeCanvas, tiny, type G, type Rect } from './draw';
import { coolerRect, upsRect, wx, wy } from './geo';
import { CO_COLORS, LED, blinkOn, calmNow } from './pal';
import { MAP_BOTTOM, MAP_H, MAP_TOP, MAP_W, isLand } from './worldmap';

const DUST = { a: '#6d6f75', b: '#75777d', lo: '#5d5f65', hi: '#83858b', rim: '#94969c', dark: '#4c4e54' };

/** The floor of the base: grey dust with stones and craters instead of tiles. */
export function moonFloor(g: G, r: RoomDef, rnd: () => number, lit: (x: number, y: number) => boolean) {
  const X0 = wx(r.x0), Y0 = wy(r.z0), X1 = wx(r.x1), Y1 = wy(r.z1), W = X1 - X0, H = Y1 - Y0;
  for (let y = Y0; y < Y1; y += 8) for (let x = X0; x < X1; x += 8) {
    const l = lit(x + 4, y + 4), k = rnd();
    R(g, l ? (k < 0.5 ? '#7d7f85' : DUST.hi) : k < 0.5 ? DUST.a : DUST.b, x, y, 8, 8);
  }
  for (let i = 0; i < (W * H) / 90; i++) R(g, rnd() < 0.5 ? DUST.lo : DUST.rim, X0 + Math.floor(rnd() * W), Y0 + Math.floor(rnd() * H));
  // Craters: a shadowed bowl with a bright rim on the far side of the light.
  for (let i = 0; i < 22; i++) {
    const cr = 4 + Math.floor(rnd() * 9), cx = X0 + cr + 4 + Math.floor(rnd() * (W - cr * 2 - 8)), cy = Y0 + 24 + Math.floor(rnd() * (H - 34)), ry = Math.max(2, Math.round(cr * 0.6));
    g.fillStyle = DUST.rim; g.beginPath(); g.ellipse(cx, cy + 1, cr + 1, ry + 1, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = DUST.dark; g.beginPath(); g.ellipse(cx, cy, cr, ry, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = DUST.lo; g.beginPath(); g.ellipse(cx + 1, cy + 1, cr - 1, Math.max(1, ry - 1), 0, 0, Math.PI * 2); g.fill();
  }
}

// The earth as a ball: painted once per turn of a few degrees and light phase, then copied.
let ball: { key: string; canvas: HTMLCanvasElement } | null = null;
/** The earth seen from the moon, `r` pixels in radius, turning once a day; half of it lies in shadow while the sun is up there. */
export function earthBall(g: G, cx: number, cy: number, r: number, time: number) {
  const turn = Math.floor(time / 8) % 180, day = moonDay(time), key = r + ':' + turn + ':' + day;
  if (ball?.key !== key) {
    const [canvas, c] = makeCanvas(r * 2 + 1, r * 2 + 1);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r + 1) continue;
      const lat = Math.asin(Math.max(-1, Math.min(1, -y / (r + 0.5)))), cl = Math.max(0.05, Math.cos(lat));
      const lon = (Math.asin(Math.max(-1, Math.min(1, x / ((r + 0.5) * cl)))) * 180) / Math.PI - turn * 2, la = (lat * 180) / Math.PI;
      const mx = Math.floor((((((lon + 180) % 360) + 360) % 360) / 360) * MAP_W), my = Math.floor(((MAP_TOP - la) / (MAP_TOP - MAP_BOTTOM)) * MAP_H);
      let col = la > 75 || la < -64 ? '#e2e8f0' : my >= 0 && my < MAP_H && isLand(mx, my) ? (Math.abs(la) < 30 && Math.abs(la) > 14 ? '#a3a05a' : '#4d8a48') : '#2563eb';
      // Thin bands of cloud that drift against the turn.
      if (col !== '#e2e8f0' && Math.sin(lon * 0.09 + la * 0.21) + Math.sin(la * 0.33 - lon * 0.05) > 1.45) col = '#dbeafe';
      R(c, col, x + r, y + r);
      if (day && x > -r * 0.1 + Math.abs(y) * 0.15) R(c, 'rgba(3,7,18,0.72)', x + r, y + r);
    }
    ball = { key, canvas };
  }
  g.drawImage(ball.canvas, cx - r, cy - r);
}

/** Stars that always stand in the same place. */
export function stars(g: G, x: number, y: number, w: number, h: number, n: number, seed = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.abs(Math.sin((i + 1) * 12.9898 * seed) * 43758.5453) % 1, b = Math.abs(Math.sin((i + 1) * 78.233 * seed) * 12543.853) % 1;
    R(g, i % 3 ? '#9ca3af' : '#f8fafc', x + Math.floor(a * w), y + Math.floor(b * h));
  }
}

/** Where the big windows of the base are: three along its tall north wall. */
export const moonPanes = (r: RoomDef): Rect[] => [0.16, 0.42, 0.68].map((f) => ({ x: Math.round(wx(r.x0) + (wx(r.x1) - wx(r.x0)) * f), y: wy(r.z0) - 27, w: 92, h: 22 }));

/** A window onto the black sky: stars, the grey horizon (bright in the sun, dark at night), in the middle one the earth. */
export function moonPane(g: G, p: Rect, i: number, s: SimState, now: number) {
  const day = moonDay(s.time);
  R(g, '#4b5563', p.x - 2, p.y - 2, p.w + 4, p.h + 4); R(g, '#9ca3af', p.x - 2, p.y - 2, p.w + 4, 1);
  g.save(); g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip();
  R(g, '#05070d', p.x, p.y, p.w, p.h);
  stars(g, p.x, p.y, p.w, p.h - 5, 16, i + 1);
  if (i === 1) earthBall(g, p.x + 60, p.y + 8, 7, s.time);
  if (i === 0 && day) { R(g, '#fffbeb', p.x + 15, p.y + 3, 5, 7); R(g, '#fffbeb', p.x + 14, p.y + 4, 7, 5); }
  // The hills outside.
  const [lo, hi] = day ? ['#8b8d93', '#c7c9ce'] : ['#25272d', '#3a3d45'];
  for (let x = 0; x < p.w; x++) {
    const hgt = 4 + Math.round(Math.sin((x + i * 90) * 0.09) * 1.5 + Math.sin((x + i * 40) * 0.23));
    R(g, lo, p.x + x, p.y + p.h - hgt, 1, hgt); R(g, hi, p.x + x, p.y + p.h - hgt);
  }
  // Solar storm: a green shimmer over the whole sky.
  if (s.moon?.flare) R(g, `rgba(74,222,128,${calmNow() ? 0.18 : (0.14 + 0.1 * Math.sin(now * 3)).toFixed(2)})`, p.x, p.y, p.w, p.h);
  g.restore();
  R(g, '#4b5563', p.x + 45, p.y, 2, p.h);
}

/** The reactor stands where the other sites have their UPS: a steel drum with a blue glow, bigger the higher its level. */
export function moonReactor(g: G, s: SimState, now: number) {
  const u = upsRect(MOON), lvl = s.moon?.reactor ?? 0;
  R(g, 'rgba(0,0,0,0.3)', u.x - 1, u.y + u.h - 1, u.w + 2, 2);
  R(g, '#3f4954', u.x, u.y + 4, u.w, u.h - 4); R(g, '#566270', u.x, u.y + 4, 3, u.h - 4); R(g, '#2b333c', u.x + u.w - 3, u.y + 4, 3, u.h - 4);
  R(g, '#6b7886', u.x + 2, u.y, u.w - 4, 6); R(g, '#8fa0b0', u.x + 2, u.y, u.w - 4, 1);
  // The blue light of the core shines out of the lid and through a slit per level.
  const glow = calmNow() ? 0.85 : 0.75 + 0.2 * Math.sin(now * 2);
  g.globalAlpha = glow * 0.35; R(g, '#7dd3fc', u.x + 3, u.y - 3, u.w - 6, 3); g.globalAlpha = glow; R(g, '#7dd3fc', u.x + 6, u.y + 1, u.w - 12, 3); g.globalAlpha = 1;
  for (let i = 0; i <= lvl; i++) { R(g, '#0b1220', u.x + 5, u.y + 11 + i * 8, u.w - 10, 5); g.globalAlpha = glow; R(g, '#38bdf8', u.x + 6, u.y + 12 + i * 8, u.w - 12, 3); R(g, '#bae6fd', u.x + 8, u.y + 13 + i * 8, u.w - 16, 1); g.globalAlpha = 1; }
  tiny(g, REACTOR_LEVELS[lvl].kw + 'KW', u.x + 4, u.y + u.h - 9, '#cbd5e1');
}

/** A radiator instead of a cooling unit: fins that glow the warmer they run, and no fan, for there is no air to move. */
export function radiator(g: G, s: SimState, room: RoomDef, c: Box, led: string) {
  const r = coolerRect(c), rs = s.rooms[room.id], cap = COOL_LEVELS[rs?.cool ?? 0].cap * moonCool(s.time), k = rs ? Math.min(1, rs.heat / Math.max(1, cap)) : 0;
  R(g, 'rgba(0,0,0,0.3)', r.x - 1, r.y + r.h - 1, r.w + 2, 2);
  R(g, '#d7dce2', r.x, r.y, r.w, r.h); R(g, '#ffffff', r.x, r.y, r.w, 1); R(g, '#9aa3ae', r.x, r.y + r.h - 2, r.w, 2);
  const bad = rs?.coolBad === 2, warm = bad ? '#4b5563' : `rgb(${Math.round(90 + 150 * k)},${Math.round(80 + 30 * k)},${Math.round(80 - 40 * k)})`;
  for (let y = r.y + 4; y < r.y + r.h - 14; y += 4) { R(g, warm, r.x + 4, y, r.w - 8, 2); R(g, '#aeb6c0', r.x + 4, y + 2, r.w - 8, 1); }
  // The hole a meteorite tore.
  if (bad) { R(g, '#0b0d0f', r.x + 12, r.y + 18, 7, 5); R(g, '#0b0d0f', r.x + 14, r.y + 16, 4, 9); }
  if (rs) tiny(g, String(Math.round(rs.temp)).slice(0, 2), r.x + r.w - 13, r.y + r.h - 9, rs.temp >= 30 ? LED.red : '#1d4ed8');
  R(g, led, r.x + 5, r.y + r.h - 8, 2, 2);
}

/** The company's flag in the dust, stiff on its rod as there is no wind. */
export const FLAG = { x: 156.9, z: 54.2 };
export function moonFlag(g: G, s: SimState) {
  const x = wx(FLAG.x), y = wy(FLAG.z), col = CO_COLORS[s.company?.color ?? 0] ?? CO_COLORS[0];
  R(g, 'rgba(0,0,0,0.3)', x - 3, y, 10, 2);
  R(g, '#d1d5db', x, y - 40, 2, 41); R(g, '#d1d5db', x, y - 40, 24, 1);
  R(g, '#f8fafc', x + 2, y - 39, 22, 15); R(g, col, x + 2, y - 27, 22, 3);
  logoMark(g, x + 8, y - 38, 10, s.company?.logo ?? 0, col);
}
export const flagSort = () => wy(FLAG.z);

/** The airlock's frame around the door in the west wall. */
export function airlock(g: G, e: Rect) {
  for (let i = 0; i < e.h; i += 8) { R(g, '#facc15', e.x + 4, e.y + i, 3, 4); R(g, '#1f2937', e.x + 4, e.y + i + 4, 3, 4); }
  tiny(g, 'EVA', e.x + 10, e.y + Math.round(e.h / 2) - 2, '#facc15');
}

/** The picture at the top of the moon base's window: what has been built stands there, by day or by night. */
export const BANNER_W = 320, BANNER_H = 72;
export function moonBanner(g: G, s: SimState, now: number) {
  const W = BANNER_W, H = BANNER_H, day = moonDay(s.time), m = s.moon, own = s.rooms.mond?.owned, ground = 54;
  R(g, '#05070d', 0, 0, W, H);
  stars(g, 0, 0, W, ground - 6, 70, 3);
  earthBall(g, 268, 20, 13, s.time);
  if (day) { g.fillStyle = 'rgba(255,251,235,0.16)'; g.beginPath(); g.arc(19, 15, 12, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fffbeb'; g.beginPath(); g.arc(19, 15, 7, 0, Math.PI * 2); g.fill(); }
  const [lo, mid, hi] = day ? ['#77797f', '#8f9197', '#c9cbd0'] : ['#1f2127', '#2a2d34', '#454952'];
  for (let x = 0; x < W; x++) { const y = ground - 5 + Math.round(Math.sin(x * 0.04) * 3 + Math.sin(x * 0.11) * 1.5); R(g, lo, x, y, 1, H - y); R(g, hi, x, y); }
  R(g, mid, 0, ground, W, H - ground);
  for (const [x, y, r] of [[30, 64, 9], [118, 67, 6], [196, 62, 5], [250, 66, 8], [300, 60, 4]]) { g.fillStyle = hi; g.beginPath(); g.ellipse(x, y + 1, r + 1, r * 0.45 + 1, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = lo; g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); g.fill(); }
  if (!own) return;
  const glow = '#fde68a';
  // The hall: a long dome with lit windows, one light per finished step of the plan on its mast.
  g.fillStyle = '#e5e7eb'; g.beginPath(); g.ellipse(150, ground + 2, 44, 24, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#b6bdc7'; g.beginPath(); g.ellipse(150, ground + 2, 44, 24, 0, -0.9, 0); g.lineTo(150, ground + 2); g.fill();
  R(g, '#94a3b8', 104, ground + 1, 92, 3);
  for (let i = 0; i < 6; i++) R(g, day ? '#38bdf8' : glow, 120 + i * 11, ground - 9, 6, 5);
  R(g, '#475569', 146, ground - 8, 9, 10); R(g, '#1f2937', 148, ground - 6, 5, 8);
  R(g, '#cbd5e1', 150, ground - 34, 1, 12);
  for (let i = 0; i < MOON_STEPS.length; i++) R(g, i < m.step ? LED.green : '#374151', 141 + i * 4, ground - 38, 3, 3);
  // Panels: a field for every level, towards the sun.
  for (let i = 0; i < s.power.mond.solar; i++) for (let k = 0; k < 3; k++) {
    const x = 34 + i * 24 + k * 7 - (i % 2) * 2, y = ground - 7 + (k % 2);
    R(g, day ? '#2563eb' : '#1e2f5c', x, y, 6, 5); R(g, day ? '#93c5fd' : '#334155', x, y, 6, 1); R(g, '#6b7280', x + 2, y + 5, 1, 4);
  }
  // Batteries: white boxes with a level of charge.
  for (let i = 0; i < s.power.mond.battery; i++) { R(g, '#e5e7eb', 204 + i * 9, ground - 5, 7, 8); R(g, LED.green, 206 + i * 9, ground - 3, 3, 3); }
  // The reactor behind the hill, with its blue light.
  const rx = 238, rh = 9 + m.reactor * 4;
  R(g, '#64748b', rx, ground + 2 - rh, 12, rh); R(g, '#94a3b8', rx, ground + 2 - rh, 12, 1); R(g, '#38bdf8', rx + 3, ground + 4 - rh, 6, 2);
  // The shield: a faint bubble over the hall.
  if (m.shield) { g.strokeStyle = m.flare ? 'rgba(74,222,128,0.9)' : 'rgba(125,211,252,0.55)'; g.lineWidth = 1; g.beginPath(); g.ellipse(150, ground + 2, 54, 40, 0, Math.PI, 0); g.stroke(); }
  if (m.flare) R(g, 'rgba(74,222,128,0.16)', 0, 0, W, ground);
  // The rocket: on its way it flies from the earth down to the pad.
  R(g, '#4b5563', 284, ground + 4, 24, 2);
  if (m.ship) {
    const f = Math.max(0, Math.min(1, (s.time - m.ship.at) / (m.ship.eta - m.ship.at)));
    rocket(g, Math.round(272 + 24 * f), Math.round(24 + (ground - 20 - 8) * f), 0, true, now);
  } else rocket(g, 296, ground - 9, 0, false, now);
}

/** A small rocket, `x`/`y` its middle: red nose, white body, fins, and a flame while it flies. `dir` tilts it (radians). */
export function rocket(g: G, x: number, y: number, dir: number, fire: boolean, now: number, scale = 1) {
  g.save(); g.translate(x, y); g.rotate(dir); g.scale(scale, scale);
  R(g, '#dc2626', -1, -12, 2, 2); R(g, '#dc2626', -2, -10, 4, 2); R(g, '#f1f5f9', -3, -8, 6, 14); R(g, '#cbd5e1', 1, -8, 2, 14);
  R(g, '#38bdf8', -1, -5, 2, 3); R(g, '#dc2626', -5, 2, 2, 6); R(g, '#dc2626', 3, 2, 2, 6); R(g, '#64748b', -2, 6, 4, 2);
  if (fire) { const f = calmNow() ? 5 : 4 + Math.floor((now * 14) % 4); R(g, '#f97316', -2, 8, 4, f); R(g, '#fde047', -1, 8, 2, Math.max(2, f - 2)); }
  g.restore();
}

/** The moon itself, for the map and the flight. */
export function moonDisc(g: G, x: number, y: number, r: number) {
  g.fillStyle = '#c7c9ce'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#a4a6ac';
  for (const [dx, dy, k] of [[-0.35, -0.3, 0.26], [0.3, -0.05, 0.2], [-0.1, 0.42, 0.24], [0.42, 0.45, 0.13], [0.12, -0.55, 0.13]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, Math.max(0.8, k * r), 0, Math.PI * 2); g.fill(); }
}

/** The lamp of the link and other small things blink like everywhere else. */
export const linkLed = (s: SimState, now: number) => (s.moon.flare ? (s.moon.shield ? LED.amber : blinkOn(now) ? LED.red : LED.off) : LED.green);
