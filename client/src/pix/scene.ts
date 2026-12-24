// The part of the world that stands still: floors, walls, doors, signs and the furniture of the first room.
// It is painted into a picture of the site the player is at, and only painted again when a room is bought, the language
// changes or the player travels: one small picture per site instead of one huge one keeps phones fast.
import { upsShare, HELM, SHIP, stormNow, COOL_LEVELS, DOORS, FIX, MOON, OFFICE, REMOTE, ROOM, ROOMS, SITES, SITE_IDS, STAFF, MOOD_LOW, face, seasonOf, type Box, type DoorDef, type RoomDef, type SimState, type SiteId, siteKind } from '@dcs/shared';
import { t } from '../i18n';
import { settings } from '../settings';
import { R, frame, logoMark, makeCanvas, plate, rng, tiny, tinyW, type G } from './draw';
import { BENCH, OX, OY, ROUTER, S, TERMINAL, fiberRect, shelfRect, siteBounds, WALL_IN, WALL_T, WALL_UP, WORLD_H, WORLD_W, boxRect, coolerRect, dockRect, doorsOn, exitRect, lamps, northSegs, onFloor, rackRows, sidesOf, upsRect, upsSpot, wx, wy } from './geo';
import { CO_COLORS, LED, PAL, STAFF_COLORS, STAFF_VEST, blinkOn, calmNow, roomColor } from './pal';
import { airlock, flagSort, linkLed, moonFlag, moonFloor, moonPane, moonPanes, moonReactor, radiator } from './moon';
import { marsFloor, marsPane, marsPanes } from './mars';
import { STAFF_LOOK, away, staffHead } from './life';
import { feastNow } from '../feast';
import { TECH_H, technician } from './sprites';
import { helm, holes, porthole, shipFloor } from './ship';
import { CALL_BOX, callLook, callProp, callSign } from './callroom';
import { rainPane } from './storm';

const PAL0: Record<keyof typeof PAL, string> = PAL;

/** Something that stands on the floor and can hide a player behind it. It is painted in order with the moving things. */
export interface Prop { sortY: number; draw: (g: G, s: SimState, now: number) => void }

/** A colour a little lighter or darker. */
const tint = (c: string, d: number) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, parseInt(c.slice(i, i + 2), 16) + d)).toString(16).padStart(2, '0')).join('');
const TILE = 24;
const H = WALL_T / 2;

function floor(g: G, r: RoomDef, rnd: () => number, own?: string[] | null) {
  const dark = r.id === 'closet';
  // A second site of a kind has the floor of the first one.
  const k = r.id === r.site ? siteKind(r.site) : r.id;
  const [f1, f2, hi1, hi2, grout] = own ?? (dark ? [PAL.dark1, PAL.dark2, PAL.darkHi1, PAL.darkHi2, PAL.darkGrout]
    : r.campus ? [PAL.camp1, PAL.camp2, PAL.campHi1, PAL.campHi2, PAL.campGrout]
      : r.office ? [PAL.wood1, PAL.wood2, PAL.woodHi1, PAL.woodHi2, PAL.woodGrout]
        : k === 'nord' || k === 'island' || k === 'alpen' || k === 'arktis' ? [PAL.ice1, PAL.ice2, PAL.iceHi1, PAL.iceHi2, PAL.iceGrout]
          : k === 'bunker' ? [PAL.rock1, PAL.rock2, PAL.rockHi1, PAL.rockHi2, PAL.rockGrout]
            : k === 'wueste' ? [PAL.sand1, PAL.sand2, PAL.sandHi1, PAL.sandHi2, PAL.sandGrout]
          : k === 'hafen' ? [PAL.dock1, PAL.dock2, PAL.dockHi1, PAL.dockHi2, PAL.dockGrout]
          : k === 'tropen' ? [PAL.jungle1, PAL.jungle2, PAL.jungleHi1, PAL.jungleHi2, PAL.jungleGrout]
          : k === 'sued' ? [PAL.terra1, PAL.terra2, PAL.terraHi1, PAL.terraHi2, PAL.terraGrout]
            : r.water ? [PAL.sea1, PAL.sea2, PAL.seaHi1, PAL.seaHi2, PAL.seaGrout]
      : [PAL.floor1, PAL.floor2, PAL.floorHi1, PAL.floorHi2, PAL.grout]);
  const X0 = wx(r.x0), Y0 = wy(r.z0), X1 = wx(r.x1), Y1 = wy(r.z1);
  const pools = lamps(r).map(([x, z]) => [wx(x), wy(z)]);
  g.save();
  g.beginPath(); g.rect(X0, Y0, X1 - X0, Y1 - Y0); g.clip();
  if (r.moon) { moonFloor(g, r, rnd, (x, y) => pools.some(([lx, ly]) => Math.hypot((x - lx) / 1.6, y - ly) < 34 + rnd() * 34)); g.restore(); return; }
  if (r.mars) { marsFloor(g, r, rnd, (x, y) => pools.some(([lx, ly]) => Math.hypot((x - lx) / 1.6, y - ly) < 34 + rnd() * 34)); g.restore(); return; }
  if (r.id === SHIP) { shipFloor(g, r, rnd, (x, y) => pools.some(([lx, ly]) => Math.hypot((x - lx) / 1.5, y - ly) < 50)); g.restore(); return; }
  for (let ty = 0; Y0 + ty * TILE < Y1; ty++) for (let tx = 0; X0 + tx * TILE < X1; tx++) {
    const x = X0 + tx * TILE, y = Y0 + ty * TILE, odd = (tx + ty) % 2;
    // Tiles under a ceiling lamp are a shade brighter.
    const lit = pools.some(([lx, ly]) => Math.hypot((x + 12 - lx) / 1.5, y + 12 - ly) < 44 + odd * 10);
    R(g, lit ? (odd ? hi1 : hi2) : odd ? f1 : f2, x, y, TILE, TILE);
    R(g, grout, x + TILE - 1, y, 1, TILE); R(g, grout, x, y + TILE - 1, TILE, 1);
    for (let i = 0; i < 3; i++) R(g, grout, x + 1 + Math.floor(rnd() * 21), y + 1 + Math.floor(rnd() * 21));
  }
  // The letter of the room, stencilled large on the floor.
  g.restore();
}

/** The face of a north wall between two points: bare concrete where it stands tall, then the yellow line and the dark base. */
function northFace(g: G, r: RoomDef, x0: number, x1: number, tall: boolean, rnd: () => number, own?: string) {
  const X0 = wx(x0), w = wx(x1) - X0, y = wy(r.z0);
  if (w <= 0) return;
  if (tall) {
    // The moon base has white panels instead of concrete.
    const PAL = r.moon || r.mars ? { ...PAL0, wall: '#cfd5dd', wallHi: '#e9edf2', wallLo: '#bcc3cd', seam: '#a3abb6' } : r.id === SHIP ? { ...PAL0, wall: '#dfe5ea', wallHi: '#f4f7f9', wallLo: '#c9d1d9', seam: '#aab4bf' } : own ? { ...PAL0, wall: own, wallHi: tint(own, 22), wallLo: tint(own, -18), seam: tint(own, -36) } : PAL0;
    R(g, PAL.wall, X0, y - WALL_UP, w, WALL_UP + 4); R(g, PAL.wallHi, X0, y - WALL_UP, w, 1);
    // Panel joints with their bolts, and the weathering of bare concrete.
    for (let x = Math.ceil(X0 / 80) * 80; x < X0 + w; x += 80) {
      R(g, PAL.seam, x, y - WALL_UP + 7, 1, WALL_UP - 4);
      for (const dy of [-WALL_UP + 10, -2]) { R(g, PAL.wallLo, x + 5, y + dy); R(g, PAL.wallLo, x - 5, y + dy); }
    }
    for (let i = 0; i < w * 0.9; i++) R(g, rnd() < 0.5 ? PAL.wallHi : PAL.wallLo, X0 + Math.floor(rnd() * w), y - WALL_UP + 7 + Math.floor(rnd() * (WALL_UP - 5)));
    R(g, roomColor(r.id), X0, y - WALL_UP + 3, w, 2);
  }
  R(g, PAL.stripe, X0, y + 4, w, 2);
  R(g, PAL.base, X0, y + 6, w, WALL_IN - 6); R(g, PAL.baseLo, X0, y + WALL_IN - 1, w, 1);
}

/** The colour of the sky at a minute of the game's day: night, dawn, day, dusk. */
const SKY: [number, number[]][] = [[0, [11, 21, 48]], [5, [11, 21, 48]], [6.2, [245, 158, 107]], [8, [124, 196, 240]], [17, [124, 196, 240]], [18.8, [240, 138, 75]], [20.3, [42, 35, 80]], [21.5, [11, 21, 48]], [24, [11, 21, 48]]];
export function skyAt(min: number): number[] {
  const h = (min % 1440) / 60;
  for (let i = 1; i < SKY.length; i++) {
    const [h1, c1] = SKY[i];
    if (h > h1) continue;
    const [h0, c0] = SKY[i - 1], k = (h - h0) / Math.max(0.001, h1 - h0);
    return c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
  }
  return SKY[0][1];
}
/** A window in a tall wall: a steel frame, the sky behind it, a cross bar; stars at night. */
function skyWindow(g: G, x: number, y: number, min: number) {
  const [r, gr, b] = skyAt(min), night = r + gr + b < 120;
  R(g, PAL.steelDk, x, y, 26, 16);
  R(g, `rgb(${r},${gr},${b})`, x + 2, y + 2, 22, 12);
  R(g, `rgb(${Math.min(255, r + 30)},${Math.min(255, gr + 30)},${Math.min(255, b + 30)})`, x + 2, y + 2, 22, 2);
  if (night) { R(g, '#e5e7eb', x + 6, y + 5); R(g, '#e5e7eb', x + 17, y + 8); R(g, '#9ca3af', x + 11, y + 4); }
  R(g, PAL.steelDk, x + 12, y + 2, 2, 12); R(g, PAL.steelDk, x + 2, y + 7, 22, 1);
}

const FAIRY = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f472b6'];

/** What the season adds to a window: blossoms below it, the summer sun, falling leaves, snow and snowflakes. */
function seasonWindow(g: G, x: number, y: number, season: number, min: number, now: number) {
  const h = (min % 1440) / 60, day = h > 7 && h < 18.5;
  if (season === 0) {
    // Spring: a flower box under the window.
    R(g, '#7c4a1f', x + 1, y + 16, 24, 3); R(g, '#4d7c0f', x + 2, y + 14, 22, 2);
    for (let i = 0; i < 6; i++) R(g, ['#f472b6', '#facc15', '#f87171'][i % 3], x + 3 + i * 4, y + 13, 2, 2);
  } else if (season === 1 && day) {
    // Summer: the sun in the corner of the window.
    R(g, '#fde047', x + 18, y + 3, 4, 3); R(g, '#fef9c3', x + 19, y + 4, 2, 1);
  } else if (season === 2) {
    // Autumn: leaves drifting past.
    for (let i = 0; i < 3; i++) {
      const p = (now * (0.35 + i * 0.12) + i * 0.37) % 1, lx = x + 3 + ((i * 7 + Math.floor(now * 3 + i)) % 18), ly = y + 2 + Math.floor(p * 11);
      R(g, ['#ea580c', '#b45309', '#facc15'][i], lx, ly, 2, 1);
    }
  } else if (season === 3) {
    // Winter: snow on the sill and flakes falling.
    R(g, '#f8fafc', x + 1, y + 14, 24, 2); R(g, '#e2e8f0', x + 2, y + 13, 6, 1); R(g, '#e2e8f0', x + 15, y + 13, 8, 1);
    for (let i = 0; i < 4; i++) {
      const p = (now * (0.2 + i * 0.07) + i * 0.29) % 1;
      R(g, '#ffffff', x + 3 + i * 5 + (Math.floor(now + i) % 2), y + 2 + Math.floor(p * 11), 1, 1);
    }
  }
}

/** What a real holiday adds: fireworks in the evening, bats, a star, painted eggs on the sill. */
function feastWindow(g: G, x: number, y: number, id: string, min: number, now: number) {
  const h = (min % 1440) / 60, dark = h < 6 || h > 18, t = calmNow() ? 0.55 : now;
  if ((id === 'newyear' || id === 'swiss') && dark) for (let i = 0; i < 2; i++) {
    const k = t * 0.7 + i * 0.5 + x * 0.013, n = Math.floor(k), p = k - n, bx = x + 6 + ((n * 7 + i * 9) % 14), by = y + 5 + ((n * 3 + i) % 4), c = id === 'swiss' ? ['#ef4444', '#f8fafc'][(n + i) % 2] : ['#facc15', '#f472b6', '#38bdf8', '#4ade80'][(n + i) % 4];
    if (p < 0.3) R(g, '#fde68a', bx, y + 13 - Math.round((p / 0.3) * (y + 13 - by)), 1, 2);
    else if (p < 0.85) { const r = Math.ceil((p - 0.3) * 7); for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r - 1, r - 1], [1 - r, r - 1], [r - 1, 1 - r], [1 - r, 1 - r]]) { const px = bx + a, py = by + b; if (px > x + 2 && px < x + 24 && py > y + 2 && py < y + 13) R(g, c, px, py); } }
  }
  else if (id === 'halloween') { const p = (t * 0.25 + x * 0.01) % 1, bx = x + 2 + Math.floor(p * 18), by = y + 5 + Math.round(Math.sin(p * 9) * 2), up = Math.floor(t * 5) % 2, c = dark ? '#c4b5fd' : '#111827'; if (dark) { R(g, '#fdba74', x + 17, y + 3, 5, 3); R(g, '#fed7aa', x + 18, y + 4, 2, 1); } R(g, c, bx + 1, by + 1, 2, 2); R(g, c, bx - 1, by + (up ? 0 : 2), 2, 1); R(g, c, bx + 3, by + (up ? 0 : 2), 2, 1); }
  else if (id === 'xmas' || id === 'samichlaus') { R(g, '#ca8a04', x + 12, y - 1, 2, 4); R(g, '#fde047', x + 10, y + 3, 6, 2); R(g, '#fde047', x + 12, y + 1, 2, 6); R(g, '#fef9c3', x + 12, y + 3, 2, 2); }
  else if (id === 'easter') for (let i = 0; i < 3; i++) R(g, ['#ef4444', '#3b82f6', '#a855f7'][i], x + 5 + i * 7, y + 12, 3, 4);
}

/** The season's decoration standing in the parts closet. */
function seasonDecor(g: G, x: number, y: number, season: number, now: number) {
  R(g, 'rgba(0,0,0,0.25)', x - 6, y, 13, 3);
  if (season === 0) {
    // A tub of tulips.
    R(g, '#9a3412', x - 5, y - 6, 11, 7); R(g, '#c2410c', x - 5, y - 6, 11, 1);
    for (let i = 0; i < 4; i++) { R(g, '#4d7c0f', x - 3 + i * 3, y - 12, 1, 6); R(g, ['#f43f5e', '#facc15', '#f472b6', '#f97316'][i], x - 4 + i * 3, y - 14, 3, 3); }
  } else if (season === 1) {
    // A potted palm.
    R(g, '#b45309', x - 4, y - 6, 9, 7); R(g, '#78350f', x, y - 18, 2, 12);
    for (const [dx, dy, w] of [[-8, -20, 9], [1, -21, 9], [-6, -23, 7], [0, -24, 7], [-3, -26, 6]]) R(g, '#15803d', x + dx, y + dy, w, 2);
  } else if (season === 2) {
    // A pumpkin with a candle that flickers.
    R(g, '#ea580c', x - 6, y - 8, 13, 9); R(g, '#c2410c', x - 2, y - 8, 1, 9); R(g, '#c2410c', x + 3, y - 8, 1, 9); R(g, '#3f6212', x, y - 11, 2, 3);
    const fl = blinkOn(now, 6) ? '#f59e0b' : '#fde047';
    R(g, fl, x - 4, y - 5, 2, 2); R(g, fl, x + 3, y - 5, 2, 2); R(g, fl, x - 2, y - 2, 6, 1);
  } else {
    // A little fir tree with lights.
    R(g, '#78350f', x, y - 3, 2, 4);
    for (let i = 0; i < 4; i++) R(g, '#166534', x - 6 + i * 1.5, y - 6 - i * 4, 14 - i * 3, 4);
    R(g, '#facc15', x, y - 23, 2, 2);
    for (let i = 0; i < 5; i++) R(g, (Math.floor(now * 2) + i) % 2 ? FAIRY[i] : '#14532d', x - 4 + ((i * 5) % 11), y - 8 - i * 3, 1, 1);
  }
}

/** The top of a wall as seen from above, with a light edge. */
function wallTop(g: G, x: number, y: number, w: number, h: number) {
  if (w <= 0 || h <= 0) return;
  R(g, PAL.wallTop, x, y, w, h);
  if (w > h) R(g, PAL.wallTopHi, x, y, w, 1); else R(g, PAL.wallTopHi, x, y, 1, h);
}

/** A steel door leaf seen from the front (in a tall wall). */
function doorLeaf(g: G, x: number, y: number, w: number, h: number) {
  R(g, PAL.rack, x - 2, y - 2, w + 4, h + 2);
  R(g, PAL.steelLo, x, y, w, h); R(g, PAL.steel, x, y, w, 1); R(g, PAL.steelDk, x + w / 2 - 1, y + 1, 1, h - 1);
  for (const dx of [4, w / 2 + 3]) { R(g, PAL.steelDk, x + dx, y + 5, w / 2 - 8, 12); R(g, '#1d2733', x + dx + 1, y + 6, w / 2 - 10, 10); }
  R(g, PAL.steel, x + w / 2 - 4, y + h - 16, 2, 5); R(g, PAL.steel, x + w / 2 + 2, y + h - 16, 2, 5);
  R(g, PAL.hole, x + w / 2 - 3, y - 6, 6, 4); R(g, LED.red, x + w / 2 - 2, y - 5, 4, 2);
}

/** Trophy colours: none, bronze, silver, gold, and the data center of the year. */
const TROPHY = ['#000000', '#c27c3a', '#c8d0d8', '#f5c542', '#ffd84a'];

export class Scene {
  /** The picture of the current site and where it lies on the world picture. */
  canvas: HTMLCanvasElement;
  x = 0; y = 0;
  private g: G;
  props: Prop[] = [];
  private sig = '';
  private site: SiteId | null = null;

  constructor() {
    [this.canvas, this.g] = makeCanvas(1, 1);
  }

  /** Paints the site anew when the player arrived there or the set of rooms changed. Returns true when it did. */
  sync(s: SimState, site: SiteId = 'hq'): boolean {
    const owned = ROOMS.filter((r) => s.rooms[r.id]?.owned).map((r) => r.id);
    // The door signs carry text, so a change of language paints the rooms again too.
    const robots = s.research.done.includes('robots') || Object.keys(s.robots).length > 0;
    const co = s.company ? JSON.stringify([s.company.name, s.company.color, s.company.logo, s.company.deco]) : '';
    const sig = (s.call ? s.call.theme + s.call.name : '') + co + '|' + owned.join(',') + '|' + SITE_IDS.map((id) => (s.power[id]?.ups > 0 ? 1 : 0)).join('') + '|' + robots + '|' + settings.lang + (settings.cvd ? '|cvd' : '');
    if (sig === this.sig && site === this.site) return false;
    this.sig = sig;
    if (site !== this.site) {
      // A new picture for the new site; the old one is left to the garbage collector.
      const b = siteBounds(site);
      [this.canvas, this.g] = makeCanvas(b.w, b.h);
      this.x = b.x; this.y = b.y; this.site = site;
    }
    // The painting works in world pixels: shift it so the site lands on its own picture.
    this.g.setTransform(1, 0, 0, 1, -this.x, -this.y);
    this.paint(s, (id) => owned.includes(id as never));
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    return true;
  }

  private paint(s: SimState, owned: (id: string) => boolean) {
    const g = this.g, rnd = rng(7);
    this.props = [];
    g.clearRect(0, 0, WORLD_W, WORLD_H);
    // Rooms that are not bought yet show as a faint plan.
    for (const r of ROOMS) {
      if (owned(r.id) || s.call) continue;
      const X0 = wx(r.x0), Y0 = wy(r.z0), w = wx(r.x1) - X0, h = wy(r.z1) - Y0;
      g.fillStyle = PAL.blueprint;
      for (let x = 0; x < w; x += 8) { g.fillRect(X0 + x, Y0, 4, 1); g.fillRect(X0 + x, Y0 + h - 1, 4, 1); }
      for (let y = 0; y < h; y += 8) { g.fillRect(X0, Y0 + y, 1, 4); g.fillRect(X0 + w - 1, Y0 + y, 1, 4); }
      const name = t('room.' + r.id);
      tiny(g, name, X0 + Math.round((w - tinyW(name)) / 2), Y0 + Math.round(h / 2) - 2, '#2b343e');
    }
    const rooms = ROOMS.filter((r) => owned(r.id));
    // A customer's room has the tiles and walls of the house.
    const look = callLook(s);
    for (const r of rooms) floor(g, r, rnd, look?.floor);
    for (const r of rooms) this.markings(g, r);
    if (owned('closet') && !look) this.rampZone(g);
    for (const r of rooms) for (const seg of northSegs(r, owned)) northFace(g, r, seg.x0, seg.x1, seg.tall, rnd, look?.wall);
    // Windows in the tall outer walls (not in the parts closet, not under water): they show the sky of the game's hour.
    const wins: { x: number; y: number }[] = [], walls: { x0: number; x1: number; y: number }[] = [];
    for (const r of rooms) {
      if (r.id === 'closet' || r.water || r.office || r.moon || r.mars || r.id === SHIP) continue;
      for (const seg of northSegs(r, owned)) {
        if (!seg.tall) continue;
        const X0 = wx(seg.x0), X1 = wx(seg.x1), y = wy(r.z0) - WALL_UP + 9;
        walls.push({ x0: X0 + 4, x1: X1 - 4, y: y - 5 });
        for (let x = X0 + 56; x + 26 < X1 - 30; x += 160) wins.push({ x, y });
      }
    }
    if (wins.length) this.props.push({ sortY: 0, draw: (g2, st, now) => {
      if (!settings.life) return;
      const season = seasonOf(st.time), feast = feastNow();
      for (const w of wins) { skyWindow(g2, w.x, w.y, st.time); seasonWindow(g2, w.x, w.y, season, st.time, now); if (feast) feastWindow(g2, w.x, w.y, feast.id, st.time, now); if (stormNow(st)) { rainPane(g2, w.x + 2, w.y + 2, 22, 12, now); R(g2, PAL.steelDk, w.x + 12, w.y + 2, 2, 12); } }
      // Winter: fairy lights along the tall walls, blinking in turns.
      if (season === 3) for (const wl of walls) for (let x = wl.x0, i = 0; x < wl.x1; x += 8, i++) {
        const sag = Math.round(Math.sin(((x - wl.x0) / 80) * Math.PI) * 2);
        R(g2, '#1f2937', x, wl.y + sag, 8, 1);
        const on = calmNow() || (Math.floor(now * 2) + i) % 3 !== 0;
        R(g2, on ? FAIRY[i % FAIRY.length] : '#374151', x + 3, wl.y + sag + 1, 2, 2);
      }
    } });
    // A decoration of the season in the parts closet: flowers, a palm, a pumpkin, a little tree.
    if (owned('closet')) {
      const dx = wx(6.2), dy = wy(1.05);
      this.props.push({ sortY: dy + 2, draw: (g2, st, now) => { if (settings.life) seasonDecor(g2, dx, dy, seasonOf(st.time), now); } });
    }
    for (const r of rooms) this.tops(g, r, owned);
    // (A customer's room is one room: no doors to rooms for sale, no signs.)
    if (!look) for (const d of DOORS) if (owned(d.a) || owned(d.b)) this.door(g, d, owned);
    if (!look) for (const r of rooms) this.signs(g, r);
    for (const r of rooms) this.deco(g, r, s);
    for (const r of rooms) if (r.water) this.portholes(g, r);
    // The ship: portholes onto the harbour or the sea, and the wheel.
    if (owned(SHIP)) {
      const r = ROOM[SHIP];
      this.props.push({ sortY: 0, draw: (g2, st, now) => holes(r).forEach((h, i) => porthole(g2, h.x, h.y, i, st, now, skyAt(st.time))) });
      const hr = boxRect(HELM, 20);
      this.props.push({ sortY: hr.y + hr.h, draw: (g2, st, now) => helm(g2, st, now) });
    }
    // The moon base: its windows change with the sun, and the company's flag stands in the dust.
    for (const r of rooms) if (r.moon) {
      this.props.push({ sortY: 0, draw: (g2, st, now) => moonPanes(r).forEach((p, i) => moonPane(g2, p, i, st, now)) });
      this.props.push({ sortY: flagSort(), draw: (g2, st) => moonFlag(g2, st) });
      airlock(g, exitRect(MOON));
    }
    // Mars: the domes of the town behind the windows, and an airlock.
    for (const r of rooms) if (r.mars) { this.props.push({ sortY: 0, draw: (g2, st, now) => marsPanes(r).forEach((p, i) => marsPane(g2, p, i, st, now)) }); airlock(g, exitRect('mars')); }
    if (owned('closet')) this.closet(g, s);
    if (look) { callSign(g, s); this.props.push({ sortY: wy(CALL_BOX.z + CALL_BOX.hz), draw: (g2, st, now) => callProp(g2, st, now) }); }
    if (owned('office')) this.office(g);
    const away = REMOTE.filter((id) => owned(id));
    for (const site of away) this.remoteSite(g, s, site, away);
    if (away.length) this.exitSign(g, 'hq', away);
    if (s.research.done.includes('robots') || Object.keys(s.robots).length) {
      this.dock(g, 'hq');
      for (const site of away) this.dock(g, site);
    }
    for (const r of rooms) for (const c of r.coolers) this.cooler(g, r, c);
  }

  /** The second site: its entrance from the street, the spare parts cabinet, the end of the fiber line and the UPS. */
  /** A remote site: its entrance, the parts cabinet, the end of its fiber line and its UPS. */
  private remoteSite(g: G, s: SimState, site: SiteId, away: SiteId[]) {
    // Entrance: a steel door in the west wall, with the way to the street marked on the floor.
    const e = exitRect(site), x = wx(ROOM[site].x0);
    R(g, PAL.steelLo, x - H, e.y, WALL_T, e.h);
    R(g, PAL.steel, x - H, e.y + Math.round(e.h / 2) - 1, WALL_T, 2);
    R(g, PAL.rack, x - H - 1, e.y - 2, WALL_T + 2, 2); R(g, PAL.rack, x - H - 1, e.y + e.h, WALL_T + 2, 2);
    for (let y = e.y; y < e.y + e.h; y += 10) R(g, PAL.stripe, x + H + 2, y, 2, 5);
    this.exitSign(g, site, away);
    // Spare parts cabinet: steel, with drawers and their labels.
    const c = shelfRect(site);
    R(g, 'rgba(0,0,0,0.3)', c.x - 1, c.y + c.h - 1, c.w + 2, 2);
    frame(g, c.x, c.y, c.w, c.h, '#4a5560', '#232a31');
    R(g, '#5d6a77', c.x + 1, c.y + 1, c.w - 2, 1);
    const bins = ['#d9534f', '#f0ad4e', '#5bc0de', '#5cb85c'];
    for (let i = 0; i < 8; i++) {
      const bx = c.x + 4 + (i % 4) * Math.floor((c.w - 6) / 4), by = c.y + 5 + Math.floor(i / 4) * 12, bw = Math.floor((c.w - 6) / 4) - 2;
      R(g, '#323b44', bx, by, bw, 9); R(g, bins[i % 4], bx + 2, by + 2, bw - 4, 2); R(g, PAL.steel, bx + Math.floor(bw / 2) - 2, by + 6, 4, 1);
    }
    R(g, '#2b333b', c.x + 2, c.y + 30, c.w - 4, c.h - 32);
    // The fiber panel on the wall: where the line from the headquarters ends.
    const f = fiberRect(site);
    frame(g, f.x, f.y, f.w, f.h, '#24313d', '#121a22');
    tiny(g, site === MOON ? 'LASER' : settings.lang === 'de' ? 'GLAS' : 'FIBR', f.x + 3, f.y + 3, '#c4b5fd');
    for (let i = 0; i < 6; i++) R(g, PAL.hole, f.x + 3 + i * 4, f.y + 12, 3, 3);
    R(g, '#a78bfa', f.x + f.w - 4, f.y + f.h, 2, 6);
    this.props.push({ sortY: 0, draw: (g2, st, now) => {
      const cut = site === 'dc2' && st.infra.fiberCut, on = blinkOn(now);
      R(g2, site === MOON ? linkLed(st, now) : cut ? (on ? LED.red : LED.off) : LED.green, f.x + f.w - (site === MOON ? 4 : 6), f.y + 4, 2, 2);
    } });
    this.ups(g, s, site);
  }

  /** A sign beside the door to the street that names where it leads. */
  private exitSign(g: G, site: SiteId, away: SiteId[]) {
    // From the headquarters to the one other site, or back; with more sites the door leads to all of them.
    const e = exitRect(site), name = away.length > 1 ? t('site.toSites') : site === 'hq' ? t('site.to.' + away[0]) : t('site.toHq');
    plate(g, name, e.x + 10, e.y - 12, roomColor(site === 'hq' ? 'dc2' : 'closet'));
  }

  /** The charging station of the robots: a low cabinet with a lamp, and their parking places marked on the floor. */
  private dock(g: G, site: SiteId) {
    const d = dockRect(site);
    for (const b of SITES[site].bays) {
      const bx = wx(b.x) - 9, by = wy(b.z) - 7;
      for (let i = 0; i < 18; i += 4) { R(g, PAL.stripe, bx + i, by, 2, 1); R(g, PAL.stripe, bx + i, by + 13, 2, 1); }
      for (let i = 0; i < 14; i += 4) { R(g, PAL.stripe, bx, by + i, 1, 2); R(g, PAL.stripe, bx + 17, by + i, 1, 2); }
    }
    R(g, 'rgba(0,0,0,0.3)', d.x - 1, d.y + d.h - 1, d.w + 2, 2);
    frame(g, d.x, d.y, d.w, d.h, '#3b4652', '#1a2027');
    R(g, '#4f5d6b', d.x + 1, d.y + 1, d.w - 2, 1);
    for (let i = 0; i < SITES[site].bays.length; i++) {
      const px = wx(SITES[site].bays[i].x) - 5;
      R(g, '#1a2027', px, d.y + 4, 10, 6); R(g, '#facc15', px + 4, d.y + 5, 2, 4);
    }
    tiny(g, 'ROBO', d.x + 3, d.y + d.h - 8, '#9fb3c8');
  }

  /** A UPS: its marked place while there is none, else the cabinet (painted with the moving things). */
  private ups(g: G, s: SimState, site: SiteId) {
    if (site === MOON) { const u = upsRect(site); this.props.push({ sortY: u.y + u.h, draw: (g2, st, now) => moonReactor(g2, st, now) }); return; }
    if (s.power[site].ups <= 0) {
      if (s.call) return;
      const u = upsSpot(site);
      for (let x = 0; x < u.w; x += 6) { R(g, PAL.stripe, u.x + x, u.y, 3, 1); R(g, PAL.stripe, u.x + x, u.y + u.h - 1, 3, 1); }
      for (let y = 0; y < u.h; y += 6) { R(g, PAL.stripe, u.x, u.y + y, 1, 3); R(g, PAL.stripe, u.x + u.w - 1, u.y + y, 1, 3); }
      const label = settings.lang === 'de' ? 'USV' : 'UPS';
      tiny(g, label, u.x + Math.round((u.w - tinyW(label)) / 2), u.y + Math.round(u.h / 2) - 2, '#8a6d12');
      return;
    }
    const u = upsRect(site);
    this.props.push({
      sortY: u.y + u.h, draw: (g2, st) => {
        const pw = st.power[site];
        R(g2, 'rgba(0,0,0,0.3)', u.x - 1, u.y + u.h - 1, u.w + 2, 2);
        R(g2, '#3a424b', u.x, u.y, u.w, 20); R(g2, '#4b545e', u.x, u.y, u.w, 1);
        for (let i = 0; i < 4; i++) R(g2, '#262c33', u.x + 4, u.y + 4 + i * 4, u.w - 8, 2);
        R(g2, '#2a3037', u.x, u.y + 20, u.w, u.h - 20); R(g2, '#1d2228', u.x, u.y + u.h - 2, u.w, 2);
        const lvl = upsShare(st, site);
        // Charge gauge and the state light: mains, on battery, tripped.
        R(g2, PAL.hole, u.x + 4, u.y + 25, u.w - 8, 6);
        const bars = Math.round(lvl * 5);
        for (let i = 0; i < 5; i++) R(g2, i < bars ? (lvl < 0.25 ? LED.red : !pw.grid ? LED.amber : LED.green) : '#1d2228', u.x + 5 + i * 4, u.y + 26, 3, 4);
        R(g2, pw.upsTrip ? LED.red : pw.grid ? LED.green : LED.amber, u.x + u.w - 6, u.y + 35, 2, 2);
        tiny(g2, settings.lang === 'de' ? 'USV' : 'UPS', u.x + 4, u.y + 34, PAL.dim);
      },
    });
  }

  /** The yellow line in front of every row of racks. */
  private markings(g: G, r: RoomDef) {
    for (const row of rackRows(r)) {
      // Racks stand taller than their footprint, so the line behind a row lies further out than the one in front.
      const f = face(row.dir), y = wy(row.z + (f > 0 ? 0.8 : -1.05)) - 1;
      R(g, PAL.line, wx(row.x0 - 0.45), y, wx(row.x1 + 0.45) - wx(row.x0 - 0.45), 2);
      R(g, '#b58d18', wx(row.x0 - 0.45), y + 1, wx(row.x1 + 0.45) - wx(row.x0 - 0.45), 1);
    }
  }

  /** Wall tops around a room. A tall north wall has its top further up the picture. */
  private tops(g: G, r: RoomDef, owned: (id: string) => boolean) {
    const segs = northSegs(r, owned);
    const X0 = wx(r.x0), X1 = wx(r.x1), Y0 = wy(r.z0), Y1 = wy(r.z1);
    const up = (tall: boolean) => (tall ? Y0 - WALL_UP - WALL_T : Y0 - H);
    for (const seg of segs) wallTop(g, wx(seg.x0) - H, up(seg.tall), wx(seg.x1) - wx(seg.x0) + WALL_T, WALL_T);
    wallTop(g, X0 - H, Y1 - H, X1 - X0 + WALL_T, WALL_T);
    wallTop(g, X0 - H, up(segs[0].tall), WALL_T, Y1 + H - up(segs[0].tall));
    wallTop(g, X1 - H, up(segs[segs.length - 1].tall), WALL_T, Y1 + H - up(segs[segs.length - 1].tall));
    // Where a tall stretch meets a low one, the end of the tall wall shows.
    for (let i = 1; i < segs.length; i++) if (segs[i].tall !== segs[i - 1].tall) wallTop(g, wx(segs[i].x0) - H, up(true), WALL_T, WALL_UP + WALL_T);
  }

  private door(g: G, d: DoorDef, owned: (id: string) => boolean) {
    const open = owned(d.a) && owned(d.b);
    const a = d.axis === 'x' ? wy(d.from) : wx(d.from), len = (d.to - d.from) * S;
    if (d.axis === 'x') {
      const x = wx(d.at);
      if (open) {
        R(g, '#2b3037', x - H, a, WALL_T, len);
        for (let i = 2; i < len; i += 8) { R(g, PAL.stripe, x - H, a + i, 1, 4); R(g, PAL.stripe, x + H - 1, a + i, 1, 4); }
      } else {
        R(g, PAL.steelDk, x - 4, a, 8, len); R(g, PAL.steelLo, x - 4, a, 1, len); R(g, PAL.steel, x - 1, a + len / 2 - 6, 2, 12);
        R(g, PAL.hole, x - 2, a + 3, 4, 4); R(g, LED.red, x - 1, a + 4, 2, 2);
      }
      R(g, PAL.rack, x - 5, a - 2, 10, 2); R(g, PAL.rack, x - 5, a + len, 10, 2);
      return;
    }
    const y = wy(d.at);
    // The room south of the door shows the door in its north wall; the room north of it only the gap in its south wall.
    const south = ROOM[d.b].z0 === d.at ? d.b : d.a, north = south === d.a ? d.b : d.a;
    if (open) {
      R(g, '#2b3037', a, y - H, len, WALL_IN + H);
      for (let i = 2; i < len; i += 8) { R(g, PAL.stripe, a + i, y - H, 4, 1); R(g, PAL.stripe, a + i, y + WALL_IN - 1, 4, 1); }
      R(g, PAL.rack, a - 2, y - H - 1, 2, WALL_IN + H + 1); R(g, PAL.rack, a + len, y - H - 1, 2, WALL_IN + H + 1);
    } else if (owned(south)) {
      // Seen from the south: a steel door in the tall wall.
      doorLeaf(g, a, y - 26, len, 26 + WALL_IN);
    } else if (owned(north)) {
      R(g, PAL.steelDk, a, y - 4, len, 8); R(g, PAL.steelLo, a, y - 4, len, 1); R(g, PAL.steel, a + len / 2 - 6, y - 1, 12, 2);
      R(g, PAL.hole, a + 3, y - 2, 4, 4); R(g, LED.red, a + 4, y - 1, 2, 2);
      R(g, PAL.rack, a - 2, y - 5, 2, 10); R(g, PAL.rack, a + len, y - 5, 2, 10);
    }
  }

  /** A sign at every door of a room that names the room behind it. */
  private signs(g: G, r: RoomDef) {
    for (const side of sidesOf(r)) for (const d of doorsOn(side, r.id)) {
      const other = d.a === r.id ? d.b : d.a, name = t('room.' + other), w = tinyW(name) + 8, col = roomColor(other);
      if (side.axis === 'z') {
        const x = wx(d.to) + 4, y = wy(d.at);
        // On the wall beside the door; at a south wall on the floor in front of the door, where nothing else stands.
        if (side.inward > 0) plate(g, name, Math.min(x, wx(r.x1) - w - 4), y + 6, col);
        else plate(g, name, wx((d.from + d.to) / 2) - Math.round(w / 2), y - H - 12, col);
      } else {
        const x = wx(d.at), y = wy(d.from) - 12;
        plate(g, name, side.inward > 0 ? x + H + 2 : x - H - 2 - w, y, col);
      }
    }
  }

  /** The pod's north wall: round windows onto the lake, with a little light and a fish now and then. */
  private portholes(g: G, r: RoomDef) {
    const y = wy(r.z0) - WALL_UP + 6;
    for (let x = wx(r.x0) + 30, i = 0; x < wx(r.x1) - 30; x += 70, i++) {
      R(g, '#6b7280', x - 1, y - 1, 20, 20); R(g, '#9ca3af', x, y, 18, 18);
      R(g, '#0c4a6e', x + 2, y + 2, 14, 14); R(g, '#075985', x + 2, y + 2, 14, 5); R(g, '#7dd3fc', x + 4, y + 4, 2, 2);
      for (const [cx, cy] of [[x + 1, y + 1], [x + 15, y + 1], [x + 1, y + 15], [x + 15, y + 15]]) R(g, '#4b5563', cx, cy, 2, 2);
      if (i % 2 === 0) { R(g, '#fbbf24', x + 9, y + 10, 4, 2); R(g, '#f59e0b', x + 13, y + 9, 2, 4); }
      else { R(g, '#bae6fd', x + 7, y + 8, 1, 1); R(g, '#bae6fd', x + 10, y + 6, 1, 1); }
    }
  }

  /** What the company put up in a room: light strip, logo on the floor, hanging plants, the neon sign. */
  private deco(g: G, r: RoomDef, s: SimState) {
    const have = s.company?.deco?.[r.id];
    if (!have?.length) return;
    const col = CO_COLORS[s.company.color] ?? CO_COLORS[0], X0 = wx(r.x0), X1 = wx(r.x1), Y0 = wy(r.z0), Y1 = wy(r.z1);
    // On a wall that stands tall the things hang on it; where the wall is low (another room behind) just above the floor.
    const wallY = r.z0 === 0 ? Y0 - WALL_UP + 8 : Y0 - 12;
    if (have.includes('lights')) {
      g.globalAlpha = 0.85;
      R(g, col, X0 + 2, Y0 + 1, X1 - X0 - 4, 2); R(g, col, X0 + 1, Y0 + 2, 2, Y1 - Y0 - 4); R(g, col, X1 - 3, Y0 + 2, 2, Y1 - Y0 - 4);
      g.globalAlpha = 0.25;
      R(g, col, X0 + 2, Y0 + 3, X1 - X0 - 4, 3);
      g.globalAlpha = 1;
    }
    if (have.includes('logo')) {
      g.globalAlpha = 0.28;
      const size = 44;
      logoMark(g, Math.round((X0 + X1) / 2 - size / 2), Math.round((Y0 + Y1) / 2 - size / 2), size, s.company.logo, col);
      g.globalAlpha = 1;
    }
    const name = s.company.name || t('co.defaultName'), w = tinyW(name) + 18, sx = Math.round((X0 + X1) / 2 - w / 2);
    if (have.includes('plants')) {
      for (let x = X0 + 24; x < X1 - 24; x += 96) {
        if (have.includes('sign') && x > sx - 16 && x < sx + w + 8) continue;
        R(g, '#9a3412', x, wallY + 2, 8, 5); R(g, '#7c2d12', x, wallY + 6, 8, 1);
        R(g, '#22c55e', x - 2, wallY - 2, 12, 5); R(g, '#16a34a', x - 3, wallY + 2, 3, 7); R(g, '#16a34a', x + 8, wallY + 3, 3, 8); R(g, '#15803d', x + 3, wallY + 6, 2, 6);
      }
    }
    if (have.includes('sign')) {
      R(g, '#0b0d0f', sx, wallY, w, 12); R(g, col, sx, wallY, w, 1); R(g, col, sx, wallY + 11, w, 1); R(g, col, sx, wallY, 1, 12); R(g, col, sx + w - 1, wallY, 1, 12);
      logoMark(g, sx + 3, wallY + 2, 8, s.company.logo, col);
      tiny(g, name, sx + 14, wallY + 4, col);
    }
  }

  /** The marked delivery zone and the roller shutter in the west wall. */
  private rampZone(g: G) {
    const rd = FIX.rampDoor, x0 = wx(0.3), x1 = wx(2.4), y0 = wy(rd.from), y1 = wy(rd.to);
    g.globalAlpha = 0.07; R(g, PAL.stripe, x0, y0, x1 - x0, y1 - y0); g.globalAlpha = 1;
    for (let x = x0; x < x1; x += 10) { R(g, PAL.stripe, x, y0, 5, 2); R(g, PAL.stripe, x, y1 - 2, 5, 2); }
    for (let y = y0; y < y1; y += 10) { R(g, PAL.stripe, x0, y, 2, 5); R(g, PAL.stripe, x1 - 2, y, 2, 5); }
  }

  /** Workbench, shop terminal, uplink cabinet, the place of the UPS and the delivery door. */
  /** The office: four desks for the team, and a break room with a rug, a sofa, a plant and the coffee bar. */
  private office(g: G) {
    // The rug of the break room, painted on the floor.
    const rx = wx(23.9), ry = wy(5.4), rw = wx(27.4) - rx, rh = wy(6.95) - ry;
    R(g, '#3b4a5e', rx, ry, rw, rh); R(g, '#4a5b72', rx + 2, ry + 2, rw - 4, rh - 4); R(g, '#3b4a5e', rx + 5, ry + 5, rw - 10, rh - 10);
    OFFICE.desks.forEach((d, i) => {
      const r = boxRect(d, 12), role = STAFF[i].id;
      this.props.push({ sortY: r.y + r.h, draw: (g2, st, now) => {
        // The person stands behind the desk, facing the room.
        const here = !!st.staff?.[role] && !away.has(role), look = STAFF_LOOK[role];
        if (here) {
          const px = wx(d.x) + 2, py = wy(d.z - 0.55) - TECH_H + 3, mood = st.crew?.m[role].mood ?? 60;
          technician(g2, px, py, 'down', 0, STAFF_COLORS[role], STAFF_VEST[role], staffHead(role), look.wear);
          // A note over the head of somebody in very good spirits, a small cloud over somebody who is not.
          const up = calmNow() ? 0 : Math.floor(now * 1.2 + i) % 2;
          if (mood >= 85) { R(g2, '#facc15', px + 15, py - 5 - up, 1, 5); R(g2, '#facc15', px + 16, py - 5 - up, 2, 1); R(g2, '#facc15', px + 13, py - 1 - up, 3, 2); }
          else if (mood < MOOD_LOW) { R(g2, '#94a3b8', px + 12, py - 4, 7, 3); R(g2, '#94a3b8', px + 14, py - 6, 4, 2); R(g2, '#60a5fa', px + 13 + up * 2, py, 1, 2); }
        }
        R(g2, 'rgba(0,0,0,0.28)', r.x, r.y + r.h - 1, r.w, 2);
        R(g2, '#8b5e34', r.x, r.y, r.w, r.h - 12); R(g2, '#a6743f', r.x, r.y, r.w, 1);
        R(g2, '#6b4524', r.x, r.y + r.h - 12, r.w, 10); R(g2, '#56371c', r.x + 3, r.y + r.h - 10, r.w - 6, 7);
        // Monitor and keyboard; the screen glows while someone works there.
        const on = here, glow = on ? (!calmNow() && Math.floor(now * 1.5 + i) % 3 === 0 ? '#60a5fa' : '#3b82f6') : '#1b2129';
        // The monitor stands on the left half of the desk, so the person beside it stays visible.
        const mx = r.x + Math.round(r.w / 2) - 20;
        R(g2, '#14181d', mx, r.y - 9, 16, 11); R(g2, glow, mx + 1, r.y - 8, 14, 8); R(g2, '#14181d', mx + 7, r.y + 2, 2, 2);
        R(g2, '#d1d5db', mx + 2, r.y + 5, 12, 2); R(g2, '#f5f5f4', r.x + r.w - 14, r.y + 4, 8, 5); R(g2, '#cbd5e1', r.x + r.w - 13, r.y + 5, 6, 1);
      } });
    });
    const c = boxRect(OFFICE.coffee, 16);
    this.props.push({ sortY: c.y + c.h, draw: (g2, _st, now) => {
      R(g2, 'rgba(0,0,0,0.28)', c.x, c.y + c.h - 1, c.w, 2);
      R(g2, '#9ca3af', c.x, c.y + 12, c.w, c.h - 12); R(g2, '#d1d5db', c.x, c.y + 12, c.w, 2); R(g2, '#6b7280', c.x + 2, c.y + 18, c.w - 4, c.h - 22);
      // The coffee machine with its lamp, and a few mugs.
      R(g2, '#1f2937', c.x + 4, c.y, 16, 14); R(g2, '#374151', c.x + 4, c.y, 16, 1); R(g2, blinkOn(now, 2) ? '#ef4444' : '#7f1d1d', c.x + 16, c.y + 3, 2, 2);
      R(g2, '#0b0d0f', c.x + 8, c.y + 8, 6, 4); R(g2, '#f5f5f4', c.x + 9, c.y + 10, 4, 3);
      for (let i = 0; i < 3; i++) { R(g2, ['#f87171', '#60a5fa', '#facc15'][i], c.x + 26 + i * 6, c.y + 9, 4, 4); R(g2, '#78350f', c.x + 27 + i * 6, c.y + 10, 2, 1); }
    } });
    const so = boxRect(OFFICE.sofa, 12);
    this.props.push({ sortY: so.y + so.h, draw: (g2) => {
      R(g2, 'rgba(0,0,0,0.28)', so.x, so.y + so.h - 1, so.w, 2);
      R(g2, '#1e3a8a', so.x, so.y, so.w, 10); R(g2, '#2563eb', so.x + 3, so.y + 9, so.w - 6, so.h - 13); R(g2, '#1e40af', so.x, so.y + 8, 4, so.h - 10); R(g2, '#1e40af', so.x + so.w - 4, so.y + 8, 4, so.h - 10);
      R(g2, '#3b82f6', so.x + 4, so.y + 9, so.w / 2 - 5, 1); R(g2, '#3b82f6', so.x + so.w / 2 + 1, so.y + 9, so.w / 2 - 5, 1);
    } });
    const pl = boxRect(OFFICE.plant, 18);
    this.props.push({ sortY: pl.y + pl.h, draw: (g2) => {
      R(g2, '#7c2d12', pl.x + 3, pl.y + 14, pl.w - 6, pl.h - 14); R(g2, '#9a3412', pl.x + 3, pl.y + 14, pl.w - 6, 1);
      R(g2, '#15803d', pl.x + 2, pl.y + 4, pl.w - 4, 11); R(g2, '#22c55e', pl.x + 4, pl.y, pl.w - 8, 8); R(g2, '#16a34a', pl.x, pl.y + 8, 4, 4); R(g2, '#16a34a', pl.x + pl.w - 4, pl.y + 6, 4, 4);
    } });
  }

  private closet(g: G, s: SimState) {
    // Roller shutter of the delivery ramp.
    const rd = FIX.rampDoor, sx = wx(0) - H, sy = wy(rd.from), sh = wy(rd.to) - sy;
    R(g, PAL.steelLo, sx, sy, WALL_T, sh);
    for (let y = sy; y < sy + sh; y += 4) R(g, PAL.steel, sx, y, WALL_T, 1);
    R(g, PAL.rack, sx - 1, sy - 2, WALL_T + 2, 2); R(g, PAL.rack, sx - 1, sy + sh, WALL_T + 2, 2);
    // The board with the bins of the parts store, on the wall above the bench.
    const b = BENCH, y0 = OY;
    frame(g, b.x, y0 - 30, b.w, 28, '#8b6f47', '#5f4a2e');
    const bins = ['#d9534f', '#f0ad4e', '#5bc0de', '#5cb85c', '#9b59b6', '#95a5a6'];
    for (let i = 0; i < 12; i++) {
      const x = b.x + 5 + (i % 6) * 15, y = y0 - 27 + Math.floor(i / 6) * 12;
      R(g, bins[i % 6], x, y, 12, 9); R(g, PAL.hole, x + 1, y + 1, 10, 3); R(g, PAL.white, x + 4, y + 6, 4, 2);
    }
    // Workbench: wooden top with an anti-static mat on a steel frame.
    R(g, 'rgba(0,0,0,0.3)', b.x - 1, b.y + b.h - 1, b.w + 2, 2);
    R(g, PAL.wood, b.x, b.y, b.w, b.h - 8); R(g, PAL.woodHi, b.x, b.y, b.w, 1); R(g, PAL.woodLo, b.x, b.y + b.h - 9, b.w, 1);
    for (let x = b.x + 24; x < b.x + b.w; x += 24) R(g, PAL.woodLo, x, b.y + 1, 1, b.h - 10);
    frame(g, b.x + 10, b.y + 5, b.w - 20, b.h - 19, PAL.mat, PAL.matLo);
    R(g, PAL.steelDk, b.x, b.y + b.h - 8, b.w, 8); R(g, PAL.steelLo, b.x, b.y + b.h - 8, b.w, 2);
    R(g, PAL.hole, b.x + 4, b.y + b.h - 5, b.w - 8, 5);
    R(g, PAL.steel, b.x + 1, b.y + b.h - 6, 3, 6); R(g, PAL.steel, b.x + b.w - 4, b.y + b.h - 6, 3, 6);
    // The trophy shelf right of the terminal: the jury's medals, drawn from the state so a new one shows at once.
    const shx = TERMINAL.x + 34, shy = OY - 26, shw = wx(7) - H - 4 - shx;
    this.props.push({ sortY: 0, draw: (g2, st) => {
      const won = (st.awards ?? []).filter((a) => a.medal > 0).slice(-12);
      if (!won.length) return;
      for (const row of [0, 1]) { R(g2, PAL.woodLo, shx, shy + 11 + row * 12, shw, 2); R(g2, PAL.wood, shx, shy + 11 + row * 12, shw, 1); }
      won.forEach((a, i) => {
        const x = shx + 2 + (i % 6) * 6, y = shy + 3 + Math.floor(i / 6) * 12, c = TROPHY[a.k === 'year' ? 4 : a.medal];
        R(g2, c, x, y, 5, 2); R(g2, c, x + 1, y + 2, 3, 1); R(g2, c, x + 2, y + 3, 1, 3); R(g2, PAL.steelDk, x + 1, y + 6, 3, 2);
        if (a.k === 'year') R(g2, '#ffffff', x + 2, y, 1, 1);
      });
    } });
    // Shop terminal: a screen on a post.
    const tm = TERMINAL, cx = tm.x + 14;
    R(g, PAL.base, cx - 3, tm.y + 24, 6, 14);
    R(g, PAL.steelDk, cx - 10, tm.y + tm.h - 8, 20, 8); R(g, PAL.steelLo, cx - 10, tm.y + tm.h - 8, 20, 1);
    frame(g, tm.x, tm.y, 28, 22, '#1b2026', PAL.hudEdge);
    R(g, PAL.screen, tm.x + 2, tm.y + 2, 24, 16);
    R(g, PAL.amber, tm.x + 4, tm.y + 4, 12, 1); R(g, LED.green, tm.x + 4, tm.y + 7, 17, 1); R(g, PAL.amber, tm.x + 4, tm.y + 10, 9, 1); R(g, LED.green, tm.x + 4, tm.y + 13, 14, 1);
    R(g, PAL.amber, tm.x + 20, tm.y + 13, 3, 2);
    R(g, PAL.steelLo, tm.x + 4, tm.y + 22, 20, 3); for (let i = 0; i < 9; i++) R(g, PAL.hole, tm.x + 5 + i * 2, tm.y + 23);
    // Uplink cabinet on the south wall, seen from above.
    const r = ROUTER;
    R(g, 'rgba(0,0,0,0.3)', r.x - 1, r.y + 2, r.w + 2, r.h);
    R(g, '#24313d', r.x, r.y, r.w, 9); R(g, '#34475a', r.x, r.y, r.w, 1); R(g, '#18212a', r.x, r.y + 9, r.w, r.h - 9);
    tiny(g, 'WAN', r.x + 3, r.y + 2, '#7fa3c2');
    for (let i = 0; i < 4; i++) R(g, i < 3 ? LED.green : LED.blue, r.x + 17 + i * 2, r.y + 4);
    for (let i = 0; i < 12; i++) R(g, PAL.hole, r.x + 2 + i * 2, r.y + 11);
    R(g, '#facc15', r.x + r.w - 3, r.y + r.h, 1, 3);
    this.ups(g, s, 'hq');
  }

  private cooler(g: G, room: RoomDef, c: Box) {
    const r = coolerRect(c);
    if (room.moon) { this.props.push({ sortY: r.y + r.h, draw: (g2, st, now) => radiator(g2, st, room, c, coolerLed(st, room.id, now)) }); return; }
    if (!onFloor(c)) {
      // The small unit of the first room hangs on the east wall.
      R(g, 'rgba(0,0,0,0.25)', r.x - 2, r.y + 2, r.w, r.h);
      R(g, PAL.white, r.x, r.y, r.w, r.h); R(g, PAL.whiteLo, r.x, r.y, 2, r.h); R(g, PAL.whiteDk, r.x, r.y + r.h - 1, r.w, 1);
      for (let y = r.y + 4; y < r.y + r.h - 8; y += 4) R(g, PAL.whiteLo, r.x + 3, y, r.w - 5, 1);
      this.props.push({ sortY: 0, draw: (g2, st, now) => R(g2, coolerLed(st, room.id, now), r.x + r.w - 4, r.y + r.h - 5, 2, 2) });
      return;
    }
    const top = r.h - 18;
    this.props.push({
      sortY: r.y + r.h, draw: (g2, st, now) => {
        const rs = st.rooms[room.id];
        R(g2, 'rgba(0,0,0,0.3)', r.x - 1, r.y + r.h - 1, r.w + 2, 2);
        R(g2, PAL.white, r.x, r.y, r.w, top); R(g2, '#ffffff', r.x, r.y, r.w, 1); R(g2, PAL.whiteLo, r.x, r.y + top - 1, r.w, 1);
        // Two fans seen from above; they turn while the unit works.
        const spin = rs && rs.coolBad !== 2 && COOL_LEVELS[rs.cool]?.cap > 0 ? Math.floor(now * 8) % 2 : 0;
        for (const fy of [r.y + Math.round(top * 0.27), r.y + Math.round(top * 0.73)]) {
          const fx = r.x + r.w / 2;
          R(g2, PAL.whiteDk, fx - 9, fy - 7, 18, 14); R(g2, PAL.whiteDk, fx - 7, fy - 9, 14, 18);
          R(g2, '#1d2228', fx - 8, fy - 6, 16, 12); R(g2, '#1d2228', fx - 6, fy - 8, 12, 16);
          if (spin) { R(g2, PAL.steelLo, fx - 1, fy - 7, 2, 14); R(g2, PAL.steelLo, fx - 7, fy - 1, 14, 2); }
          else { for (let i = -5; i <= 5; i++) { R(g2, PAL.steelLo, fx + i, fy + i, 1, 1); R(g2, PAL.steelLo, fx + i, fy - i, 1, 1); } }
          R(g2, PAL.white, fx - 1, fy - 1, 2, 2);
        }
        // Front: louvres, the temperature of the room and a state light.
        R(g2, PAL.whiteLo, r.x, r.y + top, r.w, 18); R(g2, PAL.whiteDk, r.x, r.y + r.h - 2, r.w, 2);
        for (let i = 0; i < 4; i++) R(g2, PAL.whiteDk, r.x + 3, r.y + top + 3 + i * 3, 14, 1);
        frame(g2, r.x + 20, r.y + top + 3, 13, 9, PAL.screen, PAL.whiteDk);
        if (rs) tiny(g2, String(Math.round(rs.temp)).slice(0, 2), r.x + 23, r.y + top + 5, rs.temp >= 30 ? LED.red : LED.blue);
        R(g2, coolerLed(st, room.id, now), r.x + 4, r.y + top + 14, 2, 2);
      },
    });
  }
}

function coolerLed(s: SimState, room: string, now: number): string {
  const bad = s.rooms[room]?.coolBad ?? 0, on = blinkOn(now);
  return bad === 2 ? (on ? LED.red : LED.off) : bad === 3 ? (on ? LED.amber : LED.off) : bad === 1 ? LED.amber : LED.green;
}

export { OX, OY };
