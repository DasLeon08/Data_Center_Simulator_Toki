// Remote maintenance: a handful of simulated servers and a small command line with real commands. Ten jobs teach them one
// after the other. The machines answer in the terse English real ones use; what it means is explained in the player's
// language (`x`: a key of its own). Pure rules, so every job can be solved by a test.

export interface Out { t: string; c?: 'good' | 'bad' | 'dim'; /** An explanation: its key and what to fill in. */ x?: [string, Record<string, string | number>?] }
interface XFile { text: string[]; /** Gigabytes. */ gb: number; /** Whoever deletes this has made a mistake. */ keep?: boolean }
type Need = { k: 'disk' } | { k: 'line'; file: string; bad: string } | { k: 'svc'; host: string; svc: string };
interface Svc { on: boolean; port?: number; needs?: Need[] }
interface Proc { pid: number; name: string; cpu: number; svc?: string }
export interface Host { name: string; ip: string; up: boolean; disk: number; base: number; files: Record<string, XFile>; svcs: Record<string, Svc>; procs: Proc[]; closed: number[]; denied: string[]; /** An address that knocks all the time. */ raid?: string }
export interface World { hosts: Record<string, Host>; /** Names of websites and where the name server says they are. */ zone: Record<string, string>; lost: string[] }

const F = (gb: number, ...text: string[]): XFile => ({ text, gb }), K = (gb: number, ...text: string[]): XFile => ({ text, gb, keep: true });
const H = (name: string, n: number, o: Partial<Host> = {}): Host => ({ name, ip: '10.0.0.' + n, up: true, disk: 500, base: 40, files: {}, svcs: {}, procs: [], closed: [], denied: [], ...o });
const world = (hosts: Host[], zone: Record<string, string> = {}): World => ({ hosts: Object.fromEntries(hosts.map((h) => [h.name, h])), zone, lost: [] });
/** Only what has really been put there: somebody may type the name of anything. */
const own = <T>(o: Record<string, T>, k: string): T | undefined => (Object.hasOwn(o, k) ? o[k] : undefined);
export const used = (h: Host) => h.base + Object.values(h.files).reduce((a, f) => a + f.gb, 0);
const full = (h: Host) => used(h) >= h.disk - 2;
const ok = (w: World, host: string, svc: string) => { const h = w.hosts[host]; return !!h?.up && !!h.svcs[svc]?.on; };
const CONF = (l3: string) => ['server {', '  server_name shop.flitz.ch;', '  ' + l3 + ';', '  root /srv/shop;', '}'];

/** What stands in the way of a service, or null. */
function trouble(w: World, h: Host, name: string): string | null {
  for (const n of h.svcs[name].needs ?? []) {
    if (n.k === 'disk' && full(h)) return 'write error: No space left on device';
    if (n.k === 'line') { const f = h.files[n.file], i = f ? f.text.findIndex((x) => x.includes(n.bad)) : 0; if (!f) return `cannot open ${n.file}: No such file`; if (i >= 0) return `${n.file}:${i + 1}: unknown directive "${n.bad}"`; }
    if (n.k === 'svc' && !ok(w, n.host, n.svc)) return `connection to ${n.host} (${n.svc}) failed`;
  } return null;
}
/** What one gets who looks a website up: the status, and why. */
export function visit(w: World, site: string): { ok: boolean; t: string; x: string; host?: string } {
  const ip = own(w.zone, site); if (!ip) return { ok: false, t: `curl: (6) Could not resolve host: ${site}`, x: 'noName' };
  const h = Object.values(w.hosts).find((x) => x.ip === ip); if (!h) return { ok: false, t: `curl: (28) Connection to ${ip} timed out`, x: 'nobody' }; if (!h.up) return { ok: false, t: `curl: (28) Connection to ${ip} timed out`, x: 'asleep', host: h.name };
  if (h.closed.includes(443)) return { ok: false, t: `curl: (7) Port 443 on ${ip}: blocked`, x: 'blocked', host: h.name }; const s = h.svcs.nginx; if (!s?.on) return { ok: false, t: `curl: (7) Connection to ${ip} port 443 refused`, x: 'refused', host: h.name };
  if (h.procs.some((p) => !p.svc && p.cpu > 80) || (h.raid && !h.denied.includes(h.raid))) return { ok: false, t: 'HTTP/2 504 Gateway Timeout', x: 'slow', host: h.name }; if (trouble(w, h, 'nginx')) return { ok: false, t: 'HTTP/2 502 Bad Gateway', x: 'behind', host: h.name }; return { ok: true, t: 'HTTP/2 200 OK', x: 'fine', host: h.name };
}

// ------------------------------------------------------------------------------------------------------------ the jobs

/** A step of the way out: where, which command, and whether it is done (without that: once it has been typed). */
interface Step { on: string | null; cmd: string; ok?: (w: World) => boolean }
export interface Job { id: string; par: number; /** Who asks, and the commands this job introduces. */ who: 'mara' | 'kim' | 'ruth' | 'luca' | 'toni'; teach: string[]; make: () => World; goals: { k: string; ok: (w: World) => boolean }[]; way: Step[] }
const nginx = (on: boolean, needs: Need[] = []): Svc => ({ on, port: 443, needs }), site = (s: string) => ({ k: 'site', ok: (w: World) => visit(w, s).ok });
export const JOBS: Job[] = [
  { id: 'wake', par: 3, who: 'mara', teach: ['hosts', 'ping', 'wakeonlan'], make: () => world([H('web1', 11), H('db1', 21), H('mail1', 31, { up: false })]), goals: [{ k: 'awake', ok: (w) => w.hosts.mail1.up }], way: [{ on: null, cmd: 'ping mail1' }, { on: null, cmd: 'wakeonlan mail1', ok: (w) => w.hosts.mail1.up }] },
  { id: 'start', par: 4, who: 'toni', teach: ['curl', 'ssh', 'systemctl', 'exit'], make: () => world([H('web1', 11, { svcs: { nginx: nginx(false), cron: { on: true } }, files: { '/etc/motd': F(0, 'Willkommen auf web1. Bitte nichts anfassen. Danke, Mara') } }), H('db1', 21)], { 'shop.flitz.ch': '10.0.0.11' }), goals: [site('shop.flitz.ch')], way: [{ on: null, cmd: 'curl shop.flitz.ch' }, { on: 'web1', cmd: 'systemctl' }, { on: 'web1', cmd: 'systemctl start nginx', ok: (w) => ok(w, 'web1', 'nginx') }] },
  { id: 'disk', par: 6, who: 'luca', teach: ['df', 'du', 'rm'], make: () => world([H('web1', 11), H('mail1', 31, { svcs: { postfix: { on: false, needs: [{ k: 'disk' }] }, cron: { on: true } }, files: { '/var/mail/kunden.db': K(96, 'SQLite format 3 …'), '/var/log/debug.log': F(361, 'DEBUG: Alles gut.', 'DEBUG: Immer noch alles gut.', 'DEBUG: Alles gut, nur so zur Info.'), '/var/log/postfix.log': F(1, 'postfix: write error: No space left on device'), '/etc/postfix.conf': K(0, 'domain = bergkaeserei.ch') } })]), goals: [{ k: 'mail', ok: (w) => ok(w, 'mail1', 'postfix') }, { k: 'keep', ok: (w) => !w.lost.length }], way: [{ on: 'mail1', cmd: 'df' }, { on: 'mail1', cmd: 'du' }, { on: 'mail1', cmd: 'rm /var/log/debug.log', ok: (w) => !w.hosts.mail1.files['/var/log/debug.log'] }, { on: 'mail1', cmd: 'systemctl start postfix', ok: (w) => ok(w, 'mail1', 'postfix') }] },
  { id: 'cpu', par: 5, who: 'kim', teach: ['top', 'kill'], make: () => world([H('web1', 11, { svcs: { nginx: nginx(true) }, procs: [{ pid: 412, name: 'nginx', cpu: 2, svc: 'nginx' }, { pid: 87, name: 'cron', cpu: 0 }, { pid: 4711, name: 'raclette-rechner', cpu: 97 }] }), H('web2', 12)], { 'wetter.schneeberg.ch': '10.0.0.11' }), goals: [site('wetter.schneeberg.ch')], way: [{ on: null, cmd: 'curl wetter.schneeberg.ch' }, { on: 'web1', cmd: 'top' }, { on: 'web1', cmd: 'kill 4711', ok: (w) => !w.hosts.web1.procs.some((p) => p.pid === 4711) }] },
  { id: 'conf', par: 6, who: 'mara', teach: ['cat', 'ls', 'cp'], make: () => world([H('web1', 11, { svcs: { nginx: nginx(false, [{ k: 'line', file: '/etc/nginx.conf', bad: 'lisen' }]) }, files: { '/etc/nginx.conf': K(0, ...CONF('lisen 443 ssl')), '/etc/nginx.conf.bak': K(0, ...CONF('listen 443 ssl')), '/var/log/nginx.log': F(1, 'nginx: starting …', 'nginx: /etc/nginx.conf:3: unknown directive "lisen"', 'nginx: giving up') } })], { 'shop.flitz.ch': '10.0.0.11' }), goals: [site('shop.flitz.ch')],
    way: [{ on: 'web1', cmd: 'systemctl start nginx' }, { on: 'web1', cmd: 'cat /etc/nginx.conf' }, { on: 'web1', cmd: 'cp /etc/nginx.conf.bak /etc/nginx.conf', ok: (w) => !w.hosts.web1.files['/etc/nginx.conf']?.text.some((x) => x.includes('lisen')) }, { on: 'web1', cmd: 'systemctl start nginx', ok: (w) => ok(w, 'web1', 'nginx') }] },
  { id: 'door', par: 5, who: 'luca', teach: ['ufw'], make: () => world([H('web1', 11, { svcs: { nginx: nginx(true) } }), H('web2', 12, { svcs: { nginx: nginx(true) }, closed: [443, 25] })], { 'tickets.kinorex.ch': '10.0.0.12' }), goals: [site('tickets.kinorex.ch')], way: [{ on: null, cmd: 'curl tickets.kinorex.ch' }, { on: 'web2', cmd: 'ufw status' }, { on: 'web2', cmd: 'ufw allow 443', ok: (w) => !w.hosts.web2.closed.includes(443) }] },
  { id: 'name', par: 6, who: 'ruth', teach: ['nslookup'], make: () => world([H('web2', 12, { svcs: { nginx: nginx(true) } }), H('dns1', 53, { svcs: { bind: { on: true } }, files: { '/etc/zone': K(0, 'baeckerei-huber.ch  A  10.0.0.99'), '/etc/zone.bak': K(0, 'baeckerei-huber.ch  A  10.0.0.12') } })], { 'baeckerei-huber.ch': '10.0.0.99' }), goals: [site('baeckerei-huber.ch')],
    way: [{ on: null, cmd: 'nslookup baeckerei-huber.ch' }, { on: null, cmd: 'hosts' }, { on: 'dns1', cmd: 'cp /etc/zone.bak /etc/zone', ok: (w) => w.hosts.dns1.files['/etc/zone'].text[0].endsWith('.12') }, { on: 'dns1', cmd: 'systemctl restart bind', ok: (w) => w.zone['baeckerei-huber.ch'] === '10.0.0.12' }] },
  { id: 'chain', par: 10, who: 'kim', teach: [], make: () => world([H('web1', 11, { svcs: { nginx: nginx(true, [{ k: 'svc', host: 'db1', svc: 'postgres' }]) }, files: { '/etc/app.conf': K(0, 'name = Spielkiste', 'database = db1') } }), H('db1', 21, { svcs: { postgres: { on: false, needs: [{ k: 'disk' }] } }, files: { '/srv/postgres.db': K(180, 'PGDMP …'), '/backup/heute.tar': K(140, 'tar: today'), '/backup/2019.tar': F(139, 'tar: seven years old'), '/var/log/postgres.log': F(1, 'postgres: write error: No space left on device') } })], { 'spielkiste.ch': '10.0.0.11' }), goals: [site('spielkiste.ch'), { k: 'keep', ok: (w) => !w.lost.length }],
    way: [{ on: null, cmd: 'curl spielkiste.ch' }, { on: 'web1', cmd: 'cat /etc/app.conf' }, { on: 'db1', cmd: 'systemctl' }, { on: 'db1', cmd: 'du' }, { on: 'db1', cmd: 'rm /backup/2019.tar', ok: (w) => !w.hosts.db1.files['/backup/2019.tar'] }, { on: 'db1', cmd: 'systemctl start postgres', ok: (w) => ok(w, 'db1', 'postgres') }] },
  { id: 'raid', par: 5, who: 'mara', teach: ['tail'], make: () => world([H('web1', 11, { svcs: { nginx: nginx(true) }, raid: '203.0.113.66', files: { '/var/log/auth.log': F(3, 'sshd: accepted login mara from 10.0.0.2', ...Array.from({ length: 6 }, (_, i) => `sshd: failed login ${['admin', 'root', 'chef', 'test', 'katze', 'admin1'][i]} from 203.0.113.66`)), '/var/log/nginx.log': F(1, 'nginx: 198.51.100.7 GET / 200') } })], { 'bank.sonnhalde.ch': '10.0.0.11' }), goals: [site('bank.sonnhalde.ch')], way: [{ on: null, cmd: 'curl bank.sonnhalde.ch' }, { on: 'web1', cmd: 'tail /var/log/auth.log' }, { on: 'web1', cmd: 'ufw deny 203.0.113.66', ok: (w) => w.hosts.web1.denied.includes('203.0.113.66') }] },
  { id: 'friday', par: 15, who: 'ruth', teach: [], make: () => world([H('web1', 11, { svcs: { nginx: nginx(false, [{ k: 'line', file: '/etc/nginx.conf', bad: 'rooot' }, { k: 'svc', host: 'db1', svc: 'postgres' }]) }, files: { '/etc/nginx.conf': K(0, ...CONF('listen 443 ssl').map((x) => x.replace('root', 'rooot'))), '/etc/nginx.conf.bak': K(0, ...CONF('listen 443 ssl')) }, procs: [{ pid: 300, name: 'nginx', cpu: 0, svc: 'nginx' }] }), H('db1', 21, { up: false, svcs: { postgres: { on: false } }, files: { '/srv/postgres.db': K(200, 'PGDMP …') } }), H('mail1', 31, { svcs: { postfix: { on: false, needs: [{ k: 'disk' }] } }, files: { '/var/mail/kunden.db': K(120, 'SQLite format 3 …'), '/home/luca/ferienfotos.zip': F(339, 'PK: 4211 Bilder, 4198 davon vom selben Sonnenuntergang') } })], { 'shop.flitz.ch': '10.0.0.11' }), goals: [site('shop.flitz.ch'), { k: 'mail', ok: (w) => ok(w, 'mail1', 'postfix') }, { k: 'keep', ok: (w) => !w.lost.length }],
    way: [{ on: null, cmd: 'ping db1' }, { on: null, cmd: 'wakeonlan db1', ok: (w) => w.hosts.db1.up }, { on: 'db1', cmd: 'systemctl start postgres', ok: (w) => ok(w, 'db1', 'postgres') }, { on: 'web1', cmd: 'cat /etc/nginx.conf' }, { on: 'web1', cmd: 'cp /etc/nginx.conf.bak /etc/nginx.conf', ok: (w) => !w.hosts.web1.files['/etc/nginx.conf']?.text.some((x) => x.includes('rooot')) }, { on: 'web1', cmd: 'systemctl start nginx', ok: (w) => ok(w, 'web1', 'nginx') }, { on: 'mail1', cmd: 'du' }, { on: 'mail1', cmd: 'rm /home/luca/ferienfotos.zip', ok: (w) => !w.hosts.mail1.files['/home/luca/ferienfotos.zip'] }, { on: 'mail1', cmd: 'systemctl start postfix', ok: (w) => ok(w, 'mail1', 'postfix') }] },
];
/** All commands that can be learned, in the order in which they come up. */
export const COMMANDS = [...new Set(JOBS.flatMap((j) => j.teach))];
/** Commands somebody may try for fun. */
const JOKES = ['sudo', 'vim', 'whoami', 'date', 'uptime', 'make', 'cowsay', 'reboot', 'hack', 'clear', 'man', 'nano', 'emacs', 'git', 'cd', 'pwd'];

export class Shell {
  w: World; at: Host | null = null; n = 0; tips = 0; typed = new Set<string>(); done = false; /** The rm that would have been too much. */ scare = 0;
  constructor(readonly job: Job) { this.w = job.make(); }
  get prompt() { return this.at ? `root@${this.at.name}:~#` : 'wartung:~$'; }
  goals() { return this.job.goals.map((g) => ({ k: g.k, ok: g.ok(this.w) })); }
  stars() { return !this.done ? 0 : this.n <= this.job.par && !this.tips ? 3 : this.n <= this.job.par * 1.8 + 1 ? 2 : 1; }
  /** The next sensible command from where one is now. */
  advise(): string | null {
    if (this.w.lost.length) return null; const here = this.at?.name ?? null, s = this.job.way.find((x) => (x.ok ? !x.ok(this.w) : !this.typed.has((x.on ?? '') + ':' + x.cmd))); if (!s) return null;
    return s.on === here ? s.cmd : s.on === null ? 'exit' : here !== null ? 'exit' : 'ssh ' + s.on;
  }
  /** Something that cannot be made good any more: start over. */
  get lost() { return this.w.lost.length > 0; }
  /** What can follow what has been typed so far: for tapping instead of typing. */
  offers(known: string[], words: string[]): string[] {
    const h = this.at, hosts = Object.keys(this.w.hosts), files = h ? Object.keys(h.files).sort() : [], svcs = h ? Object.keys(h.svcs) : [], [c, a] = words, n = words.length;
    if (!n) return known.filter((x) => (h ? !['hosts', 'ping', 'wakeonlan', 'ssh', 'nslookup', 'curl'].includes(x) || x === 'curl' || x === 'ping' : ['hosts', 'ping', 'wakeonlan', 'ssh', 'nslookup', 'curl'].includes(x)));
    if (n === 1) return c === 'ping' || c === 'ssh' || c === 'wakeonlan' ? hosts : c === 'curl' || c === 'nslookup' ? Object.keys(this.w.zone) : c === 'cat' || c === 'tail' || c === 'rm' || c === 'cp' ? files : c === 'systemctl' ? ['start', 'stop', 'restart', 'status'] : c === 'kill' ? (h?.procs ?? []).map((p) => String(p.pid)) : c === 'ufw' ? ['status', 'allow', 'deny'] : [];
    if (n === 2) return c === 'cp' ? files.filter((f) => f !== a) : c === 'systemctl' ? svcs : c === 'ufw' && a === 'allow' ? ['443', '25', '22'] : c === 'ufw' && a === 'deny' ? this.addresses() : []; return [];
  }
  /** Commands that already mean something without another word. */
  static alone = (c: string) => ['hosts', 'ls', 'df', 'du', 'top', 'exit', 'systemctl', 'help'].includes(c);
  static wants = (words: string[]) => { const [c, a] = words; return c === 'cp' || (c === 'systemctl' && !!a) || (c === 'ufw' && a !== 'status') ? 3 : ['ping', 'ssh', 'wakeonlan', 'curl', 'nslookup', 'cat', 'tail', 'rm', 'kill', 'ufw'].includes(c) ? 2 : 1; };
  /** Addresses from outside that stand in the logs one has read. */
  private addresses() { return [...new Set(Object.entries(this.at?.files ?? {}).filter(([f]) => this.typed.has(`${this.at!.name}:tail ${f}`) || this.typed.has(`${this.at!.name}:cat ${f}`)).flatMap(([, x]) => x.text.join(' ').match(/\b(?:203|198)\.\d+\.\d+\.\d+/g) ?? []))]; }

  exec(line: string): Out[] {
    const words = line.trim().split(/\s+/).filter(Boolean).slice(0, 8), c = (words[0] ?? '').toLowerCase(); if (!c || this.done) return [];
    if (c === 'help' || c === '?') return [{ t: '', x: ['help'] }];
    const a = words[1] ?? '', b = words[2] ?? '', h = this.at, w = this.w; this.n++; this.typed.add((h?.name ?? '') + ':' + words.join(' ')); const out = this.run(c, a, b, words, h, w); if (this.job.goals.every((g) => g.ok(w))) this.done = true; return out;
  }
  private run(c: string, a: string, b: string, words: string[], h: Host | null, w: World): Out[] {
    const need = (k: string): Out[] => [{ t: `${c}: missing operand`, c: 'bad', x: ['use.' + k] }], host = own(w.hosts, a), home: Out[] = [{ t: `${c}: this is the maintenance desk`, c: 'dim', x: ['desk'] }];
    switch (c) {
      case 'hosts': return Object.values(w.hosts).map((x): Out => ({ t: x.ip.padEnd(12) + x.name }));
      case 'ping': if (!a) return need('ping'); if (!host) return [{ t: `ping: ${a}: Name or service not known`, c: 'bad', x: ['noHost'] }]; return host.up ? [{ t: `64 bytes from ${host.ip}: time=${(0.3 + (host.ip.length % 3) * 0.1).toFixed(1)} ms`, c: 'good', x: ['alive', { h: a }] }] : [{ t: `From 10.0.0.1: Destination Host Unreachable (${host.ip})`, c: 'bad', x: ['dead', { h: a }] }];
      case 'wakeonlan': if (!a) return need('wakeonlan'); if (!host) return [{ t: `wakeonlan: ${a}: unknown host`, c: 'bad', x: ['noHost'] }]; if (host.up) return [{ t: `Sending magic packet to ${a} …`, x: ['awakeYet', { h: a }] }]; host.up = true; return [{ t: `Sending magic packet to ${a} …` }, { t: `${a} is booting … up`, c: 'good', x: ['woke', { h: a }] }];
      case 'ssh': if (!a) return need('ssh'); if (h) return [{ t: `ssh: already connected to ${h.name}`, c: 'dim', x: ['exitFirst'] }]; if (!host) return [{ t: `ssh: Could not resolve hostname ${a}`, c: 'bad', x: ['noHost'] }]; if (!host.up) return [{ t: `ssh: connect to host ${a} port 22: No route to host`, c: 'bad', x: ['dead', { h: a }] }]; this.at = host; return [{ t: `Welcome to ${a}.`, c: 'good', x: ['inside', { h: a }] }];
      case 'exit': case 'logout': if (!h) return home; this.at = null; return [{ t: `Connection to ${h.name} closed.`, c: 'dim' }];
      case 'curl': { if (!a) return need('curl'); const v = visit(w, a.replace(/^https?:\/\//, '').replace(/\/.*$/, '')); return [{ t: v.t, c: v.ok ? 'good' : 'bad', x: ['web.' + v.x, { h: v.host ?? '' }] }]; }
      case 'nslookup': { if (!a) return need('nslookup'); const ip = own(w.zone, a); return ip ? [{ t: `Name: ${a}` }, { t: `Address: ${ip}`, x: ['address', { a: ip }] }] : [{ t: `** server can't find ${a}: NXDOMAIN`, c: 'bad', x: ['web.noName'] }]; }
    }
    if (JOKES.includes(c)) return [{ t: c === 'whoami' ? (h ? 'root' : 'wartung') : c === 'pwd' ? (h ? '/root' : '/home/wartung') : c === 'cowsay' ? '< Muh. > (__)' : `${c}: …`, c: 'dim', x: ['joke.' + c] }];
    if (!h) return ['ls', 'cat', 'tail', 'df', 'du', 'rm', 'cp', 'top', 'kill', 'systemctl', 'ufw'].includes(c) ? home : [{ t: `${c}: command not found`, c: 'bad', x: ['unknown'] }];
    const file = own(h.files, a);
    switch (c) {
      case 'ls': { const dir = a && a !== '/' ? a.replace(/\/$/, '') + '/' : '/', l = Object.keys(h.files).filter((f) => f.startsWith(dir)).sort(); return l.length ? l.map((f): Out => ({ t: f })) : [{ t: a ? `ls: cannot access '${a}': No such file or directory` : '(empty)', c: 'dim', x: ['empty'] }]; }
      case 'cat': case 'tail': if (!a) return c === 'cat' ? [{ t: 'cat: …', c: 'dim', x: ['joke.cat'] }] : need('cat'); if (!file) return [{ t: `${c}: ${a}: No such file or directory`, c: 'bad', x: ['noFile'] }]; return (c === 'tail' ? file.text.slice(-6) : file.text).map((t): Out => ({ t }));
      case 'df': { const p = Math.min(100, Math.round((used(h) / h.disk) * 100)); return [{ t: 'Filesystem   Size   Used   Use%', c: 'dim' }, { t: `/dev/sda1    ${h.disk}G   ${Math.min(h.disk, used(h))}G   ${p}%`, c: p >= 99 ? 'bad' : 'good', x: [p >= 99 ? 'diskFull' : 'diskOk'] }]; }
      case 'du': { const l = Object.entries(h.files).filter(([, f]) => f.gb > 0).sort((x, y) => y[1].gb - x[1].gb); return l.length ? l.map(([f, x]): Out => ({ t: (x.gb + 'G').padEnd(7) + f })) : [{ t: '0G     /', c: 'dim', x: ['empty'] }]; }
      case 'rm': {
        if (words.slice(1).some((x) => x === '/' || x === '/*')) { this.scare++; return [{ t: 'rm: it is dangerous to operate recursively on /', c: 'bad', x: ['joke.rm'] }]; } const f = words.slice(1).find((x) => !x.startsWith('-')) ?? ''; if (!f) return need('rm'); const x = own(h.files, f); if (!x) return [{ t: `rm: cannot remove '${f}': No such file or directory`, c: 'bad', x: ['noFile'] }];
        delete h.files[f]; if (x.keep) { w.lost.push(f); return [{ t: `removed '${f}'`, c: 'bad', x: ['oops', { f }] }]; } return [{ t: `removed '${f}'`, x: x.gb > 20 ? ['freed', { n: x.gb }] : undefined }];
      }
      case 'cp': if (!a || !b) return need('cp'); if (!file) return [{ t: `cp: cannot stat '${a}': No such file or directory`, c: 'bad', x: ['noFile'] }]; if (!own(h.files, b) && full(h) && file.gb) return [{ t: `cp: error writing '${b}': No space left on device`, c: 'bad', x: ['diskFull'] }]; h.files[b] = { ...file, text: [...file.text], keep: own(h.files, b)?.keep ?? file.keep }; return [{ t: `'${a}' -> '${b}'`, x: ['copied'] }];
      case 'top': case 'ps': { const l = [...h.procs].sort((x, y) => y.cpu - x.cpu); return l.length ? [{ t: 'PID    %CPU   COMMAND', c: 'dim' }, ...l.map((p): Out => ({ t: String(p.pid).padEnd(7) + String(p.cpu).padEnd(7) + p.name, ...(p.cpu > 80 ? { c: 'bad' as const, x: ['hog', { p: p.name }] as [string, Record<string, string>] } : {}) }))] : [{ t: 'PID    %CPU   COMMAND', c: 'dim', x: ['idle'] }]; }
      case 'kill': { const id = words.slice(1).find((x) => /^\d+$/.test(x)); if (!id) return need('kill'); const p = h.procs.find((x) => x.pid === Number(id)); if (!p) return [{ t: `kill: (${id}) - No such process`, c: 'bad', x: ['noProc'] }]; h.procs = h.procs.filter((x) => x !== p); if (p.svc && h.svcs[p.svc]) { h.svcs[p.svc].on = false; return [{ t: `[${id}] terminated  ${p.name}`, c: 'bad', x: ['killedSvc', { s: p.svc }] }]; } return [{ t: `[${id}] terminated  ${p.name}`, c: p.cpu > 80 ? 'good' : undefined, x: p.cpu > 80 ? ['calm'] : undefined }]; }
      case 'systemctl': case 'service': return this.service(h, w, a, b);
      case 'ufw': {
        if (!a) return need('ufw'); if (a === 'status') return [...[22, 443, 25].map((p): Out => ({ t: `${String(p).padEnd(6)} ${h.closed.includes(p) ? 'DENY' : 'ALLOW'}`, c: h.closed.includes(p) ? 'bad' : 'good', x: ['port.' + p] })), ...h.denied.map((d): Out => ({ t: `${d}  DENY`, c: 'dim' }))];
        const what = words.slice(2).find((x) => x !== 'from' && x !== 'to') ?? ''; if ((a !== 'allow' && a !== 'deny') || !what) return need('ufw');
        if (/^\d+$/.test(what)) { const p = Number(what); h.closed = a === 'allow' ? h.closed.filter((x) => x !== p) : [...new Set([...h.closed, p])]; return [{ t: 'Rule updated', c: a === 'allow' ? 'good' : undefined, x: ['port' + (a === 'allow' ? 'Open' : 'Shut'), { p: what }] }]; }
        h.denied = a === 'deny' ? [...new Set([...h.denied, what])] : h.denied.filter((x) => x !== what); return [{ t: 'Rule added', c: what === h.raid ? 'good' : undefined, x: [a === 'deny' ? (what === h.raid ? 'raidOver' : 'shut') : 'portOpen', { p: what }] }];
      }
    } return [{ t: `${c}: command not found`, c: 'bad', x: ['unknown'] }];
  }
  private service(h: Host, w: World, a: string, b: string): Out[] {
    const line = (n: string): Out => ({ t: (h.svcs[n].on ? '● ' : '○ ') + n.padEnd(10) + (h.svcs[n].on ? 'active (running)' : 'inactive (dead)'), c: h.svcs[n].on ? 'good' : 'bad' }); if (!a || a === 'list' || a === 'list-units') return Object.keys(h.svcs).length ? Object.keys(h.svcs).map(line) : [{ t: '0 loaded units listed.', c: 'dim' }];
    if (!['start', 'stop', 'restart', 'status'].includes(a)) return [{ t: `Unknown command verb ${a}.`, c: 'bad', x: ['use.systemctl'] }]; const s = own(h.svcs, b); if (!b) return [{ t: 'systemctl: missing unit', c: 'bad', x: ['use.systemctl'] }]; if (!s) return [{ t: `Unit ${b}.service not found.`, c: 'bad', x: ['noSvc'] }]; if (a === 'status') { const e = !s.on ? trouble(w, h, b) : null; return [line(b), ...(e ? [{ t: `  last error: ${e}`, c: 'bad' as const }] : [])]; }
    if (a === 'stop') { s.on = false; return [{ t: `${b} stopped.`, x: ['stopped', { s: b }] }]; } const e = trouble(w, h, b); if (e && !/^connection/.test(e)) { s.on = false; return [{ t: `Job for ${b}.service failed.`, c: 'bad' }, { t: `${b}: ${e}`, c: 'bad', x: [/space/.test(e) ? 'failDisk' : 'failLine'] }]; }
    s.on = true; if (b === 'bind') for (const l of h.files['/etc/zone']?.text ?? []) { const m = /^(\S+)\s+A\s+(\S+)$/.exec(l); if (m) w.zone[m[1]] = m[2]; } return [{ t: `${b} ${a}ed.`, c: 'good', x: [e ? 'runsBut' : 'runs', { s: b }] }];
  }
}
