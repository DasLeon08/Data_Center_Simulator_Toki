import { describe, expect, it } from 'vitest';
import { AI_VERSIONS, C, FIX, SAVE_VERSION, aiFit, devPos, makeTrainJob, referenceBuild, reqFor, unmet, applyOffline, makeOffer, migrate, offlineReport, specs, toSave, type SimState } from '../src/index';
import { setup, type Build } from './helpers';

/** A 4U server with the AI mainboard and the given cards. */
const gpuBuild = (gpus: string[]): Build => ({ case: 'case4u', mb: 'mb_g4', cpus: ['cpu_a16'], ram: ['ram5_32'], psu: 'psu2400', gpus });

/** Seeded random numbers for the offline bill. */
const seeded = (seed: number) => () => {
  let x = (seed = (seed + 0x6d2b79f5) | 0);
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

function aiGame() {
  const t = setup({ capital: 2_000_000 });
  t.s.research.done.push('gpu', 'ai', 'gpu2', 'chassis4u', 'platform2');
  return t;
}

describe('graphics cards', () => {
  it('fit where the mainboard and the case have room, and count into the power draw', () => {
    const t = aiGame();
    const plain = t.build();
    t.s.inv.gpu16 = 1;
    expect(t.cmd({ c: 'benchAdd', server: plain, part: 'gpu16' })).toBe(false);
    expect(t.cmd({ c: 'scrap', server: plain })).toBe(true);
    const id = t.build(gpuBuild(['gpu48', 'gpu48', 'gpu16', 'gpu16']));
    const sv = t.s.servers[id];
    expect(sv.gpus).toEqual(['gpu48', 'gpu48', 'gpu16', 'gpu16']);
    const sp = specs(sv);
    expect(sp.gpuSlots).toBe(4);
    expect(sp.vram).toBe(128);
    expect(sp.tf).toBe(260);
    expect(sp.peak).toBeGreaterThan(750);
    // A fifth card does not fit; taking the mainboard out returns the cards to the store.
    t.s.inv.gpu16 = 1;
    expect(t.cmd({ c: 'benchAdd', server: id, part: 'gpu16' })).toBe(false);
    expect(t.cmd({ c: 'benchRemove', server: id, kind: 'mb', i: 0 })).toBe(true);
    expect(sv.gpus).toEqual([]);
    expect(t.s.inv.gpu48).toBe(2);
    // A 2U case takes two cards on the dual board.
    const two = t.build({ case: 'case2u', mb: 'mb_b2', cpus: ['cpu_a16'], ram: ['ram5_32'], psu: 'psu1200', gpus: ['gpu16', 'gpu16'] });
    expect(specs(t.s.servers[two]).gpuSlots).toBe(2);
  });

  it('are needed, and researched, for the AI services', () => {
    const t = setup({ capital: 2_000_000 });
    const plain = t.server();
    expect(t.cmd({ c: 'installSvc', server: plain, svc: 'train' })).toBe(false);
    t.s.research.done.push('ai');
    expect(t.cmd({ c: 'installSvc', server: plain, svc: 'train' })).toBe(false);
    expect(t.events.some((e) => e.e === 'toast' && e.key === 'r.need_gpu')).toBe(true);
  });
});

describe('training the own AI', () => {
  it('costs money, runs on the training servers and ends with a new version that goes live', () => {
    const t = aiGame();
    t.server(gpuBuild(['gpu48', 'gpu48']), 'raid1', 'train', 1);
    const money = t.s.money;
    expect(t.cmd({ c: 'aiTrain' })).toBe(true);
    expect(t.cmd({ c: 'aiTrain' })).toBe(false);
    expect(money - t.s.money).toBe(AI_VERSIONS[0].cost);
    t.run(5);
    expect(t.s.ai.tf).toBe(200);
    expect(t.s.ai.run!.done).toBeGreaterThan(0);
    t.run(110);
    expect(t.s.ai.ver).toBe(1);
    expect(t.s.ai.live).toBe(1);
    expect(t.s.ai.run).toBeNull();
    expect(t.s.ach).toContain('ai-trained');
  });

  it('falls back to the last checkpoint when a training server crashes, but not on a clean shutdown', () => {
    const t = aiGame();
    const id = t.server(gpuBuild(['gpu16']), 'raid1', 'train', 1);
    t.cmd({ c: 'aiTrain' });
    t.run(C.AI_CKPT + 15);
    const run = t.s.ai.run!;
    expect(run.ckpt).toBeGreaterThan(0);
    expect(run.done).toBeGreaterThan(run.ckpt);
    const pwr = Object.values(t.s.cables).find((c) => c.k === 'pwr' && (c.a.d === id || c.b?.d === id))!;
    t.cmd({ c: 'unplug', cable: pwr.id });
    t.run(1);
    expect(run.done).toBe(run.ckpt);
    expect(t.toasts()).toContain('t.aiCrash');
    // Plugged in again and shut down cleanly: the work stays.
    t.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
    t.cmd({ c: 'cableEnd', dev: 'pdu:closet:0' });
    t.cmd({ c: 'power', server: id, on: true });
    t.run(60);
    const before = run.done;
    expect(before).toBeGreaterThan(run.ckpt);
    t.cmd({ c: 'power', server: id, on: false });
    t.run(10);
    expect(t.s.ai.run!.done).toBeGreaterThanOrEqual(before);
  });

  it('only counts cards with room for the whole model', () => {
    const t = aiGame();
    const id = t.server(gpuBuild(['gpu16']), 'raid1', 'train', 1);
    t.s.ai.ver = 2;
    t.cmd({ c: 'aiTrain' });
    t.run(2);
    expect(t.s.ai.run!.v).toBe(3);
    expect(t.s.ai.tf).toBe(0);
    expect(t.s.ai.nodes[id].why).toBe('vram');
  });
});

describe('running the own AI', () => {
  it('runs as many instances as fit, grows users towards the demand and earns money', () => {
    const t = aiGame();
    t.s.ai.ver = 1; t.s.ai.live = 1;
    const a = t.server(gpuBuild(['gpu48', 'gpu48']), 'raid1', 'infer', 1);
    expect(aiFit(t.s.servers[a], 1)).toBe(12);
    t.run(2);
    expect(t.s.ai.nodes[a].i).toBe(12);
    expect(t.s.ai.cap).toBe(12 * AI_VERSIONS[0].users);
    t.run(400);
    const target = AI_VERSIONS[0].demand * (0.4 + (0.6 * t.s.rep) / 100);
    expect(t.s.ai.users).toBeGreaterThan(target * 0.9);
    expect(t.s.ai.users).toBeLessThanOrEqual(target + 1);
    expect(t.s.ai.inc).toBeCloseTo(t.s.ai.users * AI_VERSIONS[0].price, 0);
    expect(t.s.rate).toBeGreaterThanOrEqual(t.s.ai.inc);
    expect(t.s.infra.wan).toBeGreaterThan(0);
    // The player can run fewer instances; users who find no room leave.
    t.cmd({ c: 'aiInst', server: a, n: 1 });
    t.run(120);
    expect(t.s.ai.inst).toBe(1);
    expect(t.s.ai.users).toBeLessThanOrEqual(AI_VERSIONS[0].users + 1);
    t.cmd({ c: 'aiInst', server: a, n: null });
    t.run(2);
    expect(t.s.ai.inst).toBe(12);
  });

  it('adds up the instances of several inference servers', () => {
    const t = aiGame();
    t.s.ai.ver = 2; t.s.ai.live = 2;
    const a = t.server(gpuBuild(['gpu48']), 'raid1', 'infer', 1);
    const b = t.server(gpuBuild(['gpu16', 'gpu16']), 'raid1', 'infer', 5);
    t.run(3);
    expect(t.s.ai.nodes[a].i).toBe(3);
    expect(t.s.ai.nodes[b].i).toBe(2);
    expect(t.s.ai.inst).toBe(5);
    // A bigger version needs bigger cards: version 4 does not fit on the small ones.
    t.s.ai.ver = 4;
    t.cmd({ c: 'aiDeploy', v: 4 });
    t.run(2);
    expect(t.s.ai.nodes[b].why).toBe('vram');
    expect(t.s.ai.nodes[a].i).toBe(1);
  });
});

describe('failing graphics cards', () => {
  it('warn, fail, throw a training run back and get swapped by the player or a robot', () => {
    const t = aiGame();
    const id = t.server(gpuBuild(['gpu16', 'gpu16']), 'raid1', 'train', 1);
    const sv = t.s.servers[id];
    t.cmd({ c: 'aiTrain' });
    t.run(C.AI_CKPT + 5);
    const inc = t.sim.spawnIncident('gpu', id, 5)!;
    expect(sv.gpuH[inc.n]).toBe(1);
    t.run(6);
    expect(sv.gpuH[inc.n]).toBe(2);
    const run = t.s.ai.run!;
    expect(run.done).toBeLessThanOrEqual(run.ckpt + 30 * 7);
    expect(t.toasts()).toContain('t.aiCrash');
    expect(t.s.ai.tf).toBe(30);
    // The player takes a spare at the workbench and swaps it at the server.
    t.s.inv.gpu16 = 1;
    t.cmd({ c: 'move', x: FIX.bench.x, z: FIX.bench.z + 0.8, yaw: 0, pitch: 0 });
    expect(t.cmd({ c: 'take', part: 'gpu16' })).toBe(true);
    const at = devPos(t.s, id)!;
    t.cmd({ c: 'move', x: at.x, z: at.z - 0.9, yaw: 0, pitch: 0 });
    expect(t.cmd({ c: 'swap', server: id })).toBe(true);
    expect(sv.gpuH).toEqual([0, 0]);
    t.run(1);
    expect(t.s.ai.tf).toBe(60);
  });

  it('are swapped by robots with a card of the same model or a bigger one', () => {
    const t = aiGame();
    t.s.research.done.push('robots', 'monitor');
    const id = t.server(gpuBuild(['gpu16', 'gpu16']), 'raid1', 'infer', 1);
    t.cmd({ c: 'buyRobot', site: 'hq' });
    t.s.inv.gpu48 = 1;
    t.s.servers[id].gpuH[1] = 2;
    t.run(60);
    expect(t.s.servers[id].gpuH).toEqual([0, 0]);
    expect(t.s.servers[id].gpus[1]).toBe('gpu48');
    expect(t.toasts()).toContain('t.robotSwapped');
  });
});

describe('GPU cloud', () => {
  it('rents working graphics cards with enough memory to customers', () => {
    const t = aiGame();
    const id = t.server(gpuBuild(['gpu48', 'gpu16']), 'raid1', 'gpu', 1);
    const sv = t.s.servers[id];
    expect(sv.svc).toBe('gpu');
    expect(unmet(sv, { svc: 'gpu', gpus: 2, vram: 16 })).toEqual([]);
    expect(unmet(sv, { svc: 'gpu', gpus: 2, vram: 48 })).toEqual(['vram']);
    expect(unmet(sv, { svc: 'gpu', gpus: 3, vram: 16 })).toEqual(['gpus']);
    sv.gpuH[0] = 2;
    expect(unmet(sv, { svc: 'gpu', gpus: 2, vram: 16 })).toEqual(['gpus']);
    sv.gpuH[0] = 0;
    // Two contracts share the cards: the second does not fit beside the first.
    const a = 'o' + t.s.nid++;
    t.s.offers[a] = { id: a, cust: 'Render AG', req: { svc: 'gpu', cores: 4, ram: 8, gpus: 1, vram: 16 }, sla: 0.99, pay: 90, days: 3, traffic: 20, exp: 1e9, tier: 2 };
    t.cmd({ c: 'accept', offer: a });
    const cids = Object.keys(t.s.contracts);
    expect(t.cmd({ c: 'assign', contract: cids[0], server: id })).toBe(true);
    t.run(2);
    expect(t.s.contracts[cids[0]].up).toBe(true);
    // Offers can always be built with what is researched.
    for (let tier = 1; tier <= 6; tier++) expect(referenceBuild(reqFor('gpu', tier).req, t.s.research.done), 'tier ' + tier).not.toBeNull();
  });
});

describe('customer training jobs', () => {
  it('run on the training servers before the own run, pay when done and cost when late', () => {
    const t = aiGame();
    t.server(gpuBuild(['gpu48', 'gpu16']), 'raid1', 'train', 1);
    t.cmd({ c: 'aiTrain' });
    const job = makeTrainJob(t.s, 'j1');
    job.need = 6000; job.vram = 48; job.pay = 1000;
    t.s.ai.offers.push(job);
    expect(t.cmd({ c: 'trainJob', id: 'j1', accept: true })).toBe(true);
    t.run(2);
    // The G48 works for the customer, the G16 on the own run.
    expect(job.tf).toBe(100);
    expect(t.s.ai.tf).toBe(30);
    const money = t.s.money;
    t.run(70);
    expect(t.s.ai.jobs.length).toBe(0);
    expect(t.s.money - money).toBeGreaterThan(900);
    expect(t.toasts()).toContain('t.jobDone');
    // A job nobody can work on misses its deadline.
    const late = makeTrainJob(t.s, 'j2');
    late.vram = 80; late.dur = 30;
    t.s.ai.offers.push(late);
    t.cmd({ c: 'trainJob', id: 'j2', accept: true });
    const rep = t.s.rep;
    t.run(32);
    expect(t.s.ai.jobs.length).toBe(0);
    expect(t.toasts()).toContain('t.jobLate');
    expect(t.s.rep).toBeLessThan(rep);
  });
});

describe('reliability', () => {
  it('makes cheap parts fail more often than enterprise parts', () => {
    const t = setup({ capital: 1_000_000 });
    t.s.research.done.push('hddBig');
    const cheap = t.server({ disks: ['hdd2', 'hdd2'] }, 'raid1', 'web', 1);
    const good = t.server({ disks: ['hdd8e', 'hdd8e'] }, 'raid1', 'web', 2);
    const hits: Record<string, number> = { [cheap]: 0, [good]: 0 };
    for (let i = 0; i < 300; i++) {
      const inc = t.sim.spawnIncident('disk')!;
      hits[inc.target]++;
      t.s.servers[inc.target].disks[inc.n].h = 0;
      delete t.s.incidents[inc.id];
    }
    expect(hits[cheap]).toBeGreaterThan(hits[good] * 2);
  });
});

describe('the AI as an assistant', () => {
  it('warns earlier, cools cheaper and negotiates better from the higher versions on', () => {
    const t = aiGame();
    const id = t.server();
    t.run(2);
    const w0 = t.sim.spawnIncident('disk', id)!;
    t.s.ai.ver = 2;
    const w2 = t.sim.spawnIncident('fan', id)!;
    expect((w2.at - t.s.time) - (w0.at - t.s.time)).toBe(C.AI_WARN);
    // Version 4: the cooling needs less electricity for the same heat.
    t.s.ai.ver = 3; t.run(3);
    const load3 = t.s.power.hq.load - t.s.power.hq.itLoad;
    t.s.ai.ver = 4; t.run(3);
    const load4 = t.s.power.hq.load - t.s.power.hq.itLoad;
    expect(load4).toBeLessThan(load3);
    // Version 5: the same offer pays more.
    const a = JSON.parse(JSON.stringify(t.s)) as SimState, b = JSON.parse(JSON.stringify(t.s)) as SimState;
    a.ai.ver = 4; b.ai.ver = 5;
    expect(makeOffer(b, 'x').pay).toBe(Math.round(makeOffer(a, 'x').pay * C.AI_PAY));
  });
});

describe('time away', () => {
  it('pays a small share of the hourly income for at most eight hours, minus a bill', () => {
    const t = aiGame();
    for (let i = 0; i < 4; i++) t.server({}, 'raid1', 'web', 1 + i);
    t.s.rate = 1000;
    const h = 3600000;
    expect(offlineReport(t.s, 5 * 60000)).toBeNull();
    const r = offlineReport(t.s, 3 * h, seeded(3))!;
    expect(r.gross).toBe(Math.round(1000 * C.OFFLINE_SHARE * 3));
    expect(r.bill).toBeGreaterThanOrEqual(Math.round(r.gross * C.BILL_MIN));
    expect(r.bill).toBeLessThanOrEqual(Math.round(r.gross * C.BILL_MAX));
    expect(r.lines.reduce((a, l) => a + l.sum, 0)).toBe(r.bill);
    expect(r.net).toBe(r.gross - r.bill);
    const long = offlineReport(t.s, 40 * h, seeded(3))!;
    expect(long.gross).toBe(Math.round(1000 * C.OFFLINE_SHARE * C.OFFLINE_MAX_H));
    expect(long.counted).toBe(C.OFFLINE_MAX_H * h);
    // Worn parts are billed with the work; a large data center gets a goodwill discount at the cap.
    for (const sv of Object.values(t.s.servers)) sv.disks.push(...Array.from({ length: 40 }, () => ({ p: 'hdd16', h: 0 as const })));
    const big = offlineReport(t.s, 8 * h, seeded(5))!;
    expect(big.lines.some((l) => l.k === 'disk')).toBe(true);
    expect(big.lines.some((l) => l.k === 'discount')).toBe(true);
    expect(big.bill).toBe(Math.round(big.gross * C.BILL_MAX));
    const money = t.s.money;
    applyOffline(t.s, r);
    expect(t.s.money).toBeCloseTo(money + r.net, 2);
    expect(t.s.offline).toBe(r);
  });

  it('pays nothing without income, and nothing in the tutorial', () => {
    const t = setup();
    t.s.rate = 0;
    expect(offlineReport(t.s, 3600000)).toBeNull();
    const tut = setup({ mode: 'tutorial' });
    tut.s.rate = 500;
    expect(offlineReport(tut.s, 3600000)).toBeNull();
  });
});

describe('saves', () => {
  it('upgrade from format 3 with empty cards and a fresh AI', () => {
    const t = aiGame();
    t.server();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 3;
    delete save.state.ai; delete save.state.offline;
    for (const sv of Object.values(save.state.servers) as Record<string, unknown>[]) { delete sv.gpus; delete sv.inst; }
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.ai.ver).toBe(0);
    expect(m.state.offline).toBeNull();
    for (const sv of Object.values(m.state.servers)) { expect(sv.gpus).toEqual([]); expect(sv.inst).toBeNull(); }
  });
});
