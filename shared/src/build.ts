// Server hardware rules: compatibility, power-on self-test, RAID maths and derived specs.
import { AI_VERSIONS, C, OS_LIST, PARTS, partOf } from './catalog';
import type { DiskInst, GpuPart, Part, RaidLevel, Req, Server } from './types';

export const RAID_LEVELS: RaidLevel[] = ['single', 'raid0', 'raid1', 'raid5', 'raid10'];

/** Capacity and fault tolerance of an array built from disks of the given sizes (TB). */
export function raidInfo(level: RaidLevel, sizes: number[]): { valid: boolean; tb: number; tol: number; min: number } {
  const n = sizes.length;
  const s = n ? Math.min(...sizes) : 0;
  switch (level) {
    case 'single': return { valid: n === 1, tb: s, tol: 0, min: 1 };
    case 'raid0': return { valid: n >= 2, tb: n * s, tol: 0, min: 2 };
    case 'raid1': return { valid: n >= 2, tb: s, tol: Math.max(0, n - 1), min: 2 };
    case 'raid5': return { valid: n >= 3, tb: (n - 1) * s, tol: 1, min: 3 };
    case 'raid10': return { valid: n >= 4 && n % 2 === 0, tb: (n / 2) * s, tol: 1, min: 4 };
  }
}

const bad = (d: DiskInst) => d.h === 2 || d.h === 3;

/** Does the array still hold its data with the given disk states? */
export function raidAlive(level: RaidLevel, disks: DiskInst[]): boolean {
  const nBad = disks.filter(bad).length;
  switch (level) {
    case 'single':
    case 'raid0': return nBad === 0;
    case 'raid1': return nBad < disks.length;
    case 'raid5': return nBad <= 1;
    case 'raid10':
      for (let i = 0; i + 1 < disks.length; i += 2) if (bad(disks[i]) && bad(disks[i + 1])) return false;
      return true;
  }
}

export type RaidState = 'none' | 'ok' | 'degraded' | 'rebuild' | 'lost';
export function raidState(sv: Server): RaidState {
  if (!sv.raid) return 'none';
  if (sv.lost) return 'lost';
  if (sv.disks.some((d) => d.h === 3)) return 'rebuild';
  if (sv.disks.some((d) => d.h === 2)) return 'degraded';
  return 'ok';
}

const DISK_TIER = { hdd: 1, ssd: 2, nvme: 3 } as const;

export interface Specs {
  units: number;
  cores: number;
  ghz: number;
  ram: number;
  rawTb: number;
  tb: number;
  tier: number;
  tol: number;
  nic: number;
  peak: number;
  psuCap: number;
  bays: number;
  bayUsed: number;
  nvmeUsed: number;
  /** Working graphics cards: how many, how many fit, their memory (GB) and compute (TFLOPS) together. */
  gpus: number;
  gpuSlots: number;
  vram: number;
  tf: number;
}

/** Graphics cards a server takes: what the mainboard offers, and at most one per rack unit of the case (a GPU case holds more). */
export function gpuSlots(sv: Server): number {
  const mb = partOf(sv.mb, 'mb'), cs = partOf(sv.case, 'case');
  return Math.min(mb?.gpuSlots ?? 0, cs?.gpuMax ?? cs?.u ?? 0);
}

/** Instances of an AI version that fit on a server: each needs its memory on one card and its share of the card's compute. */
export function aiFit(sv: Server, v: number): number {
  const ver = AI_VERSIONS[v - 1];
  if (!ver) return 0;
  let n = 0;
  // An inference card runs quantized models: they take half the memory.
  for (const g of liveGpus(sv)) n += Math.min(Math.floor((g.inf ? g.vram * 2 : g.vram) / ver.vram), Math.floor(g.tf / ver.tfInst));
  return n;
}

/** Compute of the cards that can train an AI version: each needs room for the whole model. */
export function trainTf(sv: Server, v: number): number {
  const ver = AI_VERSIONS[v - 1];
  if (!ver) return 0;
  return liveGpus(sv).reduce((a, g) => a + (g.vram >= ver.vram ? cardTf(g) : 0), 0);
}

/** What a card brings to training: an inference card only a quarter of its compute. */
export function cardTf(g: GpuPart): number {
  return g.inf ? g.tf * C.INF_TRAIN : g.tf;
}

/** The graphics cards of a server that work (a failed one does nothing until it is swapped). */
export function liveGpus(sv: Server): GpuPart[] {
  return (sv.gpus ?? []).flatMap((id, i) => { const g = partOf(id, 'gpu'); return g && sv.gpuH?.[i] !== 2 ? [g] : []; });
}

export function specs(sv: Server): Specs {
  const cs = partOf(sv.case, 'case');
  const cpus = sv.cpus.map((c) => partOf(c, 'cpu')!).filter(Boolean);
  const rams = sv.ram.map((r) => partOf(r, 'ram')!).filter(Boolean);
  const disks = sv.disks.map((d) => partOf(d.p, 'disk')!).filter(Boolean);
  const gpus = (sv.gpus ?? []).map((g) => partOf(g, 'gpu')!).filter(Boolean);
  const live = liveGpus(sv);
  const sizes = disks.map((d) => d.tb);
  const info = sv.raid ? raidInfo(sv.raid, sizes) : null;
  let peak = (cs?.watts ?? 0) + (partOf(sv.mb, 'mb')?.watts ?? 0) + (partOf(sv.nic, 'nic')?.watts ?? 0);
  for (const p of [...cpus, ...rams, ...disks, ...gpus] as Part[]) peak += p.watts;
  return {
    units: cs?.u ?? 1,
    cores: cpus.reduce((a, c) => a + c.cores, 0),
    ghz: cpus.length ? Math.min(...cpus.map((c) => c.ghz)) : 0,
    ram: rams.reduce((a, r) => a + r.gb, 0),
    rawTb: sizes.reduce((a, b) => a + b, 0),
    tb: info && info.valid ? info.tb : 0,
    tier: disks.length ? Math.min(...disks.map((d) => DISK_TIER[d.dtype])) : 0,
    tol: info && info.valid ? info.tol : 0,
    nic: partOf(sv.nic, 'nic')?.mbps ?? 0,
    peak,
    psuCap: partOf(sv.psu, 'psu')?.cap ?? 0,
    bays: cs?.bays ?? 0,
    bayUsed: disks.filter((d) => d.dtype !== 'nvme').length,
    nvmeUsed: disks.filter((d) => d.dtype === 'nvme').length,
    gpus: live.length,
    gpuSlots: gpuSlots(sv),
    vram: live.reduce((a, g) => a + g.vram, 0),
    tf: live.reduce((a, g) => a + g.tf, 0),
  };
}

/** Why a part cannot be installed, or null when it fits mechanically. */
export function canInstall(sv: Server, partId: string): string | null {
  const p = PARTS[partId];
  if (!p) return 'unknown';
  const mb = partOf(sv.mb, 'mb');
  const cs = partOf(sv.case, 'case');
  switch (p.kind) {
    case 'mb': return sv.mb ? 'has_mb' : null;
    case 'cpu': return !mb ? 'need_mb' : sv.cpus.length >= mb.cpuSlots ? 'cpu_slots' : null;
    case 'ram': return !mb ? 'need_mb' : sv.ram.length >= mb.ramSlots ? 'ram_slots' : null;
    case 'disk': {
      const sp = specs(sv);
      if (p.dtype === 'nvme') return !mb ? 'need_mb' : sp.nvmeUsed >= mb.nvmeSlots ? 'nvme_slots' : null;
      return sp.bayUsed >= (cs?.bays ?? 0) ? 'bays_full' : null;
    }
    case 'psu': return sv.psu ? 'has_psu' : null;
    case 'nic': return !mb ? 'need_mb' : sv.nic ? 'has_nic' : null;
    case 'gpu': return !mb ? 'need_mb' : (sv.gpus ?? []).length >= gpuSlots(sv) ? 'gpu_slots' : null;
    default: return 'not_installable';
  }
}

/** Power-on self-test. Errors stop the boot, warnings are only shown. */
export function postCheck(sv: Server): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const mb = partOf(sv.mb, 'mb');
  const cs = partOf(sv.case, 'case');
  const psu = partOf(sv.psu, 'psu');
  if (!psu) errors.push('no_psu');
  else if (sv.psuBad >= (psu.redundant ? 2 : 1)) errors.push('psu_dead');
  if (!mb) errors.push('no_mb');
  else {
    if (cs && mb.minU > cs.u) errors.push('mb_case');
    if (!sv.cpus.length) errors.push('no_cpu');
    else if (sv.cpus.some((c) => partOf(c, 'cpu')?.socket !== mb.socket)) errors.push('cpu_socket');
    else if (new Set(sv.cpus).size > 1) errors.push('cpu_mix');
    if (!sv.ram.length) errors.push('no_ram');
    else if (sv.ram.some((r) => partOf(r, 'ram')?.ramType !== mb.ramType)) errors.push('ram_type');
  }
  if (psu && specs(sv).peak > psu.cap) errors.push('psu_weak');
  if (!sv.disks.length) warnings.push('no_disk');
  if (!sv.nic) warnings.push('no_nic');
  if (sv.fanBad) warnings.push('fan_bad');
  if (psu?.redundant && sv.psuBad === 1) warnings.push('psu_degraded');
  if (sv.disks.some((d) => d.h === 2)) warnings.push('disk_bad');
  if (sv.gpuH?.some((h) => h === 2)) warnings.push('gpu_bad');
  return { errors, warnings };
}

/** Requirements of a contract the server does not meet (empty: it fits). */
export function unmet(sv: Server, req: Req): string[] {
  const sp = specs(sv);
  const out: string[] = [];
  if (sv.svc !== req.svc) out.push('svc');
  if (req.os && sv.os !== req.os) out.push('os');
  if (req.cores && sp.cores < req.cores) out.push('cores');
  if (req.ghz && sp.ghz < req.ghz) out.push('ghz');
  if (req.ram && sp.ram < req.ram) out.push('ram');
  if (req.tb && sp.tb < req.tb) out.push('tb');
  if (req.tier && sp.tier < req.tier) out.push('tier');
  if (req.tol && sp.tol < req.tol) out.push('tol');
  if (req.nic && sp.nic < req.nic) out.push('nic');
  if (req.gpus && liveGpus(sv).filter((g) => g.vram >= (req.vram ?? 0)).length < req.gpus) out.push(req.vram && sp.gpus >= req.gpus ? 'vram' : 'gpus');
  return out;
}

/** Resources the contracts of one server share; everything else each contract needs on its own. */
export const SHARED = ['cores', 'ram', 'tb', 'gpus'] as const;

/**
 * What keeps a server from serving a contract next to `others`, the contracts it serves already: first what the
 * contract alone needs (see unmet), then 'used_cores', 'used_ram' or 'used_tb' when the others take too much of it.
 */
export function unmetShared(sv: Server, req: Req, others: Req[]): string[] {
  const out = unmet(sv, req);
  if (out.length || !others.length) return out;
  const sp = specs(sv);
  for (const k of SHARED) {
    const need = req[k] ?? 0;
    if (need && others.reduce((a, r) => a + (r[k] ?? 0), 0) + need > sp[k]) out.push('used_' + k);
  }
  return out;
}

/** How much of each shared resource the given contracts take, next to what the server has. */
export function sharedUse(sv: Server, reqs: Req[]): Record<(typeof SHARED)[number], { used: number; has: number }> {
  const sp = specs(sv);
  const use = (k: (typeof SHARED)[number]) => ({ used: reqs.reduce((a, r) => a + (r[k] ?? 0), 0), has: sp[k] });
  return { cores: use('cores'), ram: use('ram'), tb: use('tb'), gpus: use('gpus') };
}

/** Electrical draw in watts for a load between 0 and 1. */
export function serverDraw(sv: Server, load: number, eff = 1): number {
  if (sv.pw === 'off') return 0;
  const peak = specs(sv).peak;
  return Math.round(peak * (0.4 + 0.6 * load) * eff);
}

export function osSupports(os: string, svc: string): boolean {
  return !!OS_LIST.find((o) => o.id === os)?.services.includes(svc as never);
}

/** Minutes a rebuild of the given disk takes. */
export function rebuildTime(partId: string): number {
  const d = partOf(partId, 'disk');
  if (!d) return 30;
  const f = d.dtype === 'hdd' ? 1 : d.dtype === 'ssd' ? 0.5 : 0.35;
  return Math.round(Math.min(240, 25 + d.tb * 9) * f);
}

// ---- What can be built with the unlocked parts (used to keep offers achievable) ----

export function unlocked(done: string[]): Part[] {
  return Object.values(PARTS).filter((p) => !p.research || done.includes(p.research));
}

export interface RefBuild { case: string; mb: string; cpu: string; cpus: number; ram: string; rams: number; disk: string; disks: number; raid: RaidLevel; nic: string; psu: string; price: number; peak: number; gpu?: string; gpuN?: number }

/** Cheapest reference build that satisfies the requirement with the researched parts, or null. With `by` 'watts' the
 *  build that draws least instead (the price only breaks ties). */
export function referenceBuild(req: Req, done: string[], by: 'price' | 'watts' = 'price'): RefBuild | null {
  const cost = (price: number, watts: number) => (by === 'watts' ? watts * 1e6 + price : price);
  const parts = unlocked(done);
  const of = <K extends Part['kind']>(k: K) => parts.filter((p) => p.kind === k) as Extract<Part, { kind: K }>[];
  const raids: RaidLevel[] = done.includes('raid5') ? RAID_LEVELS : ['single', 'raid0', 'raid1'];
  let best: RefBuild | null = null;
  const nics = of('nic').filter((n) => n.mbps >= (req.nic ?? 0)).sort((a, b) => a.price - b.price);
  if (!nics.length) return null;
  for (const cs of of('case')) for (const mb of of('mb')) {
    if (mb.minU > cs.u) continue;
    // Windows does not run on the ARM boards.
    if (req.os === 'windows' && mb.socket === 'ARM1') continue;
    // CPU: cheapest count x model reaching the cores at the needed clock.
    let cpu: { id: string; n: number; price: number; watts: number } | null = null;
    for (const c of of('cpu')) {
      if (c.socket !== mb.socket || c.ghz < (req.ghz ?? 0)) continue;
      for (let n = 1; n <= mb.cpuSlots; n++) if (c.cores * n >= (req.cores ?? 1)) {
        if (!cpu || cost(c.price * n, c.watts * n) < cost(cpu.price, cpu.watts)) cpu = { id: c.id, n, price: c.price * n, watts: c.watts * n };
        break;
      }
    }
    if (!cpu) continue;
    let ram: { id: string; n: number; price: number; watts: number } | null = null;
    for (const r of of('ram')) {
      if (r.ramType !== mb.ramType) continue;
      const n = Math.max(1, Math.ceil((req.ram ?? 1) / r.gb));
      if (n <= mb.ramSlots && (!ram || cost(r.price * n, r.watts * n) < cost(ram.price, ram.watts))) ram = { id: r.id, n, price: r.price * n, watts: r.watts * n };
    }
    if (!ram) continue;
    let disk: { id: string; n: number; raid: RaidLevel; price: number; watts: number } | null = null;
    for (const d of of('disk')) {
      if (DISK_TIER[d.dtype] < (req.tier ?? 1)) continue;
      const max = d.dtype === 'nvme' ? mb.nvmeSlots : cs.bays;
      for (const lvl of raids) for (let n = 1; n <= max; n++) {
        const info = raidInfo(lvl, Array(n).fill(d.tb));
        if (!info.valid || info.tb < (req.tb ?? 0.1) || info.tol < (req.tol ?? 0)) continue;
        if (!disk || cost(d.price * n, d.watts * n) < cost(disk.price, disk.watts)) disk = { id: d.id, n, raid: lvl, price: d.price * n, watts: d.watts * n };
        break;
      }
    }
    if (!disk) continue;
    const nic = nics[0];
    // GPU cloud: the cheapest card with enough memory, as many as asked, if board and case take them.
    let gpu: { id: string; n: number; price: number; watts: number } | null = null;
    if (req.gpus) {
      if (Math.min(mb.gpuSlots ?? 0, cs.gpuMax ?? cs.u) < req.gpus) continue;
      const g = of('gpu').filter((x) => x.vram >= (req.vram ?? 0)).sort((a, b) => a.price - b.price)[0];
      if (!g) continue;
      gpu = { id: g.id, n: req.gpus, price: g.price * req.gpus, watts: g.watts * req.gpus };
    }
    const peak = cs.watts + mb.watts + cpu.watts + ram.watts + disk.watts + nic.watts + (gpu?.watts ?? 0);
    const psu = of('psu').filter((p) => p.cap >= peak).sort((a, b) => a.price - b.price)[0];
    if (!psu) continue;
    const price = cs.price + mb.price + cpu.price + ram.price + disk.price + nic.price + psu.price + (gpu?.price ?? 0);
    if (!best || cost(price, peak) < cost(best.price, best.peak)) {
      best = { case: cs.id, mb: mb.id, cpu: cpu.id, cpus: cpu.n, ram: ram.id, rams: ram.n, disk: disk.id, disks: disk.n, raid: disk.raid, nic: nic.id, psu: psu.id, price, peak, ...(gpu ? { gpu: gpu.id, gpuN: gpu.n } : {}) };
    }
  }
  return best;
}

/** Where a spare part would go in a server (the slot; 0 for a fan or power supply), or why it does not. */
export function swapSlot(sv: Server, partId: string, at?: number): number | 'need_spare' | 'nothing_to_swap' | 'swap_type' | 'swap_small' {
  const p = PARTS[partId];
  if (!p) return 'need_spare';
  if (p.kind === 'fan') return sv.fanBad || sv.fanWarn ? 0 : 'nothing_to_swap';
  // (One that is too weak lets the self-test fail: a stronger one is the cure.)
  if (p.kind === 'psu') return sv.psuBad === 0 && !sv.psuWarn && sv.pw !== 'off' && sv.pw !== 'fail' ? 'nothing_to_swap' : 0;
  if (p.kind === 'disk') {
    let i = at ?? sv.disks.findIndex((d) => d.h === 2);
    if (i < 0) i = sv.disks.findIndex((d) => d.h === 1);
    const old = sv.disks[i], oldP = old ? partOf(old.p, 'disk') : null;
    if (!old || !oldP || old.h === 0 || old.h === 3) return 'nothing_to_swap';
    if ((p.dtype === 'nvme') !== (oldP.dtype === 'nvme')) return 'swap_type';
    return sv.raid && !sv.lost && p.tb < oldP.tb ? 'swap_small' : i;
  }
  if (p.kind === 'gpu') {
    let i = at ?? sv.gpuH.findIndex((h) => h === 2);
    if (i < 0) i = sv.gpuH.findIndex((h) => h === 1);
    return i < 0 || !sv.gpus[i] || sv.gpuH[i] === 0 ? 'nothing_to_swap' : i;
  }
  return 'need_spare';
}
/** The server among these that a spare part in the hand helps first: a broken one before a worn one, and only where it fits (a power supply also has to be strong enough). */
export function swapFor(list: Server[], partId: string): Server | undefined {
  const p = PARTS[partId], k = p?.kind;
  const fits = list.filter((v) => typeof swapSlot(v, partId) === 'number' && (p?.kind !== 'psu' || specs(v).peak <= p.cap));
  const bad = (v: Server) => (k === 'psu' ? v.psuBad > 0 || (v.pw === 'fail' && v.post.includes('psu_weak')) : k === 'fan' ? v.fanBad : k === 'disk' ? v.disks.some((d) => d.h === 2) : v.gpuH.includes(2));
  const worn = (v: Server) => (k === 'psu' ? v.psuWarn : k === 'fan' ? v.fanWarn : k === 'disk' ? v.disks.some((d) => d.h === 1) : v.gpuH.includes(1));
  return fits.find(bad) ?? fits.find(worn);
}
