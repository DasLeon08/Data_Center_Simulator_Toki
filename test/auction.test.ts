// The auction's words: everybody who bids has a name, a habit and something to say when giving up, in both languages.
import { describe, expect, it } from 'vitest';
import { BIDDERS } from '@dcs/shared';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
describe('words of the auction', () => { it('are all there', () => { for (const d of [de, en] as Record<string, string>[]) { for (const b of BIDDERS) for (const k of ['au.b.', 'au.bd.', 'au.out.']) { expect(d[k + b.id], k + b.id).toBeTruthy(); expect(d[k + b.id].length).toBeLessThan(90); } for (const k of ['ok', 'raw', 'box', 'furn']) expect(d['au.d.' + k]).toContain('{n}'); for (const i of [0, 1, 2]) { expect(d['au.air.' + i]).toContain('{w}'); expect(d['au.q.' + i]).toBeTruthy(); } } }); });
