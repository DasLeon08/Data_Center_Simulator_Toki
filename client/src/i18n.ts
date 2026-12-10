// Translations. German and English, switchable at any time.
import { de } from './lang/de';
import { en } from './lang/en';
import { settings } from './settings';

const dicts = { de, en } as const;

/** Translates a key; {name} placeholders are filled from p. Falls back to English, then to the key. */
export function t(key: string, p?: Record<string, string | number>): string {
  let s = (dicts[settings.lang] as Record<string, string>)[key] ?? (en as Record<string, string>)[key] ?? key;
  if (p) for (const [k, v] of Object.entries(p)) s = s.split('{' + k + '}').join(String(v));
  return s;
}
export const hasKey = (key: string) => key in en;
