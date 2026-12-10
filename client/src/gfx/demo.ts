// The scene behind the title screen: a data center in full operation. It is only looked at, never simulated or saved.
import { RACK, ROOMS, newGame, rackId, type Server, type SimState } from '@dcs/shared';

export function demoState(): SimState {
  const s = newGame({ mode: 'endless', diff: 0, capital: 0, seed: 7 });
  s.switches = {}; s.cables = {}; s.racks = {}; s.items = {};
  for (const r of ROOMS) s.rooms[r.id].owned = true;
  s.infra.ups = 1;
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
            id, name: id, loc: { t: 'rack', rack: rk, u }, case: size === 1 ? 'case1u' : size === 2 ? 'case2u' : 'case4u', mb: null, cpus: [], ram: [], disks: [], psu: null, nic: null,
            psuBad: 0, psuWarn: rnd() < 0.03, fanBad: false, fanWarn: false, pw: 'on', t: 0, post: [], warn: [], okOnce: true, raid: null, lost: false, os: null, svc: null, job: null, contract: null,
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
  return s;
}
