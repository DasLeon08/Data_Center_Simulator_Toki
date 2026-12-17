import { describe, expect, it } from 'vitest';
import { fromShowcase, showcaseText } from '../src/index';
import { setup } from './helpers';

describe('showcases for sharing', () => {
  it('keep racks, servers, their places and the company look', () => {
    const t = setup({ capital: 100_000 });
    const a = t.server({}, 'raid1', 'web', 1), b = t.server({ case: 'case2u' }, 'raid1', 'web', 3);
    t.s.company.name = 'Muster AG'; t.s.company.color = 3;
    const txt = showcaseText(t.s)!;
    const got = fromShowcase(txt)!;
    expect(got).not.toBeNull();
    const vs = got.s;
    expect(Object.keys(vs.racks)).toEqual(Object.keys(t.s.racks));
    expect(Object.values(vs.servers).map((v) => [v.case, (v.loc as { u: number }).u]).sort()).toEqual([[t.s.servers[a].case, 1], [t.s.servers[b].case, 3]].sort());
    expect(vs.company.name).toBe('Muster AG');
    expect(vs.company.color).toBe(3);
    expect(got.st.srv).toBe(2);
    // Every server is plugged in and on the rack's switch, so the lights show as in the real game.
    expect(Object.values(vs.cables).filter((c) => c.k === 'pwr')).toHaveLength(2);
    expect(Object.values(vs.cables).filter((c) => c.k === 'net').length).toBeGreaterThanOrEqual(2);
  });

  it('rejects what is not a showcase and leaves out everything invalid', () => {
    for (const bad of ['', 'nonsense', '{"v":2}', 'null', '[]', 42, null, undefined]) expect(fromShowcase(bad)).toBeNull();
    const evil = {
      v: 1,
      co: { name: 'x'.repeat(500) + '\u0007', color: 99, logo: -5, title: 1e9, deco: { __proto__: ['sign'], closet: ['sign', 'bomb', 7], nowhere: ['logo'] } },
      rooms: ['closet', 'roomA', 'hacker', { a: 1 }],
      ups: { hq: 99, mars: 3 },
      robots: 'many',
      awards: [3, 9, -1, 'x'],
      mega: { cable: 7, toString: 3 },
      st: { srv: -4, rate: 'lots', mode: 'evil' },
      racks: [['closet:0', 999, 5, 1], ['roomA:0', 1, 0, 0], ['roomB:0', 1, 0, 0], ['../etc', 1, 1, 1], 'x'],
      srv: [['closet:0', 1, 'case1u', 'A', 2, 99, 'hdd2', 1], ['closet:0', 1, 'case1u', 'overlap', 0, 1, 'hdd2', 1], ['closet:0', 19, 'case4u', 'too high', 0, 1, 'hdd2', 1],
        ['closet:0', 5, 'rocket', 'bad case', 0, 0, '', 1], ['roomB:0', 1, 'case1u', 'room not owned', 0, 0, '', 1], ['closet:0', 3, 'case2u', 'ok', 0, 2, 'nope', 0]],
      sw: [['closet:0', 20, 'sw8'], ['closet:0', 20, 'sw16'], ['roomA:0', 20, 'laser']],
      links: [['closet:0', 'router'], ['closet:0', 'closet:0'], ['x', 'y']],
    };
    const got = fromShowcase(JSON.stringify(evil))!;
    const s = got.s;
    expect(s.company.name.length).toBe(24);
    expect(s.company.color).toBe(7);
    expect(s.company.logo).toBe(0);
    expect(Object.keys(s.company.deco)).toEqual(['closet']);
    expect(s.company.deco.closet).toEqual(['sign']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(s.rooms.roomA.owned).toBe(true);
    expect(s.rooms.roomB.owned).toBe(false);
    expect(s.power.hq.ups).toBeLessThan(10);
    expect(Object.keys(s.racks).sort()).toEqual(['closet:0', 'roomA:0']);
    expect(s.racks['closet:0'].pdu).toBeLessThan(10);
    const names = Object.values(s.servers).map((v) => v.name).sort();
    expect(names).toEqual(['A', 'ok']);
    const a = Object.values(s.servers).find((v) => v.name === 'A')!;
    expect(a.disks.length).toBe(4);
    expect(a.gpus.length).toBe(2);
    expect(Object.values(s.servers).find((v) => v.name === 'ok')!.disks[0].p).toBe('hdd2');
    expect(Object.keys(s.switches)).toHaveLength(1);
    expect(Object.values(s.cables).some((c) => c.b?.d === 'router')).toBe(true);
    expect(s.mega.cable.stage).toBe(3);
    expect(Object.keys(s.mega)).toEqual(['cable']);
    expect(got.st.srv).toBe(0);
    expect(got.st.mode).toBe('endless');
  });
});
