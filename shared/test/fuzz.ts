// Players who press everything: random commands with sensible, stale and nonsensical values, from up to four players at
// once, in every kind of game – and what has to hold after each of them. The co-op server runs the same code, so a
// command somebody made up must not hurt either.
// @ts-expect-error: the shared project has no types for node; the tests run there all the same
import { readFileSync } from 'node:fs';
import { randomScen, FEASTS, FURN,
  MODULES, PLANETS, cargoSlots, suggest, AI_SERVICES, CALLS, FIX, MEGAS, OS_LIST, PART_LIST, PORTS, PARTS, RACK, RAID_LEVELS, RESEARCH, ROOMS, SERVICES, SITE_IDS, SITES, Sim, STAFF, STORM_PREPS, TEAM_KINDS, WATCH_BOONS,
  fiberSite, migrate, newGame, rackDef, rackId, toSave, unitsOf, type Cmd, type NewGameOpts, type SimState,
} from '../src/index';

export type Dice = () => number;
export function dice(seed: number): Dice { let x = Math.imul(seed + 1, 2654435761) | 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }

/** Values nobody should send. */
const JUNK: unknown[] = [null, undefined, NaN, Infinity, -1, 1e12, 0.5, '', 'nichts', '__proto__', 'constructor', 'toString', {}, [], true];

export function randomCmd(s: SimState, r: Dice): Cmd {
  const pick = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)], int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1)), yes = () => r() < 0.5;
  const key = (o: Record<string, unknown>) => pick(Object.keys(o)) ?? 'keiner', sv = () => key(s.servers), rack = () => (r() < 0.85 ? key(s.racks) : rackId(pick(ROOMS).id, int(0, 12))), room = () => pick(ROOMS).id, site = () => pick(SITE_IDS);
  const part = () => (yes() ? key(s.inv) : pick(PART_LIST).id), dev = () => pick([sv(), key(s.switches), 'pdu:' + rack(), 'router', 'fiber:' + site()]), parts = () => Object.fromEntries(Array.from({ length: int(1, 4) }, () => [part(), int(0, 5)]));
  const list: (() => unknown)[] = [
    () => ({ c: 'grab', id: pick([sv(), key(s.items), key(s.switches)]) }), () => ({ c: 'drop', x: r() * 60, z: r() * 60, r: int(0, 3) }), () => ({ c: 'unpack' }), () => ({ c: 'benchPlace', slot: int(-1, 3) }),
    () => ({ c: 'benchNew', case: pick(PART_LIST.filter((p) => p.kind === 'case')).id, slot: int(0, 2) }), () => ({ c: 'benchAdd', server: sv(), part: part() }), () => ({ c: 'benchRemove', server: sv(), kind: pick(['cpu', 'ram', 'disk', 'mb', 'psu', 'nic', 'gpu', 'case']), i: int(-1, 5) }),
    () => ({ c: 'benchTest', server: sv() }), () => ({ c: 'scrap', server: sv() }), () => ({ c: 'sell', part: part(), n: int(-1, 4) }), () => ({ c: 'list', part: part(), n: int(0, 4) }), () => ({ c: 'unlist', id: pick(s.market)?.id ?? 'm1' }), () => ({ c: 'spot', on: yes() }),
    () => ({ c: 'buyQpu', room: room(), slot: int(0, 12) }), () => ({ c: 'qAccept', id: pick(s.quantum.offers)?.id ?? 'x' }), () => ({ c: 'qDecline', id: pick(s.quantum.offers)?.id ?? 'x' }), () => ({ c: 'hire', role: pick(STAFF).id, on: yes() }), () => ({ c: 'role', role: pick(['tech', 'logi', 'sales', 'lab', null]) }),
    () => ({ c: 'look', look: { jacket: int(0, 30), head: pick(['helmet', 'cap', 'none', 'beanie']), wear: pick(['vest', 'suit', 'none']) } }), () => ({ c: 'coffee' }), () => ({ c: 'autoAssign', on: yes() }), () => ({ c: 'moon', what: pick(['reactor', 'shield', 'auto']), on: yes() }), () => ({ c: 'moonShip', parts: parts(), express: yes() }),
    () => ({ c: 'restock', on: yes(), part: part(), min: int(-1, 9) }), () => ({ c: 'decide', id: s.decision?.id ?? 'd0', opt: int(0, 1) }), () => ({ c: 'call', a: pick(['go', 'hint']) }), () => ({ c: 'ring', a: pick(['no', 'ask', 'done']), on: yes(), stars: int(-1, 5) }),
    () => ({ c: 'watch', a: 'pick', id: pick(WATCH_BOONS).id }), () => ({ c: 'watch', a: 'go' }), () => ({ c: 'ship', a: 'sail', port: pick(PORTS).id }), () => ({ c: 'ship', a: 'auto', on: yes() }), () => { const to = pick(PLANETS).id; return { c: 'space', a: 'go', to, mods: r() < 0.7 ? suggest(to, cargoSlots(s)) : Array.from({ length: int(0, 9) }, () => pick(MODULES).id), wait: yes() }; }, () => ({ c: 'tale', id: pick([s.tale?.wait[0], s.crew.tale.wait[0]]) ?? 'st5', opt: int(-1, 2) }), () => ({ c: 'paper', a: 'lead', i: int(-1, 4) }), () => ({ c: 'paper', a: 'read' }), () => ({ c: 'find' }), () => ({ c: 'cat', a: 'pet' }), () => ({ c: 'brand', a: pick(['found', 'lines', 'order', 'stop', 'nix' as never]), id: pick(['', 'm1', 'x']) } as never), () => ({ c: 'brand', a: 'launch', d: pick([null, {}, { name: 'X', form: 1, cpu: 'cpu_v8', dual: false, ram: 32, disk: 'hdd2', disks: 2, psu2: false, care: 1, front: 0, col: 0, led: 0, price: pick([1500, -5, NaN, 1e12]) }]) } as never), () => ({ c: 'book', a: pick(['doors', 'send', 'gym', 'nix' as never]), stars: pick([0, 3, -1, 99, NaN]) } as never), () => ({ c: 'cat', a: 'look', name: pick(['Mia', '<b>', 'x'.repeat(50), 7 as never]), coat: pick([2, -4, 99, NaN]) }), () => ({ c: 'auction', a: pick(['join', 'join', 'leave', 'ask']) }), () => ({ c: 'auction', a: 'bid', jump: r() < 0.3, at: pick([1e9, int(0, 5000), NaN]) }), () => ({ c: 'furn', a: 'score', id: key(s.furn), g: pick(['cable', 'wall', 'stack', 'x']), n: int(-5, 5000) }), () => ({ c: 'furn', a: 'put', k: pick(FURN).id, x: s.players.p1?.x + (r() - 0.5) * 6, z: s.players.p1?.z + (r() - 0.5) * 6, col: int(-1, 9) }), () => ({ c: 'furn', a: pick(['move', 'sell', 'use']), id: key(s.furn), x: s.players.p1?.x + (r() - 0.5) * 5, z: s.players.p1?.z + (r() - 0.5) * 5, col: int(0, 7) }), () => ({ c: 'crew', a: pick(['chat', 'gift', 'perk']), role: pick(['tech', 'sales', 'buy', 'res']), perk: int(0, 3) }), () => ({ c: 'space', a: 'stop', id: pick(s.space.fly)?.id ?? 'f1' }), () => ({ c: 'team', a: pick(['yes', 'no', 'ask', 'hold', 'stop']), kind: pick(TEAM_KINDS) }),
    () => ({ c: 'furn', a: 'text', id: key(s.furn), name: pick(['Hallo', '<b>x</b>', 'a'.repeat(300), '']) }),
    () => ({ c: 'cargo', a: 'go', parts: pick([{ hdd2: 100 }, { ssd1: 40, cpu_v4: 30 }, { nope: 3 }, { hdd2: -1 }, { hdd2: 1.5 }, null, []]), route: pick(['suez', 'cape', 'panama', 'x']) }), () => ({ c: 'cargo', a: 'pick', opt: pick([0, 1, 2, -1]) }),
    () => ({ c: 'junk', n: pick([1, 2, 9, -1]) }), () => ({ c: 'night' }),
    () => ({ c: 'museum', a: pick(['open', 'auto', 'set', 'set', 'set']), i: int(-1, 11), id: pick(['f:abacus', 'f:tube', 'b:first', 'c:cuphot', 'd:5', 'x', null]) }),
    () => ({ c: 'taster', a: pick(['yes', 'yes', 'no', 'bye', 'say', 'say', 'say', 'off']), i: pick([0, 1, 2, 7]), on: r() < 0.3 }),
    () => ({ c: 'cup', id: pick([...FURN.filter((f) => f.group === 'cup').map((f) => f.id), 'sofa']) }),
    () => ({ c: 'feast', id: pick([...FEASTS.map((f) => f.id), 'nope']), y: int(2025, 2030) }), () => ({ c: 'city', id: s.city?.who && yes() ? s.city.who : key(s.contracts) }),
    () => ({ c: 'storm', a: pick(['yes', 'no', 'ask']), on: r() < 0.8 }), () => ({ c: 'storm', a: 'prep', what: pick(STORM_PREPS) }), () => ({ c: 'mega', id: pick(MEGAS).id }), () => ({ c: 'rival', on: yes() }), () => ({ c: 'takeover' }), () => ({ c: 'company', name: 'Firma', color: int(0, 9), logo: int(0, 9) }),
    () => ({ c: 'deco', room: room(), k: pick(['lights', 'logo', 'plants', 'neon']) }), () => ({ c: 'take', part: part() }), () => ({ c: 'rackInsert', rack: rack(), u: int(0, 21) }), () => ({ c: 'cableStart', dev: dev(), k: pick(['pwr', 'net']) }), () => ({ c: 'cableEnd', dev: dev() }), () => ({ c: 'cableCancel' }),
    () => ({ c: 'unplug', cable: key(s.cables) }), () => ({ c: 'power', server: sv(), on: r() < 0.75, force: yes() }), () => ({ c: 'setRaid', server: sv(), level: pick(RAID_LEVELS) }), () => ({ c: 'installOs', server: sv(), os: pick(OS_LIST).id }), () => ({ c: 'installSvc', server: sv(), svc: pick([...SERVICES, ...AI_SERVICES]) }),
    () => ({ c: 'throttle', server: sv(), on: yes() }), () => ({ c: 'swap', server: sv(), i: yes() ? int(-1, 6) : undefined }), () => ({ c: 'name', server: sv(), name: 'X' }), () => ({ c: 'order', parts: parts(), express: yes() }), () => ({ c: 'accept', offer: key(s.offers) }), () => ({ c: 'decline', offer: key(s.offers) }),
    () => ({ c: 'assign', contract: key(s.contracts), server: r() < 0.8 ? sv() : null, from: yes() ? sv() : undefined }), () => ({ c: 'cancel', contract: r() < 0.3 ? key(s.contracts) : 'k0' }), () => ({ c: 'research', id: pick(RESEARCH).id }), () => ({ c: 'buyRoom', room: room() }), () => ({ c: 'buyRack', room: room(), slot: int(0, 15) }),
    () => ({ c: 'upgrade', what: pick(['cool', 'ups', 'uplink', 'pdu', 'fiber', 'fiber2', 'liquid', 'cluster']), target: pick([rack(), room(), site(), undefined as never]) }), () => ({ c: 'ddos', a: pick(['sub', 'unsub', 'scrub']) }), () => ({ c: 'repair', room: room() }), () => ({ c: 'breaker', rack: rack() }), () => ({ c: 'loan', a: pick(['take', 'repay']), n: int(-100, 5000) }),
    () => ({ c: 'ping', x: r() * 20, y: 0, z: r() * 20 }), () => ({ c: 'travel', to: site(), fast: yes() }), () => ({ c: 'buyRobot', site: site() }), () => ({ c: 'robot', id: key(s.robots), on: yes() }), () => ({ c: 'planSave', server: sv(), name: 'Plan', setup: yes() }), () => ({ c: 'planDel', id: key(s.plans) }), () => ({ c: 'planBuild', id: key(s.plans), slot: int(0, 2) }),
    () => ({ c: 'tender', id: key(s.tenders), accept: yes() }), () => ({ c: 'secure', server: sv() }), () => ({ c: 'restore', server: sv(), how: pick(['backup', 'wipe']) }), () => ({ c: 'security', what: pick(['sub', 'unsub', 'access']), site: site() }), () => ({ c: 'trainJob', id: pick(s.ai.offers)?.id ?? 'j', accept: yes() }), () => ({ c: 'tariff', tariff: pick(['fix', 'dyn']) }),
    () => ({ c: 'energy', what: pick(['solar', 'battery', 'heatSale', 'manager', 'wind', 'hydro']), site: site() }), () => ({ c: 'aiTrain' }), () => ({ c: 'aiStop' }), () => ({ c: 'aiDeploy', v: int(0, 7) }), () => ({ c: 'aiName', name: 'KI' }), () => ({ c: 'aiInst', server: sv(), n: yes() ? int(-1, 9) : null }),
  ];
  const cmd = pick(list)() as Record<string, unknown>;
  // Now and then one value is rubbish.
  if (r() < 0.08) { const k = pick(Object.keys(cmd)); cmd[k] = pick(JUNK); }
  return cmd as never;
}

/** The next sensible step of whoever holds something or has something half finished: without it nothing big ever gets built. */
export function smartCmd(sim: Sim, pid: string, r: Dice): Cmd | null {
  const s = sim.s, pl = s.players[pid], pick = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)], at = (x: number, z: number) => { pl.x = x; pl.z = z; }, h = pl?.hold;
  if (!pl) return null;
  const bench = () => at(FIX.bench.x, FIX.bench.z + 0.9), rackAt = (id: string) => { const d = rackDef(id); if (d) at(d.x, d.z + (d.z > 4 ? -1 : 1)); }, racks = Object.keys(s.racks);
  const devs = (rack: string) => [...Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.loc.rack === rack), ...Object.values(s.switches).filter((w) => w.rack === rack)];
  if (h?.k === 'server' || h?.k === 'item') {
    const it = h.k === 'item' ? s.items[h.id] : null, kind = it?.part ? PARTS[it.part]?.kind : null;
    if (h.k === 'server' && r() < 0.35) { bench(); return { c: 'benchPlace', slot: Math.floor(r() * 3) }; }
    if (h.k === 'server' || kind === 'switch') {
      const rack = pick(racks), n = h.k === 'server' ? unitsOf(s.servers[h.id].case) : 1, used = new Set(devs(rack).flatMap((d) => { const u = 'case' in d ? (d.loc as { u: number }).u : d.u, k = 'case' in d ? unitsOf(d.case) : 1; return Array.from({ length: k }, (_, i) => u + i); }));
      const free = Array.from({ length: RACK.units - n + 1 }, (_, i) => i + 1).filter((u) => Array.from({ length: n }, (_, i) => u + i).every((x) => !used.has(x)));
      rackAt(rack); return free.length ? { c: 'rackInsert', rack, u: pick(free) } : { c: 'drop', x: pl.x, z: pl.z, r: 0 };
    }
    if (it?.kind === 'crate') return { c: 'unpack' };
    const sick = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && (v.psuBad || v.fanBad || v.disks.some((d) => d.h === 2) || v.gpuH.includes(2)));
    if (sick.length && r() < 0.7) { const v = pick(sick); rackAt((v.loc as { rack: string }).rack); return { c: 'swap', server: v.id }; }
    return { c: 'drop', x: pl.x + r() - 0.5, z: pl.z + r() - 0.5, r: 0 };
  }
  if (h?.k === 'cable') {
    const c = s.cables[h.id], from = c?.a.d ?? '', rack = from.startsWith('pdu:') ? from.slice(4) : s.switches[from]?.rack ?? ((s.servers[from]?.loc as { rack?: string })?.rack ?? pick(racks));
    if (!s.racks[rack]) return { c: 'cableCancel' };
    rackAt(rack);
    const other = pick(devs(rack));
    return { c: 'cableEnd', dev: c?.k === 'pwr' ? (from.startsWith('pdu:') ? other?.id ?? 'x' : 'pdu:' + rack) : r() < 0.4 ? 'router' : Object.values(s.switches).find((w) => w.rack === rack)?.id ?? other?.id ?? 'router' };
  }
  const onBench = Object.values(s.servers).filter((v) => v.loc.t === 'bench'), roll = r();
  if (onBench.length && roll < 0.55) {
    const v = pick(onBench); bench();
    const want: string[] = [!v.mb && 'mb', v.mb && !v.cpus.length && 'cpu', v.mb && v.ram.length < 2 && 'ram', v.disks.length < 2 && 'disk', !v.psu && 'psu', v.mb && !v.nic && 'nic', r() < 0.2 && 'gpu'].filter((x): x is string => !!x);
    if (!want.length) return r() < 0.8 ? { c: 'grab', id: v.id } : { c: 'planSave', server: v.id, name: 'P', setup: false };
    const mb = v.mb ? (PARTS[v.mb] as { socket: string; ramType: string }) : null, k = pick(want);
    const fits = PART_LIST.filter((p) => p.kind === k && s.inv[p.id] > 0 && !(k === 'cpu' && (p as { socket?: string }).socket !== mb?.socket) && !(k === 'ram' && (p as { ramType?: string }).ramType !== mb?.ramType));
    return fits.length ? { c: 'benchAdd', server: v.id, part: (k === 'psu' ? fits[fits.length - 1] : pick(fits)).id } : null;
  }
  if (roll < 0.62) { bench(); const cs = PART_LIST.filter((p) => p.kind === 'case' && s.inv[p.id] > 0); return cs.length ? { c: 'benchNew', case: pick(cs).id, slot: Math.floor(r() * 3) } : null; }
  if (roll < 0.66) { const cs = Object.keys(s.plans); bench(); return cs.length ? { c: 'planBuild', id: pick(cs), slot: 0 } : null; }
  const racked = Object.values(s.servers).filter((v) => v.loc.t === 'rack');
  if (racked.length && roll < 0.95) {
    const v = pick(racked), rack = (v.loc as { rack: string }).rack; rackAt(rack);
    const has = (k: string) => Object.values(s.cables).some((c) => c.k === k && (c.a.d === v.id || c.b?.d === v.id));
    if (!has('pwr')) return { c: 'cableStart', dev: v.id, k: 'pwr' };
    if (!has('net')) return { c: 'cableStart', dev: v.id, k: 'net' };
    if (v.pw === 'off') return r() < 0.85 ? { c: 'power', server: v.id, on: true } : { c: 'grab', id: v.id };
    if (!v.raid) return { c: 'setRaid', server: v.id, level: v.disks.length === 1 ? 'single' : 'raid1' };
    if (!v.os) return { c: 'installOs', server: v.id, os: 'linux' };
    if (!v.svc) return { c: 'installSvc', server: v.id, svc: pick(['web', 'mail', 'db', 'storage', 'backup', 'game']) };
    const free = Object.values(s.contracts).find((c) => !c.server); if (free) return { c: 'assign', contract: free.id, server: v.id };
    if (r() < 0.25) return { c: 'power', server: v.id, on: false, force: r() < 0.5 };
  }
  const off = Object.keys(s.offers); return off.length ? { c: 'accept', offer: pick(off) } : null;
}

/** Puts a player next to something, so that commands are not all refused for being too far away. */
export function wander(sim: Sim, pid: string, r: Dice) {
  const s = sim.s, pl = s.players[pid], pick = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)];
  if (!pl) return;
  const racks = Object.keys(s.racks), where = r();
  let at: { x: number; z: number } = { x: FIX.bench.x, z: FIX.bench.z + 0.9 };
  if (where < 0.55 && racks.length) { const d = rackDef(pick(racks)); if (d) at = { x: d.x, z: d.z + (r() < 0.5 ? 1 : -1) }; }
  else if (where < 0.65) { const st = SITES[pick(SITE_IDS)]; at = r() < 0.5 ? st.arrive : st.shelf ?? st.arrive; }
  else if (where < 0.75) at = { x: FIX.rampSpots[0].x + 0.6, z: FIX.rampSpots[0].z };
  sim.apply(pid, { c: 'move', x: at.x, z: at.z, yaw: 0, pitch: 0 });
  // A long way counts as walked.
  pl.x = at.x; pl.z = at.z;
}

/** What is wrong with a state, or an empty list. */
export function faultsOf(s: SimState): string[] {
  const out: string[] = [], bad = (m: string) => { if (out.length < 12) out.push(m); };
  const deep = (v: unknown, path: string, d = 0) => {
    if (typeof v === 'number') { if (!Number.isFinite(v)) bad(path + ' is ' + v); }
    else if (v && typeof v === 'object' && d < 9) for (const [k, x] of Object.entries(v)) deep(x, path + '.' + k, d + 1);
  };
  deep(s, 's');
  const units: Record<string, string[]> = {}, bench: Record<number, string> = {};
  const occupy = (rack: string, u: number, n: number, id: string) => { const l = (units[rack] ??= []); for (let i = u; i < u + n; i++) { if (i < 1 || i > RACK.units) bad(`${id} at unit ${i} of ${rack}`); if (l[i]) bad(`${id} and ${l[i]} share unit ${i} of ${rack}`); l[i] = id; } };
  for (const [id, v] of Object.entries(s.servers)) {
    if (v.id !== id) bad('server key ' + id);
    if (v.loc.t === 'rack') { if (!s.racks[v.loc.rack]) bad(`${id} in missing rack ${v.loc.rack}`); occupy(v.loc.rack, v.loc.u, unitsOf(v.case), id); }
    if (v.loc.t === 'bench') { if (bench[v.loc.slot]) bad('two servers on bench place ' + v.loc.slot); bench[v.loc.slot] = id; }
    if (v.loc.t === 'hand') { const h = s.players[v.loc.p]?.hold; if (h?.k !== 'server' || h.id !== id) bad(`${id} in the hand of ${v.loc.p}, who does not hold it`); }
    if (v.loc.t !== 'rack' && v.pw !== 'off') bad(`${id} runs outside of a rack (${v.loc.t}, ${v.pw})`);
    if (v.gpus.length !== v.gpuH.length) bad(`${id} has ${v.gpus.length} cards and ${v.gpuH.length} states`);
    for (const c of v.contracts) if (s.contracts[c] && s.contracts[c].server !== id && s.contracts[c].server2 !== id) bad(`${id} serves ${c}, which does not know it`);
    if (new Set(v.contracts).size !== v.contracts.length) bad(id + ' has a contract twice');
  }
  for (const [id, w] of Object.entries(s.switches)) { if (!s.racks[w.rack]) bad(`${id} in missing rack ${w.rack}`); occupy(w.rack, w.u, 1, id); }
  for (const [id, c] of Object.entries(s.contracts)) for (const k of ['server', 'server2'] as const) { const v = c[k]; if (v && !s.servers[v]) bad(`${id} on missing server ${v}`); }
  const there = (d: string) => d === 'router' || !!fiberSite(d) || (d.startsWith('pdu:') ? !!s.racks[d.slice(4)] : !!s.servers[d] || !!s.switches[d]), ports = new Set<string>(), fed: Record<string, number> = {};
  for (const [id, c] of Object.entries(s.cables)) {
    for (const e of [c.a, c.b]) if (e) { if (!there(e.d)) bad(`cable ${id} ends at missing ${e.d}`); const p = c.k + e.d + '#' + e.p; if (ports.has(p)) bad(`two cables in ${p}`); ports.add(p); if (c.k === 'pwr' && !e.d.startsWith('pdu:')) fed[e.d] = (fed[e.d] ?? 0) + 1; if (s.servers[e.d] && s.servers[e.d].loc.t !== 'rack') bad(`cable ${id} on ${e.d}, which is not in a rack`); }
    if (!c.b && !c.hold) bad(`cable ${id} hangs loose`);
    if (c.hold) { const h = s.players[c.hold]?.hold; if (h?.k !== 'cable' || h.id !== id) bad(`cable ${id} held by ${c.hold}, who does not know`); }
  }
  for (const [d, n] of Object.entries(fed)) if (n > 1) bad(`${d} has ${n} power cables`);
  for (const [p, n] of [...Object.entries(s.inv), ...Object.entries(s.moon.stock)]) if (!(n >= 0) || n % 1) bad(`stock of ${p} is ${n}`);
  for (const [id, it] of Object.entries(s.items)) if (it.loc.t === 'hand') { const h = s.players[it.loc.p]?.hold; if (h?.k !== 'item' || h.id !== id) bad(`item ${id} in the hand of ${it.loc.p}, who does not hold it`); }
  for (const pl of Object.values(s.players)) { const h = pl.hold; if (h && 'id' in h && !(h.k === 'server' ? s.servers[h.id] : h.k === 'item' ? s.items[h.id] : h.k === 'cable' ? s.cables[h.id] : true)) bad(`${pl.id} holds a missing ${h.k}`); }
  if (s.rep < 0 || s.rep > 100) bad('reputation ' + s.rep);
  if (Object.getPrototypeOf(s.inv) !== Object.prototype) bad('prototype');
  try { const save = JSON.parse(JSON.stringify(toSave(s, { gid: 'g', name: 'n', mode: s.mode, created: 1, updated: 1, played: 0 }))); migrate(save); } catch (e) { bad('cannot be saved: ' + (e as Error).message); }
  return out;
}

const late = () => { const s = migrate(JSON.parse(readFileSync('scripts/showcase-save.json', 'utf8'))).state; s.mode = 'endless'; s.calm = false; return s; };
/** A store with some of everything. */
const stock = (s: SimState) => { for (const p of PART_LIST) s.inv[p.id] = 6; return s; };
const rich = (o: NewGameOpts) => { const s = stock(newGame(o)); s.money = 5e7; s.research.done = RESEARCH.map((x) => x.id); return s; };
/** The games they play. */
export const GAMES: Record<string, (seed: number) => SimState> = {
  tutorial: (seed) => newGame({ mode: 'tutorial', seed }),
  career: (seed) => { const s = newGame({ mode: 'career', seed }); s.stage = 1 + (seed % 16); s.money = 200000; return stock(s); },
  endless: (seed) => stock(newGame({ mode: 'endless', seed, capital: 300000, calm: false })),
  own: (seed) => stock(newGame({ mode: 'endless', seed, own: randomScen(seed) })),
  sandbox: (seed) => stock(newGame({ mode: 'endless', seed, sandbox: true })),
  rich: (seed) => { const s = rich({ mode: 'endless', seed, calm: false }); for (const x of ROOMS) if (!x.moon || seed % 2) s.rooms[x.id].owned = true; return s; },
  late: () => { const s = late(); s.money = 5e7; for (const x of ROOMS) s.rooms[x.id].owned = true; return s; },
  watch: (seed) => newGame({ mode: 'endless', watch: true, seed }),
  call: (seed) => newGame({ mode: 'endless', seed, call: seed % 3 ? { seed, lvl: 1 + (seed % 5) } : CALLS[seed % CALLS.length].id }),
};

/** Plays a game with random commands and returns what broke: the first few troubles with the commands before them. */
export function fuzz(game: string, seed: number, rounds: number, players = 1 + (seed % 3)): string[] {
  const s = GAMES[game](seed); if (seed % 2 && game !== 'watch' && game !== 'call') s.taster = { next: 0, ask: { seed: seed + 3, until: 1e9 }, cur: null, l: [] };
  const sim = new Sim(s), r = dice(seed * 77 + game.length), last: string[] = [], every = game === 'late' ? 90 : 12;
  sim.emit = () => {};
  // apply() turns an exception into a plain «no»: look underneath, a command must not throw at all.
  const inner = sim as unknown as { exec: (p: unknown, c: Cmd) => string | void }, exec = inner.exec.bind(sim); let threw: Error | null = null;
  inner.exec = (p, c) => { try { return exec(p, c); } catch (e) { threw = e as Error; throw e; } };
  for (let i = 1; i <= players; i++) sim.addPlayer('p' + i, 'P' + i);
  const report = (m: string) => [`${game} seed ${seed}: ${m}`, ...last.slice(-6).map((x) => '    ' + x)];
  for (let n = 0; n < rounds; n++) {
    const pid = 'p' + (1 + Math.floor(r() * players));
    const smart = r() < 0.55 ? smartCmd(sim, pid, r) : null;
    if (!smart && r() < 0.6) wander(sim, pid, r);
    const cmd = smart ?? randomCmd(s, r); last.push(pid + ' ' + JSON.stringify(cmd, (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v === undefined ? 'undefined' : v)));
    sim.apply(pid, cmd);
    if (threw) return report('command threw ' + (threw as Error).message + ' ' + ((threw as Error).stack ?? '').split('\n')[1]);
    try { const k = r() < 0.03 ? 240 : r() < 0.3 ? 8 : 1; for (let i = 0; i < k; i++) sim.step(0.25); } catch (e) { return report('step threw ' + (e as Error).message + ' ' + ((e as Error).stack ?? '').split('\n')[1]); }
    // Somebody leaves with full hands, and comes back.
    if (players > 1 && r() < 0.004) { sim.removePlayer?.(pid); sim.addPlayer(pid, pid); }
    if (n % every === 0 || n === rounds - 1) { const f = faultsOf(s); if (f.length) return report(f.join('; ')); }
  }
  return [];
}
