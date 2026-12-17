// A big data center must fit into what Toki takes for one creation.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHOWCASE_MAX, fromShowcase, migrate, showcaseText, toShowcase } from '../shared/src/index';

describe('showcase size', () => {
  it('the showcase save (231 servers) fits and comes back whole', () => {
    const save = migrate(JSON.parse(readFileSync(new URL('../scripts/showcase-save.json', import.meta.url), 'utf8')));
    const txt = showcaseText(save.state)!;
    expect(txt.length).toBeLessThan(SHOWCASE_MAX);
    const back = fromShowcase(txt)!;
    expect(Object.keys(back.s.servers).length).toBe(toShowcase(save.state).srv.length);
    expect(Object.keys(back.s.racks).length).toBe(Object.keys(save.state.racks).length);
    console.log('showcase characters', txt.length);
  });
});
