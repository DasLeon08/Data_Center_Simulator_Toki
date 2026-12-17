import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS, C, COOL_LEVELS, Differ, LAST_STAGE, PARTS, RESEARCH, ROOMS, SAVE_VERSION, STAGES, Sim, UPLINK_LEVELS, UPS_LEVELS,
  applyPatch, cleanRoomCode, goalProgress, makeOffer, makeRoomCode, migrate, newGame, postCheck, referenceBuild, reqFor, toSave, unmet,
  type CustSvc, type SimState,
} from '../src/index';
import { setup } from './helpers';

describe('core loop', () => {
  it('order, deliver, unpack, build, rack, cable, boot, configure, assign, earn', () => {
    const t = setup({ mode: 'career', capital: 2500, diff: 2 });
    const { s, cmd, run } = t;
    const offer = Object.values(s.offers)[0];
    expect(offer.req.svc).toBe('web');
    cmd({ c: 'accept', offer: offer.id });
    const cid = Object.keys(s.contracts)[0];
    expect(cmd({ c: 'order', parts: { case1u: 1, mb_a1: 1, cpu_v4: 1, ram4_8: 1, hdd2: 2, psu300: 1, nic1: 1 }, express: false })).toBe(true);
    run(C.DELIVERY + 1);
    const crate = Object.values(s.items).find((i) => i.kind === 'crate')!;
    expect(cmd({ c: 'grab', id: crate.id })).toBe(true);
    expect(s.players.p1.hold).toEqual({ k: 'item', id: crate.id });
    expect(cmd({ c: 'unpack' })).toBe(true);
    expect(cmd({ c: 'benchNew', case: 'case1u', slot: 0 })).toBe(true);
    const id = Object.keys(s.servers)[0];
    for (const p of ['mb_a1', 'cpu_v4', 'ram4_8', 'hdd2', 'hdd2', 'psu300', 'nic1']) expect(cmd({ c: 'benchAdd', server: id, part: p })).toBe(true);
    expect(Object.values(s.inv).every((n) => n === 0)).toBe(true);
    cmd({ c: 'benchTest', server: id });
    expect(s.servers[id].post).toEqual([]);
    expect(cmd({ c: 'grab', id })).toBe(true);
    expect(cmd({ c: 'rackInsert', rack: 'closet:0', u: 1 })).toBe(true);
    expect(s.servers[id].loc).toEqual({ t: 'rack', rack: 'closet:0', u: 1 });
    cmd({ c: 'cableStart', dev: id, k: 'pwr' });
    expect(s.players.p1.hold?.k).toBe('cable');
    expect(cmd({ c: 'cableEnd', dev: 'pdu:closet:0' })).toBe(true);
    cmd({ c: 'cableStart', dev: id, k: 'net' });
    expect(cmd({ c: 'cableEnd', dev: Object.keys(s.switches)[0] })).toBe(true);
    expect(cmd({ c: 'power', server: id, on: true })).toBe(true);
    run(C.BOOT + 1);
    expect(s.servers[id].pw).toBe('on');
    expect(cmd({ c: 'installOs', server: id, os: 'linux' })).toBe(false);
    expect(cmd({ c: 'setRaid', server: id, level: 'raid1' })).toBe(true);
    run(C.JOB_RAID + 1);
    expect(cmd({ c: 'installOs', server: id, os: 'linux' })).toBe(true);
    run(C.JOB_OS + 1);
    expect(cmd({ c: 'installSvc', server: id, svc: 'web' })).toBe(true);
    run(C.JOB_SVC + 1);
    expect(unmet(s.servers[id], s.contracts[cid].req)).toEqual([]);
    expect(cmd({ c: 'assign', contract: cid, server: id })).toBe(true);
    const before = s.stats.earned;
    run(60);
    expect(s.contracts[cid].up).toBe(true);
    expect(s.stats.earned - before).toBeCloseTo(s.contracts[cid].pay, 0);
    expect(s.ach).toEqual(expect.arrayContaining(['first-server', 'first-contract', 'first-raid']));
    // Stage 1 of the career is done.
    expect(s.stage).toBe(2);
    expect(t.events.some((e) => e.e === 'stage')).toBe(true);
  });

  it('a running server cannot be pulled out; pulling removes its cables', () => {
    const t = setup();
    const id = t.server();
    expect(t.cmd({ c: 'grab', id })).toBe(false);
    expect(t.toasts()).toContain('r.power_off_first');
    t.cmd({ c: 'power', server: id, on: false });
    t.run(C.SHUTDOWN + 1);
    expect(t.cmd({ c: 'grab', id })).toBe(true);
    expect(Object.values(t.s.cables).some((c) => c.a.d === id || c.b?.d === id)).toBe(false);
    expect(t.cmd({ c: 'drop', x: 3, z: 3, r: 0 })).toBe(true);
    expect(t.s.servers[id].loc).toMatchObject({ t: 'floor', x: 3, z: 3 });
  });

  it('rack units: devices need contiguous free space', () => {
    const t = setup();
    const a = t.build({ case: 'case2u' });
    t.cmd({ c: 'grab', id: a });
    t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 19 });
    // Unit 20 holds the switch, so the 2U server moves down to the nearest free position.
    expect(t.s.servers[a].loc).toMatchObject({ rack: 'closet:0', u: 18 });
    const occ = t.sim.occupied('closet:0');
    expect(occ[18] && occ[19] && occ[20]).toBe(true);
    expect(occ[17]).toBe(false);
    // Fill the rack completely: 17 more units.
    for (let u = 1; u <= 17; u++) { const id = t.build(); t.cmd({ c: 'grab', id }); t.cmd({ c: 'rackInsert', rack: 'closet:0', u }); }
    const extra = t.build();
    t.cmd({ c: 'grab', id: extra });
    expect(t.cmd({ c: 'rackInsert', rack: 'closet:0', u: 5 })).toBe(false);
    expect(t.toasts()).toContain('r.no_space');
    t.run(3);
    expect(t.s.ach).toContain('full-rack');
  });

  it('switches are rack devices with a limited number of ports', () => {
    const t = setup();
    t.cmd({ c: 'buyRack', room: 'closet', slot: 1 });
    t.s.inv.sw8 = 1;
    t.cmd({ c: 'take', part: 'sw8' });
    expect(t.cmd({ c: 'rackInsert', rack: 'closet:1', u: 20 })).toBe(true);
    const sw = Object.values(t.s.switches).find((w) => w.rack === 'closet:1')!;
    expect(t.sim.portCap(sw.id, 'net')).toBe(8);
    t.cmd({ c: 'cableStart', dev: sw.id, k: 'pwr' });
    t.cmd({ c: 'cableEnd', dev: 'pdu:closet:1' });
    // Chain it to the first switch because the router has no free port for it.
    t.cmd({ c: 'cableStart', dev: sw.id, k: 'net' });
    expect(t.cmd({ c: 'cableEnd', dev: Object.values(t.s.switches).find((w) => w.rack === 'closet:0')!.id })).toBe(true);
    t.run(1);
    expect(sw.up).toBe(true);
    expect(t.cmd({ c: 'grab', id: sw.id })).toBe(true);
    expect(t.s.switches[sw.id]).toBeUndefined();
    expect(t.s.items[t.s.players.p1.hold!.id].part).toBe('sw8');
  });
});

describe('co-op conflicts', () => {
  it('when two players grab the same crate the first one gets it', () => {
    const t = setup();
    t.sim.addPlayer('p2', 'Zwei');
    t.cmd({ c: 'order', parts: { hdd2: 1 }, express: true });
    t.run(C.DELIVERY_EXPRESS + 1);
    const crate = Object.values(t.s.items)[0];
    for (const p of ['p1', 'p2']) t.cmd({ c: 'move', x: 1.5, z: 3, yaw: 0, pitch: 0 }, p);
    expect(t.cmd({ c: 'grab', id: crate.id }, 'p2')).toBe(true);
    expect(t.cmd({ c: 'grab', id: crate.id }, 'p1')).toBe(false);
    const rejected = t.events.find((e) => e.e === 'toast' && e.key === 'r.taken');
    expect(rejected).toMatchObject({ to: 'p1' });
    expect(t.s.ach).toContain('coop');
  });

  it('a player who disconnects puts down what they carried', () => {
    const t = setup();
    t.sim.addPlayer('p2', 'Zwei');
    const id = t.build();
    t.cmd({ c: 'grab', id }, 'p2');
    t.sim.dropPlayer('p2');
    expect(t.s.servers[id].loc.t).toBe('floor');
    expect(t.s.players.p2.on).toBe(false);
    t.sim.addPlayer('p2', 'Zwei');
    expect(t.s.players.p2.on).toBe(true);
    expect(t.s.players.p2.hold).toBeNull();
  });

  it('actions need the player to be close', () => {
    const t = setup();
    const id = t.build();
    t.cmd({ c: 'move', x: 6.5, z: 6.5, yaw: 0, pitch: 0 });
    expect(t.cmd({ c: 'grab', id })).toBe(false);
    expect(t.toasts()).toContain('r.too_far');
  });

  it('server screens need the player at the machine until remote management is researched', () => {
    const t = setup();
    const id = t.build();
    t.rackIt(id);
    // Another room: the closet rack is out of reach.
    t.cmd({ c: 'move', x: 20, z: 15, yaw: 0, pitch: 0 });
    expect(t.cmd({ c: 'power', server: id, on: true })).toBe(false);
    expect(t.toasts()).toContain('r.need_ipmi');
    t.s.research.done.push('ipmi');
    expect(t.cmd({ c: 'power', server: id, on: true })).toBe(true);
    t.run(15);
    expect(t.cmd({ c: 'setRaid', server: id, level: 'raid1' })).toBe(true);
  });

  it('ignores malformed and hostile input', () => {
    const t = setup();
    const before = JSON.stringify(t.s);
    const bad: unknown[] = [
      null, 5, {}, { c: 'grab' }, { c: 'grab', id: '__proto__' }, { c: 'throttle', server: 'constructor', on: true }, { c: 'power', server: 'toString', on: true },
      { c: 'order', parts: { __proto__: 5 } }, { c: 'order', parts: { hdd2: -3 }, express: false }, { c: 'order', parts: { hdd2: 1e9 }, express: false },
      { c: 'order', parts: 'x' }, { c: 'sell', part: 'hdd2', n: -5 }, { c: 'loan', a: 'take', n: NaN }, { c: 'loan', a: 'repay', n: -100 },
      { c: 'buyRack', room: 'closet', slot: 99 }, { c: 'upgrade', what: 'nope' }, { c: 'assign', contract: 'x', server: 'y' }, { c: 'rackInsert', rack: 'closet:0', u: 'a' },
      { c: 'drop', x: NaN, z: 1, r: 0 }, { c: 'benchAdd', server: 'valueOf', part: 'hdd2' }, { c: 'setRaid', server: 'hasOwnProperty', level: 'raid1' },
    ];
    for (const b of bad) expect(() => t.sim.apply('p1', b as never)).not.toThrow();
    expect(t.sim.apply('p1', {} as never)).toBe(false);
    expect(t.sim.apply('p1', { c: 'grab', id: '__proto__' })).toBe(false);
    expect(t.sim.apply('nobody', { c: 'cableCancel' })).toBe(false);
    const after = JSON.parse(JSON.stringify(t.s));
    expect(JSON.stringify(after)).toBe(before);
    expect(({} as Record<string, unknown>).thr).toBeUndefined();
    expect(Number.isFinite(t.s.money)).toBe(true);
  });
});

describe('offers, research and career data', () => {
  const researchAt = (stage: number) => RESEARCH.filter((r) => r.stage <= stage).map((r) => r.id);

  it('every offer can be fulfilled with the parts researched so far', () => {
    for (const done of [[], ['ssd'], researchAt(4), researchAt(9), researchAt(16)]) {
      const s = newGame({ mode: 'endless', seed: 3 });
      s.research.done = done;
      for (const rep of [0, 30, 60, 100]) {
        s.rep = rep;
        for (let i = 0; i < 60; i++) {
          const o = makeOffer(s, 'o' + i);
          expect(referenceBuild(o.req, done), JSON.stringify(o.req)).not.toBeNull();
          expect(o.pay).toBeGreaterThan(5);
          expect(o.days).toBeGreaterThanOrEqual(o.req.svc === 'weather' ? 1 : 2);
        }
      }
    }
  });

  it('the reference build really passes the POST and meets the requirement', () => {
    const all = RESEARCH.map((r) => r.id);
    for (const svc of ['web', 'db', 'storage', 'backup', 'game'] as CustSvc[]) for (let tier = 1; tier <= 6; tier++) {
      const { req } = reqFor(svc, tier);
      const ref = referenceBuild(req, all)!;
      expect(ref, `${svc} ${tier}`).not.toBeNull();
      const t = setup();
      t.s.research.done = all;
      const id = t.build({ case: ref.case, mb: ref.mb, cpus: Array(ref.cpus).fill(ref.cpu), ram: Array(ref.rams).fill(ref.ram), disks: Array(ref.disks).fill(ref.disk), psu: ref.psu, nic: ref.nic });
      const sv = t.s.servers[id];
      expect(postCheck(sv).errors, `${svc} ${tier}`).toEqual([]);
      sv.raid = ref.raid; sv.os = 'linux'; sv.svc = svc;
      expect(unmet(sv, req), `${svc} ${tier}`).toEqual([]);
    }
  });

  it('the first tier of every service works with the starting parts', () => {
    for (const svc of ['web', 'db', 'storage', 'backup', 'game'] as CustSvc[]) expect(referenceBuild(reqFor(svc, 1).req, []), svc).not.toBeNull();
  });

  it('contracts pay back their hardware within a sensible time', () => {
    const all = RESEARCH.map((r) => r.id);
    const s = newGame({ mode: 'endless', seed: 5 });
    s.research.done = all;
    s.rep = 80;
    for (let i = 0; i < 200; i++) {
      const o = makeOffer(s, 'o' + i);
      const days = referenceBuild(o.req, all)!.price / (o.pay * 24);
      expect(days).toBeLessThan(2.6);
      expect(days).toBeGreaterThan(0.1);
    }
  });

  it('the research tree is consistent and every researchable part exists', () => {
    const ids = new Set(RESEARCH.map((r) => r.id));
    expect(ids.size).toBe(RESEARCH.length);
    for (const r of RESEARCH) {
      for (const q of r.req) {
        expect(ids.has(q)).toBe(true);
        expect(RESEARCH.find((x) => x.id === q)!.stage).toBeLessThanOrEqual(r.stage);
      }
      expect(r.stage).toBeLessThanOrEqual(LAST_STAGE);
    }
    for (const p of Object.values(PARTS)) if (p.research) expect(ids.has(p.research), p.id).toBe(true);
  });

  it('research costs money, takes time and unlocks parts', () => {
    const t = setup({ mode: 'career', capital: 5000 });
    expect(t.cmd({ c: 'order', parts: { ssd05: 1 }, express: false })).toBe(false);
    expect(t.cmd({ c: 'research', id: 'ssd' })).toBe(false); // stage 2 needed
    t.s.stage = 2;
    expect(t.cmd({ c: 'research', id: 'ssd' })).toBe(true);
    expect(t.cmd({ c: 'research', id: 'raid5' })).toBe(false); // one at a time
    expect(t.s.money).toBe(5000 - 600);
    t.run(121);
    expect(t.s.research.done).toEqual(['ssd']);
    expect(t.cmd({ c: 'order', parts: { ssd05: 1 }, express: false })).toBe(true);
    expect(t.cmd({ c: 'research', id: 'nvme' })).toBe(false); // prerequisites
  });

  it('career stages only ask for things the game allows at that point', () => {
    expect(STAGES.length).toBe(16);
    const slots = (rooms: string[]) => ROOMS.filter((r) => rooms.includes(r.id)).reduce((a, r) => a + r.slots.length, 0);
    const rooms = ['closet'];
    let cool = 0, ups = 0, uplink = 0;
    STAGES.forEach((st, i) => {
      const n = i + 1;
      if (st.room) rooms.push(st.room);
      cool = Math.max(cool, st.cool); ups = Math.max(ups, st.ups); uplink = Math.max(uplink, st.uplink);
      expect(st.cool, `stage ${n}`).toBe(cool);
      expect(st.ups).toBe(ups);
      expect(st.uplink).toBe(uplink);
      for (const g of st.goals) {
        if (g.k === 'racks') expect(g.n, `stage ${n}`).toBeLessThanOrEqual(slots(rooms));
        if (g.k === 'room') expect(rooms, `stage ${n}`).toContain(g.id);
        if (g.k === 'cool') expect(g.n).toBeLessThanOrEqual(Math.min(st.cool, Math.max(...ROOMS.filter((r) => rooms.includes(r.id)).map((r) => r.maxCool))));
        if (g.k === 'ups') expect(g.n).toBeLessThanOrEqual(st.ups);
        if (g.k === 'uplink') expect(g.n).toBeLessThanOrEqual(st.uplink);
        if (g.k === 'research') expect(g.n).toBeLessThanOrEqual(RESEARCH.filter((r) => r.stage <= n).length);
        if (g.k === 'servers') expect(g.n).toBeLessThanOrEqual(slots(rooms) * 19);
        if (g.k === 'outOk') expect(STAGES.slice(0, n).some((x) => x.fault === 'outage')).toBe(true);
        if (g.k === 'ddosOk') expect(STAGES.slice(0, n).some((x) => x.fault === 'ddos')).toBe(true);
      }
      expect(st.reward).toBeGreaterThan(0);
    });
    expect(cool).toBe(COOL_LEVELS.length - 1);
    expect(ups).toBe(UPS_LEVELS.length - 1);
    expect(uplink).toBe(UPLINK_LEVELS.length - 1);
    expect(new Set(ACHIEVEMENTS).size).toBe(ACHIEVEMENTS.length);
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(30);
  });

  it('rooms and upgrades are gated by the career stage', () => {
    const t = setup({ mode: 'career', capital: 1e6 });
    expect(t.cmd({ c: 'buyRoom', room: 'roomA' })).toBe(false);
    expect(t.cmd({ c: 'upgrade', what: 'ups' })).toBe(false);
    expect(t.cmd({ c: 'upgrade', what: 'cool', target: 'closet' })).toBe(true);
    expect(t.cmd({ c: 'upgrade', what: 'cool', target: 'closet' })).toBe(false);
    t.s.stage = 7;
    expect(t.cmd({ c: 'buyRoom', room: 'roomA' })).toBe(true);
    expect(t.cmd({ c: 'buyRack', room: 'roomA', slot: 0 })).toBe(true);
    expect(t.cmd({ c: 'upgrade', what: 'ups' })).toBe(true);
    expect(t.cmd({ c: 'upgrade', what: 'ups' })).toBe(false);
    expect(goalProgress(t.s, { k: 'room', id: 'roomA' }).done).toBe(true);
    expect(goalProgress(t.s, { k: 'racks', n: 2 }).done).toBe(true);
  });

  it('incidents get more frequent with progress and always warn first', () => {
    const count = (stage: number) => {
      const t = setup({ mode: 'career', diff: 2, seed: 11 });
      t.s.stage = stage;
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.power.hq.ups = 5; t.s.power.hq.upsWm = UPS_LEVELS[5].wm;
      t.s.rooms.closet.cool = 2;
      const ids = [1, 3, 5, 7].map((u) => t.server({ psu: 'psu550r' }, 'raid1', 'web', u));
      ids.forEach((id) => t.contract(id, { days: 99 }));
      let warned = 0;
      const seen = new Set<string>();
      t.sim.emit = (e) => { if (e.e === 'toast' && /^i\..*Warn$/.test(e.key)) { warned++; seen.add(e.key); } };
      // A diligent crew: everything that broke is fixed every half hour, so the data center stays alive.
      for (let i = 0; i < 200; i++) {
        for (let m = 0; m < 30; m++) { t.run(1, 1); t.s.stage = stage; } // the test crew does not get promoted
        for (const id of ids) {
          const sv = t.s.servers[id];
          sv.disks.forEach((d) => { d.h = 0; delete d.rb; });
          Object.assign(sv, { fanBad: false, fanWarn: false, psuBad: 0, psuWarn: false, lost: false, raid: 'raid1', os: 'linux', svc: 'web', dirty: false });
          if (sv.pw === 'off') t.cmd({ c: 'power', server: id, on: true });
        }
        t.s.rooms.closet.coolBad = 0;
        for (const r of Object.values(t.s.racks)) r.trip = false;
        for (const c of Object.values(t.s.contracts)) c.D = 0;
      }
      return { warned, seen };
    };
    const early = count(2);
    const late = count(16);
    expect(early.warned).toBeGreaterThan(3);
    expect(late.warned).toBeGreaterThan(early.warned);
    expect([...early.seen]).toEqual(['i.diskWarn']);
    expect(late.seen.size).toBeGreaterThanOrEqual(5);
  });

  it('peaceful difficulty and the tutorial have no incidents', () => {
    const t = setup({ diff: 0 });
    const id = t.server();
    t.contract(id, { days: 99 });
    t.run(5000, 1);
    expect(t.toasts().filter((k) => k.startsWith('i.'))).toEqual([]);
  });
});

describe('save games', () => {
  it('round-trips through JSON and continues identically', () => {
    const t = setup({ diff: 2, seed: 42 });
    const id = t.server();
    t.contract(id);
    t.run(100);
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g1', name: 'Test', mode: 'endless', created: 1, updated: 1, played: 5 })));
    const loaded = migrate(save);
    expect(loaded.v).toBe(SAVE_VERSION);
    expect(loaded.state.players).toEqual({});
    const a = new Sim(loaded.state);
    const b = new Sim(JSON.parse(JSON.stringify(loaded.state)) as SimState);
    for (let i = 0; i < 2000; i++) { a.step(0.25); b.step(0.25); }
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s));
    expect(a.s.stats.earned).toBeGreaterThan(t.s.stats.earned);
  });

  it('migrates an older version', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g1', name: 'Alt', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 0;
    delete save.state.loan;
    delete save.state.ledgerPrev;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.loan).toBe(0);
    expect(m.state.ledgerPrev.day).toBe(-1);
  });

  it('moves the one contract of a version 1 server into its list', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id);
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g1', name: 'Alt', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 1;
    for (const sv of Object.values(save.state.servers) as any[]) { sv.contract = sv.contracts[0] ?? null; delete sv.contracts; }
    const m = migrate(save);
    expect(m.state.servers[id].contracts).toEqual([cid]);
    expect('contract' in m.state.servers[id]).toBe(false);
    const sim = new Sim(m.state);
    for (let i = 0; i < 40; i++) sim.step(0.25);
    expect(sim.s.contracts[cid].up).toBe(true);
  });

  it('rejects broken or newer saves', () => {
    expect(() => migrate(null)).toThrow();
    expect(() => migrate({ v: 1 })).toThrow();
    expect(() => migrate({ v: 99, state: {} })).toThrow('too_new');
    expect(() => migrate({ v: 1, state: { money: 'lots' } })).toThrow('broken');
  });

  it('puts carried things down when saving', () => {
    const t = setup();
    const id = t.build();
    t.cmd({ c: 'grab', id });
    t.cmd({ c: 'cableCancel' });
    const sw = Object.keys(t.s.switches)[0];
    t.sim.addPlayer('p2', 'B');
    t.cmd({ c: 'cableStart', dev: sw, k: 'net' }, 'p2');
    const save = toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 });
    expect(save.state.servers[id].loc.t).toBe('floor');
    expect(Object.values(save.state.cables).every((c) => c.b)).toBe(true);
    // The running game is untouched.
    expect(t.s.servers[id].loc.t).toBe('hand');
  });
});

describe('state patches', () => {
  it('a client that applies the patches has the same state as the server', () => {
    const t = setup({ diff: 3, seed: 9 });
    const differ = new Differ();
    const first = differ.diff(t.s)!;
    const client = {} as SimState;
    Object.assign(client, { rooms: {}, racks: {}, servers: {}, switches: {}, items: {}, cables: {}, offers: {}, contracts: {}, incidents: {}, orders: {}, robots: {}, players: {} });
    applyPatch(client, JSON.parse(JSON.stringify(first)));
    expect(client).toEqual(JSON.parse(JSON.stringify(t.s)));
    const id = t.server();
    t.contract(id);
    t.cmd({ c: 'order', parts: { hdd2: 3 }, express: true });
    let bytes = 0, n = 0;
    for (let i = 0; i < 1500; i++) {
      t.sim.step(0.25);
      if (i === 100) { const crate = Object.values(t.s.items)[0]; t.cmd({ c: 'move', x: 1.5, z: 3, yaw: 1, pitch: 0 }); t.cmd({ c: 'grab', id: crate.id }); }
      if (i === 200) { t.cmd({ c: 'move', x: 3.4, z: 3.4, yaw: 1, pitch: 0 }); t.cmd({ c: 'unpack' }); }
      const p = differ.diff(t.s);
      if (p) { const wire = JSON.stringify(p); bytes += wire.length; n++; applyPatch(client, JSON.parse(wire)); }
    }
    expect(client).toEqual(JSON.parse(JSON.stringify(t.s)));
    expect(differ.diff(t.s)).toBeNull();
    // Patches stay small: on average well below a full state.
    expect(bytes / n).toBeLessThan(JSON.stringify(t.s).length / 4);
  });

  it('room codes are short, unambiguous and follow the Toki rule', () => {
    for (let i = 0; i < 50; i++) expect(makeRoomCode()).toMatch(/^[A-HJ-NP-Z2-9]{5}$/);
    expect(cleanRoomCode(' ab3x9 ')).toBe('AB3X9');
    expect(cleanRoomCode('a b')).toBeNull();
    expect(cleanRoomCode('x'.repeat(40))).toBeNull();
    expect(cleanRoomCode(5)).toBeNull();
  });
});
