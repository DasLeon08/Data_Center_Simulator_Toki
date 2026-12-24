// The words of the time travel: everything the rules can say has a text in both languages, with nothing left to fill in.
import { describe, expect, it } from 'vitest';
import { ERAS, Mailbox, Mainframe, Millennium, PhotoSite, Swarm, TAPES, WEIGHTS, newEra, type EraGame } from '@dcs/shared';
import { readFileSync } from 'node:fs';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const L = { de, en } as Record<string, Record<string, string>>;
/** What the client can fill in. */
const FILL = ['n', 'b', 'c', 'd', 'r', 'm'];
describe('words of the time travel', () => {
  it('every action, refusal and piece of news that comes up in play has its text', () => {
    const acts = new Map<string, Set<string>>(), news = new Map<string, Set<string>>();
    // Several chapters share some words: only what is filled in every time may stand in them.
    const seen = (m: Map<string, Set<string>>, k: string, p?: object) => { const now = new Set(Object.keys(p ?? {})), was = m.get(k); m.set(k, was ? new Set([...was].filter((x) => now.has(x))) : now); };
    const look = (g: EraGame) => { for (const s of g.stations) { const a = g.does(s.id); if (a) seen(a.go ? acts : news, a.go ? a.k : 'no.' + a.k, a.p); } for (const n of g.news.splice(0)) seen(news, n.k, n.p); };
    for (const e of ERAS) for (let seed = 1; seed <= 12; seed++) {
      const g = newEra(e.id, seed * 31); let i = 0, r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      while (!g.over) { g.step(0.1); if (i++ % 4 === 0) look(g); if (!g.busy && !g.heading && i % 6 === 0) { const a = rnd() < 0.25 * (seed % 4) ? g.stations[Math.floor(rnd() * g.stations.length)].id : g.advise(); if (a) g.goto(a); } }
      look(g); expect(g instanceof Mainframe || g instanceof Mailbox || g instanceof Millennium || g instanceof PhotoSite || g instanceof Swarm).toBe(true);
    }
    expect(acts.size).toBeGreaterThan(28); expect(news.size).toBeGreaterThan(45);
    for (const lang of ['de', 'en']) for (const [pre, m] of [['er.do.', acts], ['er.n.', news]] as const) for (const [k, p] of m) {
      const x = L[lang][pre + k]; expect(x, lang + ' ' + pre + k).toBeTruthy(); expect(x.length, pre + k).toBeLessThan(90);
      for (const f of x.match(/\{(\w+)\}/g) ?? []) { expect(FILL, pre + k).toContain(f.slice(1, -1)); expect(p.has(f.slice(1, -1)), `${lang} ${pre}${k} ${f}`).toBe(true); }
    }
  });

  it('customers, signs, months, chapters and people have names', () => {
    const cast = [...readFileSync(new URL('../client/src/ui/era.ts', import.meta.url), 'utf8').matchAll(/\['(\w+)', '[nslwa]'\]/g)].map((m) => m[1]); expect(cast.length).toBe(25);
    for (const lang of ['de', 'en']) {
      const has = (k: string) => expect(L[lang][k], lang + ' ' + k).toBeTruthy();
      for (let i = 0; i < 8; i++) { has('er.c70.' + i); has('er.c86.' + i); } for (let i = 0; i < WEIGHTS.length; i++) { has('er.c99.' + i); has('er.n.mid' + i); } for (let i = 0; i < TAPES; i++) has('er.sign.' + i); for (let i = 0; i < 12; i++) has('er.month.' + i); for (let i = 0; i < 3; i++) has('er.bot.' + i);
      for (const e of ERAS) { has('er.t.' + e.id); has('er.d.' + e.id); for (const k of ['1', '2', '3', 'good', 'bad', 'f1', 'f2', 'r1', 'r2', 'r3', 'r4']) { has(`er.${e.id}.${k}`); expect(L[lang][`er.${e.id}.${k}`].length).toBeLessThan(200); } }
      for (const w of new Set(cast)) has('er.who.' + w);
    }
  });
});
