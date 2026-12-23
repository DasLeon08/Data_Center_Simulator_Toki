// Checks that belong to the whole project: toki.json against Toki's rules, and complete translations.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_INFO, AI_VERSIONS, CHALLENGES, DECISIONS, MEGAS, REVIEW_LINES, OS_LIST, PART_LIST, RESEARCH, ROOMS, SCENARIOS, SERVICES, SITE_IDS, STAFF, siteKind, STAGES, STORIES, TITLES } from '../shared/src/index';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const files = (dir: string): string[] => readdirSync(join(root, dir)).flatMap((f) => {
  const p = join(dir, f);
  return statSync(join(root, p)).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
});

describe('toki.json', () => {
  const toki = JSON.parse(read('toki.json'));

  it('has the fields Toki reads', () => {
    expect(toki.title).toBe('Data Center Simulator');
    expect(toki.slug).toBe('data-center-simulator');
    expect(toki.category).toBe('strategy');
    expect(toki.multiplayer).toBe(true);
    expect(toki.max_players).toBe(4);
    expect(toki.join_param).toBe('room');
    expect(toki.folder).toBe('client/dist');
    for (const k of ['description', 'description_de', 'controls', 'engine', 'version']) expect(typeof toki[k], k).toBe('string');
  });

  it('lists exactly the achievements the game can award, within Toki\'s limits', () => {
    expect(toki.achievements.length).toBeLessThanOrEqual(30);
    expect(toki.achievements.map((a: { id: string }) => a.id)).toEqual(ACHIEVEMENT_INFO.map((a) => a.id));
    for (const a of toki.achievements) {
      const src = ACHIEVEMENT_INFO.find((x) => x.id === a.id)!;
      expect(a).toEqual({ id: src.id, name: src.name, name_de: src.name_de, description: src.description, description_de: src.description_de, icon: src.icon });
      expect(a.id).toMatch(/^[A-Za-z0-9_.-]{1,32}$/);
      for (const n of [a.name, a.name_de]) expect(n.length, n).toBeLessThanOrEqual(40);
      for (const d of [a.description, a.description_de]) { expect(d.length, d).toBeLessThanOrEqual(120); expect(d).not.toMatch(/\n/); }
    }
    // Every achievement the simulation or the client reports is known to Toki.
    const ids = new Set(ACHIEVEMENT_INFO.map((a) => a.id));
    const used = [...files('shared/src'), ...files('client/src')].flatMap((f) => [...read(f).matchAll(/(?:\bach|achievement)\('([a-z0-9-]+)'/g)].map((m) => m[1]));
    expect(used.length).toBeGreaterThan(10);
    for (const id of used) expect(ids.has(id) || /^stage-$/.test(id), id).toBe(true);
  });

  it('describes the high-score lists the game sends scores to', () => {
    expect(['high', 'low']).toContain(toki.score_order);
    expect(['points', 'time']).toContain(toki.score_format);
    expect(toki.boards.length).toBeLessThanOrEqual(10);
    for (const b of toki.boards) {
      expect(b.id, b.id).toMatch(/^[A-Za-z0-9_.-]{0,32}$/);
      for (const n of [b.name, b.name_de]) { expect(n.length, n).toBeGreaterThan(0); expect(n.length, n).toBeLessThanOrEqual(40); }
      if (b.id) { expect(['high', 'low']).toContain(b.score_order); expect(['points', 'time']).toContain(b.score_format); }
    }
    // The ids in the code are exactly the lists besides the main one.
    const ids = [...read('client/src/scores.ts').matchAll(/^export const BOARD_\w+ = '([^']+)';/gm)].map((m) => m[1]).sort();
    expect(ids.length).toBeGreaterThan(0);
    expect(toki.boards.map((b: { id: string }) => b.id).filter(Boolean).sort()).toEqual(ids);
    expect(toki.boards.filter((b: { id: string }) => b.id === '').length).toBe(1);
  });

  it('points to pictures that are part of the build', () => {
    for (const p of [toki.cover_image, ...toki.screenshots]) expect(existsSync(join(root, 'client/public', p)), p).toBe(true);
    expect(toki.screenshots.length).toBeGreaterThanOrEqual(3);
    // Toki shows at most four screenshots.
    expect(toki.screenshots.length).toBeLessThanOrEqual(4);
  });
});

describe('translations', () => {
  const D = de as Record<string, string>, E = en as Record<string, string>;
  const holes = (s: string) => [...s.matchAll(/\{([a-z0-9]+)\}/gi)].map((m) => m[1]).sort().join(',');

  it('German and English have the same keys and placeholders', () => {
    expect(Object.keys(D).filter((k) => !(k in E))).toEqual([]);
    expect(Object.keys(E).filter((k) => !(k in D))).toEqual([]);
    const differ = Object.keys(E).filter((k) => [...new Set(holes(D[k]).split(','))].join() !== [...new Set(holes(E[k]).split(','))].join());
    expect(differ).toEqual([]);
    expect(Object.keys(E).filter((k) => !E[k].trim() || !D[k].trim())).toEqual([]);
  });

  it('every text the client asks for exists', () => {
    const missing = new Set<string>();
    for (const f of files('client/src')) {
      if (f.includes('/lang/')) continue;
      for (const m of read(f).matchAll(/\bt\('([A-Za-z0-9_.-]+)'\s*[,)]/g)) if (!(m[1] in E)) missing.add(m[1]);
    }
    expect([...missing]).toEqual([]);
  });

  it('every message of the simulation exists', () => {
    const sim = files('shared/src').map(read).join('\n');
    const missing = new Set<string>();
    for (const m of sim.matchAll(/toast\('([A-Za-z0-9_.]+)'(?! \+)/g)) if (!(m[1] in E)) missing.add(m[1]);
    // Refusals are returned as codes and shown as r.<code>.
    const simSrc = read('shared/src/sim.ts');
    const apply = simSrc.slice(simSrc.indexOf('apply('), simSrc.indexOf('step('));
    const codes = [...apply.matchAll(/return '([a-z][a-z0-9_]+)'/g)].map((m) => m[1]);
    expect(codes.length).toBeGreaterThan(20);
    // bench_ and req_ are prefixes: the reason follows (checked below with the build and requirement checks).
    for (const c of codes) if (!c.endsWith('_') && !('r.' + c in E)) missing.add('r.' + c);
    for (const m of read('shared/src/build.ts').matchAll(/(?:return|miss\.push\() ?'([a-z][a-z0-9_]+)'/g)) if (!('r.bench_' + m[1] in E) && !('r.req_' + m[1] in E) && !('r.' + m[1] in E) && !('post.' + m[1] in E) && !('raid.' + m[1] in E)) missing.add(m[1]);
    expect([...missing]).toEqual([]);
  });

  it('names exist for everything the catalogue and the career contain', () => {
    const need: string[] = [];
    for (const r of ROOMS) need.push('room.' + r.id);
    for (const s of SERVICES) need.push('svc.' + s, 'svcd.' + s);
    for (const o of OS_LIST) need.push('os.' + o.id);
    for (const r of RESEARCH) need.push('res.' + r.id, 'resd.' + r.id);
    STAGES.forEach((_, i) => need.push('stage.' + (i + 1)));
    need.push('stage.' + (STAGES.length + 1));
    for (const k of new Set(PART_LIST.map((p) => p.kind))) need.push('kind.' + k);
    for (const l of ['single', 'raid0', 'raid1', 'raid5', 'raid10']) need.push('raidl.' + l);
    for (const f of new Set(STAGES.map((s) => s.fault).filter(Boolean))) need.push('fault.' + f);
    for (const g of new Set(STAGES.flatMap((s) => s.goals.map((x) => x.k)))) if (g !== 'room') need.push('goal.' + g);
    expect(need.filter((k) => !(k in E))).toEqual([]);
  });

  it('names exist for the later systems: challenges, stories, sites, team, titles, handbook', () => {
    const need: string[] = [];
    for (const c of CHALLENGES) need.push('ch.' + c.id, 'chd.' + c.id);
    for (const st of STORIES) { st.chapters.forEach((_, i) => need.push('story.' + st.id + '.' + i)); need.push('story.' + st.id + '.done'); }
    for (const id of SITE_IDS) { need.push('site.' + id, 'map.short.' + id); if (id !== 'hq') need.push('site.to.' + id); if (id !== 'hq' && id !== 'dc2') need.push('mg.climate.' + siteKind(id)); }
    for (const r of STAFF) need.push('staff.' + r.id, 'cw.fx.' + r.id, 'cw.like.' + r.id, 'staff.name.' + r.id);
    TITLES.forEach((_, i) => need.push('title.' + i));
    for (const v of AI_VERSIONS) if (v.v >= 2) need.push('ai.perk' + v.v);
    for (const k of ['sign', 'plants', 'logo', 'lights']) need.push('deco.' + k);
    // The handbook's topics are listed in client/src/ui/help.ts.
    for (const m of read('client/src/ui/help.ts').matchAll(/\{ id: '(\w+)', open:/g)) need.push('hl.' + m[1], 'hld.' + m[1]);
    for (const d of SCENARIOS) need.push('sc.name.' + d.id, 'sc.d.' + d.id, 'sc.goal.' + d.id);
    for (const d of DECISIONS) for (const k of ['t', 'd', 'a', 'b']) need.push('dec.' + k + '.' + d.id);
    for (const d of MEGAS) need.push('mega.n.' + d.id, 'mega.d.' + d.id);
    for (let st = 1; st <= 5; st++) for (let i = 0; i < REVIEW_LINES; i++) need.push('rev.' + st + '.' + i);
    // The badges are listed in client/src/badges.ts.
    for (const m of read('client/src/badges.ts').matchAll(/\{ id: '([\w-]+)', icon:/g)) need.push('bd.' + m[1], 'bdd.' + m[1]);
    for (const k of ['hello', 'passed', 'behind', 'expand', 'outage', 'price', 'priceNo', 'ad']) need.push('t.rival.' + k);
    expect(need.length).toBeGreaterThan(100);
    expect(need.filter((k) => !(k in E) || !(k in D))).toEqual([]);
  });
});
