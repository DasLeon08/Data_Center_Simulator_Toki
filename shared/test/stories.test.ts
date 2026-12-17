import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, STORY_BY_ID, migrate, titleOf, toSave } from '../src/index';
import { setup } from './helpers';

describe('customer stories', () => {
  it('a regular customer turns up with the first chapter', () => {
    const t = setup();
    t.run(40, 1);
    const o = Object.values(t.s.offers).find((x) => x.story === 'pixelpost');
    expect(o).toBeDefined();
    expect(o!.cust).toBe('Pixelpost');
    expect(o!.chap).toBe(0);
    expect(t.toasts()).toContain('t.storyNew');
  });

  it('finishing a chapter opens the next, the last one pays the bonus', () => {
    const t = setup();
    const sv = t.server({ cpus: ['cpu_v8'], ram: ['ram4_16'] });
    const d = STORY_BY_ID.pixelpost;
    // Setting up the server took a while: the first chapter may be on offer already; start at the last one instead.
    for (const o of Object.values(t.s.offers)) if (o.story) delete t.s.offers[o.id];
    t.s.stories.pixelpost = { ch: d.chapters.length - 1, next: 0, done: false };
    t.run(1);
    const o = Object.values(t.s.offers).find((x) => x.story === 'pixelpost')!;
    expect(o.chap).toBe(d.chapters.length - 1);
    // Make the last chapter small and short so the test server serves it.
    Object.assign(o, { req: { svc: 'web', cores: 2, ram: 4 }, days: 1, sla: 0.99, traffic: 5 });
    t.cmd({ c: 'accept', offer: o.id });
    const cid = Object.values(t.s.contracts).find((c) => c.story === 'pixelpost')!.id;
    t.cmd({ c: 'assign', contract: cid, server: sv });
    const money = t.s.money;
    t.run(C.DAY + 30, 1);
    expect(t.s.stories.pixelpost.done).toBe(true);
    expect(t.s.stats.stories).toBe(1);
    expect(t.s.money).toBeGreaterThan(money + d.bonus);
    expect(t.toasts()).toContain('t.storyDone');
    // No plain renewal for a story chapter.
    expect(Object.values(t.s.offers).some((x) => x.cust === 'Pixelpost')).toBe(false);
  });

  it('a declined chapter comes back later', () => {
    const t = setup();
    t.run(40, 1);
    const o = Object.values(t.s.offers).find((x) => x.story === 'pixelpost')!;
    t.cmd({ c: 'decline', offer: o.id });
    t.run(60, 1);
    expect(Object.values(t.s.offers).some((x) => x.story === 'pixelpost')).toBe(false);
    t.s.time = t.s.stories.pixelpost.next;
    t.run(2, 1);
    expect(Object.values(t.s.offers).some((x) => x.story === 'pixelpost')).toBe(true);
  });
});

describe('company', () => {
  it('name, colour and logo are kept, unsafe characters removed', () => {
    const t = setup();
    expect(t.cmd({ c: 'company', name: '  <Alpen>  Cloud & Co  ', color: 3, logo: 9 })).toBe(true);
    expect(t.s.company.name).toBe('Alpen Cloud Co');
    expect(t.s.company.color).toBe(3);
    expect(t.s.company.logo).toBe(C.CO_LOGOS - 1);
  });

  it('decoration costs money once, the first in a room adds reputation', () => {
    const t = setup();
    const money = t.s.money, rep = t.s.rep;
    expect(t.cmd({ c: 'deco', room: 'closet', k: 'sign' })).toBe(true);
    expect(t.cmd({ c: 'deco', room: 'closet', k: 'sign' })).toBe(false);
    expect(t.cmd({ c: 'deco', room: 'closet', k: 'plants' })).toBe(true);
    expect(t.cmd({ c: 'deco', room: 'roomA', k: 'plants' })).toBe(false);
    expect(money - t.s.money).toBe(C.DECO_PRICE.sign + C.DECO_PRICE.plants);
    expect(t.s.rep).toBeCloseTo(rep + 1, 0);
  });

  it('titles follow the reputation', () => {
    expect(titleOf(0)).toBe(0);
    expect(titleOf(45)).toBe(2);
    expect(titleOf(99)).toBe(5);
    const t = setup();
    t.s.rep = 62;
    t.run(2);
    expect(t.s.company.title).toBe(3);
    expect(t.toasts()).toContain('t.newTitle');
  });

  it('a version 14 save gets stories and a company', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 14;
    delete save.state.stories; delete save.state.company; delete save.state.stats.stories;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.company.name).toBe('');
    expect(m.state.stories).toEqual({});
  });
});
