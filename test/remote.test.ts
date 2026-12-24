// The words of remote maintenance: whatever the machines can say has its explanation in both languages.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { COMMANDS, JOBS } from '@dcs/shared';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
const src = readFileSync(new URL('../shared/src/shell.ts', import.meta.url), 'utf8');
describe('words of remote maintenance', () => {
  it('every job, goal, command and explanation', () => {
    const x = new Set([...src.matchAll(/x: \['([\w.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.') && k !== 'port')); for (const m of src.matchAll(/need\('(\w+)'\)/g)) x.add('use.' + m[1]); for (const m of src.matchAll(/x: '(\w+)'/g)) x.add('web.' + m[1]); for (const j of /JOKES = \[([^\]]+)\]/.exec(src)![1].match(/\w+/g)!) x.add('joke.' + j); for (const p of ['22', '443', '25']) x.add('port.' + p); for (const k of ['diskFull', 'diskOk', 'failDisk', 'failLine', 'runs', 'runsBut', 'portOpen', 'portShut', 'raidOver', 'shut', 'hog', 'calm', 'freed']) x.add(k); expect(x.size).toBeGreaterThan(60);
    for (const d of [de, en] as Record<string, string>[]) { for (const k of x) if (k !== 'help') expect(d['rw.x.' + k], k).toBeTruthy(); for (const j of JOBS) { for (const p of ['t', 'd', 'i', 'e']) expect(d[`rw.${p}.${j.id}`], p + j.id).toBeTruthy(); for (const g of j.goals) expect(d['rw.g.' + g.k]).toBeTruthy(); expect(d['tale.who.' + j.who]).toBeTruthy(); } for (const c of COMMANDS) { expect(d['rw.c.' + c], c).toBeTruthy(); expect(d['rw.use.' + c].split(' ')[0]).toBe(c); } }
    // And nothing is written that is never said.
    for (const k of Object.keys(de)) { const m = /^rw\.x\.(.+)$/.exec(k); if (m) expect(x.has(m[1]), k).toBe(true); }
  });
});
