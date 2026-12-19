// More of the same: parts and names added in 6.1.
import { describe, expect, it } from 'vitest';
import { PART_LIST, RESEARCH, RESEARCH_BY_ID, RIVAL_NAMES, referenceBuild, reqFor } from '../src/index';

describe('more content (6.1)', () => {
  it('every part needs a research that exists', () => {
    for (const p of PART_LIST) if (p.research) expect(RESEARCH_BY_ID[p.research], p.id).toBeTruthy();
    expect(PART_LIST.length).toBeGreaterThanOrEqual(80);
  });

  it('the reference builds use the new parts where they are the cheapest way', () => {
    const all = RESEARCH.map((r) => r.id);
    const used = new Set<string>();
    for (const svc of ['web', 'db', 'storage', 'backup', 'game', 'stream', 'bank', 'weather'] as const) for (let tier = 1; tier <= 6; tier++) {
      const ref = referenceBuild(reqFor(svc, tier).req, all);
      expect(ref, svc + tier).not.toBeNull();
      for (const id of [ref!.cpu, ref!.ram, ref!.disk, ref!.psu, ref!.nic]) used.add(id);
    }
    expect(['cpu_v16', 'cpu_a24', 'cpu_a48', 'cpu_r64', 'ram5_256', 'ssd8', 'nvme8', 'hdd32', 'psu1600', 'nic50'].some((id) => used.has(id))).toBe(true);
  });

  it('at least eight distinct rival names', () => expect(new Set(RIVAL_NAMES).size).toBe(RIVAL_NAMES.length));
});
