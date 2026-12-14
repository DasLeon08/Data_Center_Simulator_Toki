// The scene behind the title screen: a data center in full operation, with technicians on their rounds.
// It is only looked at, never simulated or saved.
import { RACK, ROOMS as ALL_ROOMS, newGame, rackDef, workSpot, rackId, type Server, type SimState } from '@dcs/shared';

/** The title screen shows the headquarters only. */
const ROOMS = ALL_ROOMS.filter((r) => r.site === 'hq');

/** Rounds through the aisles of the hall and the rooms, as corner points in metres. */
const ROUNDS: [number, number][][] = [
  [[14.2, 11.6], [21.6, 11.6], [21.6, 12.4], [14.2, 12.4]],
  [[22.5, 17.3], [15.2, 17.3], [15.2, 16.7], [22.5, 16.7]],
  [[9.4, 2.6], [12.6, 2.6], [12.6, 4.6], [9.4, 4.6]],
];

export function demoState(): SimState {
  const s = newGame({ mode: 'endless', diff: 0, capital: 0, seed: 7 });
  s.switches = {}; s.cables = {}; s.racks = {}; s.items = {}; s.players = {};
  for (const r of ROOMS) s.rooms[r.id].owned = true;
  s.power.hq.ups = 1;
  ROUNDS.forEach((_, i) => { s.players['demo' + i] = { id: 'demo' + i, name: '', col: i, x: 0, z: 0, yaw: 0, pitch: 0, on: true, hold: null }; });
  let seed = 12345, n = 0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cable = (k: 'pwr' | 'net', a: string, ap: number, b: string, bp: number) => { const id = 'c' + n++; s.cables[id] = { id, k, a: { d: a, p: ap }, b: { d: b, p: bp }, hold: null }; };
  let core = '';
  for (const room of ROOMS) {
    room.slots.forEach((_, i) => {
      // The small rooms are only partly filled.
      if (room.id !== 'hall' && rnd() < 0.3) return;
      const rk = rackId(room.id, i);
      s.racks[rk] = { id: rk, room: room.id, slot: i, pdu: 0, trip: false, ov: 0, load: 0 };
      const sw = 'w' + n++;
      s.switches[sw] = { id: sw, model: 'sw24x', rack: rk, u: RACK.units, hasPw: true, up: true };
      if (core && room.id === 'hall') cable('net', sw, 23, core, 1 + (i % 20)); else if (room.id === 'hall') core = sw;
      let u = 1, port = 0;
      while (u < RACK.units - 1) {
        const size = rnd() < 0.5 ? 2 : rnd() < 0.6 ? 1 : 4;
        if (u + size > RACK.units) break;
        if (rnd() < 0.82) {
          const id = 's' + n++;
          const sv: Server = {
            id, name: id, loc: { t: 'rack', rack: rk, u }, case: size === 1 ? 'case1u' : size === 2 ? 'case2u' : 'case4u', mb: null, cpus: [], ram: [], disks: [], psu: null, nic: null, gpus: [], gpuH: [], inst: null,
            psuBad: 0, psuWarn: rnd() < 0.03, fanBad: false, fanWarn: false, pw: 'on', t: 0, post: [], warn: [], okOnce: true, raid: null, lost: false, os: null, svc: null, job: null, contracts: [],
            thr: false, dirty: false, hasPw: true, online: true, q: rnd() < 0.8 ? 1 : 0, draw: 200, temp: 24, nf: 1,
          };
          s.servers[id] = sv;
          cable('pwr', id, 0, 'pdu:' + rk, port);
          cable('net', id, 0, sw, port % 22);
          port++;
        }
        u += size;
      }
    });
  }
  // A service robot at work on a rack in the middle of the hall.
  let best: { rk: string; x: number; z: number; d: number } | null = null;
  for (const rk of Object.keys(s.racks)) {
    const w = workSpot(rk);
    if (!w || !rk.startsWith('hall')) continue;
    const d = Math.hypot(w.x - 22.6, w.z - 12.3);
    if (!best || d < best.d) best = { rk, x: w.x, z: w.z, d };
  }
  if (best) {
    // It faces the rack it works on.
    const rackZ = rackDef(best.rk)?.z ?? best.z;
    s.robots.demo = { id: 'demo', name: 'R-1', site: 'hq', bay: 0, x: best.x, z: best.z, f: rackZ < best.z ? 2 : 0, on: true, task: { k: 'disk', server: '', i: 0, ph: 'work', t: 1 }, part: null, path: [] };
  }
  demoWalk(s, 0);
  return s;
}

/** Moves the technicians along their rounds. They stop for a moment at every corner, as if checking a rack. */
export function demoWalk(s: SimState, now: number) {
  ROUNDS.forEach((pts, i) => {
    const p = s.players['demo' + i];
    if (!p) return;
    const SPEED = 1.5, PAUSE = 2.5;
    const legs = pts.map((a, k) => { const b = pts[(k + 1) % pts.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) / SPEED + PAUSE; });
    let t = (now + i * 7.3) % legs.reduce((a, b) => a + b, 0);
    for (let k = 0; k < pts.length; k++) {
      if (t >= legs[k]) { t -= legs[k]; continue; }
      const a = pts[k], b = pts[(k + 1) % pts.length], f = Math.min(1, t / (legs[k] - PAUSE));
      p.x = a[0] + (b[0] - a[0]) * f; p.z = a[1] + (b[1] - a[1]) * f;
      // While walking they look ahead; at a corner they turn to the racks.
      p.yaw = f < 1 ? Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) : i === 1 ? Math.PI : 0;
      return;
    }
  });
}
