// Finding things by a few letters. A query is split into words, and every word has to be somewhere: at the beginning of
// the name counts most, a hidden keyword less, and a slip of the finger is forgiven in longer words.
export interface Hit { id: string; text: string; /** Where it is, shown behind the name. */ path: string; icon: string; /** Other words people might look for. */ words?: string; /** Lifts pages above parts when both fit equally well. */ w?: number }

/** Small letters without dots and accents: «Lüfter» is found as «lufter», «luefter» and «LÜFTER». */
export const plainWord = (x: string) => x.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const loose = (x: string) => x.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const split = (x: string) => loose(plainWord(x)).split(/[^a-z0-9.]+/).filter(Boolean);
/** Is `a` (four letters or more) the beginning of `b` but for one letter too many, too few, swapped or wrong? */
export function almost(a: string, b: string): boolean {
  if (a.length < 4 || b.length < a.length - 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i >= a.length) return true; if (i === 0) return false;
  const rest = (x: string, y: string) => y.startsWith(x); return rest(a.slice(i + 1), b.slice(i + 1)) || rest(a.slice(i + 1), b.slice(i)) || rest(a.slice(i), b.slice(i + 1)) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a.slice(i + 2), b.slice(i + 2)));
}
/** «Die Katze» is looked for under K. */
const ARTICLE = new Set(['der', 'die', 'das', 'ein', 'eine', 'the', 'a', 'an']);
const cache = new WeakMap<Hit, { t: string[]; k: string[]; p: string[] }>();
const wordsOf = (h: Hit) => { let c = cache.get(h); if (!c) cache.set(h, (c = { t: split(h.text).filter((x, i, l) => i > 0 || l.length < 2 || !ARTICLE.has(x)), k: split(h.words ?? ''), p: split(h.path) })); return c; };
/** How well something fits, 0: not at all. */
export function score(h: Hit, q: string[]): number {
  const { t, k, p } = wordsOf(h), whole = t.join(' '); let sum = 0;
  for (const [i, w] of q.entries()) {
    let s = 0; if (i === 0 && whole.startsWith(q.join(' '))) s = whole === q.join(' ') ? 130 : t[0] === w ? 115 : 108; else if (t.some((x) => x === w)) s = 95; else if (t.some((x) => x.startsWith(w))) s = 80; else if (k.some((x) => x === w)) s = 70; else if (k.some((x) => x.startsWith(w))) s = 58; else if (w.length > 2 && t.some((x) => x.includes(w))) s = 48; else if (w.length > 3 && k.some((x) => x.includes(w))) s = 34; else if (p.some((x) => x.startsWith(w))) s = 24; else if (t.some((x) => almost(w, x))) s = 30; else if (k.some((x) => almost(w, x))) s = 20;
    if (!s) return 0; sum += s;
  }
  return sum / q.length + (h.w ?? 0);
}
export function find<T extends Hit>(all: T[], query: string, max = 12): T[] {
  const q = split(query); if (!q.length) return []; return all.map((h, i) => ({ h, i, s: score(h, q) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.h.text.length - b.h.text.length || a.i - b.i).slice(0, max).map((x) => x.h);
}

const KEY = 'dcs.search';
/** What was chosen last, newest first. */
export function recent(): string[] { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 6) : []; } catch { return []; } }
export function remember(id: string) { try { localStorage.setItem(KEY, JSON.stringify([id, ...recent().filter((x) => x !== id)].slice(0, 6))); } catch { /* not kept then */ } }
