// Build puzzles: each one can be solved with three stars by buying exactly the cheapest (or leanest) build, a wasteful
// build earns fewer, and nothing else happens meanwhile (no other customers, no faults, no customer quits however long
// the building takes). Afterwards the game goes on as a normal one.
import { describe, expect, it } from 'vitest';
import { C, PUZZLES, PUZZLE_BY_ID, checkPuzzle, dailyPuzzle, genPuzzle, groupReq, neededResearch, puzzleBuilds, puzzleCapital, puzzleCode, puzzleFromCode, puzzleGroups, puzzleMarks, puzzlePar, referenceBuild, type RaidLevel, type SimEvent } from '../src/index';
import { setup, type Build } from './helpers';

/** Buys the parts in one order (so the spending counts), then builds, racks and starts the server. */
function buyAndBuild(t: ReturnType<typeof setup>, b: Required<Pick<Build, 'case' | 'mb' | 'cpus' | 'ram' | 'disks'>> & { psu: string; nic: string }, raid: RaidLevel, svc: string, u: number) {
  const parts: Record<string, number> = {};
  for (const p of [b.case, b.mb, ...b.cpus, ...b.ram, ...b.disks, b.psu, b.nic]) parts[p] = (parts[p] ?? 0) + 1;
  expect(t.cmd({ c: 'order', parts, express: false }), 'order').toBe(true);
  const id = t.build(b);
  t.rackIt(id, u);
  t.bringUp(id, raid, svc as never);
  return id;
}

/** The par build of one group of customers, as the parts the helper takes. */
function parBuild(reqs: Parameters<typeof groupReq>[0], research: string[], by: 'price' | 'watts' = 'price') {
  const r = referenceBuild(groupReq(reqs), research, by)!;
  return { b: { case: r.case, mb: r.mb, cpus: Array(r.cpus).fill(r.cpu), ram: Array(r.rams).fill(r.ram), disks: Array(r.disks).fill(r.disk), psu: r.psu, nic: r.nic }, raid: r.raid };
}

/** Accepts every offer and puts each group's customers on its server; runs until the puzzle reports. */
function solve(t: ReturnType<typeof setup>, servers: string[], groups: number[][]) {
  const offers = Object.keys(t.s.offers);
  groups.forEach((g, i) => g.forEach((ci) => {
    t.cmd({ c: 'accept', offer: offers[ci] });
    const cid = Object.keys(t.s.contracts).at(-1)!;
    expect(t.cmd({ c: 'assign', contract: cid, server: servers[i] }), 'assign').toBe(true);
  }));
  t.run(5);
  return t.events.find((e) => e.e === 'puzzle') as Extract<SimEvent, { e: 'puzzle' }> | undefined;
}

describe('build puzzles', () => {
  it('starts with only the puzzle: its customers, money and research, nothing else', () => {
    for (const d of PUZZLES) {
      const t = setup({ puzzle: d.id });
      expect(Object.values(t.s.offers).map((o) => o.cust)).toEqual(d.custs.map((c) => c.cust));
      expect(t.s.money).toBe(puzzleCapital(d));
      for (const r of d.research) expect(t.s.research.done).toContain(r);
      expect(t.s.diff).toBe(0);
      // Two game days later: still only these offers, no incidents, no daily tasks, no decision.
      t.run(2 * C.DAY, 1);
      expect(Object.keys(t.s.offers)).toHaveLength(d.custs.length);
      expect(Object.keys(t.s.incidents)).toHaveLength(0);
      expect(t.s.decision ?? null).toBeNull();
      expect(t.s.calmLvl ?? 0).toBe(0);
    }
  });

  it('lets a customer wait for the server as long as building takes', () => {
    const t = setup({ puzzle: 'first' });
    t.cmd({ c: 'accept', offer: Object.keys(t.s.offers)[0] });
    t.run(C.GRACE + 4 * 60, 1);
    expect(Object.values(t.s.contracts)).toHaveLength(1);
    expect(t.s.stats.lost).toBe(0);
  });

  it('gives three stars for the par build of every «spent» puzzle, and the budget allows it', () => {
    for (const d of PUZZLES.filter((x) => x.metric === 'spent')) {
      const t = setup({ puzzle: d.id });
      const groups = puzzleGroups(d);
      // The par is cheaper than the money, and two stars leave room for a slip or two.
      expect(puzzlePar(d)).toBeLessThan(t.s.money);
      const servers = groups.map((g, i) => {
        const { b, raid } = parBuild(g.map((ci) => d.custs[ci].req), d.research);
        return buyAndBuild(t, b, raid, d.custs[g[0]].req.svc, 1 + i * 2);
      });
      const ev = solve(t, servers, groups);
      expect(ev, d.id).toBeTruthy();
      // One order per server: one delivery more than the par counts, which the three-star mark allows for.
      expect(ev!.val, d.id).toBe(t.s.puzzle!.spent);
      expect(ev!.stars, `${d.id}: ${ev!.val} vs ${puzzleMarks(d)}`).toBe(groups.length === 1 ? 3 : ev!.val <= puzzleMarks(d)[0] ? 3 : 2);
      expect(t.s.puzzle!.done).toBe(true);
    }
  });

  it('rates a wasteful build lower', () => {
    const t = setup({ puzzle: 'first' });
    // Twice the cores, twice the memory, a bigger case and power supply than a small website needs.
    const id = buyAndBuild(t, { case: 'case2u', mb: 'mb_a1', cpus: ['cpu_v8'], ram: ['ram4_16'], disks: ['hdd4', 'hdd4'], psu: 'psu550', nic: 'nic1' }, 'raid1', 'web', 1);
    const ev = solve(t, [id], [[0]]);
    expect(ev!.stars).toBe(1);
  });

  it('needs sharing when the money is for one server only', () => {
    const d = PUZZLE_BY_ID.share;
    const one = referenceBuild(d.custs[0].req, d.research)!.price;
    expect(2 * one + C.SHIPPING).toBeGreaterThan(puzzleCapital(d));
  });

  it('rates the power puzzle by the watts: the frugal ARM board earns three stars, the big x86 chip two', () => {
    const arm = setup({ puzzle: 'lean' });
    const a = buyAndBuild(arm, { case: 'case1u', mb: 'mb_r1', cpus: ['cpu_r48'], ram: ['ram5_32'], disks: ['ssd05'], psu: 'psu300', nic: 'nic1' }, 'single', 'web', 1);
    expect(solve(arm, [a], [[0]])!.stars).toBe(3);
    const x86 = setup({ puzzle: 'lean' });
    const b = buyAndBuild(x86, { case: 'case1u', mb: 'mb_b1', cpus: ['cpu_a24'], ram: ['ram5_32'], disks: ['ssd05'], psu: 'psu300', nic: 'nic1' }, 'single', 'web', 1);
    const ev = solve(x86, [b], [[0]])!;
    expect(ev.stars).toBe(2);
    expect(ev.val).toBeGreaterThan(puzzleMarks(PUZZLE_BY_ID.lean)[0]);
    // Both fit the money.
    expect(arm.s.puzzle!.spent).toBeLessThanOrEqual(puzzleCapital(PUZZLE_BY_ID.lean));
  });

  it('goes on as a normal game once solved: customers come again, spending no longer counts', () => {
    const t = setup({ puzzle: 'first' });
    const { b, raid } = parBuild([PUZZLE_BY_ID.first.custs[0].req], []);
    const id = buyAndBuild(t, b, raid, 'web', 1);
    solve(t, [id], [[0]]);
    const spent = t.s.puzzle!.spent;
    t.cmd({ c: 'order', parts: { hdd2: 1 }, express: false });
    expect(t.s.puzzle!.spent).toBe(spent);
    t.run(C.DAY, 1);
    expect(Object.keys(t.s.offers).length).toBeGreaterThan(0);
    expect(t.s.calmLvl ?? 0).toBeGreaterThan(0);
  });
});

describe('generated and made puzzles', () => {
  it('makes sound puzzles from any number: buildable, the best build earns three stars and fits the money', () => {
    for (let i = 1; i <= 300; i++) {
      const d = genPuzzle(i * 104729);
      const best = puzzleBuilds(d)!;
      expect(best, `seed ${i}`).toBeTruthy();
      const [three, two] = puzzleMarks(d);
      expect(three, `seed ${i}`).toBeLessThan(two);
      const val = d.metric === 'watts' ? best.reduce((a, b) => a + b.peak, 0) : puzzlePar(d);
      expect(val, `seed ${i}`).toBeLessThanOrEqual(three);
      expect(best.reduce((a, b) => a + b.price, C.SHIPPING), `seed ${i}`).toBeLessThanOrEqual(puzzleCapital(d));
    }
  });

  it('gives the same daily puzzle to everybody on a date, a new one the next day, and only about money', () => {
    expect(JSON.stringify(dailyPuzzle('2026-12-20'))).toBe(JSON.stringify(dailyPuzzle('2026-12-20')));
    expect(JSON.stringify(dailyPuzzle('2026-12-20'))).not.toBe(JSON.stringify(dailyPuzzle('2026-12-21')));
    for (let k = 0; k < 60; k++) expect(dailyPuzzle('2027-01-' + String(1 + (k % 28)).padStart(2, '0')).metric).toBe('spent');
  });

  it('solves generated puzzles in a real game with the best builds', () => {
    const defs = [...Array.from({ length: 16 }, (_, i) => genPuzzle(7 + i * 31337)), dailyPuzzle('2026-12-20'), dailyPuzzle('2026-12-21'), dailyPuzzle('2026-12-22')];
    for (const d of defs) {
      const t = setup({ puzzleDef: d });
      expect(t.s.puzzle!.def).toBeTruthy();
      const groups = puzzleGroups(d);
      const servers = groups.map((g, i) => {
        const { b, raid } = parBuild(g.map((ci) => d.custs[ci].req), d.research, d.metric === 'watts' ? 'watts' : 'price');
        return buyAndBuild(t, b, raid, d.custs[g[0]].req.svc, 1 + i * 5);
      });
      const ev = solve(t, servers, groups);
      expect(ev, JSON.stringify(d.custs.map((c) => c.req))).toBeTruthy();
      expect(ev!.stars, `${JSON.stringify(d.custs.map((c) => c.req))}: ${ev!.val} vs ${puzzleMarks(d)}`).toBe(3);
    }
  });

  it('passes a puzzle on as a code, and the research always follows from the customers', () => {
    const made = checkPuzzle({ name: 'Mein Rätsel – Grüezi', metric: 'spent', budget: 1.6, custs: [{ cust: 'Käserei Alp', req: { svc: 'db', cores: 8, ram: 32, tb: 2, tol: 1, tier: 2 } }, { cust: 'Velo Club', req: { svc: 'web', cores: 2, ram: 4 } }] })!;
    expect(made.research).toEqual(neededResearch(made.custs, 'spent'));
    const code = puzzleCode(made);
    expect(code.startsWith('DCS-R1.')).toBe(true);
    const back = puzzleFromCode('Hier mein Rätsel: ' + code + ' – viel Glück!')!;
    expect(back.name).toBe('Mein Rätsel – Grüezi');
    expect(back.custs.map((c) => c.cust)).toEqual(['Käserei Alp', 'Velo Club']);
    expect(puzzleMarks(back)).toEqual(puzzleMarks(made));
    expect(puzzleCapital(back)).toBe(puzzleCapital(made));
  });

  it('turns away codes and puzzles that are broken, too big or cannot be built', () => {
    expect(puzzleFromCode('DCS-R1.!!!')).toBeNull();
    expect(puzzleFromCode('nichts')).toBeNull();
    expect(checkPuzzle({ custs: [] })).toBeNull();
    expect(checkPuzzle({ custs: [{ req: { svc: 'bank', cores: 4 } }] })).toBeNull();
    expect(checkPuzzle({ custs: Array.from({ length: 5 }, () => ({ req: { svc: 'web', cores: 1 } })) })).toBeNull();
    // 400 TB on NVMe drives: no board has the slots.
    expect(checkPuzzle({ custs: [{ req: { svc: 'storage', tb: 400, tier: 3 } }] })).toBeNull();
    // Numbers beyond the limits are cut, a budget out of range falls back.
    const d = checkPuzzle({ budget: 99, custs: [{ req: { svc: 'web', cores: 1e9, ram: -3 } }] })!;
    expect(d.custs[0].req.cores).toBe(128);
    expect(d.custs[0].req.ram).toBeUndefined();
    expect(d.budget).toBe(1.4);
  });
});
