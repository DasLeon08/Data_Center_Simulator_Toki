// The cat: trust grows slowly and only so much a day, brings presents, a nose for broken parts and a better mood, and
// nothing that upsets the balance.
import { describe, expect, it } from 'vitest';
import { C, CAT_COATS, CAT_GIFTS, CAT_HEARTS, CAT_MOOD, CAT_PET, CAT_PETS, SAVE_VERSION, catGift, catHearts, catName, catNight, catPoints, crewWish, feedCat, migrate, newCat, petCat, toSave } from '../src/index';
import { setup } from './helpers';

const game = () => { const t = setup({ seed: 5, diff: 0 }); return t; };
describe('the cat', () => {
  it('trust grows with strokes, three a day, with a full bowl and a place of its own; five hearts take about ten days', () => {
    const t = game(), s = t.s; expect(s.cat.love).toBe(0); for (let i = 0; i < 8; i++) expect(t.cmd({ c: 'cat', a: 'pet' })).toBe(true); expect(s.cat.love).toBe(CAT_PET * CAT_PETS); expect(s.cat.all).toBe(8); s.time += C.DAY; petCat(s); expect(s.cat.love).toBe(CAT_PET * CAT_PETS + CAT_PET); expect(feedCat(s)).toBe(true); expect(feedCat(s)).toBe(false);
    const days = (care: boolean) => { const q = game().s; let d = 0; while (catHearts(q.cat.love) < 5 && d < 99) { d++; for (let i = 0; i < 3; i++) petCat(q); if (care) { feedCat(q); q.furn.a = { id: 'a', k: 'catbed', room: 'closet', x: 1, z: 1, c: 0 }; catNight(q); } q.time += C.DAY; } return d; }; expect(days(false)).toBeGreaterThan(9); expect(days(false)).toBeLessThan(13); expect(days(true)).toBeLessThan(days(false)); expect(CAT_HEARTS.map((x) => catHearts(x))).toEqual([1, 2, 3, 4, 5]); expect(catHearts(0)).toBe(0);
  });
  it('brings something every few days, in daylight, and never anything worth a fortune', () => {
    const t = game(), s = t.s, seen = new Set<string>(); let n = 0, money = s.money; for (let i = 0; i < 2000 && !n; i++) { s.time += 30; if (catGift(s)) n++; } expect(n).toBe(0); s.cat.love = 30; let last = -1e9; const gaps: number[] = [];
    for (let i = 0; i < 24000; i++) { s.time += 30; const g = catGift(s); if (!g) continue; n++; seen.add(g.id); const h = (s.time % C.DAY) / 60; expect(h).toBeGreaterThanOrEqual(8); expect(h).toBeLessThan(19.6); if (last > 0) gaps.push(s.time - last); last = s.time; if (g.id === 'part') expect(s.inv[g.part!]).toBeGreaterThan(0); } expect(seen.size).toBe(CAT_GIFTS.length); expect(Math.min(...gaps)).toBeGreaterThan(1.3 * C.DAY); expect(Math.max(...gaps)).toBeLessThan(3.6 * C.DAY); expect(s.cat.gifts).toBe(n); expect((s.money - money) / n).toBeLessThan(15);
  });
  it('sits down in front of racks with a fault, once it trusts somebody, and lifts the mood in the office', () => {
    const t = game(), s = t.s, id = t.server(), rack = (s.servers[id].loc as { rack: string }).rack; s.incidents.x = { id: 'x', k: 'disk', target: id, n: 0, at: s.time + 60, until: 1e9, ph: 0, scrub: false } as never; expect(catPoints(s)).toBeNull(); s.cat.love = 45; expect(catPoints(s)).toBe(rack); s.incidents.x.k = 'outage'; expect(catPoints(s)).toBeNull(); const was = crewWish(s, 'sales', false).to; s.cat.love = 70; expect(crewWish(s, 'sales', false).to - was).toBe(CAT_MOOD);
  });
  it('has a name and one of six coats, whatever one sends, and comes into older saves', () => {
    const t = game(), s = t.s; expect(t.cmd({ c: 'cat', a: 'look', name: '  <b>Mia</b>  die   Erste und Einzige ', coat: 4 })).toBe(true); expect(s.cat.name).toBe('bMia/b die Erste'); expect(s.cat.coat).toBe(4); t.cmd({ c: 'cat', a: 'look', coat: 99 }); expect(s.cat.coat).toBe(CAT_COATS - 1); t.cmd({ c: 'cat', a: 'look', coat: -3, name: '' }); expect(s.cat.coat).toBe(0); expect(s.cat.name).toBe(''); expect(catName(7)).toBe('');
    const save = JSON.parse(JSON.stringify(toSave(s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))); save.v = 44; delete save.state.cat; const m = migrate(save); expect(m.v).toBe(SAVE_VERSION); expect(m.state.cat).toEqual(newCat(m.state.rng));
  });
});
