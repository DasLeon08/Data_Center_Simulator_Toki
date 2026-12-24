// The firewall duty's words: every rule has a name, a line for the board, an explanation, a reproach and a true fact, in both languages.
import { describe, expect, it } from 'vitest';
import { DOORS_NET, GATE_RULES, SHIFTS } from '@dcs/shared';
import { Scores, type RecordStore, type Records } from '../client/src/scores';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
describe('firewall duty', () => {
  it('has all its words', () => { for (const d of [de, en] as Record<string, string>[]) { for (const r of GATE_RULES) for (const k of ['ga.n.', 'ga.r.', 'ga.e.', 'ga.bad.', 'ga.f.']) { expect(d[k + r], k + r).toBeTruthy(); expect(d[k + r].length, k + r).toBeLessThan(190); } for (const x of Object.keys(DOORS_NET)) expect(d['ga.door.' + x]).toBeTruthy(); for (let i = 0; i <= SHIFTS.length; i++) { expect(d['ga.i.' + i]).toBeTruthy(); if (i) expect(d['ga.t.' + i]).toBeTruthy(); } } });
  it('sends an endless duty to its list and remembers the best', () => { const sent: [number, string?][] = []; let kept: Records = {}; const store: RecordStore = { load: () => JSON.parse(JSON.stringify(kept)), save: (r) => { kept = r; } }, s = new Scores((n, b) => { sent.push([n, b]); }, store); expect(s.gateDone(0)).toEqual({ sent: false, best: false }); expect(s.gateDone(900)).toEqual({ sent: true, best: true }); expect(s.gateDone(400)).toEqual({ sent: true, best: false }); expect(s.gateBest()).toBe(900); expect(sent).toEqual([[900, 'firewall'], [400, 'firewall']]); });
});
