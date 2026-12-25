// Only the language in use is loaded; the other one comes when it is chosen, and until then nothing is without words.
import { describe, expect, it } from 'vitest';
import { hasKey, loadLang, t } from '../client/src/i18n';
import { settings } from '../client/src/settings';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

describe('the languages', () => {
  it('switch as soon as the words are there, and never show nothing', async () => {
    const other = settings.lang === 'de' ? 'en' : 'de', own = settings.lang, D = { de, en } as Record<string, Record<string, string>>; expect(t('ui.back')).toBe(D[own]['ui.back']); settings.lang = other; expect(t('ui.back')).toBe(D[own]['ui.back']); expect(await loadLang(other)).toBe(true); expect(t('ui.back')).toBe(D[other]['ui.back']); settings.lang = own; expect(t('ui.back')).toBe(D[own]['ui.back']);
    expect(hasKey('ui.back')).toBe(true); expect(hasKey('ui.nope')).toBe(false); expect(t('ui.nope')).toBe('ui.nope'); expect(t('sc.days', { n: 3 })).toContain('3');
  });
  it('both know the same words', () => { expect(Object.keys(de).filter((k) => !(k in en))).toEqual([]); expect(Object.keys(en).filter((k) => !(k in de))).toEqual([]); });
});
