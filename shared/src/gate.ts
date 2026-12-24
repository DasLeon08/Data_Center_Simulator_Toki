// Duty at the firewall: packets come along a belt, and somebody has to decide which ones get in. The rules are those of a
// real firewall, one more every shift; the packets are made so that exactly the rules on the board decide about them.

export const GATE_RULES = ['door', 'seal', 'list', 'exe', 'twin', 'inside'] as const;
export type GateRule = (typeof GATE_RULES)[number];
/** The doors a packet can knock at, with the real numbers. */
export const DOORS_NET = { web: 443, mail: 25, shell: 22, db: 3306, print: 631 } as const;
export type NetDoor = keyof typeof DOORS_NET;
/** The shifts: which rules are on the board. */
export const SHIFTS: { rules: GateRule[]; len: number }[] = [
  { rules: ['door', 'seal'], len: 60 },
  { rules: ['door', 'seal', 'list'], len: 70 },
  { rules: ['door', 'seal', 'list', 'exe'], len: 75 },
  { rules: ['door', 'seal', 'exe', 'twin'], len: 80 },
  { rules: [...GATE_RULES], len: 90 },
];
/** Senders. All names end in .example: that ending is reserved for examples and belongs to nobody. */
export const GATE_NAMES = ['alpenmilch', 'bergbahn', 'velokurier', 'kaesekeller', 'nachtzug', 'goldfisch', 'blumenladen', 'stadtmuseum', 'wetterfrosch', 'schulhaus', 'musikverein', 'zahnarzt', 'schwimmbad', 'bibliothek', 'pizzaofen', 'modellflug', 'tierheim', 'glasbau', 'seifenkiste', 'fahrschule', 'honigtopf', 'segelclub'];
export const GATE_FILES = { ok: ['rechnung.pdf', 'katze.png', 'ferien.jpg', 'einladung.pdf', 'notizen.txt', 'plan.png', 'kuchen.jpg', 'offerte.pdf'], bad: ['rechnung.pdf.exe', 'katze.png.exe', 'gewinn.exe', 'update.exe', 'ferien.jpg.exe', 'kuchen.exe'] };
export interface Packet { id: number; from: string; addr: string; door: NetDoor; seal: boolean; file: string; /** The rule it breaks; null: it may come in. */ bad: GateRule | null; /** Seconds at the gate. */ wait: number }
export interface GateNews { k: 'ok' | 'in' | 'complain' | 'jam' | 'rule' | 'change' | 'end'; rule?: GateRule | null; n?: number; p?: Packet; pass?: boolean }

export const HEARTS = 3, BELT = 5, GATE_ENDLESS = 0;
/** In the endless duty a new rule comes this often (seconds), and once all are there, the lists change this often. */
export const RULE_EVERY = 24, CHANGE_EVERY = 38;
const swap: [RegExp, string][] = [[/l/, '1'], [/o/, '0'], [/m/, 'rn'], [/i/, 'l'], [/e/, 'ee'], [/n/, 'm'], [/a/, 'aa'], [/s/, '5']];
/** A name that looks like another one and is not. */
export function twinOf(name: string, r: number): string { const l = swap.map(([a, b]) => name.replace(a, b)).filter((x) => x !== name); return l[Math.floor(r * l.length)]; }

export class Gate {
  t = 0; score = 0; hearts = HEARTS; combo = 0; best = 0; right = 0; wrong = 0; complaints = 0; over = false;
  rules: GateRule[]; open: NetDoor[] = ['web', 'mail']; blocked: string[] = []; known: string[] = [];
  belt: Packet[] = []; news: GateNews[] = [];
  private seed: number; private no = 0; private next = 0.8; private changed = 0;
  /** `shift` 1 to 5, or 0 for the endless duty. */
  constructor(readonly shift: number, seed: number) {
    this.seed = (Math.floor(Math.abs(seed)) % 2147483646) + 1; this.rules = [...(SHIFTS[shift - 1] ?? SHIFTS[0]).rules]; this.lists();
  }
  private rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  private pick<T>(l: readonly T[]): T { return l[Math.floor(this.rnd() * l.length)]; }
  private lists() { const l = [...GATE_NAMES]; const take = (n: number) => Array.from({ length: n }, () => l.splice(Math.floor(this.rnd() * l.length), 1)[0]); this.blocked = take(3); this.known = take(4); if (this.shift === GATE_ENDLESS && this.t > 0) this.open = this.pick([['web', 'mail'], ['web', 'shell'], ['mail', 'db'], ['web', 'print'], ['web', 'mail']] as NetDoor[][]); }
  get len() { return this.shift ? SHIFTS[this.shift - 1].len : Infinity; }
  get left() { return Math.max(0, this.len - this.t); }
  /** Points per right decision grow with the streak. */
  get times() { return Math.min(4, 1 + Math.floor(this.combo / 6)); }
  /** Seconds between two packets. */
  get gap() { return this.shift ? 3.7 - this.shift * 0.12 - 1.1 * Math.min(1, this.t / this.len) : Math.max(1.15, 3.5 - this.t * 0.0105); }
  stars() { return this.hearts <= 0 || !this.shift ? 0 : this.wrong === 0 ? 3 : this.hearts >= 2 ? 2 : 1; }

  private make(): Packet {
    const has = (r: GateRule) => this.rules.includes(r), bad = this.rnd() < 0.43 ? this.pick(this.rules) : null;
    // A packet of an ordinary sender, right in everything …
    const free = GATE_NAMES.filter((n) => !this.blocked.includes(n)), known = has('twin') && this.rnd() < 0.5;
    const p: Packet = { id: ++this.no, from: known ? this.pick(this.known) : this.pick(free), addr: `${this.pick(['192.0.2', '198.51.100', '203.0.113'])}.${1 + Math.floor(this.rnd() * 254)}`, door: this.pick(this.open), seal: true, file: has('exe') && this.rnd() < 0.6 ? this.pick(GATE_FILES.ok) : '', bad, wait: 0 };
    // … except for the one thing.
    if (bad === 'door') p.door = this.pick((Object.keys(DOORS_NET) as NetDoor[]).filter((d) => !this.open.includes(d)));
    else if (bad === 'seal') p.seal = false; else if (bad === 'list') p.from = this.pick(this.blocked); else if (bad === 'exe') p.file = this.pick(GATE_FILES.bad);
    else if (bad === 'twin') p.from = twinOf(this.pick(this.known), this.rnd()); else if (bad === 'inside') p.addr = `10.0.${Math.floor(this.rnd() * 9)}.${1 + Math.floor(this.rnd() * 254)}`;
    return p;
  }
  private hurt(n: number) { this.combo = 0; this.wrong++; this.hearts = Math.max(0, this.hearts - n); if (this.hearts <= 0) this.finish(); }
  private finish() { if (this.over) return; this.over = true; if (this.shift && this.hearts > 0) this.score += Math.round(this.hearts * 50); this.news.push({ k: 'end' }); }

  step(dt: number) {
    if (this.over) return;
    dt = Math.min(dt, 0.1); this.t += dt; if (this.belt[0]) this.belt[0].wait += dt;
    if (this.shift === GATE_ENDLESS) {
      const want = Math.min(GATE_RULES.length, 2 + Math.floor(this.t / RULE_EVERY));
      if (this.rules.length < want) { const r = GATE_RULES[this.rules.length]; this.rules.push(r); this.belt = this.belt.filter((p) => p.bad || r !== 'list' || !this.blocked.includes(p.from)); this.news.push({ k: 'rule', rule: r }); this.changed = this.t; }
      else if (want === GATE_RULES.length && this.t - this.changed > CHANGE_EVERY) { this.changed = this.t; this.belt = []; this.lists(); this.news.push({ k: 'change' }); this.next = 1.6; }
    }
    if (this.t < this.len && (this.next -= dt) <= 0) {
      this.next = this.gap; this.belt.push(this.make());
      // The belt is full: the first one falls off, and everybody waits.
      if (this.belt.length > BELT) { const p = this.belt.shift()!; this.news.push({ k: 'jam', p }); this.hurt(0.5); }
    }
    if (this.shift && this.t >= this.len && !this.belt.length) this.finish();
  }
  /** Lets the first packet in, or keeps it out. */
  decide(pass: boolean): boolean | null {
    const p = this.belt[0]; if (!p || this.over) return null;
    this.belt.shift();
    if (pass === !p.bad) { this.combo++; this.best = Math.max(this.best, this.combo); this.right++; const n = (10 + (p.wait < 1.6 ? 5 : 0)) * this.times; this.score += n; this.news.push({ k: 'ok', n, p, pass }); return true; }
    if (pass) { this.news.push({ k: 'in', rule: p.bad, p, pass }); this.hurt(1); } else { this.complaints++; this.news.push({ k: 'complain', p, pass }); this.hurt(0.5); }
    return false;
  }
}
