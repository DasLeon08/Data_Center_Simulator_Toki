import { describe, expect, it } from 'vitest';
import { canInstall, postCheck, raidAlive, raidInfo, referenceBuild, specs, unmet } from '../src/index';
import { setup } from './helpers';

describe('compatibility and power-on self-test', () => {
  it('a correct build passes the POST', () => {
    const t = setup();
    const id = t.build();
    expect(postCheck(t.s.servers[id])).toEqual({ errors: [], warnings: [] });
    t.cmd({ c: 'benchTest', server: id });
    expect(t.s.stats.built).toBe(1);
    expect(t.s.ach).toContain('first-server');
  });

  it('reports a CPU with the wrong socket', () => {
    const t = setup();
    const id = t.build({ cpus: ['cpu_a16'], psu: 'psu550' });
    expect(postCheck(t.s.servers[id]).errors).toContain('cpu_socket');
  });

  it('reports memory of the wrong type', () => {
    const t = setup();
    const id = t.build({ ram: ['ram5_32'] });
    expect(postCheck(t.s.servers[id]).errors).toContain('ram_type');
  });

  it('reports missing parts', () => {
    const t = setup();
    const id = t.build({ cpus: [], ram: [], psu: null, nic: null, disks: [] });
    const r = postCheck(t.s.servers[id]);
    expect(r.errors).toEqual(expect.arrayContaining(['no_psu', 'no_cpu', 'no_ram']));
    expect(r.warnings).toEqual(expect.arrayContaining(['no_disk', 'no_nic']));
  });

  it('reports a power supply that is too weak for the parts', () => {
    const t = setup();
    const id = t.build({ case: 'case2u', mb: 'mb_b2', cpus: ['cpu_a32', 'cpu_a32'], ram: ['ram5_32'], psu: 'psu300' });
    const sv = t.s.servers[id];
    expect(specs(sv).peak).toBeGreaterThan(300);
    expect(postCheck(sv).errors).toContain('psu_weak');
  });

  it('a dual-socket board does not fit a 1U case', () => {
    const t = setup();
    const id = t.build({ case: 'case1u', mb: 'mb_b2', cpus: ['cpu_a16'], ram: ['ram5_32'], psu: 'psu550' });
    expect(postCheck(t.s.servers[id]).errors).toContain('mb_case');
  });

  it('a failed build is counted and unlocks the "learn from mistakes" achievement', () => {
    const t = setup();
    const id = t.build({ ram: ['ram5_32'] });
    t.cmd({ c: 'benchTest', server: id });
    expect(t.s.servers[id].post).toContain('ram_type');
    expect(t.s.stats.built).toBe(0);
    expect(t.s.ach).toContain('boot-fail');
  });

  it('slots are limited: memory, CPU sockets, disk bays and NVMe slots', () => {
    const t = setup();
    const id = t.build({ ram: ['ram4_8', 'ram4_8', 'ram4_8', 'ram4_8'], disks: ['hdd2', 'hdd2', 'hdd2', 'hdd2'] });
    const sv = t.s.servers[id];
    expect(canInstall(sv, 'ram4_8')).toBe('ram_slots');
    expect(canInstall(sv, 'cpu_v4')).toBe('cpu_slots');
    expect(canInstall(sv, 'hdd2')).toBe('bays_full');
    expect(canInstall(sv, 'nvme1')).toBe('nvme_slots');
    expect(canInstall(sv, 'mb_a1')).toBe('has_mb');
    t.s.inv.ram4_8 = 1;
    expect(t.cmd({ c: 'benchAdd', server: id, part: 'ram4_8' })).toBe(false);
    expect(sv.ram.length).toBe(4);
  });

  it('parts need a mainboard first', () => {
    const t = setup();
    t.s.inv.case1u = 1;
    t.cmd({ c: 'benchNew', case: 'case1u', slot: 0 });
    const sv = Object.values(t.s.servers)[0];
    expect(canInstall(sv, 'cpu_v4')).toBe('need_mb');
    expect(canInstall(sv, 'hdd2')).toBeNull();
  });

  it('removing parts puts them back into the store', () => {
    const t = setup();
    const id = t.build();
    t.cmd({ c: 'benchRemove', server: id, kind: 'mb', i: 0 });
    expect(t.s.inv.mb_a1).toBe(1);
    expect(t.s.inv.cpu_v4).toBe(1);
    expect(t.s.inv.ram4_8).toBe(1);
    t.cmd({ c: 'scrap', server: id });
    expect(t.s.servers[id]).toBeUndefined();
    expect(t.s.inv.case1u).toBe(1);
    expect(t.s.inv.hdd2).toBe(2);
  });

  it('a server that fails the POST does not boot in the rack and says why', () => {
    const t = setup();
    const id = t.build({ cpus: ['cpu_a16'], psu: 'psu550' });
    t.rackIt(id);
    t.cmd({ c: 'power', server: id, on: true });
    t.run(15);
    expect(t.s.servers[id].pw).toBe('fail');
    expect(t.s.servers[id].post).toContain('cpu_socket');
  });
});

describe('RAID', () => {
  it('computes capacity and fault tolerance', () => {
    expect(raidInfo('single', [4])).toMatchObject({ valid: true, tb: 4, tol: 0 });
    expect(raidInfo('raid0', [2, 2, 2, 2])).toMatchObject({ valid: true, tb: 8, tol: 0 });
    expect(raidInfo('raid1', [2, 2])).toMatchObject({ valid: true, tb: 2, tol: 1 });
    expect(raidInfo('raid5', [8, 8, 8, 8])).toMatchObject({ valid: true, tb: 24, tol: 1 });
    expect(raidInfo('raid10', [8, 8, 8, 8])).toMatchObject({ valid: true, tb: 16, tol: 1 });
    // The smallest disk sets the size of every member.
    expect(raidInfo('raid5', [2, 8, 8]).tb).toBe(4);
  });

  it('rejects arrays with too few disks', () => {
    expect(raidInfo('raid1', [2]).valid).toBe(false);
    expect(raidInfo('raid5', [2, 2]).valid).toBe(false);
    expect(raidInfo('raid10', [2, 2, 2]).valid).toBe(false);
    expect(raidInfo('raid10', [2, 2, 2, 2, 2]).valid).toBe(false);
    expect(raidInfo('single', [2, 2]).valid).toBe(false);
  });

  it('knows which failures an array survives', () => {
    const d = (...h: number[]) => h.map((x) => ({ p: 'hdd2', h: x as 0 | 2 }));
    expect(raidAlive('raid0', d(0, 2))).toBe(false);
    expect(raidAlive('raid1', d(0, 2))).toBe(true);
    expect(raidAlive('raid1', d(2, 2))).toBe(false);
    expect(raidAlive('raid5', d(0, 2, 0))).toBe(true);
    expect(raidAlive('raid5', d(2, 2, 0))).toBe(false);
    // RAID 10: one disk per mirror pair may fail, both of one pair may not.
    expect(raidAlive('raid10', d(2, 0, 0, 2))).toBe(true);
    expect(raidAlive('raid10', d(2, 2, 0, 0))).toBe(false);
  });

  it('RAID 1 keeps the service running when a disk fails, a hot swap rebuilds it', () => {
    const t = setup();
    const id = t.server({}, 'raid1');
    const cid = t.contract(id);
    t.run(5);
    expect(t.s.contracts[cid].up).toBe(true);
    t.sim.spawnIncident('disk', id, 10);
    expect(t.s.servers[id].disks.some((d) => d.h === 1)).toBe(true);
    t.run(12);
    const sv = t.s.servers[id];
    expect(sv.disks.filter((d) => d.h === 2).length).toBe(1);
    expect(sv.lost).toBe(false);
    expect(t.s.contracts[cid].up).toBe(true);
    // Swap the failed disk while the server runs.
    t.s.inv.hdd2 = 1;
    expect(t.cmd({ c: 'take', part: 'hdd2' })).toBe(true);
    expect(t.cmd({ c: 'swap', server: id })).toBe(true);
    expect(sv.disks.some((d) => d.h === 3)).toBe(true);
    expect(t.s.stats.swaps).toBe(1);
    t.run(60);
    expect(sv.disks.every((d) => d.h === 0)).toBe(true);
    expect(t.s.contracts[cid].D).toBeLessThan(1);
  });

  it('RAID 0 loses the data when a disk fails', () => {
    const t = setup();
    const id = t.server({}, 'raid0');
    const cid = t.contract(id);
    t.run(5);
    t.sim.spawnIncident('disk', id, 5);
    t.run(8);
    const sv = t.s.servers[id];
    expect(sv.lost).toBe(true);
    expect(sv.os).toBeNull();
    expect(t.s.contracts[cid].up).toBe(false);
    expect(t.toasts()).toContain('t.dataLost');
  });

  it('a second failure during the rebuild destroys a RAID 5', () => {
    const t = setup();
    t.s.research.done.push('raid5');
    const id = t.server({ disks: ['hdd2', 'hdd2', 'hdd2'] }, 'raid5');
    const sv = t.s.servers[id];
    expect(specs(sv)).toMatchObject({ tb: 4, tol: 1 });
    sv.disks[0].h = 2;
    t.s.inv.hdd2 = 1;
    t.cmd({ c: 'take', part: 'hdd2' });
    t.cmd({ c: 'swap', server: id });
    expect(sv.disks[0].h).toBe(3);
    sv.disks[1].h = 2;
    t.sim.spawnIncident('disk', id, 1);
    t.run(3);
    expect(sv.lost).toBe(true);
  });

  it('RAID 5 and 10 need research, changing the level wipes the system', () => {
    const t = setup();
    const id = t.server({ disks: ['hdd2', 'hdd2', 'hdd2', 'hdd2'] }, 'raid1');
    expect(t.cmd({ c: 'setRaid', server: id, level: 'raid10' })).toBe(false);
    t.s.research.done.push('raid5');
    expect(t.cmd({ c: 'setRaid', server: id, level: 'raid10' })).toBe(true);
    t.run(10);
    const sv = t.s.servers[id];
    expect(sv.raid).toBe('raid10');
    expect(sv.os).toBeNull();
    expect(specs(sv).tb).toBe(4);
  });
});

describe('requirements', () => {
  it('lists what a server lacks for a contract', () => {
    const t = setup();
    const id = t.server({}, 'raid0', 'web');
    const sv = t.s.servers[id];
    expect(unmet(sv, { svc: 'web', cores: 4, ram: 8 })).toEqual([]);
    expect(unmet(sv, { svc: 'db', cores: 8, ram: 16, tol: 1, tier: 2, tb: 10, nic: 10000, os: 'windows' })).toEqual(['svc', 'os', 'cores', 'ram', 'tb', 'tier', 'tol', 'nic']);
  });

  it('finds a reference build only when the parts are researched', () => {
    expect(referenceBuild({ svc: 'web', cores: 4, ram: 8 }, [])).not.toBeNull();
    expect(referenceBuild({ svc: 'db', cores: 4, ram: 16, tier: 2, tb: 1 }, [])).toBeNull();
    expect(referenceBuild({ svc: 'db', cores: 4, ram: 16, tier: 2, tb: 1 }, ['ssd'])).not.toBeNull();
    expect(referenceBuild({ svc: 'web', cores: 64, ram: 256 }, ['cpu12', 'ram32', 'platform2'])).toBeNull();
    expect(referenceBuild({ svc: 'web', cores: 64, ram: 256 }, ['cpu12', 'ram32', 'platform2', 'dual'])).not.toBeNull();
  });
});
