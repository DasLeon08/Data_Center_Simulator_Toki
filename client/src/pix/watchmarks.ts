// Where hands are needed in a storm watch: racks with servers that are off or broken, a dead cooling unit, a burglar.
// The picture shows an arrow at its edge to those outside of it.
import { ROOM, type SimState } from '@dcs/shared';
import { rackRect, wx, wy } from './geo';

export function watchMarks(s: SimState): { x: number; y: number }[] {
  if (s.watch?.phase === 'over') return [];
  const out: { x: number; y: number }[] = [], racks = new Set<string>();
  for (const v of Object.values(s.servers)) {
    if (v.loc.t !== 'rack' || racks.has(v.loc.rack)) continue;
    // Without power there is nothing to do at a rack that is dark, but what is broken can be swapped.
    if (!(v.pw === 'off' && v.hasPw) && !v.psuBad && !v.fanBad && !v.enc && !v.disks.some((d) => d.h === 2)) continue;
    racks.add(v.loc.rack);
    const r = rackRect(v.loc.rack);
    if (r) out.push({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  }
  for (const r of Object.values(s.rooms)) if (r.owned && r.coolBad === 2) { const c = ROOM[r.id].coolers[0]; if (c) out.push({ x: wx(c.x), y: wy(c.z) }); }
  if (s.intruder) out.push({ x: wx(s.intruder.x), y: wy(s.intruder.z) });
  return out;
}
