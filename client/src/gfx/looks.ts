// The look of the rooms: bare concrete, dark floor, yellow safety markings and one signal colour per room.
// Everything is still generated in code; the look only chooses colours and a few strips of geometry.

/** A horizontal strip along every wall. `room` takes the colour of the room it is in; `glow` strips are not shaded (light strips). */
export interface Band { y0: number; y1: number; color: number | 'room'; glow?: boolean }

export interface Look {
  /** Wall colour at the ceiling and at the floor. */
  wall: [string, string];
  /** Colour of the panel joints on the walls ('' for none). */
  wallSeam: string;
  floor: string; floorAlt: string; floorEdge: string; floorDark: string;
  ceiling: string; ceilingEdge: string;
  /** Colour of the ceiling light panels. */
  panel: number;
  bands: Band[];
  /** Lines on the floor in front of each row of racks. */
  aisle: { color: number | 'room'; glow: boolean } | null;
  /** Each room has its own colour, so players can tell them apart at a glance. */
  room: Record<string, number>;
  ambient: [number, number]; hemi: [number, number, number]; sun: [number, number];
  /**
   * Lighting for the medium and high quality levels, where surfaces also reflect the room:
   * `env` is the strength of that room light, `exposure` the brightness of the finished picture.
   */
  pbr: { ambient: number; hemi: number; sun: number; env: number; exposure: number };
  bg: number;
}

export const LOOK: Look = {
  wall: ['#99a0a7', '#858c94'], wallSeam: 'rgba(0,0,0,0.22)',
  floor: '#4b525a', floorAlt: '', floorEdge: '#343a41', floorDark: '#3d4248',
  ceiling: '#5d646c', ceilingEdge: '#40464d', panel: 0xf2f6ff,
  // Skirting, dark lower wall, yellow line at hand height, and a stripe in the room colour below the ceiling.
  bands: [{ y0: 0, y1: 0.14, color: 0x23272c }, { y0: 0.14, y1: 0.92, color: 0x3a424b }, { y0: 0.92, y1: 1.02, color: 0xe3b505 }, { y0: 2.7, y1: 2.78, color: 'room' }],
  aisle: { color: 0xe3b505, glow: false },
  room: { closet: 0xf97316, roomA: 0x3b82f6, roomB: 0x22c55e, hall: 0xef4444 },
  ambient: [0xeef3ff, 1.4], hemi: [0xdfe8f5, 0x3a4048, 1.0], sun: [0xffffff, 0.8],
  pbr: { ambient: 0.6, hemi: 0.6, sun: 1.2, env: 1.15, exposure: 1.3 },
  bg: 0x080a0d,
};

/** The room colours as CSS, for signs and the interface. */
export const roomCss = (id: string) => '#' + (LOOK.room[id] ?? 0x94a3b8).toString(16).padStart(6, '0');
