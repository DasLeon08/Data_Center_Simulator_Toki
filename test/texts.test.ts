// Texts that promise something must say what the code asks for.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, MEGAS, SITE_IDS, STORIES } from '../shared/src/index';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const L = { de, en } as Record<string, Record<string, string>>;
const forms = (n: number) => [String(n), n.toLocaleString('de-CH'), n.toLocaleString('en-US'), n >= 1e6 ? String(n / 1e6) : '', n >= 1000 && n % 1000 === 0 ? String(n / 1000) : ''].filter(Boolean);
const WORDS: Record<number, string[]> = { 2: ['zwei', 'two'], 3: ['drei', 'three'], 5: ['fünf', 'five', 'fifth'], 7: ['sieben', 'seven'], 30: ['dreissig', 'thirty'], 8: ['acht', 'eight'], 9: ['neun', 'nine'], 10: ['zehn', 'ten'], 11: ['elf', 'eleven'], 12: ['zwölf', 'twelve'], 13: ['dreizehn', 'thirteen'] };

describe('texts match the rules', () => {
  it('every challenge text names the number its goal asks for', () => {
    for (const c of CHALLENGES) for (const lang of ['de', 'en']) {
      const txt = L[lang]['chd.' + c.id] ?? '';
      const ok = forms(c.need).some((x) => txt.includes(x)) || (WORDS[c.need] ?? []).some((w) => txt.toLowerCase().includes(w));
      expect(ok, `${c.id} (${lang}): «${txt}» should name ${c.need}`).toBe(true);
    }
  });

  it('a challenge only says «all» when its number really is all of them (8.7)', () => {
    const all: Record<string, number> = { stories: STORIES.length, mega: MEGAS.length, sites: SITE_IDS.length };
    for (const c of CHALLENGES) {
      const kind = Object.keys(all).find((k) => c.id.startsWith(k) && /^\d+$/.test(c.id.slice(k.length)));
      if (!kind) continue;
      for (const txt of [de['chd.' + c.id], en['chd.' + c.id]]) if (/\b(alle|all)\b/i.test(txt)) expect(c.need, `${c.id}: «${txt}»`).toBe(all[kind]);
    }
  });

  it('no two challenges, badges, scenarios, megaprojects, rushes or cards share a title (9.2)', () => {
    for (const lang of ['de', 'en']) for (const pre of ['ch', 'bd', 'sc.name', 'mega.n', 'rush', 'dec.t']) {
      const seen = new Map<string, string>();
      for (const [k, v] of Object.entries(L[lang])) {
        const m = k.startsWith(pre + '.') ? k.slice(pre.length + 1) : null;
        if (!m || m.includes('.')) continue;
        expect(seen.get(v), `${lang} ${k} «${v}» is also ${pre}.${seen.get(v)}`).toBeUndefined();
        seen.set(v, m);
      }
    }
  });

  it('texts corrected in the full check (8.4) stay correct', () => {
    expect(de['chd.mega8']).not.toMatch(/alle/i);
    expect(en['chd.mega8']).not.toMatch(/\ball\b/i);
    expect(de['chd.ai5']).not.toMatch(/grösste/);
    expect(en['chd.ai5']).not.toMatch(/largest/);
    expect(de['chd.airack']).not.toMatch(/grösste/);
    expect(en['chd.airack']).not.toMatch(/largest/);
    expect(de['bd.intro']).toMatch(/Teilen/);
    expect(en['bd.intro']).toMatch(/sharing/);
  });
});
