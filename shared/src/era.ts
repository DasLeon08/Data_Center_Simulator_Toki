// Time travel: five small games in one room each. 1970 a mainframe with punched cards and tapes, 1986 a mailbox with four
// whistling modems, 1999 the last hours before the year 2000, 2007 a photo site everybody suddenly wants to use, and 2040 a hall in which robots do the carrying. All work the same way: walk to a thing,
// carry one item at a time, use it. The rules here know nothing of the screen; the client paints them, bots play them.

export type EraId = 'y1970' | 'y1986' | 'y1999' | 'y2007' | 'y2040';
export interface EraDef { id: EraId; year: number; /** Seconds one round lasts. */ len: number; /** Points for one, two and three stars. */ stars: [number, number, number] }
export const ERAS: EraDef[] = [
  { id: 'y1970', year: 1970, len: 240, stars: [400, 1000, 1700] },
  { id: 'y1986', year: 1986, len: 210, stars: [500, 1200, 2050] },
  { id: 'y1999', year: 1999, len: 160, stars: [900, 1500, 2100] },
  { id: 'y2007', year: 2007, len: 240, stars: [100, 400, 900] },
  { id: 'y2040', year: 2040, len: 200, stars: [600, 2100, 3900] },
];
export const ERA_BY_ID = Object.fromEntries(ERAS.map((e) => [e.id, e])) as Record<EraId, EraDef>;
/** The room in pixels, and how far one can walk in it. */
export const ERA_W = 320, ERA_H = 170;
const SPEED = 92, REACH = 17;

export type EraItem = { k: 'deck' | 'tape' | 'paper' | 'print' | 'disc' | 'server'; n: number };
/** Something in the room: where it is painted (and can be tapped), and where one stands to use it. */
export interface Station { id: string; box: [number, number, number, number]; x: number; z: number }
/** What would happen here now. Without `go` it only says why nothing does; `s`: seconds it takes. */
export interface EraAct { k: string; p?: Record<string, string | number>; s?: number; go?: () => void }
export interface EraNews { k: string; lvl: 'good' | 'info' | 'bad'; p?: Record<string, string | number>; at?: string }

export abstract class EraGame {
  t = 0;
  score = 0;
  over = false;
  x = 160; z = 112;
  /** Where the figure looks, and whether it walks. */
  face: 'up' | 'down' | 'left' | 'right' = 'down';
  walking = false;
  hands: EraItem | null = null;
  busy: { id: string; k: string; t: number; s: number } | null = null;
  news: EraNews[] = [];
  abstract stations: Station[];
  bounds: [number, number, number, number] = [14, 74, ERA_W - 14, 158];
  private dir: [number, number] = [0, 0];
  private goal: { x: number; z: number; id: string | null } | null = null;
  /** How fast the figure is. */
  protected speed = SPEED;
  protected seed: number;
  private luck: number;
  constructor(readonly def: EraDef, seed: number) { this.seed = this.luck = (Math.floor(seed) % 2147483646) + 1; }

  /** What using a thing does now (null: nothing at all). */
  abstract does(id: string): EraAct | null;
  /** One moment of the room itself. */
  protected abstract tick(dt: number): void;
  /** The next sensible thing to use: the hint for new players, and the brain of the test bots. */
  abstract advise(): string | null;

  /** A draw that belongs to a thing, not to a moment: the same seed gives customer 7 the same tape and the same torn card,
   *  whatever the player did before. Two people in a duel get the same evening that way. */
  protected fate(n: number, k: number) { let x = Math.imul(this.luck ^ Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35); x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; }
  protected rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  protected say(k: string, lvl: EraNews['lvl'], p?: EraNews['p'], at?: string) { this.news.push({ k, lvl, p, at }); }
  station(id: string) { return this.stations.find((s) => s.id === id)!; }
  get left() { return Math.max(0, this.def.len - this.t); }
  stars(): number { return this.def.stars.filter((n) => this.score >= n).length; }

  /** Keys or a stick: a direction, or 0, 0 to stop. Walking away drops what one was doing. */
  steer(dx: number, dz: number) {
    this.dir = [dx, dz];
    if (dx || dz) { this.goal = null; this.busy = null; }
  }
  /** Walks to a thing and uses it on arrival. */
  goto(id: string) { const s = this.stations.find((x) => x.id === id); if (s) { if (this.busy?.id === id) return; this.busy = null; this.goal = { x: s.x, z: s.z, id }; } }
  walkTo(x: number, z: number) { this.busy = null; this.goal = { ...this.clamp(x, z), id: null }; }
  get heading() { return this.goal; }
  /** The thing within reach. */
  near(): string | null {
    let best: string | null = null, d = REACH;
    for (const s of this.stations) { const e = Math.hypot(s.x - this.x, s.z - this.z); if (e < d) { d = e; best = s.id; } }
    return best;
  }
  /** Uses the thing within reach. */
  act(id = this.near()): boolean {
    if (!id || this.busy || this.over || id !== this.near() && Math.hypot(this.station(id).x - this.x, this.station(id).z - this.z) > REACH) return false;
    const a = this.does(id), b = this.station(id).box;
    if (!a) return false;
    this.look(b[0] + b[2] / 2 - this.x, b[1] + b[3] / 2 - this.z);
    if (!a.go) { this.say('no.' + a.k, 'info', a.p, id); return false; }
    if (a.s) this.busy = { id, k: a.k, t: 0, s: a.s }; else a.go();
    return true;
  }
  private look(dx: number, dz: number) { this.face = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; }
  private clamp(x: number, z: number) { const [a, b, c, d] = this.bounds; return { x: Math.max(a, Math.min(c, x)), z: Math.max(b, Math.min(d, z)) }; }

  step(dt: number) {
    if (this.over) return;
    dt = Math.min(dt, 0.1);
    let [dx, dz] = this.dir;
    this.walking = false;
    if (dx || dz) {
      const n = Math.hypot(dx, dz), p = this.clamp(this.x + (dx / n) * this.speed * dt, this.z + (dz / n) * this.speed * dt);
      this.walking = true; this.look(dx, dz); this.x = p.x; this.z = p.z;
    } else if (this.goal && !this.busy) {
      dx = this.goal.x - this.x; dz = this.goal.z - this.z;
      const n = Math.hypot(dx, dz), w = this.speed * dt;
      if (n <= w) { const id = this.goal.id; this.x = this.goal.x; this.z = this.goal.z; this.goal = null; if (id) this.act(id); }
      else { this.walking = true; this.look(dx, dz); this.x += (dx / n) * w; this.z += (dz / n) * w; }
    }
    if (this.busy) {
      const b = this.busy, a = this.does(b.id);
      // What one was doing may have become pointless meanwhile.
      if (!a?.go || a.k !== b.k) this.busy = null;
      else if ((b.t += dt) >= b.s) { this.busy = null; a.go(); }
    }
    this.t += dt;
    this.tick(dt);
  }
}

// ------------------------------------------------------------------------------------------------------------- 1970

export const TAPES = 6, DRIVES = 3, DESK = 4, MEMORY = 4, PAPER = 5, DIRTY = 3;
export interface EraJob { id: number; cust: number; tape: number; run: number; need: number; since: number; at: 'desk' | 'hand' | 'read' | 'mem' | 'print' | 'out'; drive: number }
/** Seconds a customer waits at the counter. */
export const DESK_WAIT = 45;

export class Mainframe extends EraGame {
  jobs: EraJob[] = [];
  /** Where each tape is: on the shelf, in the hands, or on a drive. */
  tapes: ('shelf' | 'hand' | number)[] = Array(TAPES).fill('shelf');
  dirt: number[] = Array(DRIVES).fill(0);
  reader: { job: number; left: number; jam: boolean } | null = null;
  paper = PAPER;
  printing: { job: number; left: number } | null = null;
  done = 0;
  lost = 0;
  private next = 1;
  private no = 0;
  private lately: number[] = [];
  bounds: [number, number, number, number] = [48, 76, 306, 138];
  stations: Station[] = [
    { id: 'desk', box: [2, 78, 38, 62], x: 50, z: 110 },
    { id: 'reader', box: [44, 34, 32, 32], x: 60, z: 78 },
    ...Array.from({ length: DRIVES }, (_, i) => ({ id: 'd' + i, box: [82 + i * 28, 10, 26, 56] as Station['box'], x: 95 + i * 28, z: 78 })),
    { id: 'printer', box: [242, 32, 34, 34], x: 259, z: 78 },
    { id: 'paper', box: [282, 42, 26, 24], x: 295, z: 78 },
    ...Array.from({ length: TAPES }, (_, i) => ({ id: 't' + i, box: [82 + i * 28, 142, 26, 26] as Station['box'], x: 95 + i * 28, z: 136 })),
  ];
  job(at: EraJob['at']) { return this.jobs.filter((j) => j.at === at); }
  /** The tape on a drive (−1: none), and the job that is reading it. */
  on(d: number) { return this.tapes.indexOf(d); }
  running(d: number) { return this.jobs.find((j) => j.at === 'mem' && j.drive === d); }

  does(id: string): EraAct | null {
    const hand = this.hands, n = Number(id.slice(1));
    if (id === 'desk') {
      if (hand?.k === 'print') return { k: 'give', go: () => this.deliver(hand.n) };
      if (hand?.k === 'deck') return { k: 'back', go: () => { this.jobs.find((j) => j.id === hand.n)!.at = 'desk'; this.hands = null; } };
      const j = this.job('desk')[0];
      if (hand) return { k: 'hands' };
      return j ? { k: 'deck', go: () => { j.at = 'hand'; this.hands = { k: 'deck', n: j.id }; } } : { k: 'nobody' };
    }
    if (id === 'reader') {
      if (this.reader?.jam) return { k: 'unjam', s: 2.2, go: () => { this.reader!.jam = false; this.say('unjam', 'good', undefined, id); } };
      if (hand?.k === 'deck') return this.reader ? { k: 'reading' } : this.job('mem').length >= MEMORY ? { k: 'full' } : { k: 'read', go: () => { this.jobs.find((j) => j.id === hand.n)!.at = 'read'; this.reader = { job: hand.n, left: 2.5, jam: false }; this.hands = null; } };
      return { k: this.reader ? 'reading' : 'needDeck' };
    }
    if (id === 'printer') {
      if (hand?.k === 'paper') return { k: 'refill', s: 0.8, go: () => { this.paper = PAPER; this.hands = null; } };
      const out = this.job('out')[0];
      if (out && !hand) return { k: 'tear', go: () => { out.at = 'hand'; this.hands = { k: 'print', n: out.id }; } };
      return { k: out ? 'hands' : this.paper <= 0 ? 'noPaper' : this.printing ? 'printing' : 'nothing' };
    }
    if (id === 'paper') return hand?.k === 'paper' ? { k: 'putPaper', go: () => { this.hands = null; } } : hand ? { k: 'hands' } : { k: 'paper', go: () => { this.hands = { k: 'paper', n: 0 }; } };
    if (id[0] === 't') {
      if (hand?.k === 'tape') return hand.n === n ? { k: 'putTape', p: { b: n }, go: () => { this.tapes[n] = 'shelf'; this.hands = null; } } : { k: 'otherPlace', p: { b: hand.n } };
      if (this.tapes[n] !== 'shelf') return { k: 'away', p: { b: n } };
      return hand ? { k: 'hands' } : { k: 'tape', p: { b: n }, go: () => { this.tapes[n] = 'hand'; this.hands = { k: 'tape', n }; } };
    }
    const tape = this.on(n), run = this.running(n);
    if (this.dirt[n] >= DIRTY && !hand) return { k: 'clean', s: 2.2, go: () => { this.dirt[n] = 0; } };
    if (run && this.dirt[n] < DIRTY) return { k: 'runs' };
    if (hand?.k === 'tape') return { k: tape >= 0 ? 'swap' : 'mount', p: { b: hand.n }, s: 0.6, go: () => { this.tapes[hand.n] = n; this.hands = tape >= 0 ? { k: 'tape', n: tape } : null; if (tape >= 0) this.tapes[tape] = 'hand'; if (run) run.drive = -1; } };
    if (hand) return { k: 'hands' };
    return tape >= 0 ? { k: 'unmount', p: { b: tape }, go: () => { this.tapes[tape] = 'hand'; this.hands = { k: 'tape', n: tape }; } } : { k: 'needTape' };
  }

  private deliver(id: number) {
    const j = this.jobs.find((x) => x.id === id)!, pts = 100 + Math.max(0, Math.min(60, Math.round((85 - (this.t - j.since)) / 10) * 10));
    this.jobs = this.jobs.filter((x) => x !== j); this.hands = null; this.done++; this.score += pts;
    this.say('done', 'good', { n: pts, c: j.cust }, 'desk');
  }

  protected tick(dt: number) {
    // Customers: slowly at first, then closer together; nobody new in the last seconds, that would be unfair.
    if (this.t >= this.next && this.left > 30) {
      // Who comes, when and with which tape is settled by the number of the customer. Mostly a tape none of the last four wanted.
      const no = ++this.no, free = Array.from({ length: TAPES }, (_, i) => i).filter((i) => !this.lately.includes(i));
      this.next = this.t + (17 - 7 * (this.t / this.def.len)) * (0.85 + this.fate(no, 0) * 0.3) - (no === 1 ? 6 : 0);
      const tape = this.fate(no, 1) < 0.8 ? free[Math.floor(this.fate(no, 2) * free.length)] : Math.floor(this.fate(no, 2) * TAPES);
      this.lately = [tape, ...this.lately].slice(0, 4);
      if (this.job('desk').length < DESK) {
        this.jobs.push({ id: no, cust: (no - 1) % 8, tape, run: 0, need: 9 + Math.floor(this.fate(no, 3) * 7), since: this.t, at: 'desk', drive: -1 });
        this.say('customer', 'info', { c: (no - 1) % 8, b: tape }, 'desk');
      }
    }
    for (const j of this.job('desk')) if (this.t - j.since > DESK_WAIT) { this.jobs = this.jobs.filter((x) => x !== j); this.lost++; this.score = Math.max(0, this.score - 30); this.say('left', 'bad', { c: j.cust }, 'desk'); }
    const r = this.reader;
    if (r && !r.jam && (r.left -= dt) <= 0) {
      this.jobs.find((j) => j.id === r.job)!.at = 'mem'; this.reader = null;
    } else if (r && !r.jam && r.job > 2 && r.left < 1.2 && r.left + dt >= 1.2 && this.fate(r.job, 4) < 0.22) { r.jam = true; this.say('jam', 'bad', undefined, 'reader'); }
    // Every tape on a clean drive serves the oldest job that needs it; together they share the machine.
    for (let d = 0; d < DRIVES; d++) {
      const tape = this.on(d);
      if (tape < 0 || this.dirt[d] >= DIRTY) { const x = this.running(d); if (x && tape !== x.tape) x.drive = -1; continue; }
      if (!this.running(d)) { const j = this.job('mem').find((x) => x.tape === tape && x.drive < 0); if (j) j.drive = d; }
    }
    const run = this.job('mem').filter((j) => j.drive >= 0 && this.dirt[j.drive] < DIRTY), rate = [0, 1, 0.8, 0.68][run.length] ?? 0.6;
    for (const j of run) if ((j.run += dt * rate) >= j.need) { this.dirt[j.drive]++; if (this.dirt[j.drive] >= DIRTY) this.say('dirt', 'bad', undefined, 'd' + j.drive); j.drive = -1; j.at = 'print'; }
    if (!this.printing && this.paper > 0) { const j = this.job('print')[0]; if (j) this.printing = { job: j.id, left: 3.5 }; }
    const p = this.printing;
    if (p && (p.left -= dt) <= 0) { this.jobs.find((j) => j.id === p.job)!.at = 'out'; this.printing = null; if (--this.paper <= 0) this.say('paper', 'bad', undefined, 'printer'); }
    if (this.t >= this.def.len) this.over = true;
  }

  advise(): string | null {
    const h = this.hands, mem = this.job('mem'), idle = (d: number) => !this.running(d) && this.dirt[d] < DIRTY;
    const wanted = (t: number) => mem.some((j) => j.tape === t && j.drive < 0) || this.jobs.some((j) => j.at === 'read' && j.tape === t), drives = Array.from({ length: DRIVES }, (_, i) => i);
    const free = () => { const e = drives.find((d) => idle(d) && this.on(d) < 0) ?? drives.find((d) => idle(d) && !wanted(this.on(d))); return e === undefined ? null : 'd' + e; };
    if (h?.k === 'print') return 'desk';
    if (h?.k === 'paper') return 'printer';
    if (h?.k === 'deck') return 'reader';
    if (h?.k === 'tape') return wanted(h.n) ? free() ?? 'd1' : 't' + h.n;
    if (this.reader?.jam) return 'reader';
    if (this.paper <= 0) return 'paper';
    if (this.job('out').length) return 'printer';
    const dirty = drives.find((d) => this.dirt[d] >= DIRTY); if (dirty !== undefined) return 'd' + dirty;
    const need = mem.find((j) => j.drive < 0 && this.tapes[j.tape] === 'shelf') ?? this.jobs.find((j) => j.at === 'read' && this.tapes[j.tape] === 'shelf');
    if (need && free()) return 't' + need.tape;
    if (this.job('desk').length && !this.reader && mem.length < MEMORY) return 'desk';
    return null;
  }
}

// ------------------------------------------------------------------------------------------------------------- 1986

export const LINES = 4, DISKS = 4;
/** Seconds: how long a phone rings, how long the modem whistles before it settles for the slowest speed, how long somebody waits for their disk, how long Hedi waits for a line and how long she talks. */
export const RINGS = 20, TONE = 7, BORED = 36, MUM_WAIT = 20, MUM_TALK = 9;
/** What one gets done per second at 300, 1200 and 2400 bits per second. */
export const BAUD = [300, 1200, 2400], RATE = [0.42, 0.78, 1.2];
export interface Line { st: 'free' | 'ring' | 'tone' | 'on' | 'mum'; /** The caller, and what they want: a disk, or −1 for reading letters. */ who: number; want: number; q: number; run: number; need: number; /** Seconds in this state, and waiting for the disk. */ t: number; wait: number }
/** A mailbox in a bedroom: four telephones, one disk drive, and a mother who needs the line now and then. */
export class Mailbox extends EraGame {
  lines: Line[] = Array.from({ length: LINES }, () => ({ st: 'free', who: 0, want: -1, q: 0, run: 0, need: 1, t: 0, wait: 0 }));
  /** The disk in the drive. */
  drive = 0;
  done = 0; lost = 0;
  /** Hedi stands in the door until then. */
  mum = 0;
  private next = 1.2; private no = 0; private mums: number[];
  bounds: [number, number, number, number] = [16, 76, 276, 138];
  stations: Station[] = [
    { id: 'drive', box: [18, 20, 52, 46], x: 44, z: 78 },
    ...Array.from({ length: LINES }, (_, i) => ({ id: 'm' + i, box: [84 + i * 46, 26, 40, 40] as Station['box'], x: 104 + i * 46, z: 78 })),
    ...Array.from({ length: DISKS }, (_, i) => ({ id: 'k' + i, box: [74 + i * 38, 142, 30, 26] as Station['box'], x: 89 + i * 38, z: 136 })),
    { id: 'door', box: [284, 80, 34, 62], x: 270, z: 112 },
  ];
  constructor(def: EraDef, seed: number) { super(def, seed); this.mums = [46, 104, 160].map((x, i) => x + this.fate(900 + i, 0) * 14); }
  /** Where the needle of the tone stands, −1 to 1; in the middle the line is best. */
  needle(l: Line) { return Math.sin((l.t / 2.1) * Math.PI * 2 + l.who); }
  tuned(l: Line) { const n = Math.abs(this.needle(l)); return n < 0.3 ? 2 : n < 0.72 ? 1 : 0; }
  loading(l: Line) { return l.st === 'on' && (l.want < 0 || l.want === this.drive); }

  does(id: string): EraAct | null {
    const hand = this.hands, n = Number(id.slice(1));
    if (id === 'drive') return hand ? { k: 'insert', p: { d: hand.n }, s: 0.7, go: () => { this.drive = hand.n; this.hands = null; } } : { k: 'needDisk' };
    if (id === 'door') { if (!this.mum) return { k: 'noMum' }; const f = this.lines.find((l) => l.st === 'free'); return f ? { k: 'giveLine', s: 0.8, go: () => { this.mum = 0; f.st = 'mum'; f.t = 0; this.score += 60; this.say('mumOk', 'good', { n: 60 }, 'door'); } } : { k: 'noLine' }; }
    if (id[0] === 'k') return hand?.n === n ? { k: 'putDisc', p: { d: n }, go: () => { this.hands = null; } } : this.drive === n ? { k: 'inDrive', p: { d: n } } : { k: hand ? 'swapDisc' : 'disc', p: { d: n }, go: () => { this.hands = { k: 'disc', n }; } };
    const l = this.lines[n];
    if (l.st === 'ring') return { k: 'lift', p: { c: l.who }, s: 0.6, go: () => { l.st = 'tone'; l.t = 0; } };
    if (l.st === 'tone') return { k: 'tune', go: () => this.connect(l, this.tuned(l), id) };
    if (l.st === 'mum') return { k: 'mumTalks' };
    if (l.st === 'free') return { k: 'lineFree' };
    return this.mum ? { k: 'hangup', p: { c: l.who }, s: 0.4, go: () => { l.st = 'free'; l.t = 0; } } : { k: 'online', p: { c: l.who } };
  }
  private connect(l: Line, q: number, id: string) { l.st = 'on'; l.q = q; l.t = l.wait = l.run = 0; this.say('tone' + q, q ? 'good' : 'info', { n: BAUD[q] }, id); }

  protected tick(dt: number) {
    if (this.t >= this.next && this.left > 22) {
      const no = ++this.no, free = this.lines.map((l, i) => i).filter((i) => this.lines[i].st === 'free');
      this.next = this.t + (10.5 - 4.6 * (this.t / this.def.len)) * (0.8 + this.fate(no, 0) * 0.4);
      // Everybody wants the same thing for a while, then something else is all the rage.
      const hot = Math.floor(this.fate(700 + Math.floor(this.t / 52), 1) * DISKS), want = this.fate(no, 2) < 0.24 ? -1 : this.fate(no, 3) < 0.5 ? hot : Math.floor(this.fate(no, 4) * DISKS);
      if (free.length) { const i = free[Math.floor(this.fate(no, 5) * free.length)], who = Math.floor(this.fate(no, 6) * 8); this.lines[i] = { st: 'ring', who, want, q: 0, run: 0, need: want < 0 ? 5 : 8 + Math.floor(this.fate(no, 7) * 5), t: 0, wait: 0 }; this.say('rings', 'info', { c: who }, 'm' + i); }
    }
    this.lines.forEach((l, i) => {
      l.t += dt; const id = 'm' + i;
      if (l.st === 'ring' && l.t > RINGS) { l.st = 'free'; this.lost++; this.score = Math.max(0, this.score - 20); this.say('gaveUp', 'bad', { c: l.who }, id); }
      else if (l.st === 'tone' && l.t > TONE) this.connect(l, 0, id);
      else if (l.st === 'mum' && l.t > MUM_TALK) { l.st = 'free'; l.t = 0; }
      else if (l.st === 'on') {
        if (this.loading(l)) { if ((l.run += RATE[l.q] * dt) >= l.need) { const n = 80 + l.q * 25; l.st = 'free'; l.t = 0; this.done++; this.score += n; this.say('done', 'good', { n, c: l.who }, id); } }
        else if ((l.wait += dt) > BORED) { l.st = 'free'; l.t = 0; this.lost++; this.score = Math.max(0, this.score - 30); this.say('bored', 'bad', { c: l.who }, id); }
      }
    });
    if (this.mums.length && this.t >= this.mums[0]) { this.mums.shift(); this.mum = this.t + MUM_WAIT; this.say('mum', 'info', undefined, 'door'); }
    if (this.mum && this.t > this.mum) { this.mum = 0; const l = this.lines.filter((x) => x.st === 'on' || x.st === 'tone'); for (const x of l) { x.st = 'free'; x.t = 0; this.lost++; } this.score = Math.max(0, this.score - 20 * l.length - 40); this.say('mumLift', 'bad', undefined, 'door'); }
    if (this.t >= this.def.len) this.over = true;
  }

  advise(): string | null {
    const waits = (d: number) => this.lines.filter((l) => l.st === 'on' && l.want === d).length, at = (i: number) => Math.hypot(this.x - this.station('m' + i).x, this.z - this.station('m' + i).z), oldest = (l: number[], f: (x: Line) => number) => l.sort((a, b) => f(this.lines[b]) - f(this.lines[a]))[0];
    if (this.hands) return waits(this.hands.n) && this.drive !== this.hands.n ? 'drive' : 'k' + this.hands.n;
    // A tone only waits a few seconds, and it is worth waiting beside it for the needle.
    const tone = this.lines.findIndex((l) => l.st === 'tone'); if (tone >= 0) { const l = this.lines[tone]; return at(tone) > 3 || this.tuned(l) || l.t > TONE - 1.5 ? 'm' + tone : null; }
    if (this.mum) { if (this.lines.some((l) => l.st === 'free')) return 'door'; const on = this.lines.map((_, i) => i).filter((i) => this.lines[i].st === 'on'); if (on.length && this.mum - this.t < 12) return 'm' + oldest(on, (l) => -l.run / l.need - (this.loading(l) ? 1 : 0)); }
    const ring = this.lines.map((_, i) => i).filter((i) => this.lines[i].st === 'ring'); if (ring.length) return 'm' + oldest(ring, (l) => l.t);
    const want = [0, 1, 2, 3].filter((d) => d !== this.drive && waits(d)).sort((a, b) => waits(b) - waits(a) || a - b)[0];
    return want !== undefined && !this.lines.some((l) => l.st === 'on' && l.want === this.drive) ? 'k' + want : null;
  }
}

// ------------------------------------------------------------------------------------------------------------- 1999

export const DISCS = 3;
/** Customers of 1999: hospital, bank, railway, power plant, lift, bakery, telephone exchange, video shop, weather, coffee machine; and how much depends on them. */
export const WEIGHTS = [3, 3, 3, 3, 2, 2, 2, 1, 1, 1];
export interface EraBox { cust: number; w: number; /** Faults still in it, by the disc that mends them. */ bugs: number[]; /** Unknown, a fault is known, or tested and good. */ st: 'new' | 'bug' | 'ok'; /** After midnight: what became of it. */ end: 0 | 1 | -1 }

export class Millennium extends EraGame {
  boxes: EraBox[] = [];
  dark = false;
  /** The telephone rings until then (0: it does not). */
  ring = 0;
  calls = 0;
  /** After midnight the machines switch over one by one. */
  mid = -1;
  mate = { x: 250, z: 100, to: -1, t: 0, walking: false, face: 'down' as EraGame['face'] };
  private fuseAt: number;
  private rings: number[];
  private midT = 0;
  bounds: [number, number, number, number] = [44, 76, 276, 156];
  stations: Station[] = [
    ...WEIGHTS.map((_, i) => ({ id: 'm' + i, box: [32 + i * 26, 20, 24, 46] as Station['box'], x: Math.max(46, Math.min(274, 44 + i * 26)), z: 78 })),
    ...Array.from({ length: DISCS }, (_, i) => ({ id: 'f' + i, box: [4, 82 + i * 27, 32, 24] as Station['box'], x: 46, z: 97 + i * 25 })),
    { id: 'phone', box: [286, 78, 30, 26], x: 274, z: 98 },
    { id: 'fuse', box: [290, 112, 26, 34], x: 274, z: 130 },
    { id: 'glass', box: [140, 148, 44, 20], x: 162, z: 142 },
  ];
  constructor(def: EraDef, seed: number) {
    super(def, seed);
    const mix = <T,>(l: T[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const n = mix([0, 1, 1, 1, 1, 2, 2, 2, 2, 3]);
    this.boxes = mix(WEIGHTS.map((w, cust) => ({ cust, w }))).map((b, i) => ({ ...b, bugs: mix([0, 1, 2]).slice(0, n[i]), st: 'new', end: 0 }));
    this.fuseAt = 52 + this.rnd() * 25;
    this.rings = [24 + this.rnd() * 12, 88 + this.rnd() * 12, 124 + this.rnd() * 8];
  }
  get allOk() { return this.boxes.every((b) => b.st === 'ok'); }

  does(id: string): EraAct | null {
    const n = Number(id.slice(1)), hand = this.hands;
    if (this.mid >= 0) return null;
    if (id === 'fuse') return this.dark ? { k: 'fuse', s: 2, go: () => { this.dark = false; this.say('light', 'good', undefined, id); } } : { k: 'fuseOk' };
    if (id === 'phone') return this.ring ? { k: 'answer', s: 2.2, go: () => { this.ring = 0; this.calls++; this.score += 50; const b = this.boxes.filter((x) => x.st === 'new').sort((a, c) => c.w - a.w)[0]; if (b) this.reveal(b); this.say(b ? 'call' : 'callThanks', 'good', b ? { c: b.cust } : undefined, 'phone'); } } : { k: 'quiet' };
    if (id === 'glass') return this.allOk ? { k: 'cheers', s: 1, go: () => { const n = Math.round(this.left) * 3; this.score += n; this.say('early', 'good', { n }, id); this.t = this.def.len; } } : { k: 'notYet', p: { n: this.boxes.filter((b) => b.st !== 'ok').length } };
    if (id[0] === 'f') return hand?.n === n ? { k: 'putDisc', p: { d: n }, go: () => { this.hands = null; } } : { k: hand ? 'swapDisc' : 'disc', p: { d: n }, go: () => { this.hands = { k: 'disc', n }; } };
    const b = this.boxes[n];
    if (this.dark) return { k: 'dark' };
    if (b.st === 'ok') return { k: 'safe', p: { c: b.cust } };
    if (b.st === 'new') return { k: 'test', p: { c: b.cust }, s: 2.4, go: () => this.reveal(b, id) };
    if (hand?.n !== b.bugs[0]) return { k: 'needDisc', p: { d: b.bugs[0] } };
    return { k: 'patch', p: { d: b.bugs[0], c: b.cust }, s: 4, go: () => { b.bugs.shift(); b.st = 'new'; this.say('patched', 'good', { c: b.cust }, id); } };
  }
  private reveal(b: EraBox, at?: string) { b.st = b.bugs.length ? 'bug' : 'ok'; if (at) this.say(b.st === 'ok' ? 'safe' : 'found', b.st === 'ok' ? 'good' : 'info', { c: b.cust, d: b.bugs[0] ?? 0 }, at); }

  protected tick(dt: number) {
    if (this.mid >= 0) {
      // One machine after the other finds out what year it is.
      this.midT += dt;
      if (this.midT < 1.15) return;
      this.midT = 0;
      const b = this.boxes[this.mid];
      if (b) { b.end = b.bugs.length ? -1 : 1; if (b.end > 0) this.score += b.w * 100; this.say(b.end > 0 ? 'midOk' : 'mid' + b.cust, b.end > 0 ? 'good' : 'bad', { c: b.cust, n: b.w * 100 }, 'm' + this.mid); }
      if (++this.mid > this.boxes.length + 1) this.over = true;
      return;
    }
    if (this.fuseAt && this.t >= this.fuseAt) { this.fuseAt = 0; this.dark = true; this.say('dark', 'bad', undefined, 'fuse'); }
    if (this.rings.length && this.t >= this.rings[0]) { this.rings.shift(); this.ring = this.t + 18; this.say('ring', 'info', undefined, 'phone'); }
    if (this.ring && this.t > this.ring) { this.ring = 0; this.say('missed', 'bad', undefined, 'phone'); this.score = Math.max(0, this.score - 50); }
    this.help(dt);
    if (this.t >= this.def.len) { this.mid = 0; this.midT = -1.5; this.busy = null; this.dark = false; this.ring = 0; this.say('midnight', 'info'); }
  }
  /** Valeria tests, unhurried, whatever nobody is standing at. */
  private help(dt: number) {
    const m = this.mate, b = this.boxes[m.to];
    m.walking = false;
    if (this.dark) return;
    if (!b || b.st !== 'new' || this.busy?.id === 'm' + m.to) { m.t = 0; const me = this.near(); m.to = this.boxes.map((x, i) => i).filter((i) => this.boxes[i].st === 'new' && me !== 'm' + i && this.heading?.id !== 'm' + i).sort((p, q) => this.boxes[p].w - this.boxes[q].w || Math.abs(this.station('m' + p).x - m.x) - Math.abs(this.station('m' + q).x - m.x))[0] ?? -1; return; }
    const s = this.station('m' + m.to), dx = s.x - m.x, dz = s.z + 2 - m.z, d = Math.hypot(dx, dz), w = 40 * dt;
    if (d > w) { m.x += (dx / d) * w; m.z += (dz / d) * w; m.walking = true; m.face = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; m.t = 0; }
    else { m.face = 'up'; if ((m.t += dt) > 7) { m.t = 0; this.reveal(b); } }
  }

  advise(): string | null {
    if (this.mid >= 0) return null;
    if (this.dark) return 'fuse';
    if (this.ring) return 'phone';
    const h = this.hands, far = (i: number) => Math.abs(this.station('m' + i).x - this.x), list = this.boxes.map((b, i) => ({ b, i }));
    const mine = list.filter(({ b }) => b.st === 'bug' && b.bugs[0] === h?.n).sort((p, q) => q.b.w - p.b.w || far(p.i) - far(q.i))[0];
    if (mine) return 'm' + mine.i;
    const fresh = list.filter(({ b, i }) => b.st === 'new' && i !== this.mate.to).sort((p, q) => q.b.w - p.b.w || far(p.i) - far(q.i))[0], bugs = list.filter(({ b }) => b.st === 'bug');
    if (bugs.length >= 2 || (bugs.length && !fresh)) { const by = [0, 1, 2].map((d) => bugs.filter(({ b }) => b.bugs[0] === d).reduce((a, { b }) => a + b.w, 0)); return 'f' + by.indexOf(Math.max(...by)); }
    if (fresh) return 'm' + fresh.i;
    return this.allOk ? 'glass' : null;
  }
}

// ------------------------------------------------------------------------------------------------------------- 2007

/** What the racks do: pages, pictures, the list of users. */
export const TIERS = ['web', 'pic', 'db'] as const;
export const SLOTS = 6, SERVER_PRICE = 3000, VIRT = [{ at: 80, cost: 12_000 }, { at: 160, cost: 30_000 }], VIRT_MORE = 1.4;
export interface Tier { n: number; down: number; /** What is asked of it and what it can do, in servers. */ need: number; cap: number }
export type Rush = { k: number; from: number; until: number };
/** Cheques of the investor: when, how much. */
const CHEQUES: [number, number][] = [[55, 8_000], [120, 20_000], [185, 40_000]];

export class PhotoSite extends EraGame {
  users = 1000;
  peak = 1000;
  money = 9000;
  /** How happy the visitors are, 0 to 1. */
  mood = 1;
  virt = 0;
  ads = 0;
  tiers: Tier[] = TIERS.map(() => ({ n: 1, down: 0, need: 0, cap: 1 }));
  /** The crowd that is coming or is here. */
  rush: Rush | null = null;
  /** The investor waits with a cheque until then. */
  guest: { until: number; sum: number } | null = null;
  private nextRush = 38;
  private cheques = [...CHEQUES];
  private lastKind = -1;
  private told = 0;
  bounds: [number, number, number, number] = [48, 76, 272, 156];
  stations: Station[] = [
    ...TIERS.map((_, i) => ({ id: 'r' + i, box: [46 + i * 66, 8, 58, 58] as Station['box'], x: 75 + i * 66, z: 78 })),
    { id: 'pallet', box: [4, 92, 38, 46], x: 50, z: 116 },
    { id: 'virt', box: [246, 26, 36, 40], x: 264, z: 78 },
    { id: 'door', box: [284, 88, 32, 56], x: 270, z: 118 },
  ];
  constructor(def: EraDef, seed: number) { super(def, seed); this.load(0); }

  does(id: string): EraAct | null {
    const hand = this.hands, n = Number(id.slice(1));
    if (id === 'pallet') return hand ? { k: 'giveBack', p: { n: SERVER_PRICE }, go: () => { this.hands = null; this.money += SERVER_PRICE; } } : this.money >= SERVER_PRICE ? { k: 'buy', p: { n: SERVER_PRICE }, go: () => { this.money -= SERVER_PRICE; this.hands = { k: 'server', n: 0 }; } } : { k: 'poor', p: { n: SERVER_PRICE } };
    if (id === 'door') return this.guest ? { k: 'cheque', p: { n: this.guest.sum }, s: 1.2, go: () => { this.money += this.guest!.sum; this.ads++; this.say('cheque', 'good', { n: this.guest!.sum }, id); this.guest = null; } } : { k: 'noGuest' };
    if (id === 'virt') {
      const v = VIRT[this.virt];
      if (!v) return { k: 'virtMax' };
      if (this.t < v.at) return { k: 'virtLater', p: { m: Math.floor(v.at / 20) } };
      return this.money >= v.cost ? { k: 'virt' + this.virt, p: { n: v.cost }, s: 2.5, go: () => { this.money -= v.cost; this.virt++; this.say('virt', 'good', undefined, id); } } : { k: 'poor', p: { n: v.cost } };
    }
    const r = this.tiers[n];
    if (hand) return r.n < SLOTS ? { k: 'install', p: { r: n }, s: 0.9, go: () => { r.n++; this.hands = null; } } : { k: 'rackFull' };
    if (r.down) return { k: 'restart', s: 1.6, go: () => { r.down--; } };
    return r.n > 1 ? { k: 'pull', p: { r: n }, s: 0.5, go: () => { r.n--; this.hands = { k: 'server', n: 0 }; } } : { k: 'lastOne' };
  }

  /** The month, 0 to 11. */
  get month() { return Math.min(11, Math.floor(this.t / 20)); }
  private load(dt: number) {
    const k = this.users / 1000, on = (i: number) => (this.rush && this.rush.k === i && this.t >= this.rush.from ? 1.75 : 1);
    const need = [0.75 * k ** 0.37 * on(0), 0.5 * (this.peak / 1000) ** 0.27 + this.t * 0.012 * on(1) + (on(1) > 1 ? 0.6 : 0), 0.55 * k ** 0.35 * on(2)];
    this.tiers.forEach((r, i) => { r.need = need[i]; r.cap = (r.n - r.down) * VIRT_MORE ** this.virt; });
    return dt;
  }
  protected tick(dt: number) {
    this.load(dt);
    const short = Math.max(...this.tiers.map((r) => (r.need > r.cap ? 1 - r.cap / r.need : 0)));
    this.mood += (Math.max(0, 1 - 2.4 * short) - this.mood) * Math.min(1, dt * 0.45);
    if (short > 0.05 && this.t - this.told > 15) { this.told = this.t; const w = this.tiers.map((r) => r.need / Math.max(0.01, r.cap)); this.say('slow', 'bad', { r: w.indexOf(Math.max(...w)) }, 'r' + w.indexOf(Math.max(...w))); }
    const grow = this.mood > 0.6 ? 0.033 * ((this.mood - 0.6) / 0.4) * (1 - 0.06 * this.ads) : -0.05 * (0.6 - this.mood);
    this.users = Math.max(200, this.users * Math.exp(grow * dt)); this.peak = Math.max(this.peak, this.users);
    this.money += 62 * (this.users / 1000) ** 0.36 * this.mood * (1 + 0.1 * this.ads) * dt;
    // Servers fall over now and then, overworked ones much more often.
    // Drawn in every moment for every rack, so that the same seed brings the same bad moments whatever stands there.
    for (const [i, r] of this.tiers.entries()) if (this.rnd() < dt * ((r.n - r.down) * 0.0016 + (r.need > r.cap ? 0.03 : 0)) && r.n - r.down > 0 && this.t > 25) { r.down++; this.say('crash', 'bad', { r: i }, 'r' + i); }
    if (this.t >= this.nextRush && this.left > 35) {
      let k = Math.floor(this.rnd() * 3); if (k === this.lastKind) k = (k + 1) % 3;
      this.lastKind = k; this.rush = { k, from: this.t + 11, until: this.t + 28 }; this.nextRush = this.t + 40 + this.rnd() * 8;
      this.say('rush' + k, 'info', undefined, 'r' + k);
    }
    if (this.rush && this.t > this.rush.until) this.rush = null;
    if (this.cheques.length && this.t >= this.cheques[0][0]) { const [, sum] = this.cheques.shift()!; this.guest = { until: this.t + 22, sum }; this.say('guest', 'info', { n: sum }, 'door'); }
    if (this.guest && this.t > this.guest.until) { this.guest = null; this.say('guestGone', 'info', undefined, 'door'); }
    this.score = Math.round(this.users / 1000);
    if (this.t >= this.def.len) this.over = true;
  }

  advise(): string | null {
    const load = this.tiers.map((r, i) => (r.need * (this.rush?.k === i && this.t < this.rush.from ? 1.75 : 1)) / Math.max(0.01, r.cap)), order = [0, 1, 2].sort((a, b) => load[b] - load[a]);
    if (this.hands) { const r = order.find((i) => this.tiers[i].n < SLOTS); return r === undefined ? 'pallet' : 'r' + r; }
    const down = order.find((i) => this.tiers[i].down); if (down !== undefined) return 'r' + down;
    if (this.guest) return 'door';
    const v = VIRT[this.virt]; if (v && this.t >= v.at && this.money >= v.cost) return 'virt';
    const top = order[0], room = this.tiers[top].n < SLOTS;
    if (load[top] > 0.8 && room && this.money >= SERVER_PRICE && !(v && this.t >= v.at - 10 && load[top] < 1 && this.money < v.cost + SERVER_PRICE)) return 'pallet';
    const low = order[2]; if (load[top] > 1.05 && room && this.tiers[low].n > 1 && (load[low] * this.tiers[low].n) / (this.tiers[low].n - 1) < 0.9) return 'r' + low;
    return null;
  }
}

// ------------------------------------------------------------------------------------------------------------- 2040

export const PODS = 6, BOTS = 3;
/** Seconds the house's artificial intelligence waits for an answer, and two robots for each other. */
export const CLAIM_WAIT = 15, SHY_WAIT = 14;
/** At this many degrees a pod burns out; seconds after which people get impatient; what a robot has left after a boost. */
export const POD_BURN = 100, POD_WAIT = 18, BOOST = 0.45;
const STORE = { x: 294, z: 108 }, TANK = { x: 26, z: 104 }, ROLL = 64, DRAIN = 0.0014, CHARGE = 0.05, LOW = 0.12;
/** A module of the hall: fine, without a working board, running hot, or with software that hangs. `fever`: what the
 *  thermometer shows while the artificial intelligence is right about it. */
export interface Pod { st: 'ok' | 'dead' | 'hot' | 'hang'; temp: number; /** Seconds since somebody last got impatient, and since it went wrong. */ t: number; age: number; bot: number; fever: number }
/** A robot: where it is, its battery, the pod it works for (−1: none) and which part of the way it is on. */
export interface Robot40 { x: number; z: number; home: [number, number]; bat: number; pod: number; leg: 'idle' | 'fetch' | 'go' | 'work'; load: '' | 'mod' | 'cool'; t: number; flat: boolean; shy: number; left: boolean; roll: boolean }

/** 2040: a drone gives the orders, three polite robots carry them out, and an artificial intelligence that is never wrong
 *  has to be checked. */
export class Swarm extends EraGame {
  pods: Pod[] = Array.from({ length: PODS }, () => ({ st: 'ok', temp: 38, t: 0, age: 0, bot: -1, fever: 0 }));
  bots: Robot40[] = ([[52, 130], [84, 130], [236, 130]] as [number, number][]).map((home) => ({ x: home[0], z: home[1], home, bat: 1, pod: -1, leg: 'idle', load: '', t: 0, flat: false, shy: 0, left: false, roll: false }));
  /** What the artificial intelligence claims: this pod has so many degrees. Is it true? */
  claim: { pod: number; said: number; real: boolean; until: number } | null = null;
  done = 0; lost = 0;
  private next = 1.2; private no = 0; private nextClaim = 15; private claims = 0; private nextShy = 18;
  bounds: [number, number, number, number] = [14, 74, 306, 158];
  stations: Station[] = [
    ...Array.from({ length: PODS }, (_, i) => ({ id: 'p' + i, box: [23 + i * 48, 16, 34, 48] as Station['box'], x: 40 + i * 48, z: 78 })),
    { id: 'yes', box: [118, 138, 36, 28], x: 136, z: 136 }, { id: 'no', box: [166, 138, 36, 28], x: 184, z: 136 },
    ...Array.from({ length: BOTS }, (_, i) => ({ id: 'b' + i, box: [0, 0, 22, 24] as Station['box'], x: 0, z: 0 })),
  ];
  constructor(def: EraDef, seed: number) { super(def, seed); this.speed = 150; this.places(); }
  private places() { this.bots.forEach((b, i) => { const s = this.station('b' + i); s.x = Math.max(14, Math.min(306, b.x)); s.z = Math.max(74, Math.min(158, b.z)); s.box[0] = Math.max(0, Math.min(ERA_W - 22, Math.round(b.x) - 11)); s.box[1] = Math.max(0, Math.min(ERA_H - 24, Math.round(b.z) - 19)); }); }
  /** What the thermometer over a pod shows. */
  shown(i: number) { const p = this.pods[i]; return Math.round(p.fever || p.temp); }
  /** The robot that would go: free, charged, and nearest to what has to be fetched. */
  free(pod: number): number {
    const from = this.pods[pod].st === 'hot' ? TANK : STORE, d = (b: Robot40) => Math.hypot(b.x - from.x, b.z - from.z);
    return this.bots.map((_, i) => i).filter((i) => { const b = this.bots[i]; return b.leg === 'idle' && !b.flat && !b.shy && b.bat >= LOW; }).sort((a, b) => d(this.bots[a]) - d(this.bots[b]))[0] ?? -1;
  }

  does(id: string): EraAct | null {
    const n = Number(id.slice(1));
    if (id === 'yes' || id === 'no') { const c = this.claim; return c ? { k: id, p: { n: c.pod + 1 }, go: () => this.answer(id === 'yes') } : { k: 'noClaim' }; }
    if (id[0] === 'b') {
      const b = this.bots[n];
      if (b.flat) return { k: 'boost', p: { r: n }, s: 1.3, go: () => { b.flat = false; b.bat = BOOST; } };
      if (b.shy) return { k: 'after', p: { r: n }, s: 0.6, go: () => { for (const x of this.bots) x.shy = 0; this.nextShy = this.t + 24; this.gain(25); this.say('shyOk', 'good', { n: 25 }, id); } };
      return { k: b.leg === 'idle' ? 'botRest' : 'botBusy', p: { r: n } };
    }
    const p = this.pods[n];
    if (p.st === 'ok') return { k: 'podOk', p: { n: n + 1 } };
    if (p.st === 'hang') return { k: 'reboot', p: { n: n + 1 }, s: 1.4, go: () => this.mend(n, 20) };
    if (p.bot >= 0) return { k: 'onWay', p: { r: p.bot } };
    const r = this.free(n); if (r < 0) return { k: 'noBot' };
    return { k: p.st === 'dead' ? 'sendMod' : 'sendCool', p: { r, n: n + 1 }, s: 0.35, go: () => { const b = this.bots[r]; b.pod = n; b.leg = 'fetch'; b.t = 0; p.bot = r; } };
  }
  private gain(n: number) { this.score = Math.max(0, this.score + n); }
  private mend(i: number, n: number) { const p = this.pods[i], sum = n + 5 * Math.round(Math.max(0, 1 - p.age / 15) * 10); p.st = 'ok'; p.t = p.age = 0; p.temp = 38; p.bot = -1; this.done++; this.gain(sum); this.say('mended', 'good', { n: sum, m: i + 1 }, 'p' + i); }
  private answer(yes: boolean) {
    const c = this.claim!, p = this.pods[c.pod], at = 'p' + c.pod; this.claim = null; p.fever = 0;
    if (yes === c.real) { this.gain(70); this.say(yes ? 'claimYes' : 'claimNo', 'good', { n: 70 }, at); return; }
    // Believed blindly, or not believed at all.
    this.gain(-40); if (p.st === 'ok') { p.st = yes ? 'hang' : 'hot'; p.t = p.age = 0; p.temp = yes ? 38 : 84; } this.say(yes ? 'claimFool' : 'claimDeaf', 'bad', { n: c.pod + 1 }, at);
  }

  protected tick(dt: number) {
    if (this.t >= this.next && this.left > 16) {
      const no = ++this.no, can = this.pods.map((_, i) => i).filter((i) => this.pods[i].st === 'ok' && this.claim?.pod !== i);
      this.next = this.t + (4.6 - 2 * (this.t / this.def.len)) * (0.8 + this.fate(no, 0) * 0.4);
      if (can.length) {
        const i = can[Math.floor(this.fate(no, 1) * can.length)], q = this.fate(no, 2), p = this.pods[i]; p.st = q < 0.3 ? 'dead' : q < 0.56 ? 'hot' : 'hang'; p.t = p.age = 0; p.temp = p.st === 'hot' ? 58 : p.st === 'dead' ? 21 : 38;
        this.say(p.st === 'dead' ? 'podDead' : p.st === 'hot' ? 'podHot' : 'podHang', 'info', { n: i + 1 }, 'p' + i);
      }
    }
    this.pods.forEach((p, i) => {
      p.t += dt; p.age += dt; const at = 'p' + i;
      if (p.st === 'ok') p.temp = 38 + Math.sin(this.t / 5 + i * 2) * 5;
      else if (p.st === 'hot') { if ((p.temp += 2.1 * dt) >= POD_BURN) { p.st = 'dead'; p.t = 0; p.temp = 21; this.lost++; this.gain(-30); this.say('burnt', 'bad', { n: i + 1 }, at); } }
      else if (p.t > POD_WAIT) { p.t = 4; this.lost++; this.gain(-25); this.say('angry', 'bad', { n: i + 1 }, at); }
    });
    if (this.t >= this.nextClaim && this.left > CLAIM_WAIT && !this.claim) {
      const no = ++this.claims, can = this.pods.map((_, i) => i).filter((i) => this.pods[i].st === 'ok');
      this.nextClaim = this.t + 23 + this.fate(500 + no, 0) * 7;
      if (can.length) { const pod = can[Math.floor(this.fate(500 + no, 1) * can.length)], real = this.fate(500 + no, 2) < 0.5, said = 88 + Math.floor(this.fate(500 + no, 3) * 10); this.claim = { pod, said, real, until: this.t + CLAIM_WAIT }; if (real) this.pods[pod].fever = said; this.say('claim', 'info', { n: pod + 1, c: said }, 'yes'); }
    }
    if (this.claim && this.t > this.claim.until) { const c = this.claim, p = this.pods[c.pod]; this.claim = null; p.fever = 0; if (p.st === 'ok') { p.st = c.real ? 'hot' : 'hang'; p.t = p.age = 0; p.temp = c.real ? 80 : 38; } this.gain(-20); this.say('claimLate', 'bad', { n: c.pod + 1 }, 'p' + c.pod); }
    this.bots.forEach((b, i) => this.drive(b, i, dt));
    // Two robots meet, and both let the other one go first.
    if (this.t >= this.nextShy) for (let i = 0; i < BOTS; i++) for (let j = i + 1; j < BOTS; j++) { const a = this.bots[i], b = this.bots[j]; if (this.t < this.nextShy || !a.roll || !b.roll || a.shy || b.shy || Math.hypot(a.x - b.x, a.z - b.z) > 15) continue; a.shy = b.shy = this.t + SHY_WAIT; this.nextShy = this.t + SHY_WAIT + 20; this.say('shy', 'info', { r: i }, 'b' + i); }
    this.places();
    if (this.t >= this.def.len) this.over = true;
  }
  private drive(b: Robot40, i: number, dt: number) {
    b.roll = false; if (b.flat) return; if (b.shy) { if (this.t > b.shy) b.shy = 0; return; }
    const p = b.pod >= 0 ? this.pods[b.pod] : null, hot = p?.st === 'hot' || b.load === 'cool', to = b.leg === 'fetch' ? (hot ? TANK : STORE) : b.leg === 'idle' ? { x: b.home[0], z: b.home[1] } : { x: 40 + b.pod * 48, z: 98 };
    const dx = to.x - b.x, dz = to.z - b.z, n = Math.hypot(dx, dz), w = ROLL * dt;
    if (n > w) {
      b.x += (dx / n) * w; b.z += (dz / n) * w; b.roll = true; b.left = dx < 0; b.t = 0;
      // Homeward it rolls out of habit, that costs nothing.
      if (b.leg !== 'idle' && (b.bat -= DRAIN * w) <= 0) { b.bat = 0; b.flat = true; b.roll = false; this.say('flat', 'bad', { r: i }, 'b' + i); }
      return;
    }
    b.x = to.x; b.z = to.z; b.t += dt;
    if (b.leg === 'idle') { b.bat = Math.min(1, b.bat + CHARGE * dt); return; }
    if (b.leg === 'fetch') { if (b.t > 0.5) { b.load = hot ? 'cool' : 'mod'; b.leg = 'go'; b.t = 0; } return; }
    b.leg = 'work'; if (!p) return;
    // It comes with coolant, but there is nothing left to cool.
    if (p.st === 'ok' || (p.st === 'dead') !== (b.load === 'mod')) { p.bot = -1; b.pod = -1; b.leg = 'idle'; b.load = ''; b.t = 0; this.say('late', 'info', { r: i }, 'b' + i); return; }
    if (b.t < (b.load === 'mod' ? 2.6 : 1.8)) return;
    const pod = b.pod; b.pod = -1; b.leg = 'idle'; b.load = ''; b.t = 0; this.mend(pod, p.st === 'dead' ? 70 : 50);
  }

  advise(): string | null {
    const flat = this.bots.findIndex((b) => b.flat || b.shy); if (flat >= 0) return 'b' + flat;
    if (this.claim) return Math.abs(this.shown(this.claim.pod) - this.claim.said) < 3 ? 'yes' : 'no';
    const l = this.pods.map((_, i) => i), open = l.filter((i) => (this.pods[i].st === 'dead' || this.pods[i].st === 'hot') && this.pods[i].bot < 0 && this.free(i) >= 0), haste = (i: number) => (this.pods[i].st === 'hot' ? this.pods[i].temp - 66 : this.pods[i].t);
    if (open.length) return 'p' + open.sort((a, b) => haste(b) - haste(a))[0];
    const hang = l.filter((i) => this.pods[i].st === 'hang').sort((a, b) => this.pods[b].t - this.pods[a].t)[0]; return hang === undefined ? null : 'p' + hang;
  }
}

export function newEra(id: EraId, seed: number): EraGame {
  const def = ERA_BY_ID[id];
  return id === 'y1970' ? new Mainframe(def, seed) : id === 'y1986' ? new Mailbox(def, seed) : id === 'y1999' ? new Millennium(def, seed) : id === 'y2007' ? new PhotoSite(def, seed) : new Swarm(def, seed);
}
