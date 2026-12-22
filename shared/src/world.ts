// Static layout of the two data centers. Units are metres; x points east, z south, y up.
// Both sites share one floor plan: the second data center lies far to the east, out of sight of the first.
import { PARTS } from './catalog';
import type { RoomId, SiteId, SimState } from './types';

export const RACK = { w: 0.6, d: 1.0, h: 2.0, units: 20, u0: 0.14, uh: 0.09 };
export const CEILING = 3;

export interface SlotDef { x: number; z: number; dir: 0 | 2 }
export interface RoomDef {
  id: RoomId;
  site: SiteId;
  x0: number; z0: number; x1: number; z1: number;
  price: number;
  /** Rent per day. */
  rent: number;
  /** Heat capacity in watt-minutes per degree. */
  cth: number;
  /** Passive heat loss in watts per degree above ambient. */
  loss: number;
  maxCool: number;
  slots: SlotDef[];
  /** Cooling unit boxes: centre and half extents. */
  coolers: Box[];
  /** The AI campus: its own power line with a built-in UPS (no power cuts), racks that come with the largest
   *  power strip and liquid cooling, and only AI services. */
  campus?: boolean;
  /** The office: no racks, but desks for the team and a break room. */
  office?: boolean;
  /** Under water: the lake cools it for free, parts fail far less, and only robots swap broken parts. */
  water?: boolean;
  /** On Mars: a cold desert next to a colony that lives off these servers (see mars.ts). */
  mars?: boolean;
  /** On the moon: no grid, no air and a long way for every signal (see moon.ts). */
  moon?: boolean;
}
export interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number }

function row(x0: number, z: number, n: number, dir: 0 | 2, step = 0.65): SlotDef[] {
  return Array.from({ length: n }, (_, i) => ({ x: +(x0 + i * step).toFixed(2), z, dir }));
}

export const ROOMS: RoomDef[] = [
  {
    id: 'closet', site: 'hq', x0: 0, z0: 0, x1: 7, z1: 7, price: 0, rent: 60, cth: 420, loss: 45, maxCool: 2,
    slots: row(4.6, 6.45, 2, 2),
    coolers: [{ x: 6.82, y: 2.0, z: 1.3, hx: 0.14, hy: 0.28, hz: 0.5 }],
  },
  {
    id: 'roomA', site: 'hq', x0: 7, z0: 0, x1: 18, z1: 7, price: 8000, rent: 320, cth: 950, loss: 80, maxCool: 3,
    slots: [...row(9.2, 0.6, 5, 0), ...row(9.2, 6.4, 5, 2)],
    coolers: [{ x: 17.45, y: 0.95, z: 2.2, hx: 0.45, hy: 0.95, hz: 0.7 }],
  },
  {
    id: 'roomB', site: 'hq', x0: 0, z0: 7, x1: 11, z1: 17, price: 32000, rent: 800, cth: 1600, loss: 120, maxCool: 4,
    slots: [...row(4.2, 7.6, 8, 0), ...row(4.2, 16.4, 8, 2)],
    coolers: [{ x: 0.55, y: 0.95, z: 12, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  {
    id: 'hall', site: 'hq', x0: 11, z0: 7, x1: 29, z1: 21, price: 120000, rent: 2200, cth: 4200, loss: 260, maxCool: 5,
    slots: [...row(15.5, 10, 8, 0), ...row(15.5, 14, 8, 2), ...row(15.5, 15.1, 8, 0), ...row(15.5, 19.5, 8, 2)],
    coolers: [
      { x: 28.45, y: 0.95, z: 10, hx: 0.45, hy: 0.95, hz: 0.9 },
      { x: 28.45, y: 0.95, z: 17, hx: 0.45, hy: 0.95, hz: 0.9 },
    ],
  },
  // The second data center: bought with a fiber line to the first one.
  {
    id: 'dc2', site: 'dc2', x0: 46, z0: 0, x1: 60, z1: 9, price: 80000, rent: 1200, cth: 1600, loss: 120, maxCool: 5,
    slots: [...row(50.5, 0.6, 8, 0), ...row(50.5, 8.4, 8, 2)],
    coolers: [{ x: 59.45, y: 0.95, z: 4.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  {
    id: 'dc2hall', site: 'dc2', x0: 46, z0: 9, x1: 60, z1: 21, price: 150000, rent: 2400, cth: 3600, loss: 230, maxCool: 5,
    slots: [...row(48.5, 11.5, 8, 0), ...row(48.5, 15, 8, 2), ...row(48.5, 16.1, 8, 0), ...row(48.5, 19.9, 8, 2)],
    coolers: [
      { x: 59.45, y: 0.95, z: 12.5, hx: 0.45, hy: 0.95, hz: 0.9 },
      { x: 59.45, y: 0.95, z: 18, hx: 0.45, hy: 0.95, hz: 0.9 },
    ],
  },
  // Two more sites far away, each one room like the first room of the second site: the cold north and the sunny south.
  {
    id: 'nord', site: 'nord', x0: 92, z0: 0, x1: 106, z1: 9, price: 110000, rent: 900, cth: 1600, loss: 140, maxCool: 5,
    slots: [...row(96.5, 0.6, 8, 0), ...row(96.5, 8.4, 8, 2)],
    coolers: [{ x: 105.45, y: 0.95, z: 4.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  {
    id: 'sued', site: 'sued', x0: 138, z0: 0, x1: 152, z1: 9, price: 90000, rent: 1000, cth: 1600, loss: 120, maxCool: 5,
    slots: [...row(142.5, 0.6, 8, 0), ...row(142.5, 8.4, 8, 2)],
    coolers: [{ x: 151.45, y: 0.95, z: 4.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The underwater pod in a lake: sealed, cooled by the cold water, maintained by robots.
  {
    id: 'see', site: 'see', x0: 170, z0: 0, x1: 184, z1: 9, price: 140000, rent: 600, cth: 2400, loss: 400, maxCool: 0, water: true,
    slots: [...row(174.5, 0.6, 8, 0), ...row(174.5, 8.4, 8, 2)],
    coolers: [],
  },
  // A second row of sites, south of the first ones (each is drawn on its own, so they never see each other).
  // The city centre: small and dear, but close to the customers.
  {
    id: 'stadt', site: 'stadt', x0: 0, z0: 26, x1: 14, z1: 35, price: 90000, rent: 2500, cth: 1400, loss: 110, maxCool: 5,
    slots: row(4.5, 26.6, 8, 0),
    coolers: [{ x: 13.45, y: 0.95, z: 30.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The bunker in the mountain: safe from burglars and from power cuts outside.
  {
    id: 'bunker', site: 'bunker', x0: 20, z0: 26, x1: 34, z1: 35, price: 160000, rent: 1500, cth: 3000, loss: 60, maxCool: 5,
    slots: [...row(24.5, 26.6, 8, 0), ...row(24.5, 34.4, 8, 2)],
    coolers: [{ x: 33.45, y: 0.95, z: 30.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // Iceland: very cold, geothermal power, but a long thin fiber.
  {
    id: 'island', site: 'island', x0: 40, z0: 26, x1: 54, z1: 35, price: 120000, rent: 700, cth: 1600, loss: 160, maxCool: 5,
    slots: [...row(44.5, 26.6, 8, 0), ...row(44.5, 34.4, 8, 2)],
    coolers: [{ x: 53.45, y: 0.95, z: 30.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The desert: lots of room and sun, but scorching heat.
  {
    id: 'wueste', site: 'wueste', x0: 60, z0: 26, x1: 82, z1: 35, price: 130000, rent: 800, cth: 2600, loss: 140, maxCool: 5,
    slots: [...row(64.5, 26.6, 20, 0), ...row(64.5, 34.4, 20, 2)],
    coolers: [{ x: 81.45, y: 0.95, z: 29, hx: 0.45, hy: 0.95, hz: 0.8 }, { x: 81.45, y: 0.95, z: 32.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // A third row of sites, south of the second one.
  // The harbour: mild sea air, cheap power from the port, low rent.
  {
    id: 'hafen', site: 'hafen', x0: 0, z0: 52, x1: 14, z1: 61, price: 100000, rent: 700, cth: 1600, loss: 130, maxCool: 5,
    slots: [...row(4.5, 52.6, 8, 0), ...row(4.5, 60.4, 8, 2)],
    coolers: [{ x: 13.45, y: 0.95, z: 56.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The mountain station: cold and sunny up high, power from the reservoir.
  {
    id: 'alpen', site: 'alpen', x0: 20, z0: 52, x1: 34, z1: 61, price: 150000, rent: 800, cth: 1800, loss: 160, maxCool: 5,
    slots: [...row(24.5, 52.6, 8, 0), ...row(24.5, 60.4, 8, 2)],
    coolers: [{ x: 33.45, y: 0.95, z: 56.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The arctic station: freezing outside, free cooling, but power has to come a long way.
  {
    id: 'arktis', site: 'arktis', x0: 40, z0: 52, x1: 54, z1: 61, price: 140000, rent: 600, cth: 1600, loss: 180, maxCool: 5,
    slots: [...row(44.5, 52.6, 8, 0), ...row(44.5, 60.4, 8, 2)],
    coolers: [{ x: 53.45, y: 0.95, z: 56.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The tropics: hot and humid, but cheap green power from the river.
  {
    id: 'tropen', site: 'tropen', x0: 60, z0: 52, x1: 74, z1: 61, price: 120000, rent: 700, cth: 1600, loss: 120, maxCool: 5,
    slots: [...row(64.5, 52.6, 8, 0), ...row(64.5, 60.4, 8, 2)],
    coolers: [{ x: 73.45, y: 0.95, z: 56.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The moon base: a big hall under a dome, behind an airlock.
  {
    id: 'mond', site: 'mond', x0: 140, z0: 52, x1: 160, z1: 61, price: 1500000, rent: 4000, cth: 2400, loss: 30, maxCool: 5, moon: true,
    slots: [...row(144.5, 52.6, 12, 0), ...row(144.5, 60.4, 12, 2)],
    coolers: [{ x: 159.45, y: 0.95, z: 55, hx: 0.45, hy: 0.95, hz: 0.8 }, { x: 159.45, y: 0.95, z: 58.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The base on Mars: a long hall next to the domes of the colony.
  {
    id: 'mars', site: 'mars', x0: 187, z0: 52, x1: 207, z1: 61, price: 2000000, rent: 5000, cth: 2400, loss: 260, maxCool: 5, mars: true,
    slots: [...row(191.5, 52.6, 12, 0), ...row(191.5, 60.4, 12, 2)],
    coolers: [{ x: 206.45, y: 0.95, z: 55, hx: 0.45, hy: 0.95, hz: 0.8 }, { x: 206.45, y: 0.95, z: 58.5, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The ship: a hall in the hold, between two bulkheads.
  {
    id: 'schiff', site: 'schiff', x0: 166, z0: 52, x1: 181, z1: 60, price: 400000, rent: 900, cth: 1600, loss: 200, maxCool: 5,
    slots: [...row(170.5, 52.6, 8, 0), ...row(170.5, 59.4, 8, 2)],
    coolers: [{ x: 180.45, y: 0.95, z: 54.2, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  // The office: north of the hall, next to server room A. Desks for the team, a break room with a coffee machine.
  {
    id: 'office', site: 'hq', x0: 18, z0: 0, x1: 29, z1: 7, price: 25000, rent: 150, cth: 900, loss: 80, maxCool: 0, office: true,
    slots: [],
    coolers: [],
  },
  // The AI campus: a third building next to the second data center, reached through its east door.
  {
    id: 'campus', site: 'dc2', x0: 60, z0: 0, x1: 78, z1: 17, price: 350000, rent: 3500, cth: 6000, loss: 300, maxCool: 5, campus: true,
    slots: [...row(63, 3.2, 14, 0), ...row(63, 7.2, 14, 2), ...row(63, 8.3, 14, 0), ...row(63, 12.3, 14, 2)],
    coolers: [
      { x: 77.45, y: 0.95, z: 4.5, hx: 0.45, hy: 0.95, hz: 0.9 },
      { x: 77.45, y: 0.95, z: 11.5, hx: 0.45, hy: 0.95, hz: 0.9 },
    ],
  },
];
/** Outer bounds of the floor plan (a player can stand up to two metres outside a wall). */
export const WORLD_X = Math.max(...ROOMS.map((r) => r.x1)) + 2;
export const WORLD_Z = Math.max(...ROOMS.map((r) => r.z1)) + 3;
/** Sites of the same kind at a second place on the earth: a room like the first one's, set into the free places to the
 *  right of the second and third rows (the world's size stays as it is), a little dearer. */
export const TWINS: { id: SiteId; kind: SiteId; x0: number; z0: number }[] = [
  { id: 'nord2', kind: 'nord', x0: 88, z0: 26 }, { id: 'stadt2', kind: 'stadt', x0: 108, z0: 26 }, { id: 'hafen2', kind: 'hafen', x0: 128, z0: 26 },
  { id: 'wueste2', kind: 'wueste', x0: 148, z0: 26 }, { id: 'island2', kind: 'island', x0: 80, z0: 52 }, { id: 'tropen2', kind: 'tropen', x0: 100, z0: 52 },
  { id: 'alpen2', kind: 'alpen', x0: 120, z0: 52 },
];
/** What a twin costs more than the first site of its kind. */
export const TWIN_PRICE = 20000;
for (const tw of TWINS) {
  const k = ROOMS.find((r) => r.id === tw.kind)!, dx = tw.x0 - k.x0, dz = tw.z0 - k.z0;
  const mv = <T extends { x: number; z: number }>(b: T): T => ({ ...b, x: +(b.x + dx).toFixed(2), z: +(b.z + dz).toFixed(2) });
  ROOMS.push({ ...k, id: tw.id as RoomId, site: tw.id, x0: k.x0 + dx, x1: k.x1 + dx, z0: k.z0 + dz, z1: k.z1 + dz, price: k.price + TWIN_PRICE, slots: k.slots.map(mv), coolers: k.coolers.map(mv) });
}

export const ROOM: Record<string, RoomDef> = Object.assign(Object.create(null), Object.fromEntries(ROOMS.map((r) => [r.id, r])));

export interface DoorDef { a: RoomId; b: RoomId; axis: 'x' | 'z'; at: number; from: number; to: number }
/** axis 'x': the wall runs along z at x = at; axis 'z': the wall runs along x at z = at. */
export const DOORS: DoorDef[] = [
  { a: 'closet', b: 'roomA', axis: 'x', at: 7, from: 2.6, to: 4.0 },
  { a: 'closet', b: 'roomB', axis: 'z', at: 7, from: 1.2, to: 2.6 },
  { a: 'roomA', b: 'hall', axis: 'z', at: 7, from: 15.8, to: 17.2 },
  { a: 'roomB', b: 'hall', axis: 'x', at: 11, from: 11.3, to: 12.7 },
  { a: 'dc2', b: 'dc2hall', axis: 'z', at: 9, from: 56.5, to: 57.9 },
  { a: 'dc2', b: 'campus', axis: 'x', at: 60, from: 6.4, to: 7.8 },
  { a: 'roomA', b: 'office', axis: 'x', at: 18, from: 4.4, to: 5.8 },
];

/** Fixed furniture of the start room. */
export const FIX = {
  bench: { x: 3.2, y: 0.45, z: 0.55, hx: 1.2, hy: 0.45, hz: 0.45 } as Box,
  benchSlots: [{ x: 2.6, z: 0.55 }, { x: 3.8, z: 0.55 }],
  benchTop: 0.9,
  terminal: { x: 5.5, y: 1.3, z: 0.22, hx: 0.38, hy: 0.3, hz: 0.12 } as Box,
  router: { x: 3.5, y: 1.5, z: 6.86, hx: 0.34, hy: 0.2, hz: 0.1 } as Box,
  ups: { x: 6.4, y: 0.6, z: 6.4, hx: 0.38, hy: 0.6, hz: 0.45 } as Box,
  rampSpots: [
    { x: 0.9, z: 2.6 }, { x: 0.9, z: 3.5 }, { x: 0.9, z: 4.4 },
    { x: 1.8, z: 2.6 }, { x: 1.8, z: 3.5 }, { x: 1.8, z: 4.4 },
  ],
  rampDoor: { from: 2.1, to: 4.9 },
  spawn: { x: 3.4, z: 3.4 },
};

/** Furniture of the office: a desk per team member (they stand behind it), the coffee bar and the sofa of the break room. */
export const OFFICE = {
  desks: [{ x: 20.4, z: 3.0 }, { x: 22.8, z: 3.0 }, { x: 25.2, z: 3.0 }, { x: 27.6, z: 3.0 }].map((p) => ({ x: p.x, y: 0.4, z: p.z, hx: 0.75, hy: 0.4, hz: 0.38 }) as Box),
  coffee: { x: 20.0, y: 0.5, z: 6.55, hx: 1.1, hy: 0.5, hz: 0.3 } as Box,
  sofa: { x: 25.6, y: 0.35, z: 6.45, hx: 1.2, hy: 0.35, hz: 0.4 } as Box,
  plant: { x: 28.4, y: 0.5, z: 6.4, hx: 0.25, hy: 0.5, hz: 0.25 } as Box,
};

/** Fixed furniture of the second data center: a cabinet with spare parts and the end of the fiber line. */
export const FIX2 = {
  shelf: { x: 47.6, y: 0.9, z: 0.35, hx: 0.6, hy: 0.9, hz: 0.25 } as Box,
  fiber: { x: 49.2, y: 1.5, z: 0.14, hx: 0.34, hy: 0.2, hz: 0.1 } as Box,
};

/** The ship's wheel on its stand: from here it is sent to another port. */
export const HELM = { x: 179.9, y: 0.6, z: 57.4, hx: 0.4, hy: 0.6, hz: 0.35 } as Box;

export interface SiteDef {
  id: SiteId;
  /** The door to the street: from here one drives to the other site. */
  exit: Box;
  /** Where one gets out after the drive. */
  arrive: { x: number; z: number };
  ups: Box;
  /** Charging plate of the robots, and their parking places in front of it. */
  dock: Box;
  bays: { x: number; z: number }[];
  /** Remote sites: the cabinet with spare parts and the end of the fiber line to the headquarters. */
  shelf?: Box;
  fiber?: Box;
}

/** A remote site laid out like the second one, shifted east by dx metres. */
function remote(id: SiteId, dx: number, dz = 0, over: Partial<SiteDef> = {}): SiteDef {
  const m = <T extends { x: number; z: number }>(b: T): T => ({ ...b, x: +(b.x + dx).toFixed(2), z: +(b.z + dz).toFixed(2) });
  return {
    id,
    exit: m({ x: 46.12, y: 1, z: 4.5, hx: 0.12, hy: 1, hz: 0.9 }),
    arrive: m({ x: 47.3, z: 4.5 }),
    ups: m({ x: 58.6, y: 0.6, z: 0.75, hx: 0.38, hy: 0.6, hz: 0.45 }),
    dock: m({ x: 47.0, y: 0.3, z: 8.7, hx: 0.8, hy: 0.3, hz: 0.2 }),
    bays: [{ x: 46.5, z: 8.12 }, { x: 47.0, z: 8.12 }, { x: 47.5, z: 8.12 }].map(m),
    shelf: m(FIX2.shelf),
    fiber: m(FIX2.fiber),
    ...over,
  };
}
export const SITES: Record<SiteId, SiteDef> = {
  hq: {
    id: 'hq',
    exit: { x: 0.12, y: 1, z: 3.5, hx: 0.12, hy: 1, hz: 1.4 },
    arrive: { x: 2.6, z: 3.5 },
    ups: FIX.ups,
    dock: { x: 1.0, y: 0.3, z: 0.3, hx: 0.8, hy: 0.3, hz: 0.2 },
    bays: [{ x: 0.5, z: 0.88 }, { x: 1.0, z: 0.88 }, { x: 1.5, z: 0.88 }],
  },
  dc2: remote('dc2', 0),
  nord: remote('nord', 46),
  sued: remote('sued', 92),
  see: remote('see', 124),
  stadt: remote('stadt', -46, 26),
  bunker: remote('bunker', -26, 26),
  island: remote('island', -6, 26),
  // The desert hall is wider: its UPS stands between the racks and the cooling units.
  wueste: remote('wueste', 14, 26, { ups: { x: 79.6, y: 0.6, z: 26.75, hx: 0.38, hy: 0.6, hz: 0.45 } }),
  hafen: remote('hafen', -46, 52),
  alpen: remote('alpen', -26, 52),
  arktis: remote('arktis', -6, 52),
  tropen: remote('tropen', 14, 52),
  // Where the other sites have their UPS, the moon base has its reactor.
  mond: remote('mond', 94, 52, { ups: { x: 154.4, y: 0.6, z: 52.75, hx: 0.38, hy: 0.6, hz: 0.45 } }),
  mars: remote('mars', 141, 52, { ups: { x: 201.4, y: 0.6, z: 52.75, hx: 0.38, hy: 0.6, hz: 0.45 } }),
  schiff: remote('schiff', 120, 52, { ups: { x: 178.3, y: 0.6, z: 52.75, hx: 0.38, hy: 0.6, hz: 0.45 }, dock: { x: 167.0, y: 0.3, z: 59.7, hx: 0.8, hy: 0.3, hz: 0.2 }, bays: [{ x: 166.6, z: 59.12 }, { x: 167.1, z: 59.12 }, { x: 167.6, z: 59.12 }] }),
  ...twinSites(),
} as Record<SiteId, SiteDef>;
/** The twins' fixtures: those of their kind's site, moved along with the room. */
function twinSites(): Partial<Record<SiteId, SiteDef>> {
  const out: Partial<Record<SiteId, SiteDef>> = {};
  for (const tw of TWINS) {
    const k = ROOMS.find((r) => r.id === tw.kind)!, dx = tw.x0 - k.x0, dz = tw.z0 - k.z0;
    const ups = tw.kind === 'wueste' ? { ups: { x: 79.6 + dx, y: 0.6, z: 26.75 + dz, hx: 0.38, hy: 0.6, hz: 0.45 } } : {};
    out[tw.id] = remote(tw.id, k.x0 - 46 + dx, k.z0 + dz, ups);
  }
  return out;
}
export const SITE_IDS: SiteId[] = ['hq', 'dc2', 'nord', 'sued', 'see', 'stadt', 'bunker', 'island', 'wueste', 'hafen', 'alpen', 'arktis', 'tropen', ...TWINS.map((t) => t.id), 'mond', 'schiff', 'mars'];
/** The sites away from the headquarters, each joined to it by a fiber line. */
export const REMOTE: SiteId[] = ['dc2', 'nord', 'sued', 'see', 'stadt', 'bunker', 'island', 'wueste', 'hafen', 'alpen', 'arktis', 'tropen', ...TWINS.map((t) => t.id), 'mond', 'schiff', 'mars'];
/** The kind of a site: what climate, rules and look it has (a twin is the same as the first of its kind). */
export const siteKind = (site: SiteId): SiteId => TWINS.find((t) => t.id === site)?.kind ?? site;
/** Where each site lies on the earth (latitude, longitude), for the map. The moon hangs in an empty corner of it, over the
 *  South Pacific. */
export const SITE_GEO: Record<SiteId, [number, number]> = {
  hq: [47.37, 8.54], dc2: [41.01, 28.98], nord: [67.86, 20.23], sued: [37.39, -5.98], see: [53.5, 108.2], stadt: [40.71, -74.0],
  bunker: [38.74, -104.85], island: [64.13, -21.9], wueste: [25.2, 55.27], hafen: [1.29, 103.85], alpen: [-16.5, -68.15], arktis: [78.22, 15.65],
  tropen: [-3.12, -60.02], nord2: [53.8, -77.0], stadt2: [35.68, 139.69], hafen2: [-33.92, 18.42], wueste2: [36.17, -115.14], island2: [-38.69, 176.07],
  tropen2: [-5.52, 13.6], alpen2: [29.65, 91.13], mond: [-43, -157],
  // Mars hangs in a corner of its own over the southern Indian Ocean.
  mars: [-44, 82],
  // Its home port; where it is now says shipAt() in ship.ts.
  schiff: [55.6, 7.4],
};
/** A record with a value for every site. */
export const perSite = <T>(f: (site: SiteId) => T): Record<SiteId, T> => Object.fromEntries(SITE_IDS.map((id) => [id, f(id)])) as Record<SiteId, T>;
/** A site is there when its first room is bought (the headquarters always). */
export const siteOwned = (s: SimState, site: SiteId) => site === 'hq' || !!s.rooms[site]?.owned;
/** A command's site argument, checked: one that exists and is owned, else null. */
export const siteArg = (s: SimState, v: unknown): SiteId | null => (SITE_IDS as unknown[]).includes(v) && siteOwned(s, v as SiteId) ? (v as SiteId) : null;
/** The end of a site's fiber line as a device: 'fiber' at the second site (as before), 'fiber:nord' and so on. */
export const fiberDev = (site: SiteId) => (site === 'dc2' ? 'fiber' : 'fiber:' + site);
export const fiberSite = (dev: string): SiteId | null => (dev === 'fiber' ? 'dc2' : dev.startsWith('fiber:') && (REMOTE as string[]).includes(dev.slice(6)) ? (dev.slice(6) as SiteId) : null);

export const rackId = (room: string, slot: number) => `${room}:${slot}`;

export function rackDef(id: string): (SlotDef & { room: RoomId; slot: number }) | null {
  const i = id.lastIndexOf(':');
  if (i < 0) return null;
  const room = ROOM[id.slice(0, i)];
  const slot = Number(id.slice(i + 1));
  const s = room?.slots[slot];
  return s ? { ...s, room: room.id, slot } : null;
}

/** Vertical centre of a device of height h units mounted at unit u (1 = bottom). */
export function unitY(u: number, h = 1): number {
  return RACK.u0 + (u - 1) * RACK.uh + (h * RACK.uh) / 2;
}

/** Sign of the direction a rack front faces along z. */
export const face = (dir: number) => (dir === 0 ? 1 : -1);

export function roomAt(x: number, z: number): RoomDef | null {
  for (const r of ROOMS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
  return null;
}

/** The site a point of the floor plan belongs to. */
export const siteAt = (x: number, z = 0): SiteId => z > 50 ? (x > 184 ? 'mars' : x > 163 ? 'schiff' : x > 137 ? 'mond' : x > 117 ? 'alpen2' : x > 97 ? 'tropen2' : x > 77 ? 'island2' : x > 57 ? 'tropen' : x > 37 ? 'arktis' : x > 17 ? 'alpen' : 'hafen') : z > 24 ? (x > 145 ? 'wueste2' : x > 125 ? 'hafen2' : x > 105 ? 'stadt2' : x > 85 ? 'nord2' : x > 57 ? 'wueste' : x > 37 ? 'island' : x > 17 ? 'bunker' : 'stadt') : (x > 164 ? 'see' : x > 122 ? 'sued' : x > 86 ? 'nord' : x > 37 ? 'dc2' : 'hq');
/** The site of a rack. */
export const rackSite = (rack: string): SiteId => ROOM[rackDef(rack)?.room ?? '']?.site ?? 'hq';
/** True when the second data center is bought. */
export const hasSite2 = (s: SimState) => !!s.rooms.dc2?.owned;

/** The site of a device or a carryable thing, where it is now. */
export function siteOf(s: SimState, id: string): SiteId {
  if (id === 'router') return 'hq';
  const fs = fiberSite(id);
  if (fs) return fs;
  if (id.startsWith('pdu:')) return rackSite(id.slice(4));
  if (s.switches[id]) return rackSite(s.switches[id].rack);
  const p = devPos(s, id);
  return p ? siteAt(p.x, p.z) : 'hq';
}

/** Height in rack units of a device model (case or switch). */
export function unitsOf(partId: string): number {
  const p = PARTS[partId];
  return p && p.kind === 'case' ? p.u : 1;
}

export interface Vec3 { x: number; y: number; z: number }

/** World position of the front centre of a device in a rack. */
export function rackFront(rack: string, u: number, h: number): Vec3 | null {
  const d = rackDef(rack);
  if (!d) return null;
  return { x: d.x, y: unitY(u, h), z: d.z + face(d.dir) * (RACK.d / 2) };
}

/** Position of something a cable can be plugged into, or a carryable. Used for reach checks and rendering. */
export function devPos(s: SimState, id: string): Vec3 | null {
  if (id === 'router') return { x: FIX.router.x, y: FIX.router.y, z: FIX.router.z - FIX.router.hz };
  const fs = fiberSite(id);
  if (fs) { const f = SITES[fs].fiber!; return { x: f.x, y: f.y, z: f.z + f.hz }; }
  if (id.startsWith('pdu:')) {
    const d = rackDef(id.slice(4));
    return d ? { x: d.x - face(d.dir) * (RACK.w / 2 - 0.03), y: 1.1, z: d.z + face(d.dir) * (RACK.d / 2) } : null;
  }
  const sv = s.servers[id];
  if (sv) return locPos(s, sv.loc, unitsOf(sv.case));
  const sw = s.switches[id];
  if (sw) return rackFront(sw.rack, sw.u, 1);
  const it = s.items[id];
  if (it) return locPos(s, it.loc, 1);
  return null;
}

export function locPos(s: SimState, loc: SimState['servers'][string]['loc'], h: number): Vec3 | null {
  switch (loc.t) {
    case 'rack': return rackFront(loc.rack, loc.u, h);
    case 'bench': { const b = FIX.benchSlots[loc.slot]; return b ? { x: b.x, y: FIX.benchTop + 0.1, z: b.z } : null; }
    case 'floor': return { x: loc.x, y: 0.2, z: loc.z };
    case 'ramp': { const r = FIX.rampSpots[loc.i]; return r ? { x: r.x, y: 0.3, z: r.z } : null; }
    case 'hand': { const p = s.players[loc.p]; return p ? { x: p.x, y: 1.2, z: p.z } : null; }
  }
}
