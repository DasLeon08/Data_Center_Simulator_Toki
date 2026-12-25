// The quick search: the right thing first, small slips forgiven, nothing without a name, and every page has its words.
import { describe, expect, it } from 'vitest';
import { newGame, RESEARCH, SITE_IDS, STAFF, type Contract, type Server, type SimState } from '@dcs/shared';
import { settings } from '../client/src/settings';
import { almost, find, plainWord, type Hit } from '../client/src/search';
import { searchIndex } from '../client/src/ui/search';
import { GROUPS } from '../client/src/ui/mgmt';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
import { loadLang } from '../client/src/i18n';
// The game loads only the language in use; here both are needed.
await loadLang('de'); await loadLang('en');

// The handbook asks whether the game runs inside Toki.
(globalThis as { window?: unknown }).window ??= globalThis;
const rich = (): SimState => {
  const s = newGame({ mode: 'career', seed: 4 }); s.stage = 14; s.research.done = RESEARCH.map((r) => r.id); for (const id of ['office', 'roomA', 'hall', ...SITE_IDS]) if (s.rooms[id]) s.rooms[id].owned = true; for (const r of STAFF) s.staff[r.id] = true; s.stats.accepted = 5; s.stats.built = 30; s.paper.no = 1; s.finds.got = ['abacus']; s.chron = { l: [{ t: 1, k: 'start' }], s: [], i: 0 };
  s.contracts.c1 = { id: 'c1', cust: 'Alpen Käserei', req: { svc: 'web' }, start: 1 } as unknown as Contract; s.servers.v1 = { id: 'v1', name: 'Edelweiss-07', loc: { t: 'rack', rack: 'closet:0', u: 1 } } as unknown as Server; return s;
};
const all = () => searchIndex({} as never, rich(), true), top = (q: string, n = 1) => find(all(), q).slice(0, n).map((x) => x.id);

describe('finding', () => {
  it('letters without dots, and a slip of the finger', () => { expect(plainWord('Lüfter & Café')).toBe('luefter & cafe'); expect(almost('speichr', 'speicher')).toBe(true); expect(almost('kuhlnug', 'kuhlung')).toBe(true); expect(almost('netzwark', 'netzwerk')).toBe(true); expect(almost('kat', 'katze')).toBe(false); expect(almost('xetz', 'netz')).toBe(false); expect(almost('hund', 'katze')).toBe(false); });
  it('the name counts more than a keyword, and every word has to fit', () => { const l: Hit[] = [{ id: 'a', text: 'Katze', path: '', icon: '' }, { id: 'b', text: 'Futter', path: '', icon: '', words: 'katze' }, { id: 'c', text: 'Katzenbaum', path: '', icon: '' }]; expect(find(l, 'katze').map((x) => x.id)).toEqual(['a', 'c', 'b']); expect(find(l, 'katze baum')).toEqual([l[2]]); expect(find(l, '   ')).toEqual([]); expect(find(l, 'katze hund')).toEqual([]); });
});
describe('what there is to find', () => {
  it('everything has a name, a place and an id of its own, in both languages', () => {
    for (const lang of ['de', 'en'] as const) { settings.lang = lang; const l = all(); expect(l.length).toBeGreaterThan(250); expect(new Set(l.map((x) => x.id)).size).toBe(l.length); for (const x of l) { expect(x.text, x.id).toBeTruthy(); expect(x.path, x.id).toBeTruthy(); expect(x.text + x.path + (x.words ?? ''), x.id).not.toMatch(/undefined|\b(se|mg|fu|kind|res|hl|hld|ch|set|svc|staff)\.[a-z]\w*/); } }
    settings.lang = 'de'; for (const id of GROUPS.flat()) for (const d of [de, en] as Record<string, string>[]) expect(d['se.k.' + id], id).toBeTruthy();
  });
  it('German', () => { settings.lang = 'de'; expect(top('stadt')).toEqual(['city']); expect(top('katze')).toEqual(['cat']); expect(top('sofa')).toEqual(['fu-sofa']); expect(top('käserei')).toEqual(['ct-c1']); expect(top('edelw')).toEqual(['sv-v1']); expect(top('foto')).toEqual(['photo']); expect(top('fotmodus')).toEqual(['photo']); expect(top('musik', 3)).toContain('st-music'); expect(top('möbel')).toEqual(['deco']); expect(top('moebel')).toEqual(['deco']); expect(top('kredit')).toEqual(['money']); expect(top('mara')).toEqual(['crew-tech']); expect(top('raid', 3).some((x) => x === 'hl-raid')).toBe(true); expect(top('statistik')).toEqual(['stats']); expect(top('störung', 3)).toContain('over'); });
  it('English', () => { settings.lang = 'en'; expect(top('town')).toEqual(['city']); expect(top('cat')).toEqual(['cat']); expect(top('furniture')).toEqual(['deco']); expect(top('loan')).toEqual(['money']); expect(top('newspaper')).toEqual(['paper']); expect(top('cooling', 4).length).toBeGreaterThan(1); settings.lang = 'de'; });
  it('a new game offers only what it has', () => { const s = newGame({ mode: 'career', seed: 4 }), l = searchIndex({} as never, s, false).map((x) => x.id); expect(l).not.toContain('moon'); expect(l).not.toContain('brand'); expect(l).not.toContain('team'); expect(l).not.toContain('crew-tech'); expect(l).toContain('shop'); });
});
