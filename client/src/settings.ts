// Player settings, kept in localStorage (Toki syncs localStorage between devices).
export type Quality = 'auto' | 'low' | 'med' | 'high';
export interface Settings {
  lang: 'de' | 'en';
  quality: Quality;
  sens: number;
  invertY: boolean;
  sound: boolean;
  volume: number;
  name: string;
  fps: boolean;
  tutorialSeen: boolean;
  lastSlot: number;
}

const KEY = 'dcs.settings';

function defaults(): Settings {
  const nav = (navigator.language || 'en').toLowerCase();
  return { lang: nav.startsWith('de') ? 'de' : 'en', quality: 'auto', sens: 1, invertY: false, sound: true, volume: 0.7, name: '', fps: false, tutorialSeen: false, lastSlot: -1 };
}

export const settings: Settings = load();

function load(): Settings {
  const d = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (raw && typeof raw === 'object') Object.assign(d, raw);
  } catch { /* first start or blocked storage */ }
  if (d.lang !== 'de' && d.lang !== 'en') d.lang = 'en';
  return d;
}

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage full or blocked */ }
}

/** Resolves "auto" to a concrete level for this device. */
export function effectiveQuality(): Exclude<Quality, 'auto'> {
  if (settings.quality !== 'auto') return settings.quality;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  if (coarse) return mem >= 6 ? 'med' : 'low';
  return 'high';
}
