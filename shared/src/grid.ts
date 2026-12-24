// Fifty hertz: a day in the control room of the power grid. What the town uses has to be fed in at the very same moment;
// too little and the frequency falls, too much and it rises. One runs a pumped-storage plant (slow, strong, and able to
// pump) and a battery (quick, but soon empty); sun, wind and the town do as they please, with a forecast that is mostly
// right. A real grid behaves just like this, only that many people do it together.

/** A day takes two minutes; an hour is five seconds. */
export const GRID_LEN = 120, GRID_STEP = 1 / 30, HOUR = GRID_LEN / 24;
/** Megawatts: the plant pumps down to the first and gives up to the second, and changes this much a second; the battery either way. */
export const HYDRO: [number, number] = [-30, 90], HYDRO_RAMP = 15, BATT = 24, BATT_RAMP = 70;
/** What the battery and the lake hold, in megawatt seconds. */
export const BATT_CAP = 240, LAKE_CAP = 9000;
/** In the green within this; lights go out below, plants switch off above. */
export const GREEN = 0.2, LOW = 49, HIGH = 51;
/** How stubborn the grid is, and how much it helps itself: a little less is used when the frequency is low. */
const INERTIA = 62, SELF = 21, DISTRICTS = 4;
/** The data center can hold back for a while; afterwards it catches up. */
export const HOLD = 13, HOLD_FOR = 11, HOLD_AGAIN = 34;

export type GridNewsKey = 'soon' | 'now' | 'dark' | 'light' | 'high' | 'lake' | 'batt' | 'hold' | 'end';
export interface GridNews { k: GridNewsKey; /** Which event. */ e?: string }
/** Something that happens in a day: `at` (hour), how long it takes to come and to stay, how much more is needed; `sun` and
 *  `wind`: instead a factor on those. `quiet`: nobody saw it coming. */
interface Ev { k: string; at: number; rise: number; stay: number; mw?: number; sun?: number; wind?: number; quiet?: boolean }
export interface GridDay { id: string; batt: boolean; hold: boolean; sun: number; wind: number; lake: number; load: number; /** How heavy the turbines in the grid are: the lighter, the more nervous the frequency. */ heavy: number; ev: Ev[] }
export const GRID_DAYS: GridDay[] = [
  { id: 'calm', batt: false, hold: false, sun: 0, wind: 0, lake: 1, load: 0.8, heavy: 1.0, ev: [{ k: 'bakery', at: 3.5, rise: 1.4, stay: 3, mw: 7 }, { k: 'cook', at: 11.2, rise: 1.2, stay: 1.5, mw: 10 }] },
  { id: 'wash', batt: true, hold: false, sun: 0, wind: 0, lake: 1, load: 0.85, heavy: 0.85, ev: [{ k: 'shower', at: 6.2, rise: 0.5, stay: 1.6, mw: 13 }, { k: 'laundry', at: 9, rise: 0.35, stay: 2.2, mw: 15 }, { k: 'cook', at: 11.4, rise: 0.8, stay: 1.4, mw: 14 }, { k: 'tram', at: 16.5, rise: 0.4, stay: 2, mw: 12 }, { k: 'dish', at: 20, rise: 0.4, stay: 1.6, mw: 12 }] },
  { id: 'sun', batt: true, hold: false, sun: 88, wind: 0, lake: 0.56, load: 0.85, heavy: 0.72, ev: [{ k: 'cloud', at: 9.8, rise: 0.4, stay: 0.8, sun: 0.35 }, { k: 'cloud', at: 12.6, rise: 0.35, stay: 1.3, sun: 0.25 }, { k: 'cloud', at: 15, rise: 0.3, stay: 0.7, sun: 0.4, quiet: true }, { k: 'cook', at: 18.6, rise: 0.7, stay: 1.5, mw: 14 }] },
  { id: 'final', batt: true, hold: true, sun: 34, wind: 0, lake: 0.8, load: 0.85, heavy: 0.66, ev: [{ k: 'cloud', at: 11, rise: 0.4, stay: 1.2, sun: 0.35 }, { k: 'kick', at: 17.6, rise: 0.5, stay: 2, mw: -11 }, { k: 'half', at: 19.9, rise: 0.28, stay: 0.9, mw: 27 }, { k: 'kick', at: 21, rise: 0.3, stay: 1.2, mw: -9 }, { k: 'over', at: 22.5, rise: 0.3, stay: 1, mw: 18 }] },
  { id: 'wind', batt: true, hold: true, sun: 0, wind: 46, lake: 0.6, load: 0.95, heavy: 0.6, ev: [{ k: 'gust', at: 5.5, rise: 0.4, stay: 1.3, wind: 1.7 }, { k: 'lull', at: 10.4, rise: 0.7, stay: 1.8, wind: 0.15 }, { k: 'cook', at: 11.6, rise: 0.8, stay: 1.2, mw: 11 }, { k: 'cut', at: 16.2, rise: 0.12, stay: 1.6, wind: 0, quiet: true }, { k: 'gust', at: 20.5, rise: 0.4, stay: 1.4, wind: 1.6 }] },
  { id: 'storm', batt: true, hold: true, sun: 26, wind: 34, lake: 0.78, load: 1, heavy: 0.55, ev: [{ k: 'heat', at: 5.6, rise: 0.8, stay: 3, mw: 13 }, { k: 'line', at: 9.3, rise: 0.08, stay: 1.7, mw: 20, quiet: true }, { k: 'snow', at: 11.5, rise: 0.6, stay: 4, sun: 0.1 }, { k: 'gust', at: 14.2, rise: 0.3, stay: 1.2, wind: 1.6 }, { k: 'cut', at: 15.4, rise: 0.12, stay: 1.4, wind: 0 }, { k: 'heat', at: 18, rise: 0.6, stay: 3, mw: 14 }, { k: 'line', at: 21.6, rise: 0.08, stay: 1.2, mw: 17, quiet: true }] },
];
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** How far something is there at an hour: comes, stays, goes. */
const there = (e: Ev, h: number) => smooth((h - e.at) / e.rise) * (1 - smooth((h - e.at - e.rise - e.stay) / (e.rise * 1.6 + 0.15)));
/** What a town uses over the day, in megawatts by the hour. */
const TOWN = [40, 37, 35, 35, 37, 44, 56, 68, 74, 74, 73, 76, 80, 75, 70, 68, 70, 77, 86, 88, 80, 70, 58, 48, 40];
const town = (h: number) => { const i = Math.max(0, Math.min(23, Math.floor(h))), k = smooth(h - i); return TOWN[i] * (1 - k) + TOWN[i + 1] * k; };

export class Grid {
  t = 0; f = 50; /** What the plant gives now and what it was told to. */ hydro = 0; want = 0; /** The battery: gives (above 0) or takes. */ batt = 0; ask = 0; charge = 0.6; lake: number;
  /** Districts without light, how often that happened, and seconds in the green. */
  dark = 0; falls = 0; green = 0; held = -1e9; off = -1e9; over = false; news: GridNews[] = [];
  readonly def: GridDay; private n = 0; private calmFor = 0; private told = new Set<string>(); private wobble: [number, number, number][];
  /** `day`: 0 to 5 for the days, 6 for a free shift, in which everything is different every time. */
  constructor(readonly day: number, readonly seed: number) {
    let r = (Math.floor(Math.abs(seed)) % 2147483646) + 1; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
    this.def = GRID_DAYS[day] ?? free(rnd); this.lake = this.def.lake * 0.95; this.wobble = Array.from({ length: 5 }, (_, i) => [0.25 + i * 0.37 + rnd() * 0.2, rnd() * 6.28, 1 / (1 + i * 0.5)]);
    this.hydro = this.want = Math.round(Math.max(HYDRO[0], Math.min(HYDRO[1], this.need(0))));
  }
  get hour() { return this.t / HOUR; }
  sunAt(t: number, blind = false) { const h = t / HOUR, up = Math.max(0, Math.sin(((h - 6) / 13) * Math.PI)); if (h < 6 || h > 19) return 0; let k = 1; for (const e of this.def.ev) if (e.sun !== undefined && !(blind && e.quiet)) k *= 1 - (1 - e.sun) * there(e, h); return this.def.sun * up ** 1.2 * k; }
  windAt(t: number, blind = false) { if (!this.def.wind) return 0; const h = t / HOUR; let w = 0.55; for (const [q, p, a] of this.wobble) w += 0.13 * a * Math.sin(h * q + p); let k = 1; for (const e of this.def.ev) if (e.wind !== undefined && !(blind && e.quiet)) k *= 1 + (e.wind - 1) * there(e, h); return this.def.wind * Math.max(0.05, w) * k; }
  /** What the town uses, before anything goes dark. */
  loadAt(t: number, blind = false) { const h = t / HOUR; let n = town(h) * this.def.load; for (const e of this.def.ev) if (e.mw !== undefined && !(blind && e.quiet)) n += e.mw * there(e, h); return n; }
  /** The data center holds back, and catches up afterwards. */
  heldAt(t: number) { const d = t - this.held; return d < 0 ? 0 : d < HOLD_FOR ? -HOLD * smooth(d / 0.8) : d < HOLD_FOR * 2 ? HOLD * 0.4 * smooth((d - HOLD_FOR) / 1.5) : 0; }
  /** What is needed from the plant and the battery. `blind`: as the forecast sees it. */
  need(t: number, blind = false) { const lit = 1 - (this.dark / DISTRICTS) * 0.6; return (this.loadAt(t, blind) + this.heldAt(t)) * lit - (t < this.off ? 0 : this.sunAt(t, blind) + this.windAt(t, blind)); }
  get give() { return this.hydro + this.batt; }
  /** The share of the day in the green so far. */
  get share() { return this.t > 0 ? this.green / this.t : 1; }
  setHydro(v: number) { if (!this.over && Number.isFinite(v)) this.want = Math.max(HYDRO[0], Math.min(HYDRO[1], Math.round(v))); }
  setBatt(v: number) { if (!this.over && this.def.batt && Number.isFinite(v)) this.ask = Math.max(-BATT, Math.min(BATT, Math.round(v))); }
  get canHold() { return this.def.hold && !this.over && this.t - this.held >= HOLD_AGAIN; }
  hold(): boolean { if (!this.canHold) return false; this.held = this.t; this.say('hold'); return true; }
  private say(k: GridNewsKey, e?: string) { this.news.push({ k, ...(e ? { e } : {}) }); }
  /** Plays on up to `t` seconds, in even steps. */
  to(t: number) { while (!this.over && (this.n + 1) * GRID_STEP <= t + 1e-9) this.tick(); }
  private tick() {
    const d = GRID_STEP; this.n++; this.t = this.n * d; const h = this.hour;
    for (const [i, e] of this.def.ev.entries()) { if (!e.quiet && h > e.at - 1.7 && !this.told.has('s' + i)) { this.told.add('s' + i); this.say('soon', e.k); } if (h > e.at && !this.told.has('n' + i)) { this.told.add('n' + i); this.say('now', e.k); } }
    const go = (v: number, w: number, ramp: number) => v + Math.max(-ramp * d, Math.min(ramp * d, w - v));
    // An empty lake gives nothing, a full one takes nothing more.
    const can = this.lake <= 0 ? Math.min(0, this.want) : this.lake >= 1 ? Math.max(0, this.want) : this.want; this.hydro = go(this.hydro, can, HYDRO_RAMP); this.lake = Math.max(0, Math.min(1, this.lake - ((this.hydro < 0 ? this.hydro * 0.85 : this.hydro) * d) / LAKE_CAP)); if (this.lake <= 0 && this.want > 0 && !this.told.has('lake')) { this.told.add('lake'); this.say('lake'); }
    const b = this.ask > 0 && this.charge <= 0 ? 0 : this.ask < 0 && this.charge >= 1 ? 0 : this.ask; if (b !== this.ask && !this.told.has('batt' + Math.floor(this.t / 12))) { this.told.add('batt' + Math.floor(this.t / 12)); this.say('batt'); } this.batt = go(this.batt, b, BATT_RAMP); this.charge = Math.max(0, Math.min(1, this.charge - ((this.batt < 0 ? this.batt * 0.95 : this.batt) * d) / BATT_CAP));
    this.f += (((this.give - this.need(this.t)) - SELF * this.def.heavy * (this.f - 50)) / (INERTIA * this.def.heavy)) * d; this.f = Math.max(47.5, Math.min(52.5, this.f)); const off = Math.abs(this.f - 50);
    if (off <= GREEN) { this.green += d; this.calmFor += d; } else this.calmFor = Math.max(0, this.calmFor - d * 2);
    if (this.f < LOW && this.dark < DISTRICTS) { this.dark++; this.falls++; this.calmFor = 0; this.f = 49.45; this.say('dark'); }
    else if (this.f > HIGH && this.t > this.off) { this.off = this.t + 5; this.falls++; this.f = 50.55; this.say('high'); }
    else if (this.dark && this.calmFor > 3) { this.dark--; this.calmFor = 1; this.say('light'); }
    if (this.t >= GRID_LEN - 1e-6) { this.over = true; this.say('end'); }
  }
  /** Three stars: green nearly all the time, and it never went dark. */
  stars() { const p = this.share; return !this.over ? 0 : p >= 0.9 && !this.falls ? 3 : p >= 0.75 ? 2 : p >= 0.5 ? 1 : 0; }
}
/** A day nobody has seen yet. */
function free(rnd: () => number): GridDay {
  const k = ['bakery', 'shower', 'laundry', 'cook', 'tram', 'dish', 'heat', 'half', 'over'], ev: Ev[] = []; for (let h = 3 + rnd() * 1.5; h < 22.3; h += 1.8 + rnd() * 1.9) { const q = rnd(); ev.push(q < 0.5 ? { k: k[Math.floor(rnd() * k.length)], at: h, rise: 0.25 + rnd() * 0.7, stay: 0.8 + rnd() * 1.4, mw: Math.round(9 + rnd() * 14) } : q < 0.68 ? { k: 'cloud', at: h, rise: 0.35, stay: 0.7 + rnd() * 1.2, sun: 0.2 + rnd() * 0.3, quiet: rnd() < 0.3 } : q < 0.88 ? { k: rnd() < 0.5 ? 'gust' : 'lull', at: h, rise: 0.45, stay: 0.8 + rnd(), wind: 1 } : { k: 'line', at: h, rise: 0.08, stay: 1 + rnd() * 0.8, mw: Math.round(13 + rnd() * 6), quiet: true }); }
  for (const e of ev) if (e.k === 'gust') e.wind = 1.6; else if (e.k === 'lull') e.wind = 0.2; return { id: 'free', batt: true, hold: true, sun: 25 + Math.round(rnd() * 30), wind: 18 + Math.round(rnd() * 22), lake: 0.75 + rnd() * 0.2, load: 0.9 + rnd() * 0.08, heavy: 0.62, ev };
}
/** Somebody who watches the forecast and reacts after a while, for the hints and for checking how hard a day is: `lag` in
 *  seconds, `eye`: how far off their hand is, in megawatts. */
export class GridBot {
  private at = 0; private r: number;
  constructor(readonly g: Grid, readonly lag: number, readonly eye: number, readonly plan = true, seed = 5) { this.r = seed; }
  private rnd() { this.r = (this.r * 48271) % 2147483647; return this.r / 2147483647; }
  step() {
    const g = this.g; if (g.over || g.t < this.at) return; this.at = g.t + this.lag * (0.7 + this.rnd() * 0.6); const off = (this.rnd() - 0.5) * 2 * this.eye;
    // The plant follows what the forecast shows for the moment it will have got there; the frequency corrects the rest.
    const ahead = this.plan ? this.lag * 0.6 + 0.5 : 0, n = g.need(Math.min(GRID_LEN, g.t + ahead), true), now = g.need(g.t), fix = (50 - g.f) * 14; g.setHydro(n + (this.plan ? (now - g.need(g.t, true)) : 0) + fix + off);
    if (g.def.batt) { const gap = now - g.hydro + fix; g.setBatt(Math.abs(gap) < 4 ? Math.max(-6, Math.min(6, (g.charge - 0.6) * 30)) : gap + off * 0.5); } if (g.canHold && now - g.hydro > BATT * 0.8) g.hold();
  }
}
