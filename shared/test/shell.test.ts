// Remote maintenance: every job can be solved by following the advice, within the moves for three stars; mistakes are told
// apart from wrong turns; and whatever somebody types, nothing breaks.
import { describe, expect, it } from 'vitest';
import { COMMANDS, JOBS, Shell, visit } from '../src/index';
const solve = (id: string) => { const s = new Shell(JOBS.find((j) => j.id === id)!); const log: string[] = []; while (!s.done && log.length < 40) { const c = s.advise(); if (!c) break; log.push(s.prompt + ' ' + c); s.exec(c); } return { s, log }; };
describe('remote maintenance', () => {
  it('ten jobs, each solved by its advice with three stars to spare or exactly, and none solved already', () => {
    expect(JOBS).toHaveLength(10); expect(new Set(JOBS.map((j) => j.id)).size).toBe(10); for (const j of JOBS) { const f = new Shell(j); expect(f.goals().some((g) => !g.ok), j.id).toBe(true); const { s, log } = solve(j.id); expect(s.done, j.id + '\n' + log.join('\n')).toBe(true); expect(log.length, j.id + '\n' + log.join('\n')).toBeLessThanOrEqual(j.par); expect(log.length, j.id).toBeGreaterThanOrEqual(j.par - 1); expect(s.stars()).toBe(3); }
  });
  it('a job only asks for commands that have been taught before or in it', () => { const known = new Set<string>(['exit']); for (const j of JOBS) { j.teach.forEach((c) => known.add(c)); for (const w of j.way) expect(known.has(w.cmd.split(' ')[0]), j.id + ' ' + w.cmd).toBe(true); } expect(COMMANDS.length).toBeGreaterThan(14); });
  it('tapping alone is enough: the way out is always among what is offered', () => {
    for (const j of JOBS) { const s = new Shell(j); let n = 0; while (!s.done && n++ < 40) { const c = s.advise()!, w = c.split(' '); for (let i = 0; i < w.length; i++) expect(s.offers(COMMANDS, w.slice(0, i)), `${j.id}: ${c} (${i})`).toContain(w[i]); expect(Shell.wants(w) === w.length || Shell.alone(c), c).toBe(true); s.exec(c); } expect(s.done).toBe(true); }
  });
  it('websites tell what is wrong with them', () => { const why = (id: string, site: string) => visit(JOBS.find((j) => j.id === id)!.make(), site).x; expect(why('start', 'shop.flitz.ch')).toBe('refused'); expect(why('cpu', 'wetter.schneeberg.ch')).toBe('slow'); expect(why('door', 'tickets.kinorex.ch')).toBe('blocked'); expect(why('name', 'baeckerei-huber.ch')).toBe('nobody'); expect(why('chain', 'spielkiste.ch')).toBe('behind'); expect(why('raid', 'bank.sonnhalde.ch')).toBe('slow'); expect(why('raid', 'x.ch')).toBe('noName'); });
  it('mistakes: a deleted customer file cannot be made good, a killed service has to be started again', () => {
    const s = new Shell(JOBS[2]); s.exec('ssh mail1'); expect(s.exec('systemctl start postfix').at(-1)!.x![0]).toBe('failDisk'); s.exec('rm /var/mail/kunden.db'); expect(s.lost).toBe(true); expect(s.advise()).toBeNull(); s.exec('systemctl start postfix'); expect(s.done).toBe(false);
    const c = new Shell(JOBS[3]); c.exec('ssh web1'); c.exec('kill 412'); c.exec('kill 4711'); expect(c.done).toBe(false); c.exec('systemctl start nginx'); expect(c.done).toBe(true); expect(c.stars()).toBe(3); const r = new Shell(JOBS[2]); r.exec('ssh mail1'); expect(r.exec('rm -rf /')[0].x![0]).toBe('joke.rm'); expect(Object.keys(r.at!.files)).toHaveLength(4); expect(r.exec('rm -f /var/log/debug.log')[0].x![0]).toBe('freed');
  });
  it('random typing breaks nothing', () => {
    const words = ['ssh', 'web1', 'db1', 'mail1', 'dns1', 'cp', 'rm', 'cat', '/etc/nginx.conf', '/etc/zone', '/etc/zone.bak', 'systemctl', 'start', 'restart', 'stop', 'nginx', 'bind', 'postfix', 'ufw', 'allow', 'deny', '443', 'kill', '4711', '-9', 'exit', 'ls', '/', 'du', 'df', 'top', 'curl', 'shop.flitz.ch', '__proto__', 'constructor', 'toString', '…', '🚀', "'", 'help', 'sudo', 'tail', '/var/log/auth.log', 'nslookup', 'hosts', 'ping', 'wakeonlan']; let r = 7; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
    for (const j of JOBS) for (let k = 0; k < 60; k++) { const s = new Shell(j); for (let i = 0; i < 60; i++) { const o = s.exec(Array.from({ length: Math.floor(rnd() * 5) }, () => words[Math.floor(rnd() * words.length)]).join(' ')); for (const x of o) { expect(typeof x.t).toBe('string'); expect(x.t).not.toMatch(/undefined|NaN|\[object/); } s.advise(); s.offers(COMMANDS, []); } expect(s.stars()).toBeLessThanOrEqual(3); }
  });
});
