// Calls people have made: only sound ones get in, whatever somebody puts into a code, and every one of them can be
// repaired with the commands a player has.
import { describe, expect, it } from 'vitest';
import { CALL_SIZE, CALL_THEMES, FAULTS, OWN_MAX, OWN_NAME, OWN_TEXT, callFixed, callServices, checkOwn, newGame, ownCode, ownFromCode, ownKey, ownLevel, ownPlaces, ownRack, toB64, utf8, type OwnCall, type OwnFault } from '../src/index';
import { technician } from './fixer';

const rnd = (seed: number) => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
/** Any sound call: faults of all kinds, wherever there is room. */
function any(seed: number): OwnCall {
  const r = rnd(seed * 7919 + 3), size = 1 + Math.floor(r() * CALL_SIZE.length), at = ownPlaces(size), want = 1 + Math.floor(r() * OWN_MAX), faults: OwnFault[] = [], used = new Set<string>();
  for (let i = 0; i < 60 && faults.length < want; i++) { const f = FAULTS[Math.floor(r() * FAULTS.length)], n = f.on === 'room' ? 0 : Math.floor(r() * (f.on === 'rack' ? at.racks : at.servers)); if (used.has(f.on + n)) continue; used.add(f.on + n); faults.push({ k: f.id, at: n }); }
  return { theme: CALL_THEMES[Math.floor(r() * CALL_THEMES.length)], name: 'Test ' + seed, text: 'Es raucht. Ein bisschen.', size, faults };
}

describe('calls people have made', () => {
  it('two hundred of them, of all kinds and sizes: every one is broken at first and can be repaired', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const o = checkOwn(any(seed))!; expect(o, String(seed)).toBeTruthy(); const t = technician({ own: o }, 1), c = t.s.call!; o.faults.forEach((f) => kinds.add(f.k));
      expect([c.done, t.log, t.before.fixed.some(Boolean), c.faults.length], seed + JSON.stringify(o.faults)).toEqual([true, [], false, o.faults.length]); expect(callFixed(t.s).every(Boolean) && callServices(t.s).every((x) => x.up)).toBe(true); expect(c.own).toEqual(o); expect(c.id).toBe('own');
    }
    expect(kinds.size).toBe(FAULTS.length);
  }, 60000);

  it('a fault strikes where it was put', () => {
    const s = newGame({ mode: 'endless', call: { own: { theme: 'zoo', name: 'Pinguin', text: '', size: 5, faults: [{ k: 'net', at: 4 }, { k: 'off', at: 1 }, { k: 'breaker', at: 1 }] } } }), ids = Object.keys(s.servers), racks = Object.keys(s.racks);
    const by = Object.fromEntries(s.call!.faults.map((f) => [f.k, f.t])); expect(by.net).toBe(ids[4]); expect(by.off).toBe(ids[1]); expect(by.breaker).toBe(racks[1]); expect((s.servers[ids[4]].loc as { rack: string }).rack).toBe(racks[ownRack(5, 4)]); expect(s.call!.theme).toBe('zoo'); expect(Object.keys(s.servers)).toHaveLength(6);
  });

  it('codes come back as they went, also in the middle of a text, with the time to beat', () => {
    for (let seed = 1; seed <= 50; seed++) { const o = { ...any(seed), name: 'Käse & Öl', text: 'Schnell! «Es» piept … 🧀', best: 83.4, by: 'Leonie' }; expect(ownFromCode('Schaffst du das? ' + ownCode(o) + ' Viel Spass!')).toEqual(o); expect(ownKey(ownFromCode(ownCode({ ...o, best: 12, by: 'X' }))!)).toBe(ownKey(o)); }
    expect(ownCode(any(3)).length).toBeLessThan(260);
  });

  it('nothing unsound gets in', () => {
    const good = any(5), bad = (x: object) => expect(checkOwn({ ...good, ...x }), JSON.stringify(x)).toBeNull(); expect(checkOwn(good)).toEqual(good);
    bad({ theme: 'gym' }); bad({ theme: '__proto__' }); bad({ size: 0 }); bad({ size: 6 }); bad({ size: 1.5 }); bad({ faults: [] }); bad({ faults: 'x' }); bad({ faults: [null] }); bad({ faults: [{ k: 'constructor', at: 0 }] }); bad({ size: 1, faults: [{ k: 'off', at: 2 }] }); bad({ size: 1, faults: [{ k: 'breaker', at: 1 }] }); bad({ faults: [{ k: 'off', at: 0 }, { k: 'net', at: 0 }] }); bad({ faults: [{ k: 'off', at: -1 }] }); bad({ size: 5, faults: [{ k: 'breaker', at: 0 }, { k: 'hog', at: 0 }] });
    for (const x of [null, 7, 'x', [], {}]) expect(checkOwn(x)).toBeNull();
    const long = checkOwn({ ...good, name: '<b>' + 'x'.repeat(90), text: 'a\n\u202eb'.repeat(90), best: -4, by: '<i>' })!; expect(long.name.length).toBeLessThanOrEqual(OWN_NAME); expect(long.name).not.toMatch(/[<>]/); expect([...long.text].length).toBeLessThanOrEqual(OWN_TEXT); expect(long.text).not.toMatch(/[\n\u202e]/); expect(long.best).toBeUndefined();
    // Damaged and hostile codes.
    const code = ownCode(good); for (const x of ['', 'DCS-E1.', 'DCS-R1.' + code.slice(7), code.slice(0, 30), 'DCS-E1.' + toB64(utf8('{"a":1}')), 'DCS-E1.' + toB64(utf8('[1,"bakery","n","t",1,[["off",9]],0,""]')), 'DCS-E1.' + toB64(utf8('[2]'))]) expect(ownFromCode(x), x).toBeNull();
    let r = rnd(99); for (let i = 0; i < 400; i++) { const k = 7 + Math.floor(r() * (code.length - 7)), y = ownFromCode(code.slice(0, k) + 'AZaz09-_'[Math.floor(r() * 8)] + code.slice(k + 1)); if (y) expect(checkOwn(y)).toEqual(y); }
    expect(newGame({ mode: 'endless', call: { own: { ...good, faults: [] } } }).call).toBeNull();
  });

  it('a level from one to five', () => { expect(ownLevel({ faults: [{ k: 'off', at: 0 }] })).toBe(1); expect(ownLevel({ faults: [{ k: 'enc', at: 0 }, { k: 'nocpu', at: 1 }, { k: 'hog', at: 0 }, { k: 'os', at: 2 }] })).toBe(5); });
});
