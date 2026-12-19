import { Sim, newGame, type Cmd, type NewGameOpts, type RaidLevel, type ServiceId, type SimEvent } from '../src/index';

export interface Build { case?: string; mb?: string; cpus?: string[]; ram?: string[]; disks?: string[]; psu?: string | null; nic?: string | null; gpus?: string[] }

export function setup(o: Partial<NewGameOpts> = {}) {
  // Tests see every system at once; the calm start has its own tests.
  const s = newGame({ mode: 'endless', diff: 0, capital: 100000, seed: 7, calm: false, ...o });
  const sim = new Sim(s);
  const events: SimEvent[] = [];
  sim.emit = (e) => events.push(e);
  sim.addPlayer('p1', 'Tester');
  const cmd = (c: Cmd, pid = 'p1') => sim.apply(pid, c);
  const run = (minutes: number, dt = 0.25) => { for (let t = 0; t < minutes; t += dt) sim.step(dt); };
  const toasts = () => events.filter((e) => e.e === 'toast').map((e) => (e as { key: string }).key);

  /** Puts parts into the store and assembles a server on the workbench. Returns its id. */
  const build = (b: Build = {}): string => {
    const spec = { case: 'case1u', mb: 'mb_a1', cpus: ['cpu_v4'], ram: ['ram4_8'], disks: ['hdd2', 'hdd2'], psu: 'psu300', nic: 'nic1', ...b };
    const all = [spec.case, spec.mb, ...spec.cpus, ...spec.ram, ...spec.disks, spec.psu, spec.nic, ...(spec.gpus ?? [])].filter(Boolean) as string[];
    for (const p of all) s.inv[p] = (s.inv[p] ?? 0) + 1;
    const before = new Set(Object.keys(s.servers));
    if (!cmd({ c: 'benchNew', case: spec.case, slot: 0 })) throw new Error('benchNew failed');
    const id = Object.keys(s.servers).find((k) => !before.has(k))!;
    for (const p of all.slice(1)) cmd({ c: 'benchAdd', server: id, part: p });
    return id;
  };

  /** Carries a server from the bench into the rack and plugs power and network. */
  const rackIt = (id: string, u = 1, rack = 'closet:0') => {
    cmd({ c: 'grab', id });
    cmd({ c: 'rackInsert', rack, u });
    cmd({ c: 'cableStart', dev: id, k: 'pwr' });
    cmd({ c: 'cableEnd', dev: 'pdu:' + rack });
    if (s.servers[id].nic) {
      const sw = Object.values(s.switches).find((w) => w.rack === rack)!;
      cmd({ c: 'cableStart', dev: id, k: 'net' });
      cmd({ c: 'cableEnd', dev: sw.id });
    }
  };

  /** Boots a racked server and installs RAID, operating system and service. */
  const bringUp = (id: string, raid: RaidLevel = 'raid1', svc: ServiceId = 'web') => {
    cmd({ c: 'power', server: id, on: true });
    run(15);
    cmd({ c: 'setRaid', server: id, level: raid });
    run(10);
    cmd({ c: 'installOs', server: id, os: 'linux' });
    run(26);
    cmd({ c: 'installSvc', server: id, svc });
    run(14);
  };

  /** A complete running server with the given service. */
  const server = (b: Build = {}, raid: RaidLevel = 'raid1', svc: ServiceId = 'web', u = 1) => {
    const id = build(b);
    rackIt(id, u);
    bringUp(id, raid, svc);
    return id;
  };

  /** Accepts the first open offer for a service and assigns the server. */
  const contract = (serverId: string, over: Partial<{ sla: number; pay: number; traffic: number; days: number }> = {}) => {
    const id = 'o' + s.nid++;
    s.offers[id] = { id, cust: 'Test AG', req: { svc: s.servers[serverId].svc!, cores: 4, ram: 8 }, sla: 0.99, pay: 60, days: 5, traffic: 20, exp: 1e9, tier: 1, ...over };
    cmd({ c: 'accept', offer: id });
    const cid = Object.keys(s.contracts).at(-1)!;
    cmd({ c: 'assign', contract: cid, server: serverId });
    return cid;
  };

  return { s, sim, events, cmd, run, toasts, build, rackIt, bringUp, server, contract };
}
