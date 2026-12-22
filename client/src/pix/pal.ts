// The colours of the "Werkhalle" look: grey concrete, dark racks, yellow safety lines and amber read-outs.
export const PAL = {
  void: '#0d0f12', blueprint: '#1c2229',
  floor1: '#3a4149', floor2: '#414952', grout: '#30363d', floorHi1: '#4a535d', floorHi2: '#525c67',
  // The first room has an older, darker floor.
  // The far sites: a pale, cold floor in the north, terracotta tiles in the south.
  ice1: '#4a5865', ice2: '#52616f', iceGrout: '#3d4954', iceHi1: '#5c6c7b', iceHi2: '#657686',
  terra1: '#5c4136', terra2: '#65483c', terraGrout: '#4b342b', terraHi1: '#6f5144', terraHi2: '#78594b',
  // The harbour warehouse: weathered blue-green planks.
  dock1: '#3b5552', dock2: '#425e5a', dockGrout: '#2e4441', dockHi1: '#4a6a65', dockHi2: '#52736e',
  // The tropics: dark green stone with moss in the joints.
  jungle1: '#34452f', jungle2: '#3a4d34', jungleGrout: '#283624', jungleHi1: '#43583c', jungleHi2: '#4b6243',
  // The underwater pod: dark steel plates with a blue tint.
  sea1: '#253545', sea2: '#2a3c4e', seaGrout: '#1c2935', seaHi1: '#30465a', seaHi2: '#354d63',
  // The bunker: rough rock; the desert: sandy tiles.
  rock1: '#3f3a36', rock2: '#47413c', rockGrout: '#322e2b', rockHi1: '#504944', rockHi2: '#58504a',
  sand1: '#6b5a3e', sand2: '#735f42', sandGrout: '#5a4b33', sandHi1: '#7d6a4b', sandHi2: '#86714f',
  // The office: a warm wooden floor.
  wood1: '#5a4632', wood2: '#614c37', woodGrout: '#4a3a29', woodHi1: '#6b553e', woodHi2: '#735c43',
  // The AI campus: a cool blue epoxy floor.
  camp1: '#2f3c48', camp2: '#344351', campGrout: '#26313b', campHi1: '#3c4e5f', campHi2: '#42566a',
  dark1: '#32383f', dark2: '#383f47', darkGrout: '#282d33', darkHi1: '#414952', darkHi2: '#4a535d',
  wall: '#8b929a', wallHi: '#a2a9b1', wallLo: '#767d85', seam: '#6b727a', base: '#2a2f37', baseLo: '#22262d', stripe: '#e6b422',
  wallTop: '#1b1f25', wallTopHi: '#2c323a',
  rack: '#191d22', rackHi: '#2d333b', rackTop: '#272c33', rackTopHi: '#3a414b', hole: '#07090b', rail: '#59626d',
  srv: '#343b44', srvHi: '#4b545e', srvLo: '#262c33', bay: '#14171b', ear: '#9aa3ad', sw: '#1f3a4d', swHi: '#2e5570', rear: '#22272e', rearHi: '#2f363f',
  line: '#e6b422', shadow: '#22272d', steel: '#7d868f', steelLo: '#59626d', steelDk: '#3b424a',
  white: '#e9edf1', whiteLo: '#b9c0c8', whiteDk: '#8d96a1', wood: '#a67c52', woodLo: '#7d5a38', woodHi: '#bd9468', card: '#b89466', cardLo: '#94744c',
  mat: '#1f6f78', matLo: '#185961', screen: '#0b1a2a',
  hud: '#262b32', hudEdge: '#0b0d0f', hudIn: '#0e1114', amber: '#ffb400', dim: '#8e97a1', good: '#4ade80', bad: '#f87171', text: '#e9edf1',
  skin: '#e8b796', hat: '#f2c230', hatLo: '#c9971a', pants: '#2a3140', boots: '#101216', hair: '#3a2a1e', vest: '#f8fafc',
} as const;

/** Status lights. `green` is «runs», `amber` a warning, `red` a fault, `blue` network traffic. */
const LED_NORMAL = { off: '#15181c', green: '#4ade80', greenDim: '#1f7a43', blue: '#38bdf8', blueDim: '#1b5e9c', amber: '#fbbf24', red: '#f87171' };
/** The same for red-green colour blindness: «runs» turns blue, traffic white, and warning and fault keep apart by
 *  lightness too. Measured (OKLab ΔE×100, see test/access.test.ts): running, warning and fault stay at least 25 apart
 *  with deuteranopia, the white traffic light 17; in the normal set green and amber come down to 7. */
const LED_CVD: typeof LED_NORMAL = { off: '#15181c', green: '#60a5fa', greenDim: '#1e3a8a', blue: '#e5e7eb', blueDim: '#6b7280', amber: '#fde047', red: '#ef4444' };
/** The lights in use; `setLedColors` swaps them, the pictures that hold them are painted anew by their keys. */
export const LED: typeof LED_NORMAL = { ...LED_NORMAL };
export function setLedColors(cvd: boolean) { Object.assign(LED, cvd ? LED_CVD : LED_NORMAL); }

/** Whether a blinking light is lit at this moment: `rate` changes per second. Always lit when nothing may blink. */
export const blinkOn = (now: number, rate = 2.5) => calmLights || Math.floor(now * rate) % 2 === 0;
let calmLights = false;
export function setCalm(calm: boolean) { calmLights = calm; }
export const calmNow = () => calmLights;

/** Jackets of the players, by the colour number the game gives them. */
export const PLAYER_COLORS = ['#2f8fed', '#f97316', '#22a06b', '#d95be0'];
/** Jacket colours one may choose for one's figure: the four co-op colours first, then six to earn. */
export const JACKETS = [...PLAYER_COLORS, '#dc2626', '#eab308', '#0d9488', '#6b7280', '#1f2937', '#e7e5e4'];

/** Each room has its own colour, so players can tell them apart at a glance. */
/** Jackets of the team in the office: technician, sales, buyer, researcher (a white lab coat). */
export const STAFF_COLORS: Record<string, string> = { tech: '#f97316', sales: '#16a34a', buy: '#7c3aed', res: '#e5e7eb' };
export const STAFF_VEST: Record<string, string> = { tech: '#facc15', sales: '#15803d', buy: '#6d28d9', res: '#cbd5e1' };
/** The company colours to choose from. */
export const CO_COLORS = ['#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#e5e7eb'];
export const ROOM_COLORS: Record<string, string> = { closet: '#f97316', roomA: '#3b82f6', roomB: '#22c55e', hall: '#ef4444', dc2: '#a78bfa', dc2hall: '#22d3ee', campus: '#f472b6', office: '#facc15', nord: '#93c5fd', sued: '#fb923c', see: '#38bdf8', stadt: '#e879f9', bunker: '#a8a29e', island: '#bae6fd', wueste: '#fcd34d', hafen: '#2dd4bf', alpen: '#c4b5fd', arktis: '#e0f2fe', tropen: '#4ade80',
  nord2: '#bfdbfe', stadt2: '#f0abfc', hafen2: '#5eead4', wueste2: '#fde68a', island2: '#7dd3fc', tropen2: '#86efac', alpen2: '#ddd6fe', mond: '#e2e8f0', mars: '#f0764a', schiff: '#38bdf8' };
export const roomColor = (id: string) => ROOM_COLORS[id] ?? '#94a3b8';

export const PWR_CABLE = '#f97316';
export const NET_CABLES = ['#3b82f6', '#facc15', '#34d399', '#a78bfa', '#f1f5f9', '#22d3ee'];

function hash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}
/** A cable keeps its colour for life: orange for power, one of six for network. */
export const cableColor = (c: { id: string; k: 'pwr' | 'net' }) => (c.k === 'pwr' ? PWR_CABLE : NET_CABLES[hash(c.id) % NET_CABLES.length]);
export const idHash = hash;
