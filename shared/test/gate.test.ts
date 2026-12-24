// Duty at the firewall: every packet is right or wrong for exactly one reason that is on the board, good eyes finish every
// shift, guessing does not, and the endless duty gets harder until it ends.
import { describe, expect, it } from 'vitest';
import { BELT, DOORS_NET, GATE_FILES, GATE_NAMES, GATE_RULES, Gate, HEARTS, SHIFTS, twinOf, type Packet } from '../src/index';

/** Somebody who needs `think` seconds and errs in one of `1/err` cases. */
function play(shift: number, seed: number, think: number, err: number, look?: (g: Gate, p: Packet) => void) { const g = new Gate(shift, seed); let r = seed * 7 + 3, wait = think; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; while (!g.over && g.t < 900) { g.step(0.05); const p = g.belt[0]; if (!p) { wait = think * (0.7 + 0.6 * rnd()); continue; } if ((wait -= 0.05) > 0) continue; wait = think * (0.7 + 0.6 * rnd()); look?.(g, p); g.decide(rnd() < err ? !!p.bad : !p.bad); } return g; }
const mean = (f: (s: number) => number, n = 24) => Array.from({ length: n }, (_, i) => f(i * 31 + 1)).reduce((a, b) => a + b, 0) / n;
/** What the rules on the board say about a packet, worked out from what the player can see. */
function judge(g: Gate, p: Packet): string[] {
  const out: string[] = []; if (g.rules.includes('door') && !g.open.includes(p.door)) out.push('door'); if (g.rules.includes('seal') && !p.seal) out.push('seal'); if (g.rules.includes('list') && g.blocked.includes(p.from)) out.push('list'); if (g.rules.includes('exe') && p.file.endsWith('.exe')) out.push('exe'); if (g.rules.includes('inside') && p.addr.startsWith('10.')) out.push('inside');
  if (g.rules.includes('twin') && !GATE_NAMES.includes(p.from)) out.push('twin'); return out;
}

describe('duty at the firewall', () => {
  it('what one sees decides, and nothing else: one reason at most, always one that is on the board', () => {
    const seen = new Set<string>(); let good = 0, all = 0; for (const shift of [1, 2, 3, 4, 5, 0]) for (let seed = 1; seed < 14; seed++) play(shift, seed, 0.9, 0.01, (g, p) => { const j = judge(g, p); expect(j, JSON.stringify([shift, p])).toEqual(p.bad ? [p.bad] : []); all++; if (p.bad) seen.add(p.bad); else good++; expect(/^(10\.0|192\.0\.2|198\.51\.100|203\.0\.113)\./.test(p.addr)).toBe(true); });
    expect([...seen].sort()).toEqual([...GATE_RULES].sort()); expect(good / all).toBeGreaterThan(0.45); expect(good / all).toBeLessThan(0.7);
  });
  it('twins look alike and are never a real name', () => { for (const n of GATE_NAMES) for (let r = 0; r < 1; r += 0.07) { const x = twinOf(n, r); expect(x).not.toBe(n); expect(GATE_NAMES).not.toContain(x); expect(Math.abs(x.length - n.length)).toBeLessThan(2); } for (const f of GATE_FILES.ok) expect(f.endsWith('.exe')).toBe(false); for (const f of GATE_FILES.bad) expect(f.endsWith('.exe')).toBe(true); expect(DOORS_NET.web).toBe(443); });
  it('good eyes finish every shift, slow ones the first, guessing none', () => { SHIFTS.forEach((_, i) => { const n = i + 1; expect(mean((s) => play(n, s, 0.8, 0).stars()), 'pro ' + n).toBe(3); expect(mean((s) => play(n, s, 1.3, 0.04).stars()), 'good ' + n).toBeGreaterThan(1.5); expect(mean((s) => play(n, s, 0.6, 0.5).stars()), 'guess ' + n).toBeLessThan(0.2); }); expect(mean((s) => play(1, s, 2.6, 0.1).stars())).toBeGreaterThan(1); });
  it('hearts: one for what gets in, half for a complaint or a jam; doing nothing ends it', () => {
    const g = new Gate(1, 5), put = (bad: Packet['bad']) => { g.belt = [{ id: 99, from: 'x', addr: '192.0.2.1', door: 'web', seal: bad !== 'seal', file: '', bad, wait: 0 }]; }; put('seal'); expect(g.decide(true)).toBe(false); expect(g.hearts).toBe(HEARTS - 1); put(null); expect(g.decide(false)).toBe(false); expect(g.hearts).toBe(HEARTS - 1.5); put(null); expect(g.decide(true)).toBe(true); expect(g.score).toBe(15); expect(g.combo).toBe(1); g.belt = []; expect(g.decide(true)).toBeNull();
    const idle = new Gate(3, 8); while (!idle.over) { idle.step(0.1); expect(idle.belt.length).toBeLessThanOrEqual(BELT); } expect(idle.hearts).toBe(0); expect(idle.stars()).toBe(0); expect(idle.score).toBe(0); expect(idle.t).toBeLessThan(60);
  });
  it('the endless duty adds the rules one by one, then changes the lists, and always ends', () => {
    const g = new Gate(0, 4), at: number[] = []; let changes = 0; while (!g.over && g.t < 300) { g.step(0.05); for (const n of g.news.splice(0)) { if (n.k === 'rule') at.push(Math.round(g.t)); if (n.k === 'change') changes++; } const p = g.belt[0]; if (p && p.wait > 0.4) g.decide(!p.bad); } expect(at).toEqual([24, 48, 72, 96]); expect(g.rules).toEqual([...GATE_RULES]); expect(changes).toBeGreaterThan(2); expect(g.over).toBe(false);
    expect(mean((s) => play(0, s, 1.3, 0.04).score, 12)).toBeGreaterThan(1500); expect(mean((s) => play(0, s, 1.9, 0.08).score, 12)).toBeLessThan(2500); expect(play(0, 3, 1.5, 0.06).over).toBe(true);
  });
});
