// A server brand of one's own: a model is designed from parts one has researched, gets a front, a name and a price, is
// tested by the newspaper and then sells – or does not. Four kinds of buyers look for four different things, the
// competition never sleeps, and now and then somebody wants a lot of servers with quite particular wishes.
import { C, PARTS, partOf } from './catalog';
import { rnd } from './gen';
import { paperOn } from './paper';
import type { CpuPart, DiskPart, SimState } from './types';

export const BRAND_FEE = 30_000, BRAND_LAUNCH = 6_000, BRAND_MAX = 3, BRAND_BUILT = 15, BRAND_STAGE = 12, BRAND_NAME = 14;
export type Form = 1 | 2 | 4;
export const FORMS: Form[] = [1, 2, 4], BAYS: Record<Form, number> = { 1: 4, 2: 8, 4: 24 };
export const RAMS: { gb: number; research?: string }[] = [{ gb: 16 }, { gb: 32 }, { gb: 64 }, { gb: 128, research: 'ram32' }, { gb: 256, research: 'platform2' }, { gb: 512, research: 'ram128' }];
export const DISK_KINDS = ['hdd2', 'hdd8', 'hdd16', 'hdd24', 'ssd1', 'ssd4', 'nvme1', 'nvme4', 'nvme8'] as const, DISK_COUNTS = [1, 2, 4, 8, 12, 24];
/** Fronts, colours and lights to choose from; how carefully it is put together: simply, well, by hand. */
export const FRONTS = 8, PAINTS = 8, LEDS = 5, CARES = [{ cost: 0.03, fail: 0.07 }, { cost: 0.09, fail: 0.025 }, { cost: 0.2, fail: 0.006 }] as const;
export interface Design { name: string; form: Form; cpu: string; dual: boolean; ram: number; disk: string; disks: number; psu2: boolean; care: 0 | 1 | 2; front: number; col: number; led: number; price: number }
/** A model on sale: its edition, when it came out, the grades of the test, and what became of it. */
export interface Model extends Design { id: string; mark: number; at: number; grades: number[]; sold: number; back: number; made: number; /** Parts of a server not finished yet. */ acc: number; /** Sold on the last days. */ day: number[] }
export interface BigOrder { id: string; n: number; left: number; want: Wish[]; until: number; model: string | null; who: number }
export type Wish = { k: 'form'; v: Form } | { k: 'ram' | 'cores' | 'tb' | 'price'; v: number } | { k: 'psu2' | 'hand' } | { k: 'col'; v: number };
export interface BrandState { models: Model[]; lines: number; fame: number; sold: number; earned: number; orders: number; next: number; order: BigOrder | null; day: number }

/** Servers a day the workshop makes, by how far it has been built up, and what the next step costs. */
export const WORKS = [{ n: 12, cost: 0 }, { n: 28, cost: 60_000 }, { n: 56, cost: 160_000 }, { n: 100, cost: 380_000 }] as const;
export const newBrand = (time: number): BrandState => ({ models: [], lines: 0, fame: 10, sold: 0, earned: 0, orders: 0, next: time + 2 * C.DAY, order: null, day: Math.floor(time / C.DAY) });
/** Can this company found a brand? It should have built some servers itself, know the modern platform, and be somebody. */
export const brandOpen = (s: SimState) => paperOn(s) && !s.sandbox && (!!s.brand || (s.research.done.includes('platform2') && s.stats.built >= BRAND_BUILT && (s.mode !== 'career' || s.stage >= BRAND_STAGE)));

const has = (s: SimState, r?: string) => !r || s.research.done.includes(r);
export const cpusFor = (s: SimState) => Object.values(PARTS).filter((p): p is CpuPart => p.kind === 'cpu' && has(s, p.research));
export const disksFor = (s: SimState) => DISK_KINDS.filter((d) => has(s, PARTS[d].research));
export const ramsFor = (s: SimState) => RAMS.filter((r) => has(s, r.research)).map((r) => r.gb);
/** Two processors: only in a higher case (the frugal ones anywhere), and with the right research. */
export const dualOk = (s: SimState, d: Pick<Design, 'cpu' | 'form'>) => { const c = partOf(d.cpu, 'cpu'); return c?.socket === 'FX2' ? d.form > 1 && has(s, 'dual') : c?.socket === 'ARM1' ? has(s, 'arm2') : false; };
/** One line of plain text, without anything that could be markup. */
export const modelName = (v: unknown) => (typeof v === 'string' ? [...v.replace(/[<>&"'\\\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()].slice(0, BRAND_NAME).join('').trim() : '');
/** A design that can be built with what has been researched, or null. */
export function checkDesign(s: SimState, v: unknown): Design | null {
  const d = v as Design, int = (x: unknown, n: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < n;
  if (!d || typeof d !== 'object' || !FORMS.includes(d.form) || typeof d.cpu !== 'string' || typeof d.disk !== 'string' || !cpusFor(s).some((c) => c.id === d.cpu) || !(disksFor(s) as string[]).includes(d.disk) || !ramsFor(s).includes(d.ram)) return null;
  if (!DISK_COUNTS.includes(d.disks) || d.disks > BAYS[d.form] || !int(d.care, 3) || !int(d.front, FRONTS) || !int(d.col, PAINTS) || !int(d.led, LEDS) || typeof d.psu2 !== 'boolean' || typeof d.dual !== 'boolean' || (d.dual && !dualOk(s, d)) || (d.psu2 && !has(s, 'psuR'))) return null;
  const name = modelName(d.name); if (!name || !Number.isFinite(d.price)) return null;
  return { name, form: d.form, cpu: d.cpu, dual: d.dual, ram: d.ram, disk: d.disk, disks: d.disks, psu2: d.psu2, care: d.care, front: d.front, col: d.col, led: d.led, price: Math.max(100, Math.min(200_000, Math.round(d.price / 10) * 10)) };
}

// ------------------------------------------------------------------------------------------------- what it is and costs

export interface Facts { cores: number; perf: number; ram: number; tb: number; fast: number; watts: number; cost: number; fair: number }
export function facts(d: Design): Facts {
  const c = partOf(d.cpu, 'cpu')!, k = PARTS[d.disk] as DiskPart, n = d.dual ? 2 : 1, cores = c.cores * n, perf = cores * c.ghz * (c.socket === 'ARM1' ? 0.8 : 1), tb = k.tb * d.disks, watts = c.watts * n + 20 + 12 * d.form + d.ram * 0.05 + k.watts * d.disks;
  // Bought by the pallet, parts cost a third less.
  const parts = c.price * n + (c.socket === 'FX1' ? 190 : 450) * (d.dual ? 1.8 : 1) + d.ram * 4.2 + k.price * d.disks + [0, 110, 200, 0, 420][d.form] + 60 + watts * 0.3 * (d.psu2 ? 2.2 : 1), cost = Math.round(parts * 0.67 * (1 + CARES[d.care].cost) + 25);
  // What one would expect to pay for this elsewhere.
  const fast = k.dtype === 'nvme' ? 2 : k.dtype === 'ssd' ? 1 : 0, fair = Math.round(220 + perf * 19 + d.ram * 5 + k.price * d.disks * 1.1 + (d.psu2 ? 160 + watts * 0.4 : 0) + [0, 60, 320][d.care] + d.form * 40);
  return { cores, perf, ram: d.ram, tb, fast, watts, cost, fair };
}
const grade = (x: number) => Math.round(Math.max(1, Math.min(6, x)) * 2) / 2;
/** Value for money: 4 is a fair price, half as dear again is a 1. */
const worth = (f: Facts, price: number) => 4 + 5 * Math.log2(f.fair / price);
/** The five grades of the newspaper's test, 6 is best: speed, frugality, storage, workmanship, value for money. */
export const GRADES = ['perf', 'eco', 'disk', 'make', 'value'] as const;
export function test(d: Design): number[] {
  const f = facts(d), heat = f.watts / d.form;
  return [
    grade(1.6 + 4.4 * (Math.log(f.perf / 12) / Math.log(45))),
    grade(4 + 2 * Math.log2((f.perf + 25) / f.watts / 0.44)),
    grade(1.4 + 0.62 * Math.log2(1 + f.tb) + f.fast * 0.9),
    grade(2.6 + d.care * 1.2 + (d.psu2 ? 0.7 : 0) + (heat > 330 ? -1.2 : heat > 230 ? -0.5 : 0.3)),
    grade(worth(f, d.price)),
  ];
}

// ----------------------------------------------------------------------------------------------------- who buys what

/** Start-ups, small firms, large customers, and people who have a rack at home. */
export const BUYERS = ['start', 'firm', 'big', 'home'] as const;
export type Buyer = (typeof BUYERS)[number];
/** What each kind weighs (in the order of the grades), what it can spend, how many of them buy a server every day, and what a design is worth to them. */
export const BUYER: Record<Buyer, { w: number[]; budget: number; day: number; look: number }> = {
  start: { w: [0.55, 0.15, 0.05, 0.05, 1], budget: 3200, day: 46, look: 0.15 }, firm: { w: [0.2, 0.25, 0.5, 0.7, 0.7], budget: 8000, day: 26, look: 0.1 },
  big: { w: [0.6, 0.5, 0.15, 0.5, 0.8], budget: 32_000, day: 6.5, look: 0 }, home: { w: [0.15, 0.35, 0.3, 0.15, 0.8], budget: 1700, day: 30, look: 1 },
};
/** The front everybody wants at the moment: another one every six days. */
export const fashion = (time: number) => { const n = Math.floor(time / (6 * C.DAY)); return { front: (n * 3 + 2) % FRONTS, col: (n * 5 + 1) % PAINTS }; };
/** How much a kind of buyer likes a model: 0 is what the competition offers on average. */
export function likes(b: Buyer, d: Design, time: number, age = 0): number {
  const x = BUYER[b], g = test(d), f = facts(d), mode = fashion(time); let u = x.w.reduce((a, w, i) => a + w * ((i === 4 ? Math.min(6.5, worth(f, d.price)) : g[i]) - 4), 0);
  u -= Math.max(0, d.price / x.budget - 1) * 5 + 0.085 * Math.max(0, age / C.DAY - 1);
  u += x.look * ((d.front === mode.front ? 0.9 : 0) + (d.col === mode.col ? 0.5 : 0));
  if (b === 'big' && (f.ram < 128 || f.cores < 24)) u -= 3; if (b === 'home') u -= d.form === 4 ? 1 : d.form === 1 ? 0.4 : 0; if (b === 'firm' && f.tb < 2) u -= 1.5;
  return u;
}
/** How strong the competition is beside a model with 0. */
const RIVALS = 2.6;
export const fameFactor = (b: BrandState) => 0.2 + b.fame / 85;
/** Servers a day that would be sold of every model, by kind of buyer (before the workshop's limit). */
export function demand(s: SimState, models: (Design & { at?: number })[]): number[][] {
  const br = s.brand, out = models.map(() => BUYERS.map(() => 0));
  BUYERS.forEach((b, i) => { const e = models.map((m) => Math.exp(1.35 * likes(b, m, s.time, m.at === undefined ? 0 : s.time - m.at))), sum = e.reduce((a, x) => a + x, RIVALS); e.forEach((x, k) => { out[k][i] = BUYER[b].day * (br ? fameFactor(br) : 0.5) * (x / sum); }); });
  return out;
}

// ------------------------------------------------------------------------------------------------------- large orders

export const ORDER_DAYS = 3, ORDER_GAP: [number, number] = [2.6, 4.4], ORDER_BONUS = 1.22, ORDER_WHO = 8;
export const wishOk = (d: Design, w: Wish): boolean => { const f = facts(d); return w.k === 'form' ? d.form === w.v : w.k === 'ram' ? d.ram >= w.v : w.k === 'cores' ? f.cores >= w.v : w.k === 'tb' ? f.tb >= w.v : w.k === 'price' ? d.price <= w.v : w.k === 'psu2' ? d.psu2 : w.k === 'hand' ? d.care === 2 : w.k === 'col' && d.col === w.v; };
export const fitsOrder = (o: BigOrder, d: Design) => o.want.every((w) => wishOk(d, w));
/** Somebody needs a lot of servers: two or three wishes that can be met with what has been researched. */
export function makeOrder(s: SimState, id: string): BigOrder {
  const pick = <T>(l: readonly T[]) => l[Math.floor(rnd(s) * l.length)], rams = ramsFor(s), cap = WORKS[s.brand!.lines].n, want: Wish[] = [], cores = [8, 12, 16, 24, 32, 48].filter((n) => cpusFor(s).some((c) => c.cores >= n));
  const kinds: (() => Wish)[] = [() => ({ k: 'form', v: pick(FORMS) }), () => ({ k: 'ram', v: pick(rams.slice(1, -1).length ? rams.slice(1, -1) : rams) }), () => ({ k: 'cores', v: pick(cores) }), () => ({ k: 'tb', v: pick([4, 8, 16]) }), () => ({ k: 'col', v: Math.floor(rnd(s) * PAINTS) }), () => ({ k: 'hand' }), ...(has(s, 'psuR') ? [(): Wish => ({ k: 'psu2' })] : [])];
  for (let i = 0; i < (rnd(s) < 0.45 ? 3 : 2); i++) want.push(kinds.splice(Math.floor(rnd(s) * kinds.length), 1)[0]());
  const n = Math.max(6, Math.round(cap * (0.7 + rnd(s) * 1.1))); return { id, n, left: n, want, until: s.time + ORDER_DAYS * C.DAY, model: null, who: Math.floor(rnd(s) * ORDER_WHO) };
}

// ------------------------------------------------------------------------------------------------------------ the days

export interface BrandNews { k: 'order' | 'done' | 'late' | 'gone'; n?: number; pay?: number; m?: string }
/** Once an hour: the workshop builds what is wanted, first the large order, then for the shop. */
export function brandHour(s: SimState, id: () => string): BrandNews[] {
  const b = s.brand, out: BrandNews[] = []; if (!b || !brandOpen(s)) return out;
  const day = Math.floor(s.time / C.DAY); if (day !== b.day) { b.day = day; b.fame = Math.max(5, b.fame - 0.6); for (const m of b.models) { m.day.unshift(0); m.day.length = Math.min(m.day.length, 8); } }
  let room = WORKS[b.lines].n / 24; const o = b.order;
  if (o?.model) {
    const m = b.models.find((x) => x.id === o.model); if (m) { m.acc += room; room = 0; const n = Math.min(o.left, Math.floor(m.acc)); if (n > 0) { m.acc -= n; o.left -= n; sell(s, m, n, m.price * ORDER_BONUS); } if (!o.left) { b.orders++; b.fame = Math.min(100, b.fame + 5); s.rep = Math.min(100, s.rep + 1); out.push({ k: 'done', n: o.n, m: m.name }); b.order = null; m.acc = 0; } }
  }
  if (b.order && s.time > b.order.until) { if (b.order.model) { b.fame = Math.max(5, b.fame - 8); s.rep = Math.max(0, s.rep - 1.5); out.push({ k: 'late', n: b.order.left }); } else out.push({ k: 'gone' }); b.order = null; }
  if (!b.order && s.time >= b.next) { if (b.next && b.models.length && b.sold >= 5) { b.order = makeOrder(s, id()); out.push({ k: 'order', n: b.order.n }); } b.next = s.time + (ORDER_DAYS + ORDER_GAP[0] + rnd(s) * (ORDER_GAP[1] - ORDER_GAP[0])) * C.DAY; }
  const want = demand(s, b.models).map((x) => x.reduce((a, n) => a + n, 0) / 24), sum = want.reduce((a, n) => a + n, 0), k = sum > room ? room / Math.max(1e-9, sum) : 1;
  b.models.forEach((m, i) => { m.acc += want[i] * k; const n = Math.floor(m.acc); if (n > 0) { m.acc -= n; sell(s, m, n, m.price); } });
  return out;
}
function sell(s: SimState, m: Model, n: number, price: number) {
  const b = s.brand!, f = facts(m); let back = 0; for (let i = 0; i < n; i++) if (rnd(s) < CARES[m.care].fail) back++;
  // A server that comes back is replaced; that costs half a new one, and a little of the good name.
  const gain = Math.round(n * (price - f.cost) - back * f.cost * 0.5); m.sold += n; m.back += back; m.made += gain; m.day[0] = (m.day[0] ?? 0) + n; b.sold += n; b.earned += gain; s.money += gain; if (gain > 0) { s.ledger.inc += gain; s.stats.earned += gain; } else s.ledger.fees -= gain;
  b.fame = Math.max(5, Math.min(100, b.fame + n * 0.07 * Math.max(0, m.grades.reduce((a, x) => a + x, 0) / 5 - 3) - back * 0.35));
}
/** A new model, or a new edition of one that is there. */
export function launch(s: SimState, d: Design, id: string, old?: Model): Model {
  const b = s.brand!, grades = test(d), avg = grades.reduce((a, x) => a + x, 0) / 5, m: Model = { ...d, id, mark: old ? (old.name === d.name ? old.mark + 1 : 1) : 1, at: s.time, grades, sold: 0, back: 0, made: 0, acc: 0, day: [0] };
  if (old) b.models[b.models.indexOf(old)] = m; else b.models.push(m);
  if (b.order?.model === old?.id && b.order && old) b.order.model = fitsOrder(b.order, m) ? m.id : null;
  b.fame = Math.max(5, Math.min(100, b.fame + (avg - 3.8) * 5)); return m;
}
/** Editions are counted in Roman numerals, as is proper. */
export const markName = (m: Pick<Model, 'name' | 'mark'>) => m.name + (m.mark > 1 ? ' ' + (['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][m.mark] ?? m.mark) : '');
/** A brand in a save that makes sense. */
export function brandValid(s: SimState, v: unknown): boolean {
  const b = v as BrandState, num = (...l: unknown[]) => l.every((x) => typeof x === 'number' && Number.isFinite(x)); if (!b || typeof b !== 'object' || !Array.isArray(b.models) || b.models.length > BRAND_MAX || !num(b.lines, b.fame, b.sold, b.earned, b.orders, b.next, b.day) || !WORKS[b.lines]) return false;
  const all = { ...s, research: { ...s.research, done: Object.values(PARTS).map((p) => p.research ?? '').concat(RAMS.map((r) => r.research ?? ''), 'dual', 'arm2', 'psuR') } } as SimState;
  return b.models.every((m) => !!m && typeof m.id === 'string' && !!checkDesign(all, m) && num(m.mark, m.at, m.sold, m.back, m.made, m.acc) && Array.isArray(m.grades) && m.grades.length === 5 && num(...m.grades) && Array.isArray(m.day) && num(...m.day)) && (b.order === null || (!!b.order && num(b.order.n, b.order.left, b.order.until, b.order.who) && Array.isArray(b.order.want)));
}
