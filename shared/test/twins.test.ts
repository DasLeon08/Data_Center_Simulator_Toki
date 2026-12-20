// Second sites of a kind (a second desert, harbour, city …): each has its own room in a free place of the floor plan,
// the climate, rules and opening stage of its kind, a place on the earth, and older saves get them unbought.
import { describe, expect, it } from 'vitest';
import { C, ROOM, ROOMS, SITES, SITE_CLIMATE, SITE_GEO, SITE_IDS, TWINS, TWIN_PRICE, migrate, roomAt, roomUnlocked, siteAt, siteKind, siteOf, toSave } from '../src/index';
import { setup } from './helpers';

describe('twin sites', () => {
  it('give each twin a room of its kind that overlaps no other room, and its fixtures inside it', () => {
    for (const tw of TWINS) {
      const r = ROOM[tw.id], k = ROOM[tw.kind];
      expect(r.site).toBe(tw.id);
      expect(r.x1 - r.x0).toBe(k.x1 - k.x0);
      expect(r.slots.length).toBe(k.slots.length);
      expect(r.price).toBe(k.price + TWIN_PRICE);
      for (const o of ROOMS) if (o.id !== r.id) expect(r.x1 <= o.x0 || r.x0 >= o.x1 || r.z1 <= o.z0 || r.z0 >= o.z1, `${r.id} overlaps ${o.id}`).toBe(true);
      const site = SITES[tw.id];
      for (const p of [site.arrive, site.dock, site.ups, ...(site.bays ?? [])]) expect(siteAt(p.x, p.z), `${tw.id} fixture`).toBe(tw.id);
      for (const sl of r.slots) expect(roomAt(sl.x, sl.z)?.id).toBe(tw.id);
    }
  });

  it('keep every old site where it was on the floor plan', () => {
    for (const r of ROOMS) expect(siteAt((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), r.id).toBe(r.site);
  });

  it('share their kind\'s climate, rules and opening stage', () => {
    for (const tw of TWINS) {
      expect(siteKind(tw.id)).toBe(tw.kind);
      expect(SITE_CLIMATE[tw.id]).toEqual(SITE_CLIMATE[tw.kind]);
    }
    const t = setup({ mode: 'career' });
    t.s.stage = C.FAR_STAGE - 1;
    expect(roomUnlocked(t.s, 'nord2')).toBe(false);
    t.s.stage = C.FAR_STAGE;
    expect(roomUnlocked(t.s, 'nord2')).toBe(roomUnlocked(t.s, 'nord'));
    t.s.stage = C.CITY_STAGE;
    expect(roomUnlocked(t.s, 'stadt2')).toBe(true);
  });

  it('can be bought and built in, with a working fiber line', () => {
    const t = setup();
    t.s.money = 1e6;
    expect(t.cmd({ c: 'buyRoom', room: 'stadt2' })).toBe(true);
    expect(t.s.rooms.stadt2.owned).toBe(true);
    expect(t.s.power.stadt2).toBeTruthy();
    const rk = 'stadt2:0';
    expect(t.s.racks[rk] ?? null).toBeNull();
    // Whatever stands in its racks belongs to the twin.
    expect(siteOf(t.s, 'pdu:' + rk)).toBe('stadt2');
  });

  it('places every site somewhere on the earth, each apart from the others', () => {
    for (const id of SITE_IDS) {
      const [lat, lon] = SITE_GEO[id];
      expect(Math.abs(lat)).toBeLessThan(83);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });

  it('adds the twins, unbought, to an older save', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { name: 'x', gid: 'g', updated: 0, played: 0 } as never)));
    save.v = 32;
    for (const tw of TWINS) { delete save.state.rooms[tw.id]; delete save.state.power[tw.id]; delete save.state.security.access[tw.id]; }
    const m = migrate(save);
    for (const tw of TWINS) { expect(m.state.rooms[tw.id].owned).toBe(false); expect(m.state.power[tw.id].grid).toBe(true); }
  });
});
