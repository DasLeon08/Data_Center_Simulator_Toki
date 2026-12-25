// Translations. German and English, switchable at any time. Only the language in use is loaded: the words are a good part of
// the whole game, and hardly anybody needs both.
import { settings } from './settings';

type Lang = typeof settings.lang;
type Dict = Record<string, string>;
const from: Record<Lang, () => Promise<Dict>> = { de: () => import('./lang/de').then((m) => m.de as Dict), en: () => import('./lang/en').then((m) => m.en as Dict) };
const dicts: Partial<Record<Lang, Dict>> = {};
/** Fetches the words of a language; false when that did not work (no connection), and the old one stays. */
export async function loadLang(l: Lang): Promise<boolean> { if (dicts[l]) return true; try { dicts[l] = await from[l](); return true; } catch { return false; } }
// The game starts once its words are there; if they cannot be had, with the other language.
if (!(await loadLang(settings.lang))) await loadLang(settings.lang === 'de' ? 'en' : 'de');

/** Until the words of a language that has just been chosen are there, the ones at hand have to do. */
const words = (): Dict => { const d = dicts[settings.lang]; if (d) return d; void loadLang(settings.lang); return dicts.de ?? dicts.en ?? {}; };
/** Translates a key; {name} placeholders are filled from p. A key without words (tests make sure there is none) is shown as it is. */
export function t(key: string, p?: Record<string, string | number>): string {
  let s = words()[key] ?? key;
  if (p) for (const [k, v] of Object.entries(p)) s = s.split('{' + k + '}').join(String(v));
  return s;
}
export const hasKey = (key: string) => key in words();
