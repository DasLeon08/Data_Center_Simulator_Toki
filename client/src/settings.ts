// Player settings, kept in localStorage (Toki syncs localStorage between devices).
export type Zoom = 'near' | 'normal' | 'far';
export interface Settings {
  lang: 'de' | 'en';
  /** How much of the hall the screen shows. */
  zoom: Zoom;
  sound: boolean;
  volume: number;
  /** The own figure's look (pieces locked again fall back to the default when worn). */
  look: { jacket: number; head: string; wear: string };
  /** Background music, made in code; its own volume, under the sound volume. */
  music: boolean;
  musicVol: number;
  name: string;
  fps: boolean;
  tutorialSeen: boolean;
  lastSlot: number;
  /** Decision cards in the HUD; when off they run out unanswered, which costs nothing. */
  decisions: boolean;
  /** The story of the career. */
  tale: boolean;
  /** The cat, the janitor, visitors and daylight through the windows. */
  life: boolean;
  /** Only important messages pop up; the others go to the log. */
  quiet: boolean;
  /** A challenge pinned to the goals box (when no career stage or scenario goal is shown there). */
  pin: string;
  /** Status lights and colours that stay apart with red-green colour blindness (green becomes blue). */
  cvd: boolean;
  /** The interface one step larger, where the screen has room for it. */
  bigText: boolean;
  /** Nothing blinks: warning lights glow steadily. Starts as the system's «reduce motion» setting. */
  calm: boolean;
}

const KEY = 'dcs.settings';

function defaults(): Settings {
  const nav = (navigator.language || 'en').toLowerCase();
  return { lang: nav.startsWith('de') ? 'de' : 'en', zoom: 'normal', sound: true, volume: 0.7, music: true, musicVol: 0.5, look: { jacket: -1, head: 'helmet', wear: 'vest' }, name: '', fps: false, tutorialSeen: false, lastSlot: -1, decisions: true, life: true, quiet: false, pin: '',
    tale: true, cvd: false, bigText: false, calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches };
}

export const settings: Settings = load();

function load(): Settings {
  const d = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (raw && typeof raw === 'object') for (const k of Object.keys(d) as (keyof Settings)[]) if (k in raw) (d as unknown as Record<string, unknown>)[k] = raw[k];
  } catch { /* first start or blocked storage */ }
  if (d.lang !== 'de' && d.lang !== 'en') d.lang = 'en';
  if (d.zoom !== 'near' && d.zoom !== 'far') d.zoom = 'normal';
  return d;
}

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage full or blocked */ }
}
