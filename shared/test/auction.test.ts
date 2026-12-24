// The auction: opens now and then, waits for somebody to come in, five lots that are worth bidding for but not at any
// price, rivals with limits and habits, and goods that really arrive.
import { describe, expect, it } from 'vitest';
import { AUCTION_ASKS, AUCTION_OPEN, BIDDER, BIDDERS, C, HAMMER, JUMP, LOTS, PARTS, SAVE_VERSION, auctionsOn, bidPrice, lotSize, makeLots, migrate, newAuctions, ninaHint, openAuction, placeBid, startLot, stepAuction, toSave, type Auction } from '../src/index';
import { setup } from './helpers';

const game = (seed = 5, rate = 300) => { const t = setup({ seed, diff: 0, capital: 5_000_000 }); t.s.rate = rate; t.s.stats.built = 3; return t; };
/** Plays a whole auction: bids up to `share` of what a lot costs new; `jump`: leaps instead of steps. */
function play(seed: number, share: number, jump = false) {
  const t = game(seed), s = t.s, a = (s.auction.cur = openAuction(s)); a.ph = 'live'; a.in = ['p1']; startLot(s, a); let paid = 0, worth = 0, won = 0, sec = 0, wait = 1;
  while (a.ph === 'live' && sec < 2000) {
    for (const ev of stepAuction(s, 0.25, (id) => id === 'p1', (n) => { paid += n; })) if (ev.k === 'sold' && ev.who === 'p1') { won++; worth += ev.res!.worth; }
    sec += 0.25; const l = a.lots[a.i]; if (a.gap > 0 || a.lead === 'p1' || (wait -= 0.25) > 0) continue;
    const st = jump && a.lead ? JUMP : 1, p = bidPrice(a, st); if (p <= l.est * (l.k === 'raw' ? 0.7 : l.k === 'box' ? 0.9 : 1) * share) { placeBid(s, a, 'p1', st, true); wait = 1; }
  }
  return { gain: worth - paid, won, sec };
}
const mean = (f: (seed: number) => number, n = 50) => Array.from({ length: n }, (_, i) => f(i * 37 + 1)).reduce((a, b) => a + b, 0) / n;

describe('auction', () => {
  it('opens in the late morning, once every few days, and closes by itself when nobody comes', () => {
    const t = game(), s = t.s, step = () => { for (let i = 0; i < 8; i++) t.sim.step(0.25); }; s.time = s.auction.next + 10; s.time += (C.DAY - (s.time % C.DAY)) + 9 * 60; step(); expect(s.auction.cur).toBeNull(); s.time += 70; step(); const a = s.auction.cur!; expect(a.ph).toBe('open'); expect(a.lots).toHaveLength(LOTS); expect(a.who).toHaveLength(3); expect(new Set(a.who).size).toBe(3); expect(s.auction.next - s.time).toBeGreaterThan(2 * C.DAY);
    s.time += AUCTION_OPEN; step(); expect(s.auction.cur).toBeNull(); s.time = s.auction.next + C.DAY; s.time += -(s.time % C.DAY) + 11 * 60; s.stats.built = 0; step(); expect(s.auction.cur).toBeNull(); expect(auctionsOn({ ...s, mode: 'tutorial' })).toBe(false);
  });

  it('lots fit the size of the company: two tested, one untested, a crate, a piece of furniture', () => {
    for (const rate of [0, 200, 3000]) for (let seed = 1; seed < 12; seed++) { const t = game(seed, rate), l = makeLots(t.s), z = lotSize(t.s); expect(l.map((x) => x.k).sort().join()).toBe('box,furn,ok,ok,raw'); for (const x of l) { expect(x.est).toBeGreaterThan(20); expect(x.worth).toBeGreaterThanOrEqual(0); if (x.k !== 'furn') expect(x.est).toBeLessThan(z * 3); if (x.k === 'ok') expect(x.worth).toBe(x.est); if (x.k === 'raw') expect(x.worth).toBeLessThanOrEqual(x.est); } }
  });

  it('a sensible limit pays, any price does not, and nobody has to wait for ever', () => {
    const wise = mean((x) => play(x, 0.8).gain), greedy = mean((x) => play(x, 1.6).gain), shy = mean((x) => play(x, 0.45).gain); expect(wise).toBeGreaterThan(800); expect(wise).toBeLessThan(3500); expect(greedy).toBeLessThan(wise / 2); expect(shy).toBeLessThan(wise);
    const won = mean((x) => play(x, 0.8).won); expect(won).toBeGreaterThan(1.3); expect(won).toBeLessThan(3.6); for (let s = 1; s < 30; s++) { const sec = play(s, 0.8).sec; expect(sec).toBeGreaterThan(50); expect(sec).toBeLessThan(260); } expect(mean((x) => play(x, 0.8, true).sec)).toBeLessThan(mean((x) => play(x, 0.8).sec));
  });

  it('the others keep to their habits: leaps startle or spur on, Kolb gets stubborn, winners have less left', () => {
    const t = game(), s = t.s, a = openAuction(s); a.who = ['rost', 'luethi', 'kolb']; startLot(s, a); const was = { ...a.lim }; placeBid(s, a, 'p1', JUMP, true); expect(a.lim.rost).toBeLessThan(was.rost * 0.75); expect(a.lim.luethi).toBeGreaterThan(was.luethi); expect(a.lim.kolb).toBeGreaterThan(was.kolb * 1.05); const k = a.lim.kolb; placeBid(s, a, 'p1', 1, true); expect(a.lim.kolb).toBeGreaterThan(k); placeBid(s, a, 'rost', 1, false); expect(a.lim.kolb).toBe(Math.round(k * (1 + BIDDER.kolb.pride!)));
    for (const b of BIDDERS) { expect(b.lo).toBeLessThan(b.hi); expect(b.hi).toBeLessThan(1.25); }
    let fresh = 0, tired = 0; for (let i = 0; i < 60; i++) { const x = openAuction(s); x.who = ['kolb']; x.lots[0] = x.lots[1] = { k: 'ok', part: 'ssd1', n: 10, est: 1000, worth: 1000 }; startLot(s, x); fresh += x.lim.kolb; x.res = [{ mine: 0, lot: 0, who: 'kolb', price: 1, worth: 1 }]; x.i = 1; startLot(s, x); tired += x.lim.kolb; } expect(tired).toBeLessThan(fresh * 0.8);
  });

  it('through the game: in, bid, win, pay, carry home, and a piece of furniture set up for free', () => {
    const t = game(), s = t.s, go = (c: object) => t.cmd(c as never), a = (s.auction.cur = openAuction(s)); s.staff.buy = true; expect(go({ c: 'auction', a: 'bid', at: 1e9 })).toBe(false); expect(go({ c: 'auction', a: 'join' })).toBe(true); expect(a.ph).toBe('live'); expect(a.asks).toBe(AUCTION_ASKS); a.who = [];
    a.lots = [{ k: 'ok', part: 'ssd1', n: 4, est: 480, worth: 480 }, { k: 'furn', furn: 'arcade', n: 1, est: 2200, worth: 2200 }, { k: 'raw', part: 'hdd4', n: 5, est: 550, worth: 330 }, { k: 'box', n: 1, est: 2000, worth: 1500 }, { k: 'box', n: 1, est: 800, worth: 20 }]; startLot(s, a);
    const have = s.inv.ssd1 ?? 0, disks = s.inv.hdd4 ?? 0, money = s.money, first = bidPrice(a); expect(go({ c: 'auction', a: 'bid', at: first - 1 })).toBe(false); expect(go({ c: 'auction', a: 'bid', at: first })).toBe(true); expect(go({ c: 'auction', a: 'bid', at: 1e9 })).toBe(false); expect(a.lead).toBe('p1');
    const wait = (x: Auction, i: number) => { for (let q = 0; q < 200 && x.i === i && x.ph === 'live'; q++) t.sim.step(0.25); }; wait(a, 0); expect((s.inv.ssd1 ?? 0) - have).toBe(4); expect(s.money).toBeLessThanOrEqual(money - first + 50); expect(a.i).toBe(1);
    for (let i = 1; i < 5; i++) { expect(go({ c: 'auction', a: 'bid', at: 1e9 })).toBe(true); wait(a, i); } expect(a.ph).toBe('done'); expect(s.auction.free).toEqual({ arcade: 1 }); expect((s.inv.hdd4 ?? 0) - disks).toBeGreaterThanOrEqual(3); expect(s.auction.won).toBe(5); const box = a.res[3].got!; const val = Object.entries(box).reduce((q, [id, n]) => q + PARTS[id].price * n, 0); expect(val).toBeGreaterThan(900); expect(val).toBeLessThanOrEqual(1500); expect(a.res[4].got).toEqual({});
    s.rooms.roomA.owned = true; s.players.p1.x = 12; s.players.p1.z = 4.6; const m = s.money; expect(go({ c: 'furn', a: 'put', k: 'arcade', x: 12, z: 3.5 })).toBe(true); expect(s.money).toBe(m); expect(s.auction.free).toEqual({}); s.players.p1.x = 14; expect(go({ c: 'furn', a: 'put', k: 'arcade', x: 14, z: 3.5 })).toBe(true); expect(s.money).toBe(m - 2200);
  });

  it('Nina reads faces and crates, a limited number of times; leaving ends it; older saves come along', () => {
    const t = game(), s = t.s, a = (s.auction.cur = openAuction(s)); a.who = ['kolb', 'rost', 'bit']; a.lots[0] = { k: 'box', n: 1, est: 1000, worth: 200 }; t.cmd({ c: 'auction', a: 'join' }); expect(a.asks).toBe(0); expect(t.cmd({ c: 'auction', a: 'ask' })).toBe(false); a.asks = 1; a.lim = { kolb: a.price + a.step * 9, rost: 1, bit: 1 }; expect(t.cmd({ c: 'auction', a: 'ask' })).toBe(true); expect(a.hint).toEqual({ who: 'kolb', r: 2, q: 0 }); a.lim.kolb = a.price + a.step; expect(ninaHint(a).r).toBe(0); a.out = { kolb: true, rost: true, bit: true }; expect(ninaHint(a).who).toBeNull();
    expect(a.hammer).toBeGreaterThan(HAMMER - 1); expect(t.cmd({ c: 'auction', a: 'leave' })).toBe(true); expect(a.ph).toBe('done'); const save = JSON.parse(JSON.stringify(toSave(s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))); save.v = 44; delete save.state.auction; const m = migrate(save); expect(m.v).toBe(SAVE_VERSION); expect(m.state.auction).toEqual(newAuctions(m.state.time));
  });
});
