// A technician for the tests: repairs a service call with the commands a player has, one after the other. Every step
// takes `pace` seconds times its length, as walking, looking and pressing do.
import { FIX, PARTS, ROOM, Sim, callFixed, callServices, devPos, newGame, rackDef, type Cmd, type NewGameOpts, type SimEvent } from '../src/index';

/** `read`: the order is read first, which starts the clock. */
export function technician(call: NonNullable<NewGameOpts['call']>, pace = 0, read = true) {
  const s = newGame({ mode: 'endless', call, seed: 5 }), events: SimEvent[] = [], sim = new Sim(s), log: string[] = [];
  sim.emit = (e) => events.push(e); sim.addPlayer('p1', 'Test');
  const pl = s.players.p1, run = (min: number) => { for (let i = 0; i < min * 4; i++) sim.step(0.25); };
  /** A step of the work; what is refused is written down. */
  const cmd = (c: Cmd) => { const ok = sim.apply('p1', c); if (!ok) log.push(JSON.stringify(c)); return ok; };
  const step = (len: number) => run(Math.max(0.25, len * pace));
  const at = (id: string) => { const p = devPos(s, id)!; pl.x = p.x; pl.z = p.z - 0.9; step(1); };
  const bench = () => { pl.x = FIX.bench.x; pl.z = FIX.bench.z + 0.9; step(1); };
  const on = (id: string) => { const v = s.servers[id]; if (v.pw === 'fail') { cmd({ c: 'power', server: id, on: false, force: true }); run(0.25); } if (v.pw === 'off') cmd({ c: 'power', server: id, on: true }); };
  const wire = (dev: string, k: 'pwr' | 'net', to: string) => { cmd({ c: 'cableStart', dev, k }); step(0.7); cmd({ c: 'cableEnd', dev: to }); step(0.7); };
  const has = (dev: string, k: string) => Object.values(s.cables).some((c) => c.k === k && (c.a.d === dev || c.b?.d === dev));
  const swIn = (rack: string) => Object.values(s.switches).find((w) => w.rack === rack)!.id;
  const spare = (kind: string, fits: (p: string) => boolean = () => true) => Object.keys(s.inv).find((p) => s.inv[p] > 0 && PARTS[p].kind === kind && fits(p));
  const swap = (id: string, part: string | undefined) => { if (!part) { log.push('no part for ' + id); return; } bench(); cmd({ c: 'take', part }); step(1); at(id); cmd({ c: 'swap', server: id }); step(0.5); };
  /** Out of the rack, onto the bench, repaired there, back in with both cables. */
  const workshop = (id: string, f: () => void) => {
    const { rack, u } = s.servers[id].loc as { rack: string; u: number };
    at(id); if (s.servers[id].pw !== 'off') cmd({ c: 'power', server: id, on: false, force: true }); step(1);
    cmd({ c: 'grab', id }); bench(); cmd({ c: 'benchPlace', slot: 0 }); step(1); f(); step(2); cmd({ c: 'grab', id }); step(1);
    const d = rackDef(rack)!; pl.x = d.x; pl.z = d.z - 0.9; step(1); cmd({ c: 'rackInsert', rack, u }); step(0.7);
    wire(id, 'pwr', 'pdu:' + rack); wire(id, 'net', swIn(rack));
  };
  const setup = (id: string) => {
    // Set up whatever is missing; waits only when nothing else is left to do.
    const v = s.servers[id], want = Object.values(s.contracts).find((c) => c.id === 'c' + id)?.req.svc;
    if (v.pw !== 'on' || v.job || v.enc) return false;
    if (v.raid === 'raid0') { at(id); step(2); return cmd({ c: 'setRaid', server: id, level: 'raid1' }); }
    if (!v.raid) return false;
    if (!v.os) { at(id); step(1.5); return cmd({ c: 'installOs', server: id, os: 'linux' }); }
    if (want && v.svc !== want) { at(id); step(1.5); return cmd({ c: 'installSvc', server: id, svc: want }); }
    return false;
  };
  run(1);
  const before = { fixed: callFixed(s), up: callServices(s).filter((x) => x.up).length };
  if (read) cmd({ c: 'call', a: 'go' });
  step(3);
  for (let n = 0; n < 400 && !s.call!.done; n++) {
    const ok = callFixed(s), i = s.call!.faults.findIndex((f, k) => !ok[k] && !['svc', 'os', 'raid0', 'off'].includes(f.k) && !(f.k === 'enc' && (s.servers[f.t].pw !== 'on' || s.servers[f.t].job || !Object.values(s.servers).some((v) => v.svc === 'backup' && v.online))) && !(f.k === 'cooling' && s.rooms.closet.coolBad === 3) && !(f.k === 'uplink' && has(swIn(f.t), 'net') && Object.values(s.cables).some((c) => c.k === 'net' && (c.a.d === 'router' || c.b?.d === 'router') && (c.a.d === swIn(f.t) || c.b?.d === swIn(f.t)))));
    if (i >= 0) {
      const { k, t } = s.call!.faults[i];
      if (k === 'pwr') { at(t); wire(t, 'pwr', 'pdu:' + (s.servers[t].loc as { rack: string }).rack); }
      else if (k === 'net') { at(t); wire(t, 'net', swIn((s.servers[t].loc as { rack: string }).rack)); }
      else if (k === 'breaker' || k === 'hog') {
        const d = rackDef(t)!; pl.x = d.x; pl.z = d.z - 0.9; step(1);
        const hog = Object.values(s.servers).find((v) => v.name === 'PRIVAT');
        if (hog && hog.pw !== 'off') { cmd({ c: 'power', server: hog.id, on: false, force: true }); step(1); }
        if (s.racks[t].trip) cmd({ c: 'breaker', rack: t });
      }
      else if (k === 'psu') swap(t, spare('psu'));
      else if (k === 'weak') swap(t, spare('psu', (p) => (PARTS[p] as { cap: number }).cap >= 800));
      else if (k === 'fan') swap(t, 'fan');
      else if (k === 'disk') swap(t, spare('disk'));
      else if (k === 'uplink') { at(swIn(t)); wire(swIn(t), 'net', 'router'); }
      else if (k === 'swpwr') { at(swIn(t)); wire(swIn(t), 'pwr', 'pdu:' + t); }
      else if (k === 'noram') workshop(t, () => cmd({ c: 'benchAdd', server: t, part: 'ram4_8' }));
      else if (k === 'ramtype') workshop(t, () => { cmd({ c: 'benchRemove', server: t, kind: 'ram', i: 0 }); cmd({ c: 'benchAdd', server: t, part: 'ram4_8' }); });
      else if (k === 'nocpu') workshop(t, () => cmd({ c: 'benchAdd', server: t, part: 'cpu_v4' }));
      else if (k === 'cooling') { const c = ROOM.closet.coolers[0]; pl.x = c.x - 0.6; pl.z = c.z; step(1.5); cmd({ c: 'repair', room: 'closet' }); }
      else if (k === 'enc') { at(t); step(1.5); cmd({ c: 'restore', server: t, how: 'backup' }); }
      run(0.25);
    }
    // Everything that could run is switched on, everything half set up goes on.
    const off = Object.values(s.servers).filter((v) => (v.pw === 'off' || v.pw === 'fail') && v.hasPw && v.name !== 'PRIVAT' && !v.psuBad && v.loc.t === 'rack' && v.ram.length && v.cpus.length && !(v.gpus.length && v.psu === 'psu300') && !(v.mb === 'mb_a1' && v.ram[0] === 'ram5_32'));
    if (off.length) { at(off[0].id); for (const v of off) on(v.id); step(1); }
    const did = Object.keys(s.servers).some(setup);
    if (i < 0 && !off.length && !did) run(0.5);
  }
  return { s, sim, events, log, before, run, cmd };
}
