// The words of the call workshop: every fault has a short name in both languages.
import { describe, expect, it } from 'vitest';
import { FAULTS } from '@dcs/shared';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
describe('the call workshop', () => { it('names every fault, short enough for a button', () => { for (const d of [de, en] as Record<string, string>[]) { const l = FAULTS.map((f) => d['ow.f.' + f.id]); for (const x of l) { expect(x).toBeTruthy(); expect(x.length).toBeLessThan(28); } expect(new Set(l).size).toBe(FAULTS.length); for (const k of ['srv', 'rack', 'room']) expect(d['ow.what.' + k]).toBeTruthy(); } }); });
