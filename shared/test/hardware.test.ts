import { describe, expect, it } from 'vitest';
import { PARTS, RESEARCH_BY_ID, partOf, referenceBuild, specs, unmetShared, type Req } from '../src/index';
import { setup } from './helpers';

const ALL = ['platform2', 'cpu12', 'ram32', 'dual', 'arm', 'arm2', 'chassis4u', 'hddBig', 'jbod', 'net10', 'net25', 'net100', 'raid5', 'ssd', 'nvme', 'psuR'];

describe('new hardware', () => {
  it('every new part has its research', () => {
    for (const id of ['mb_r1', 'mb_r2', 'cpu_r48', 'cpu_r96', 'case4j', 'hdd24', 'hdd24e', 'nic100', 'sw32h']) {
      expect(PARTS[id], id).toBeTruthy();
      expect(RESEARCH_BY_ID[PARTS[id].research!], id).toBeTruthy();
    }
  });

  it('ARM gives many cores for little power, but no Windows', () => {
    const t = setup({ capital: 200_000 });
    t.s.research.done.push(...ALL);
    const arm = t.build({ case: 'case1u', mb: 'mb_r2', cpus: ['cpu_r96', 'cpu_r96'], ram: ['ram5_64', 'ram5_64'], disks: ['ssd2', 'ssd2'], psu: 'psu800', nic: 'nic10' });
    const x86 = t.build({ case: 'case2u', mb: 'mb_b2', cpus: ['cpu_a64', 'cpu_a64'], ram: ['ram5_64', 'ram5_64'], disks: ['ssd2', 'ssd2'], psu: 'psu1200', nic: 'nic10' });
    const a = specs(t.s.servers[arm]), b = specs(t.s.servers[x86]);
    expect(a.cores).toBe(192);
    expect(b.cores).toBe(128);
    expect(a.peak).toBeLessThan(b.peak * 0.7);
    expect(a.ghz).toBeLessThan(4);
    // A Windows customer never gets an ARM reference build; a big Linux one does.
    const win: Req = { svc: 'web', cores: 48, ram: 64, os: 'windows' };
    expect(partOf(referenceBuild(win, t.s.research.done)!.mb, 'mb')!.socket).not.toBe('ARM1');
    const lin: Req = { svc: 'web', cores: 48, ram: 64 };
    expect(partOf(referenceBuild(lin, t.s.research.done)!.mb, 'mb')!.socket).toBe('ARM1');
    // Installing Windows on it is refused.
    t.rackIt(arm, 1);
    t.cmd({ c: 'power', server: arm, on: true });
    t.run(15);
    t.cmd({ c: 'setRaid', server: arm, level: 'raid1' });
    t.run(10);
    expect(t.cmd({ c: 'installOs', server: arm, os: 'windows' })).toBe(false);
    expect(t.events.some((e) => e.e === 'toast' && e.key === 'r.arm_windows')).toBe(true);
    expect(t.cmd({ c: 'installOs', server: arm, os: 'linux' })).toBe(true);
  });

  it('a storage array holds several big storage customers', () => {
    const t = setup({ capital: 500_000 });
    t.s.research.done.push(...ALL);
    const id = t.build({ case: 'case4j', mb: 'mb_b1', cpus: ['cpu_a16'], ram: ['ram5_64'], disks: Array(40).fill('hdd24'), psu: 'psu1200', nic: 'nic25' });
    const sv = t.s.servers[id];
    expect(sv.disks).toHaveLength(40);
    sv.raid = 'raid5';
    const sp = specs(sv);
    expect(sp.tb).toBeGreaterThan(900);
    sv.svc = 'storage';
    const big: Req = { svc: 'storage', cores: 4, ram: 8, tb: 300 };
    expect(unmetShared(sv, big, [big, big])).toEqual([]);
    expect(unmetShared(sv, big, [big, big, big])).toContain('used_tb');
  });
});
