// The tablet: every page behind exactly one button, never more than ten buttons however much of the game is open, and a
// button that leads to where something waits.
import { describe, expect, it } from 'vitest';
import { ROOMS, SITE_IDS, newGame, type SimState } from '@dcs/shared';
import { GROUPS, TAB_ICON, groupBadge, groupPage, mgmtGroups, type MgmtTab } from '../client/src/ui/mgmt';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const game = (o: object = {}): SimState => newGame({ mode: 'endless', diff: 2, capital: 100000, seed: 1, calm: false, ...o } as never);
/** Everything there is: all rooms, all research that opens a page, a customer and a server. */
function everything(mode: 'career' | 'endless'): SimState {
  const s = game({ mode });
  s.stage = 17;
  for (const r of ROOMS) s.rooms[r.id].owned = true;
  s.research.done.push('robots', 'gpu', 'quantum', 'energy');
  s.contracts.k1 = { id: 'k1', up: true, server: 'x', req: { svc: 'web' } } as never;
  s.servers.x = { id: 'x', loc: { t: 'rack', rack: 'closet:0', u: 1 }, contracts: ['k1'], disks: [], gpus: [], gpuH: [], pw: 'on' } as never;
  return s;
}

describe('tablet', () => {
  it('has every page in exactly one group, with a sign and a name in both languages', () => {
    const pages = GROUPS.flat();
    expect(new Set(pages).size).toBe(pages.length);
    expect([...pages].sort()).toEqual(Object.keys(TAB_ICON).sort());
    for (const id of pages) for (const lang of [de, en]) expect(lang['mg.tab.' + id], id).toBeTruthy();
  });

  it('never shows more than ten buttons, so each has a number key', () => {
    for (const mode of ['career', 'endless'] as const) for (const coop of [false, true]) expect(mgmtGroups(everything(mode), coop).length).toBeLessThanOrEqual(10);
    expect(SITE_IDS.length).toBeGreaterThan(20);
  });

  it('starts small and grows: no page before there is something on it', () => {
    const flat = (s: SimState) => mgmtGroups(s, false).flat();
    const first = flat(game({ mode: 'career' }));
    for (const id of ['srv', 'cust', 'energy', 'robots', 'ai', 'quantum', 'staff', 'mega', 'team'] as MgmtTab[]) expect(first, id).not.toContain(id);
    expect(first).toContain('career');
    expect(flat(game({ mode: 'tutorial' }))).toEqual(['over', 'log', 'jobs', 'shop', 'research', 'build', 'money', 'help']);
    const all = flat(everything('career'));
    for (const id of ['srv', 'cust', 'energy', 'robots', 'ai', 'quantum', 'staff', 'mega', 'deco', 'cal'] as MgmtTab[]) expect(all, id).toContain(id);
    expect(mgmtGroups(everything('career'), true).flat()).toContain('team');
  });

  it('adds up what waits in a group and leads to the page where it does', () => {
    const s = everything('endless'), ai = mgmtGroups(s, false).find((g) => g.includes('quantum'))!;
    expect(groupBadge(s, ai).n).toBe(0);
    expect(groupPage(s, ai)).toBe('ai');
    s.quantum.offers.push({ id: 'q1' } as never, { id: 'q2' } as never);
    expect(groupBadge(s, ai)).toEqual({ n: 2, bad: false });
    expect(groupPage(s, ai)).toBe('quantum');
  });
});
