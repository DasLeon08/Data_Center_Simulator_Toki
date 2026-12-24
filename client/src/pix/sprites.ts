// The moving and loose things of the world as pixel pictures: technicians, racks, servers, crates and parts.
import { R, sprite, tiny, type G } from './draw';
import { RACK_BAY, RACK_H, RACK_U, RACK_W } from './geo';
import { LED, PAL, PWR_CABLE } from './pal';

export type Facing = 'down' | 'up' | 'left' | 'right';

// A technician with hard hat and safety vest, 14 by 20 pixels. Letters: y/Y hat, h hair, s skin, e eye, j jacket, v vest, p trousers, b boots.
const HEAD_DOWN = ['....yyyyyy....', '...yyyyyyyy...', '..yyyyyyyyyy..', '..YYYYYYYYYY..', '...hssssssh...', '...sesssses...', '...ssssssss...', '....ssssss....'];
const HEAD_UP = ['....yyyyyy....', '...yyyyyyyy...', '..yyyyyyyyyy..', '..YYYYYYYYYY..', '...hhhhhhhh...', '...hhhhhhhh...', '...shhhhhhs...', '....ssssss....'];
const HEAD_SIDE = ['....yyyyyy....', '...yyyyyyyy...', '...yyyyyyyyyY.', '...YYYYYYYYYY.', '...hhhsssss...', '...hhssssse...', '...hhssssss...', '....hsssss....'];
const BODY_DOWN = ['..jjjjjjjjjj..', '.jjjvjjjjvjjj.', '.jjjvjjjjvjjj.', '.sjjvvvvvvjjs.', '.sjjjjjjjjjjs.', '..jjjjjjjjjj..', '...pppppppp...', '...pppppppp...'];
const BODY_UP = ['..jjjjjjjjjj..', '.jjjvjjjjvjjj.', '.jjjvvvvvvjjj.', '.sjjvjjjjvjjs.', '.sjjvvvvvvjjs.', '..jjjjjjjjjj..', '...pppppppp...', '...pppppppp...'];
const BODY_SIDE = ['...jjjjjjj....', '..jjjjjjjjj...', '..jjjvvjjjj...', '..jjjvvjjjss..', '..jjjvvjjj....', '..jjjjjjjj....', '...pppppp.....', '...pppppp.....'];
// The same with arms up, for photos: waving with one, cheering with both, and arms folded.
const BODY_POSE: Record<string, string[]> = {
  wave: ['..jjjjjjjjjjj.', '.jjjvjjjjvjjj.', '.jjjvjjjjvj...', '.sjjvvvvvvj...', '.sjjjjjjjjj...', '..jjjjjjjjj...', '...pppppppp...', '...pppppppp...'],
  cheer: ['.jjjjjjjjjjjj.', '.jjjvjjjjvjjj.', '...jvjjjjvj...', '...jvvvvvvj...', '...jjjjjjjj...', '...jjjjjjjj...', '...pppppppp...', '...pppppppp...'],
  folded: ['..jjjjjjjjjj..', '.jjjvjjjjvjjj.', '.jjjvjjjjvjjj.', '.jJJJJJJJJJJj.', '.jssJJJJJJssj.', '..jjjjjjjjjj..', '...pppppppp...', '...pppppppp...'],
};
// Legs: standing, and the two steps of the walk.
const LEGS = [
  ['...ppp..ppp...', '...ppp..ppp...', '...ppp..ppp...', '..bbbb..bbbb..'],
  ['...ppp..ppp...', '...ppp..ppp...', '...ppp..bbbb..', '..bbbb........'],
  ['...ppp..ppp...', '...ppp..ppp...', '..bbbb..ppp...', '........bbbb..'],
];
const LEGS_SIDE = [
  ['...ppppp......', '...ppppp......', '...ppppp......', '...bbbbbb.....'],
  ['...pppppp.....', '..ppp..ppp....', '.ppp....ppp...', '.bbb....bbbb..'],
  ['...ppppp......', '...ppppp......', '....pppp......', '....bbbbb.....'],
];
export const TECH_W = 14, TECH_H = 20;

/** What a figure wears on the head instead of the hard hat: the four top rows of the head, and their colours. */
export const HEADWEAR: Record<string, { rows?: string[]; side?: string[]; pal: Record<string, string> }> = {
  helmet: { pal: {} },
  helmetW: { pal: { y: '#eef2f6', Y: '#b8c2cc' } },
  hair: { rows: ['..............', '....hhhhhh....', '...hhhhhhhh...', '...hhhhhhhh...'], pal: {} },
  cap: { rows: ['..............', '....cccccc....', '...cccccccc...', '..CCCCCCCCCC..'], side: ['..............', '....cccccc....', '...cccccccc...', '...ccccccccCCC'], pal: { c: '#1d4ed8', C: '#1e3a8a' } },
  beanie: { rows: ['......ww......', '....wwwwww....', '...wwwwwwww...', '...WWWWWWWW...'], pal: { w: '#be123c', W: '#f5f5f4' } },
  headset: { rows: ['....hhhhhh....', '...kkkkkkkk...', '..khhhhhhhhk..', '..KKhhhhhhKK..'], side: ['....hhhhhh....', '...hhkkkhhh...', '...hhhhkhhh...', '...hhhKKKhh...'], pal: { k: '#9ca3af', K: '#27272a' } },
  party: { rows: ['......uu......', '.....mmmm.....', '....nnnnnn....', '...mmmmmmmm...'], pal: { u: '#fde047', m: '#a855f7', n: '#f0abfc' } },
  crown: { rows: ['...g..gg..g...', '...gggggggg...', '...gGggGggGg..', '...hhhhhhhh...'], side: ['...g..gg..g...', '...gggggggg...', '...gGggGggg...', '...hhhhhhhh...'], pal: { g: '#facc15', G: '#dc2626' } },
};

/** What people put on for a holiday (see feasts.ts); like the heads of the story nobody can choose these. */
export const FEAST_HATS: typeof HEADWEAR = {
  santa: { rows: ['.....rrrrww...', '....rrrrrrww..', '...rrrrrrrr...', '..wwwwwwwwww..'], side: ['.wwrrrr.......', '.wwrrrrrr.....', '...rrrrrrrr...', '..wwwwwwwwww..'], pal: { r: '#dc2626', w: '#f8fafc' } },
  witch: { rows: ['......kk......', '.....kkkk.....', '....oooooo....', '.kkkkkkkkkkkk.'], pal: { k: '#312e81', o: '#f97316' } },
  bunny: { rows: ['...uu....uu...', '...ui....iu...', '...ui....iu...', '...uuuuuuuu...'], side: ['....uu........', '....uiu.......', '....uiu.......', '...uuuuuuuu...'], pal: { u: '#f1f5f9', i: '#f9a8d4' } },
  swiss: { rows: ['......ww......', '....rrwwrr....', '...rwwwwwwr...', '...rrrwwrrr...'], pal: { r: '#dc2626', w: '#f8fafc' } },
  prop: { rows: ['..aaaaabbbbb..', '......yy......', '....bbyyrr....', '...bbbyyrrr...'], pal: { a: '#ef4444', b: '#3b82f6', y: '#facc15', r: '#22c55e' } },
};
export const FEAST_HAT: Record<string, string> = { newyear: 'party', pi: 'party', fools: 'prop', easter: 'bunny', admin: 'crown', swiss: 'swiss', halloween: 'witch', samichlaus: 'santa', xmas: 'santa' };

/** Heads of two people from the story of the career, hair colour included; nobody can choose these for themselves. */
const CREW: typeof HEADWEAR = {
  nina: { rows: ['....hhhhhh....', '...hhhhhhhh...', '..hhhhhhhhhh..', '..hhhhhhhhhh..'], side: ['....hhhhhh....', '...hhhhhhhh...', '...hhhhhhhh...', '...hhhhhhhh...'], pal: { h: '#18181b' } },
  jonas: { rows: ['...h.hh..h....', '..hhhhhhhhhh..', '.hhhhhhhhhhhh.', '..hhhhhhhhhh..'], side: ['...h.hh.h.....', '..hhhhhhhhh...', '..hhhhhhhhhh..', '..hhhhhhhhh...'], pal: { h: '#e7e5e4' } },
  ruth: { rows: ['.....hhhh.....', '....hhhhhh....', '...hhhhhhhh...', '..hhhhhhhhhh..'], side: ['...hhhh.......', '...hhhhhhh....', '...hhhhhhhh...', '...hhhhhhhh...'], pal: { h: '#d6d3d1' } },
  noa: { rows: ['..h.hhhhh.h...', '..hhhhhhhhhh..', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.'], side: ['...hhhhh.h....', '..hhhhhhhhh...', '..hhhhhhhhhh..', '..hhhhhhhhh...'], pal: { h: '#7c4a21' } },
  kolb: { rows: ['..............', '....hhhhhh....', '...hhhhhhhh...', '...hhhhhhhh...'], pal: { h: '#57534e' } },
  kim: { rows: ['....hhhhhh....', '...hhhhhhhh...', '..hhhhhhhhhh..', '..hhhhhhhhhh..'], side: ['....hhhhhh....', '...hhhhhhhh...', '...hhhhhhhhh..', '...hhhhhhhh...'], pal: { h: '#0ea5e9' } },
  vale: { rows: ['....hhhhhh....', '...hhhhhhhh...', '..hhhhhhhhhh..', '..hhhhhhhhhh..'], side: ['....hhhhhh....', '...hhhhhhhh...', '...hhhhhhhh...', '...hhhhhhhh...'], pal: { h: '#8f2323' } },
};

/** Paints a technician; `x`, `y` is the top left corner. `step` is 0 standing, 1 or 2 walking. `head` and `wear`
 *  dress the figure (see look.ts): a hard hat and the safety vest unless said otherwise. */
export function technician(g: G, x: number, y: number, facing: Facing, step: number, jacket: string, vest: string = PAL.vest, head = 'helmet', wear = 'vest', air = 0, pose = '') {
  if (wear === 'suit') { astronaut(g, x, y, facing, step, jacket, air); return; }
  const coat = wear === 'coat', hw = HEADWEAR[head] ?? CREW[head] ?? FEAST_HATS[head] ?? HEADWEAR.helmet;
  const pal: Record<string, string> = { J: 'rgba(0,0,0,0.28)', y: PAL.hat, Y: PAL.hatLo, h: PAL.hair, s: PAL.skin, e: PAL.boots, j: coat ? '#f1f5f9' : jacket, v: wear === 'vest' ? vest : coat ? '#cbd5e1' : jacket, p: PAL.pants, b: PAL.boots, ...hw.pal };
  const side = facing === 'left' || facing === 'right', flip = facing === 'left';
  // A soft shadow under the feet.
  R(g, 'rgba(0,0,0,0.28)', x + 2, y + TECH_H - 1 + air, 10, 2);
  R(g, 'rgba(0,0,0,0.28)', x + 3, y + TECH_H + 1 + air, 8, 1);
  // The body bobs by a pixel on every step.
  const bob = step ? 1 : 0;
  const face = side ? HEAD_SIDE : facing === 'up' ? HEAD_UP : HEAD_DOWN;
  const top = hw.rows ? (side ? hw.side ?? hw.rows : hw.rows) : face.slice(0, 4);
  sprite(g, [...top, ...face.slice(4)], x, y + bob, pal, flip);
  const arms = facing === 'down' ? BODY_POSE[pose] : undefined;
  if (arms && pose === 'folded') sprite(g, BODY_DOWN, x, y + 8 + bob, pal);
  sprite(g, side ? BODY_SIDE : facing === 'up' ? BODY_UP : arms ?? BODY_DOWN, x, y + 8 + bob, pal, flip);
  if (arms && pose !== 'folded') for (const ax of pose === 'cheer' ? [0, 12] : [12]) { R(g, pal.j, x + ax, y + 3, 2, 6); R(g, PAL.skin, x + ax, y + 1, 2, 2); }
  // A tie down the front, and the lab coat's open front, when facing forward.
  if (facing === 'down' && wear === 'tie') { R(g, '#b91c1c', x + 6, y + 9 + bob, 2, 1); R(g, '#dc2626', x + 6, y + 10 + bob, 2, 3); }
  if (facing === 'down' && coat) R(g, jacket, x + 6, y + 9 + bob, 2, 5);
  // The headset's microphone: a grey arm from the ear piece round to the mouth, with a dark tip.
  if (head === 'headset' && facing !== 'up') {
    const { k, K } = HEADWEAR.headset.pal, X = (c: number) => x + (flip ? 13 - c : c);
    if (side) { R(g, k, X(6), y + 4 + bob, 1, 2); R(g, k, Math.min(X(7), X(8)), y + 6 + bob, 2, 1); R(g, K, X(9), y + 6 + bob); }
    else { R(g, k, x + 2, y + 4 + bob, 1, 2); R(g, k, x + 3, y + 6 + bob); R(g, K, x + 4, y + 6 + bob); }
  }
  sprite(g, (side ? LEGS_SIDE : LEGS)[step], x, y + 16, pal, flip);
}

/** The figure in a spacesuit: white all over, stripes in the player's colour, a golden visor and a pack on the back.
 *  `air`: how many pixels it is above the ground; the shadow stays below. */
function astronaut(g: G, x: number, y: number, facing: Facing, step: number, color: string, air: number) {
  const side = facing === 'left' || facing === 'right', flip = facing === 'left', X = (c: number, w: number) => x + (flip ? 14 - c - w : c);
  R(g, 'rgba(0,0,0,0.3)', x + 2 + Math.min(2, air >> 1), y + TECH_H - 1 + air, 10 - Math.min(4, air), 2);
  const pal: Record<string, string> = { j: '#e5e7eb', v: color, p: '#cbd5e1', b: '#64748b', s: '#94a3b8' };
  // The pack: behind the body, or in full view from the back.
  if (side) R(g, '#9aa5b1', X(0, 3), y + 9, 3, 7);
  sprite(g, side ? BODY_SIDE : facing === 'up' ? BODY_UP : BODY_DOWN, x, y + 8, pal, flip);
  if (facing === 'up') { R(g, '#9aa5b1', x + 3, y + 8, 8, 8); R(g, '#7b8794', x + 3, y + 15, 8, 1); R(g, color, x + 5, y + 10, 4, 2); }
  // A round helmet with a visor on the side one looks to.
  R(g, '#f1f5f9', x + 4, y - 1, 6, 1); R(g, '#f1f5f9', x + 3, y, 8, 1); R(g, '#f1f5f9', x + 2, y + 1, 10, 6); R(g, '#cbd5e1', x + 3, y + 7, 8, 1);
  if (facing === 'down') { R(g, '#b45309', x + 3, y + 2, 8, 4); R(g, '#fbbf24', x + 3, y + 2, 8, 1); R(g, '#fef3c7', x + 4, y + 3, 2, 1); }
  else if (side) { R(g, '#b45309', X(7, 5), y + 2, 5, 4); R(g, '#fbbf24', X(7, 5), y + 2, 5, 1); R(g, '#fef3c7', X(9, 2), y + 3, 2, 1); }
  else R(g, '#cbd5e1', x + 4, y + 3, 6, 2);
  sprite(g, (side ? LEGS_SIDE : LEGS)[step], x, y + 16, pal, flip);
}

export interface Carry { kind: 'server' | 'crate' | 'part' | 'switch' | 'cable'; units?: number; color?: string }

/** What a technician carries, painted in front of the body (or behind it when the back is turned). */
export function carried(g: G, x: number, y: number, facing: Facing, c: Carry) {
  const cx = facing === 'left' ? x - 3 : facing === 'right' ? x + 5 : x + 1;
  const cy = y + (facing === 'up' ? 8 : 10);
  if (c.kind === 'server') {
    const h = 2 + (c.units ?? 1);
    R(g, PAL.srv, cx, cy, 12, h); R(g, PAL.srvHi, cx, cy, 12, 1); R(g, PAL.ear, cx, cy, 1, h); R(g, PAL.ear, cx + 11, cy, 1, h); R(g, LED.green, cx + 9, cy + 1);
  } else if (c.kind === 'crate') {
    R(g, PAL.wood, cx + 1, cy - 3, 10, 3); R(g, PAL.woodLo, cx + 1, cy, 10, 6); R(g, PAL.woodHi, cx + 1, cy - 3, 10, 1); R(g, PAL.white, cx + 4, cy + 2, 4, 2);
  } else if (c.kind === 'switch') {
    R(g, PAL.sw, cx, cy, 12, 3); R(g, PAL.swHi, cx, cy, 12, 1); for (let i = 0; i < 4; i++) R(g, PAL.hole, cx + 2 + i * 2, cy + 1);
  } else if (c.kind === 'part') {
    R(g, PAL.card, cx + 3, cy - 1, 7, 5); R(g, PAL.cardLo, cx + 3, cy + 3, 7, 1); R(g, PAL.white, cx + 5, cy, 3, 2);
  } else {
    // The plug of a cable in the hand.
    const hx = facing === 'left' ? x - 1 : facing === 'right' ? x + 12 : x + 12;
    R(g, c.color ?? PAL.white, hx, y + 11, 2, 3); R(g, PAL.white, hx, y + 10, 2, 1);
  }
}

/** Where the hand of a technician is, for the cable that hangs from it. */
export function handAt(x: number, y: number, facing: Facing): [number, number] {
  return [facing === 'left' ? x : x + 13, y + 11];
}

export interface RackDevice {
  /** Lowest unit (1 is the bottom) and height in units. */
  u: number; n: number;
  sw: boolean;
  /** Status lights, left to right. */
  leds: string[];
  /** Colour of the network cable in the device, if any; whether a power cable is in. */
  net: string | null; pwr: boolean;
  /** Switch: colours of the plugged ports, in order. */
  ports?: string[];
  /** Graphics cards in a server: they show as green slits in front of the drive bays. */
  gpu?: number;
}
/** `liq`: the rack has direct liquid cooling (blue hoses over the top). */
export interface RackLook { label: string; front: boolean; lamp: string; devices: RackDevice[]; bundle: string[]; liq?: boolean; /** GPU bridge */ cluster?: boolean }

/** Paints a rack as seen in the world: its top, and below it the side facing the viewer with every device in its unit. */
/** A quantum computer on a rack place: a white cryostat on a dark base, a window onto the golden stages inside,
 *  and a lamp: blue when cold, amber while cooling down, red when it has warmed up without power. */
export interface QpuLook { cold: number; powered: boolean; run: boolean; blink: boolean }
export function qpu(g: G, x: number, y: number, k: QpuLook) {
  // Shadow and the dark base cabinet with the cryo plant.
  R(g, 'rgba(0,0,0,.28)', x + 1, y + 49, 24, 3);
  R(g, '#22272e', x + 1, y + 36, 24, 14); R(g, '#2e353d', x + 1, y + 36, 24, 1);
  for (let i = 0; i < 4; i++) R(g, '#161a1f', x + 4 + i * 5, y + 41, 3, 6);
  // The cryostat: a white cylinder with a highlight and a darker lid.
  R(g, '#d7dde3', x + 4, y + 6, 18, 31); R(g, '#f1f4f7', x + 6, y + 6, 2, 31); R(g, '#aab4be', x + 20, y + 6, 2, 31);
  R(g, '#8d98a3', x + 3, y + 3, 20, 4); R(g, '#b8c1ca', x + 4, y + 3, 18, 1);
  // A window onto the "chandelier": golden stages, brighter while it computes.
  R(g, '#0d141c', x + 8, y + 12, 10, 20);
  const gold = k.run ? '#f5cf5a' : '#b48a2c';
  for (let i = 0; i < 4; i++) { R(g, gold, x + 9 + (i % 2), y + 14 + i * 5, 8 - (i % 2) * 2, 1); }
  R(g, gold, x + 12, y + 13, 2, 18);
  if (k.cold >= 1 && k.powered) { g.globalAlpha = 0.25; R(g, '#7dd3fc', x + 8, y + 12, 10, 20); g.globalAlpha = 1; }
  // Status lamp on the lid.
  const lamp = !k.powered && k.cold < 1 ? (k.blink ? '#ef4444' : '#7f1d1d') : k.cold < 1 ? (k.blink ? '#f59e0b' : '#78350f') : '#38bdf8';
  R(g, '#0b0d0f', x + 11, y, 4, 3); R(g, lamp, x + 12, y + 1, 2, 1);
  // How far it has cooled down, as a bar on the base.
  R(g, '#0b0d0f', x + 4, y + 38, 18, 2); R(g, k.cold >= 1 ? '#38bdf8' : '#f59e0b', x + 4, y + 38, Math.round(18 * Math.min(1, k.cold)), 2);
}

export function rack(g: G, x: number, y: number, k: RackLook) {
  R(g, 'rgba(0,0,0,0.3)', x - 1, y + RACK_H - 1, RACK_W + 2, 2);
  // Top.
  R(g, PAL.rackTop, x, y, RACK_W, 8); R(g, PAL.rackTopHi, x, y, RACK_W, 1);
  if (!k.front) R(g, PAL.rail, x + 1, y + 1, RACK_W - 2, 1);
  tiny(g, k.label, x + 2, y + 2, PAL.dim);
  R(g, PAL.hole, x + RACK_W - 5, y + 2, 4, 4); R(g, k.lamp, x + RACK_W - 4, y + 3, 2, 2);
  // Frame and bay.
  R(g, PAL.rack, x, y + 8, RACK_W, RACK_H - 8); R(g, PAL.rackHi, x, y + 8, RACK_W, 1); R(g, PAL.rackHi, x, y + 8, 1, RACK_H - 9);
  R(g, PAL.hole, x + 2, y + RACK_BAY, 20, 20 * RACK_U);
  // An empty bay shows its rails and a hint of the units, so the rack does not read as a black hole.
  for (let u = 0; u < 20; u += 2) R(g, '#10141a', x + 3, y + RACK_BAY + u * RACK_U + 1, 18, 1);
  R(g, PAL.steelDk, x + 2, y + RACK_BAY, 1, 20 * RACK_U); R(g, PAL.steelDk, x + 21, y + RACK_BAY, 1, 20 * RACK_U);
  R(g, PAL.hole, x + 1, y + RACK_H - 1, 3, 1); R(g, PAL.hole, x + RACK_W - 4, y + RACK_H - 1, 3, 1);
  for (const d of k.devices) {
    const h = d.n * RACK_U, yy = y + RACK_BAY + (20 - (d.u - 1) - d.n) * RACK_U, ix = x + 2;
    if (d.sw) {
      R(g, PAL.sw, ix, yy, 20, h); R(g, PAL.swHi, ix, yy, 20, 1);
      const ports = d.ports ?? [];
      for (let i = 0; i < 12; i++) R(g, ports[i] ?? PAL.hole, ix + 1 + i, yy + 1);
      R(g, d.leds[0], ix + 15, yy + 1); R(g, d.leds[1], ix + 17, yy + 1);
    } else if (k.front) {
      R(g, PAL.srv, ix, yy, 20, h); R(g, PAL.srvHi, ix, yy, 20, 1);
      R(g, PAL.ear, ix, yy, 1, h); R(g, PAL.ear, ix + 19, yy, 1, h);
      if (d.gpu) {
        R(g, '#123222', ix + 2, yy + 1, 8, h - 1);
        for (let i = 0; i < Math.min(4, d.gpu); i++) R(g, '#3ddc84', ix + 3 + i * 2, yy + 1, 1, Math.max(1, h - 2));
      } else for (let r = 1; r < h; r += 2) for (let i = 0; i < 4; i++) R(g, PAL.bay, ix + 2 + i * 2, yy + r);
      for (let r = 3; r < h; r += 2) R(g, PAL.srvLo, ix + 11, yy + r, 7, 1);
      d.leds.forEach((c, i) => { if (c !== LED.off || i < 2) R(g, c, ix + 12 + i * 2, yy + 1); });
    } else {
      // The back of a server: fans, the power supply and its lights.
      R(g, PAL.rear, ix, yy, 20, h); R(g, PAL.rearHi, ix, yy, 20, 1);
      for (let r = 1; r < h; r += 2) for (let i = 0; i < 4; i++) R(g, PAL.hole, ix + 2 + i * 3, yy + r);
      for (let i = 0; i < Math.min(4, d.gpu ?? 0); i++) R(g, '#2a9d5c', ix + 2 + i * 3, yy + 1, 2, 1);
      R(g, PAL.srvLo, ix + 14, yy + 1, 5, h - 1);
      R(g, d.leds[0], ix + 15, yy + 1);
      if (d.leds[2] !== LED.off) R(g, d.leds[2], ix + 17, yy + 1);
    }
    if (d.pwr) R(g, PWR_CABLE, x + 1, yy + h - 1);
    if (d.net) R(g, d.net, x + 22, yy, 1, h);
  }
  // Cables that leave the rack run up the right rail and over the top.
  k.bundle.slice(0, 2).forEach((c, i) => R(g, c, x + 21 + i, y, 1, RACK_BAY + 1));
  // Liquid cooling: a supply and a return hose over the top and down the left rail.
  // GPU bridge: an orange link strip down the right rail.
  if (k.cluster) for (let i = 0; i < RACK_BAY - 4; i += 3) R(g, i % 6 ? '#f97316' : '#fdba74', x + 19, y + 4 + i, 1, 2);
  if (k.liq) {
    // Turquoise, so they never look like network cables: a manifold box on top and two hoses down the left rail.
    R(g, '#0e7490', x + 3, y + 1, 10, 3); R(g, '#22d3ee', x + 3, y + 1, 10, 1); R(g, '#67e8f9', x + 11, y + 2, 1, 1);
    R(g, '#22d3ee', x + 1, y + 2, 1, RACK_BAY - 2); R(g, '#0e7490', x + 2, y + 3, 1, RACK_BAY - 3);
  }
}

/** A delivery crate. `x`, `y` is the top left corner of its 22 by 24 picture. */
export function crate(g: G, x: number, y: number) {
  R(g, 'rgba(0,0,0,0.3)', x, y + 23, 22, 2);
  R(g, PAL.wood, x, y, 22, 10); R(g, PAL.woodHi, x, y, 22, 1); R(g, PAL.woodLo, x + 10, y + 1, 2, 9);
  R(g, PAL.woodLo, x, y + 10, 22, 14); R(g, PAL.wood, x + 1, y + 13, 20, 1); R(g, PAL.wood, x + 1, y + 20, 20, 1);
  R(g, PAL.white, x + 7, y + 15, 8, 4); R(g, PAL.whiteDk, x + 8, y + 16, 6, 1);
}

/** A loose part in its small box, or a switch lying flat. */
export function part(g: G, x: number, y: number, flat: boolean) {
  if (flat) {
    R(g, 'rgba(0,0,0,0.3)', x, y + 9, 20, 2);
    R(g, PAL.sw, x, y, 20, 7); R(g, PAL.swHi, x, y, 20, 1); R(g, '#16293a', x, y + 7, 20, 3);
    for (let i = 0; i < 7; i++) R(g, PAL.hole, x + 2 + i * 2, y + 8);
    R(g, LED.greenDim, x + 17, y + 8);
    return;
  }
  R(g, 'rgba(0,0,0,0.3)', x, y + 10, 12, 2);
  R(g, PAL.card, x, y, 12, 6); R(g, PAL.woodHi, x, y, 12, 1); R(g, PAL.cardLo, x + 5, y + 1, 2, 5);
  R(g, PAL.cardLo, x, y + 6, 12, 5); R(g, PAL.white, x + 3, y + 7, 6, 3);
}

/** A server out of its rack, lying on the floor or the bench: seen from above, front towards the viewer. */
export function looseServer(g: G, x: number, y: number, units: number, leds: string[]) {
  const f = units * 2;
  R(g, 'rgba(0,0,0,0.3)', x, y + 25 + f, 20, 2);
  R(g, PAL.srvHi, x, y, 20, 26); R(g, '#5b6570', x, y, 20, 1);
  R(g, PAL.srv, x + 2, y + 3, 16, 9); R(g, PAL.srvLo, x + 3, y + 4, 4, 3); R(g, PAL.srvLo, x + 9, y + 4, 4, 3);
  for (let i = 0; i < 3; i++) R(g, PAL.srv, x + 3 + i * 5, y + 16, 4, 6);
  R(g, PAL.ear, x, y + 24, 1, 2); R(g, PAL.ear, x + 19, y + 24, 1, 2);
  R(g, PAL.srv, x, y + 26, 20, f); R(g, PAL.srvLo, x, y + 25 + f, 20, 1);
  for (let r = 0; r < f; r += 2) for (let i = 0; i < 4; i++) R(g, PAL.bay, x + 2 + i * 2, y + 26 + r);
  leds.forEach((c, i) => R(g, c, x + 12 + i * 2, y + 26));
}

/** The arrow of the tutorial: points down at a spot, or along a direction at the edge of the screen. */
const ARROW = ['..#####..', '..#aaa#..', '..#aaa#..', '###aaa###', '#aaaaaaa#', '.#aaaaa#.', '..#aaa#..', '...#a#...', '....#....'];
export function arrow(g: G, cx: number, y: number, dir: 'down' | 'up' | 'left' | 'right' = 'down') {
  const pal = { '#': '#04121d', a: '#38bdf8' };
  if (dir === 'down') return sprite(g, ARROW, cx - 4, y, pal);
  if (dir === 'up') return sprite(g, [...ARROW].reverse(), cx - 4, y, pal);
  // Turned by a quarter: columns become rows.
  const rows = ARROW[0].split('').map((_, i) => ARROW.map((r) => r[i]).join(''));
  sprite(g, dir === 'right' ? rows.map((r) => r) : rows.map((r) => [...r].reverse().join('')), cx - 4, y, pal);
}

// A small service robot on tracks, 14 by 16 pixels. Letters: w/W shell, k dark, s steel, v visor, c eye, h hazard band.
const BOT_DOWN = ['....kkkkkk....', '...kssssssk...', '...kvcvvcvk...', '...kvvvvvvk...', '....kkkkkk....', '..wwwwwwwwww..', '.kwwwwwwwwwwk.', '.kwWWWWWWWWwk.', '.khkhkhkhkhkk.', '..WWWWWWWWWW..'];
const BOT_UP = ['....kkkkkk....', '...kssssssk...', '...kssssssk...', '...kskkkkskk..', '....kkkkkk....', '..wwwwwwwwww..', '.kwwwkkkkwwwk.', '.kwWWWWWWWWwk.', '.khkhkhkhkhkk.', '..WWWWWWWWWW..'];
const BOT_SIDE = ['....kkkkkk....', '...ksssssk....', '...ksvvvvck...', '...ksvvvvvk...', '....kkkkkk....', '..wwwwwwwww...', '.kwwwwwwwwwk..', '.kwWWWWWWWWk..', '.khkhkhkhkhk..', '..WWWWWWWWW...'];
export const BOT_W = 14, BOT_H = 16;

/** What a robot looks like right now. `phase` turns the tracks, `work` waves the arm, `on` lights the eyes. */
export interface BotLook { facing: Facing; phase: number; work: boolean; part: boolean; on: boolean; blink: boolean }

/** Paints a service robot; `x`, `y` is the top left corner. */
export function robot(g: G, x: number, y: number, k: BotLook) {
  const side = k.facing === 'left' || k.facing === 'right', flip = k.facing === 'left';
  const pal = { w: PAL.white, W: PAL.whiteLo, k: PAL.boots, s: PAL.steel, v: PAL.screen, c: k.on ? '#22d3ee' : PAL.steelDk, h: PAL.stripe };
  R(g, 'rgba(0,0,0,0.3)', x + 1, y + BOT_H - 2, 12, 2);
  // The antenna with its lamp, which blinks while the robot is busy.
  R(g, PAL.steelDk, x + 6, y - 2, 1, 3);
  R(g, k.blink ? LED.amber : k.on ? LED.greenDim : LED.off, x + 6, y - 3, 2, 1);
  sprite(g, side ? BOT_SIDE : k.facing === 'up' ? BOT_UP : BOT_DOWN, x, y, pal, flip);
  // Tracks: dark belts with marks that run along while the robot drives.
  const tw = side ? 11 : 12, tx = side && flip ? x + 2 : x + 1;
  R(g, PAL.boots, tx, y + 10, tw, 4); R(g, PAL.steelDk, tx + 1, y + 11, tw - 2, 2);
  for (let i = 0; i < tw - 2; i += 3) R(g, PAL.boots, tx + 1 + ((i + Math.floor(k.phase)) % (tw - 2)), y + 11, 1, 2);
  // A spare part, held in front of the body (behind it when the robot drives away).
  if (k.part && !k.work && k.facing !== 'up') {
    const px = k.facing === 'left' ? x + 1 : k.facing === 'right' ? x + 7 : x + 4;
    R(g, PAL.card, px, y + 6, 6, 4); R(g, PAL.cardLo, px, y + 9, 6, 1); R(g, PAL.white, px + 2, y + 7, 2, 1);
  }
  // The arm: folded at the side, or reaching into the rack with a spark at the tool.
  if (k.work) {
    const reach = Math.floor(k.phase * 4) % 2;
    if (k.facing === 'up') { R(g, PAL.steel, x + 11, y - 2 - reach, 2, 9); R(g, LED.amber, x + 11, y - 3 - reach, 2, 1); }
    else { R(g, PAL.steel, x + 11, y + 6, 2, 6 + reach); R(g, LED.amber, x + 11, y + 12 + reach, 2, 1); }
    if (reach) R(g, PAL.white, x + 12, k.facing === 'up' ? y - 5 : y + 14, 1, 1);
  } else if (!side) R(g, PAL.steelDk, x + 12, y + 6, 1, 4);
}
