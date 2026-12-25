// Parts, infrastructure levels, operating systems and services.
import type { AiSvc, CasePart, CpuPart, CustSvc, DiskPart, GpuPart, MbPart, NicPart, OsId, Part, PsuPart, RamPart, ServiceId, StaffRole, SwitchPart } from './types';

const P = <T extends Part>(p: T): T => p;

export const PART_LIST: Part[] = [
  // Cases (a fan unit is part of every case).
  P<CasePart>({ id: 'case1u', kind: 'case', name: 'RackLine 1U', price: 110, watts: 12, u: 1, bays: 4 }),
  P<CasePart>({ id: 'case2u', kind: 'case', name: 'RackLine 2U', price: 200, watts: 18, u: 2, bays: 8 }),
  P<CasePart>({ id: 'case4u', kind: 'case', name: 'StorVault 4U', price: 460, watts: 30, u: 4, bays: 24, research: 'chassis4u' }),
  P<CasePart>({ id: 'case4g', kind: 'case', name: 'HyperRack 4U GPU', price: 900, watts: 40, u: 4, bays: 8, gpuMax: 8, research: 'gpu2' }),
  // A storage array: sixty bays for big customers who share it.
  P<CasePart>({ id: 'case4j', kind: 'case', name: 'StorVault JBOD 4U', price: 1800, watts: 45, u: 4, bays: 60, research: 'jbod' }),
  // Mainboards.
  P<MbPart>({ id: 'mb_a1', kind: 'mb', name: 'Basis A1', price: 130, watts: 25, socket: 'FX1', ramType: 'DDR4', ramSlots: 4, cpuSlots: 1, nvmeSlots: 0, minU: 1 }),
  P<MbPart>({ id: 'mb_a2', kind: 'mb', name: 'Pro A2', price: 250, watts: 30, socket: 'FX1', ramType: 'DDR4', ramSlots: 8, cpuSlots: 1, nvmeSlots: 2, minU: 1, research: 'cpu12' }),
  P<MbPart>({ id: 'mb_b1', kind: 'mb', name: 'Titan B1', price: 420, watts: 40, socket: 'FX2', ramType: 'DDR5', ramSlots: 8, cpuSlots: 1, nvmeSlots: 2, minU: 1, gpuSlots: 1, research: 'platform2' }),
  P<MbPart>({ id: 'mb_b2', kind: 'mb', name: 'Titan Dual B2', price: 780, watts: 60, socket: 'FX2', ramType: 'DDR5', ramSlots: 16, cpuSlots: 2, nvmeSlots: 4, minU: 2, gpuSlots: 2, research: 'dual' }),
  P<MbPart>({ id: 'mb_g8', kind: 'mb', name: 'Tensor G8', price: 3200, watts: 90, socket: 'FX2', ramType: 'DDR5', ramSlots: 16, cpuSlots: 2, nvmeSlots: 4, minU: 4, gpuSlots: 8, research: 'gpu2' }),
  // ARM boards: many frugal cores at a lower clock, Linux only.
  P<MbPart>({ id: 'mb_r1', kind: 'mb', name: 'Arcus R1', price: 520, watts: 20, socket: 'ARM1', ramType: 'DDR5', ramSlots: 8, cpuSlots: 1, nvmeSlots: 4, minU: 1, research: 'arm' }),
  P<MbPart>({ id: 'mb_r2', kind: 'mb', name: 'Arcus Dual R2', price: 980, watts: 30, socket: 'ARM1', ramType: 'DDR5', ramSlots: 16, cpuSlots: 2, nvmeSlots: 4, minU: 1, research: 'arm2' }),
  P<MbPart>({ id: 'mb_g4', kind: 'mb', name: 'Tensor G4', price: 1500, watts: 60, socket: 'FX2', ramType: 'DDR5', ramSlots: 8, cpuSlots: 1, nvmeSlots: 2, minU: 4, gpuSlots: 4, research: 'gpu' }),
  // Processors.
  P<CpuPart>({ id: 'cpu_v4', kind: 'cpu', name: 'Vertex 4C', price: 110, watts: 65, socket: 'FX1', cores: 4, ghz: 3.4 }),
  P<CpuPart>({ id: 'cpu_v6', kind: 'cpu', name: 'Vertex 6C', price: 180, watts: 80, socket: 'FX1', cores: 6, ghz: 3.5 }),
  P<CpuPart>({ id: 'cpu_v8', kind: 'cpu', name: 'Vertex 8C', price: 240, watts: 95, socket: 'FX1', cores: 8, ghz: 3.6 }),
  P<CpuPart>({ id: 'cpu_v12', kind: 'cpu', name: 'Vertex 12C', price: 430, watts: 125, socket: 'FX1', cores: 12, ghz: 4.0, research: 'cpu12' }),
  P<CpuPart>({ id: 'cpu_v16', kind: 'cpu', name: 'Vertex 16C', price: 780, watts: 150, socket: 'FX1', cores: 16, ghz: 3.8, research: 'cpu12' }),
  P<CpuPart>({ id: 'cpu_a16', kind: 'cpu', name: 'Apex 16C', price: 900, watts: 150, socket: 'FX2', cores: 16, ghz: 4.2, research: 'platform2' }),
  P<CpuPart>({ id: 'cpu_a24', kind: 'cpu', name: 'Apex 24C', price: 1350, watts: 190, socket: 'FX2', cores: 24, ghz: 4.3, research: 'platform2' }),
  P<CpuPart>({ id: 'cpu_a32', kind: 'cpu', name: 'Apex 32C', price: 1900, watts: 225, socket: 'FX2', cores: 32, ghz: 4.4, research: 'platform2' }),
  P<CpuPart>({ id: 'cpu_a48', kind: 'cpu', name: 'Apex 48C', price: 3000, watts: 270, socket: 'FX2', cores: 48, ghz: 4.5, research: 'cpu64' }),
  P<CpuPart>({ id: 'cpu_a64', kind: 'cpu', name: 'Apex 64C', price: 4200, watts: 320, socket: 'FX2', cores: 64, ghz: 4.6, research: 'cpu64' }),
  P<CpuPart>({ id: 'cpu_r48', kind: 'cpu', name: 'Arcus 48C', price: 1600, watts: 110, socket: 'ARM1', cores: 48, ghz: 3.0, research: 'arm' }),
  P<CpuPart>({ id: 'cpu_r64', kind: 'cpu', name: 'Arcus 64C', price: 2400, watts: 140, socket: 'ARM1', cores: 64, ghz: 3.0, research: 'arm' }),
  P<CpuPart>({ id: 'cpu_r96', kind: 'cpu', name: 'Arcus 96C', price: 3900, watts: 190, socket: 'ARM1', cores: 96, ghz: 3.0, research: 'arm2' }),
  // Memory.
  P<RamPart>({ id: 'ram4_8', kind: 'ram', name: 'DDR4 8 GB', price: 35, watts: 3, ramType: 'DDR4', gb: 8 }),
  P<RamPart>({ id: 'ram4_16', kind: 'ram', name: 'DDR4 16 GB', price: 60, watts: 4, ramType: 'DDR4', gb: 16 }),
  P<RamPart>({ id: 'ram4_32', kind: 'ram', name: 'DDR4 32 GB', price: 115, watts: 5, ramType: 'DDR4', gb: 32, research: 'ram32' }),
  P<RamPart>({ id: 'ram4_64', kind: 'ram', name: 'DDR4 64 GB', price: 230, watts: 6, ramType: 'DDR4', gb: 64, research: 'ram32' }),
  P<RamPart>({ id: 'ram5_32', kind: 'ram', name: 'DDR5 32 GB', price: 150, watts: 5, ramType: 'DDR5', gb: 32, research: 'platform2' }),
  P<RamPart>({ id: 'ram5_64', kind: 'ram', name: 'DDR5 64 GB', price: 280, watts: 6, ramType: 'DDR5', gb: 64, research: 'platform2' }),
  P<RamPart>({ id: 'ram5_128', kind: 'ram', name: 'DDR5 128 GB', price: 560, watts: 8, ramType: 'DDR5', gb: 128, research: 'ram128' }),
  P<RamPart>({ id: 'ram5_256', kind: 'ram', name: 'DDR5 256 GB', price: 1200, watts: 10, ramType: 'DDR5', gb: 256, research: 'ram128' }),
  // Disks.
  P<DiskPart>({ id: 'hdd2', kind: 'disk', name: 'HDD 2 TB', price: 60, watts: 8, dtype: 'hdd', tb: 2, rel: 1.4 }),
  P<DiskPart>({ id: 'hdd4', kind: 'disk', name: 'HDD 4 TB', price: 110, watts: 8, dtype: 'hdd', tb: 4, rel: 1.2 }),
  P<DiskPart>({ id: 'hdd8', kind: 'disk', name: 'HDD 8 TB', price: 160, watts: 9, dtype: 'hdd', tb: 8, research: 'hddBig' }),
  P<DiskPart>({ id: 'hdd16', kind: 'disk', name: 'HDD 16 TB', price: 300, watts: 10, dtype: 'hdd', tb: 16, research: 'hddBig' }),
  P<DiskPart>({ id: 'hdd8e', kind: 'disk', name: 'HDD 8 TB Enterprise', price: 250, watts: 9, dtype: 'hdd', tb: 8, rel: 0.45, research: 'hddBig' }),
  P<DiskPart>({ id: 'hdd24', kind: 'disk', name: 'HDD 24 TB', price: 420, watts: 11, dtype: 'hdd', tb: 24, research: 'jbod' }),
  P<DiskPart>({ id: 'hdd32', kind: 'disk', name: 'HDD 32 TB', price: 600, watts: 12, dtype: 'hdd', tb: 32, research: 'jbod' }),
  P<DiskPart>({ id: 'hdd24e', kind: 'disk', name: 'HDD 24 TB Enterprise', price: 640, watts: 11, dtype: 'hdd', tb: 24, rel: 0.45, research: 'jbod' }),
  P<DiskPart>({ id: 'ssd05', kind: 'disk', name: 'SSD 0.5 TB', price: 70, watts: 3, dtype: 'ssd', tb: 0.5, rel: 1.3, research: 'ssd' }),
  P<DiskPart>({ id: 'ssd1', kind: 'disk', name: 'SSD 1 TB', price: 120, watts: 3, dtype: 'ssd', tb: 1, research: 'ssd' }),
  P<DiskPart>({ id: 'ssd2', kind: 'disk', name: 'SSD 2 TB', price: 190, watts: 3, dtype: 'ssd', tb: 2, research: 'ssd' }),
  P<DiskPart>({ id: 'ssd4', kind: 'disk', name: 'SSD 4 TB', price: 360, watts: 4, dtype: 'ssd', tb: 4, research: 'ssd' }),
  P<DiskPart>({ id: 'ssd8', kind: 'disk', name: 'SSD 8 TB', price: 700, watts: 5, dtype: 'ssd', tb: 8, research: 'ssd' }),
  P<DiskPart>({ id: 'ssd2e', kind: 'disk', name: 'SSD 2 TB Enterprise', price: 300, watts: 3, dtype: 'ssd', tb: 2, rel: 0.45, research: 'ssd' }),
  P<DiskPart>({ id: 'nvme1', kind: 'disk', name: 'NVMe 1 TB', price: 150, watts: 5, dtype: 'nvme', tb: 1, research: 'nvme' }),
  P<DiskPart>({ id: 'nvme4', kind: 'disk', name: 'NVMe 4 TB', price: 480, watts: 6, dtype: 'nvme', tb: 4, research: 'nvme' }),
  P<DiskPart>({ id: 'nvme8', kind: 'disk', name: 'NVMe 8 TB', price: 950, watts: 7, dtype: 'nvme', tb: 8, research: 'nvme' }),
  P<DiskPart>({ id: 'nvme4e', kind: 'disk', name: 'NVMe 4 TB Enterprise', price: 760, watts: 6, dtype: 'nvme', tb: 4, rel: 0.45, research: 'nvme' }),
  // Power supplies.
  P<PsuPart>({ id: 'psu300', kind: 'psu', name: 'PowerOne 300 W', price: 60, watts: 0, cap: 300, redundant: false, rel: 1.5 }),
  P<PsuPart>({ id: 'psu550', kind: 'psu', name: 'PowerOne 550 W', price: 110, watts: 0, cap: 550, redundant: false }),
  P<PsuPart>({ id: 'psu800', kind: 'psu', name: 'PowerOne 800 W', price: 180, watts: 0, cap: 800, redundant: false }),
  P<PsuPart>({ id: 'psu800p', kind: 'psu', name: 'Platinum 800 W', price: 340, watts: 0, cap: 800, redundant: false, rel: 0.4, research: 'psuR' }),
  P<PsuPart>({ id: 'psu1200', kind: 'psu', name: 'PowerOne 1200 W', price: 300, watts: 0, cap: 1200, redundant: false, research: 'platform2' }),
  P<PsuPart>({ id: 'psu1600', kind: 'psu', name: 'PowerOne 1600 W', price: 420, watts: 0, cap: 1600, redundant: false, research: 'platform2' }),
  P<PsuPart>({ id: 'psu1600r', kind: 'psu', name: 'TwinPower 2×1600 W', price: 900, watts: 0, cap: 1600, redundant: true, research: 'dual' }),
  P<PsuPart>({ id: 'psu550r', kind: 'psu', name: 'TwinPower 2×550 W', price: 260, watts: 0, cap: 550, redundant: true, research: 'psuR' }),
  P<PsuPart>({ id: 'psu1200r', kind: 'psu', name: 'TwinPower 2×1200 W', price: 640, watts: 0, cap: 1200, redundant: true, research: 'psuR' }),
  P<PsuPart>({ id: 'psu2400', kind: 'psu', name: 'PowerOne 2400 W', price: 620, watts: 0, cap: 2400, redundant: false, research: 'gpu' }),
  P<PsuPart>({ id: 'psu6500r', kind: 'psu', name: 'TwinPower 2×6500 W', price: 4200, watts: 0, cap: 6500, redundant: true, rel: 0.7, research: 'gpu2' }),
  P<PsuPart>({ id: 'psu12kr', kind: 'psu', name: 'TwinPower 2×12000 W', price: 7800, watts: 0, cap: 12000, redundant: true, rel: 0.7, research: 'gpu4' }),
  P<PsuPart>({ id: 'psu3600r', kind: 'psu', name: 'TwinPower 2×3600 W', price: 1900, watts: 0, cap: 3600, redundant: true, research: 'gpu2' }),
  // Network cards.
  P<NicPart>({ id: 'nic1', kind: 'nic', name: 'NetCard 1 GbE', price: 40, watts: 5, mbps: 1000 }),
  P<NicPart>({ id: 'nic10', kind: 'nic', name: 'NetCard 10 GbE', price: 180, watts: 10, mbps: 10000, research: 'net10' }),
  P<NicPart>({ id: 'nic25', kind: 'nic', name: 'NetCard 25 GbE', price: 420, watts: 15, mbps: 25000, research: 'net25' }),
  P<NicPart>({ id: 'nic50', kind: 'nic', name: 'NetCard 50 GbE', price: 700, watts: 18, mbps: 50000, research: 'net25' }),
  P<NicPart>({ id: 'nic100', kind: 'nic', name: 'NetCard 100 GbE', price: 1200, watts: 22, mbps: 100000, research: 'net100' }),
  // Graphics cards for training and running the own AI.
  P<GpuPart>({ id: 'gpu16', kind: 'gpu', name: 'Vektor G16', price: 1600, watts: 75, vram: 16, tf: 30, research: 'gpu' }),
  P<GpuPart>({ id: 'gpu32', kind: 'gpu', name: 'Vektor G32', price: 3200, watts: 180, vram: 32, tf: 60, research: 'gpu' }),
  P<GpuPart>({ id: 'gpu48', kind: 'gpu', name: 'Vektor G48', price: 6000, watts: 300, vram: 48, tf: 100, research: 'gpu' }),
  P<GpuPart>({ id: 'gpu48p', kind: 'gpu', name: 'Vektor G48 Pro', price: 8400, watts: 300, vram: 48, tf: 100, rel: 0.4, research: 'gpu' }),
  P<GpuPart>({ id: 'gpu80', kind: 'gpu', name: 'Vektor X80', price: 16000, watts: 700, vram: 80, tf: 260, rel: 0.8, research: 'gpu2' }),
  P<GpuPart>({ id: 'inf48', kind: 'gpu', name: 'Lumen I48', price: 4800, watts: 120, vram: 48, tf: 200, inf: true, research: 'infcard' }),
  P<GpuPart>({ id: 'inf24', kind: 'gpu', name: 'Lumen I24', price: 2600, watts: 70, vram: 24, tf: 100, inf: true, research: 'infcard' }),
  P<GpuPart>({ id: 'gpu120', kind: 'gpu', name: 'Vektor X120', price: 30000, watts: 900, vram: 120, tf: 480, rel: 0.8, research: 'gpu3' }),
  P<GpuPart>({ id: 'gpu192', kind: 'gpu', name: 'Vektor X200', price: 52000, watts: 1200, vram: 192, tf: 800, rel: 0.7, research: 'gpu4' }),
  // Switches (rack devices, 1U).
  P<SwitchPart>({ id: 'sw8', kind: 'switch', name: 'Switch 8×1G', price: 150, watts: 20, ports: 8, mbps: 1000 }),
  P<SwitchPart>({ id: 'sw16', kind: 'switch', name: 'Switch 16×1G', price: 320, watts: 35, ports: 16, mbps: 1000 }),
  P<SwitchPart>({ id: 'sw16x', kind: 'switch', name: 'Switch 16×10G', price: 900, watts: 60, ports: 16, mbps: 10000, research: 'net10' }),
  P<SwitchPart>({ id: 'sw24x', kind: 'switch', name: 'Switch 24×10G', price: 1400, watts: 90, ports: 24, mbps: 10000, research: 'net10' }),
  P<SwitchPart>({ id: 'sw48x', kind: 'switch', name: 'Switch 48×25G', price: 3800, watts: 160, ports: 48, mbps: 25000, research: 'net25' }),
  P<SwitchPart>({ id: 'sw32h', kind: 'switch', name: 'Switch 32×100G', price: 9000, watts: 260, ports: 32, mbps: 100000, research: 'net100' }),
  // Spare fan unit.
  { id: 'fan', kind: 'fan', name: 'Fan unit', price: 25, watts: 0 },
];

/** Lookup without a prototype, so ids sent by clients can never hit inherited properties. */
export const PARTS: Record<string, Part> = Object.assign(Object.create(null), Object.fromEntries(PART_LIST.map((p) => [p.id, p])));

/** Failure factor of a part (1 when it has none). */
export const relOf = (id: string | null | undefined): number => (id ? PARTS[id]?.rel ?? 1 : 1);

export function part(id: string | null | undefined): Part | undefined {
  return id ? PARTS[id] : undefined;
}
export function partOf<K extends Part['kind']>(id: string | null | undefined, kind: K): Extract<Part, { kind: K }> | undefined {
  const p = id ? PARTS[id] : undefined;
  return p && p.kind === kind ? (p as Extract<Part, { kind: K }>) : undefined;
}

/** PDU levels: outlets and breaker rating in watts. Index 0 is level 1. */
/** PDU levels: outlets, breaker rating in watts, and the research each needs. The two last ones carry GPU racks. */
export const PDU_LEVELS: { outlets: number; cap: number; price: number; research?: string }[] = [
  { outlets: 8, cap: 1500, price: 0 },
  { outlets: 12, cap: 3200, price: 900, research: 'pdu2' },
  { outlets: 16, cap: 6500, price: 2600, research: 'pdu2' },
  { outlets: 24, cap: 12000, price: 6000, research: 'gpu' },
  { outlets: 32, cap: 30000, price: 16000, research: 'gpu2' },
  { outlets: 48, cap: 60000, price: 38000, research: 'gpu4' },
];

/** Direct liquid cooling per rack: heat it takes out (W) before it reaches the room, and price. Research 'liquid'. */
export const LIQUID_LEVELS: { cap: number; price: number; research?: string }[] = [{ cap: 0, price: 0 }, { cap: 15000, price: 8000 }, { cap: 32000, price: 20000 }, { cap: 64000, price: 45000, research: 'gpu4' }];

/** Cooling levels per room. cap in watts of heat. Index is the level. */
/** Broken parts the box under the bench holds, and what a repaired one brings. */
export const JUNK_MAX = 20, JUNK_PAY = 70;
export const COOL_LEVELS = [
  { cap: 700, price: 0 },
  { cap: 2200, price: 1200 },
  { cap: 6000, price: 4500 },
  { cap: 14000, price: 14000 },
  { cap: 32000, price: 40000 },
  { cap: 70000, price: 110000 },
];

/** UPS levels: max power (W) and energy (watt-minutes, 200 minutes at full load). Level 0: no UPS. */
export const UPS_LEVELS = [
  { cap: 0, wm: 0, price: 0 },
  { cap: 2000, wm: 400000, price: 1800 },
  { cap: 6000, wm: 1200000, price: 6500 },
  { cap: 16000, wm: 3200000, price: 22000 },
  { cap: 40000, wm: 8000000, price: 70000 },
  { cap: 100000, wm: 20000000, price: 190000 },
  { cap: 250000, wm: 50000000, price: 420000 },
  { cap: 600000, wm: 120000000, price: 950000 },
];

/** Uplink levels: bandwidth in Mbit/s, router ports, one-time price and fee per day. */
export const UPLINK_LEVELS = [
  { mbps: 200, ports: 2, price: 0, fee: 0 },
  { mbps: 1000, ports: 4, price: 1500, fee: 60 },
  { mbps: 10000, ports: 6, price: 9000, fee: 260 },
  { mbps: 40000, ports: 8, price: 35000, fee: 700 },
  { mbps: 100000, ports: 12, price: 90000, fee: 1500 },
];

/** Fiber to the second data center: bandwidth, ports of the panel there, one-time price and fee per day. Level 1 comes with the site. */
export const FIBER_LEVELS = [
  { mbps: 0, ports: 0, price: 0, fee: 0 },
  { mbps: 1000, ports: 4, price: 0, fee: 300 },
  { mbps: 10000, ports: 8, price: 20000, fee: 900 },
  { mbps: 40000, ports: 12, price: 60000, fee: 2000 },
];
/** A second fiber route on another path: price and fee per day. */
export const FIBER2 = { price: 30000, fee: 600 };

export const OS_LIST: { id: OsId; price: number; services: ServiceId[] }[] = [
  { id: 'linux', price: 0, services: ['web', 'db', 'storage', 'backup', 'game', 'mail', 'stream', 'gpu', 'train', 'infer', 'bank', 'weather'] },
  { id: 'windows', price: 350, services: ['web', 'db', 'game', 'storage', 'mail', 'bank'] },
  { id: 'nasos', price: 0, services: ['storage', 'backup'] },
];

/** Services customers ask for in contracts. */
export const SERVICES: CustSvc[] = ['web', 'db', 'storage', 'backup', 'game', 'mail', 'stream', 'gpu', 'bank', 'weather'];
/** Services for the own AI (research 'ai', at least one graphics card). */
export const AI_SERVICES: AiSvc[] = ['train', 'infer'];
/** The team: daily wage of each role. */
export const STAFF: { id: StaffRole; wage: number }[] = [
  { id: 'tech', wage: 450 },
  { id: 'sales', wage: 600 },
  { id: 'buy', wage: 350 },
  { id: 'res', wage: 700 },
];
/** Services allowed in the AI campus: training, inference and the GPU cloud. */
export const isCampusSvc = (svc: string) => svc === 'train' || svc === 'infer' || svc === 'gpu';
export const isAiSvc = (svc: ServiceId | null | undefined): svc is AiSvc => svc === 'train' || svc === 'infer';

/**
 * Versions of the own AI. `need`: training work in TFLOPS-minutes; `cost`: price to start the run (data and licences);
 * `vram`: memory one instance takes, and that every training card needs; `tfInst`: compute one instance takes;
 * `users`: users one instance serves; `price`: hourly income per user; `demand`: users who want it at full reputation.
 */
export const AI_VERSIONS = [
  { v: 1, need: 20000, cost: 5000, vram: 8, tfInst: 10, users: 40, price: 0.8, demand: 400 },
  { v: 2, need: 150000, cost: 20000, vram: 16, tfInst: 25, users: 70, price: 1.1, demand: 1500 },
  { v: 3, need: 500000, cost: 60000, vram: 32, tfInst: 50, users: 200, price: 1.4, demand: 4000 },
  { v: 4, need: 1800000, cost: 150000, vram: 48, tfInst: 90, users: 320, price: 1.8, demand: 8000 },
  { v: 5, need: 5000000, cost: 400000, vram: 72, tfInst: 150, users: 500, price: 2.4, demand: 15000 },
  { v: 6, need: 14000000, cost: 900000, vram: 120, tfInst: 260, users: 800, price: 3.2, demand: 26000 },
];
export const AI_MAX = AI_VERSIONS.length;
export const aiVersion = (v: number) => AI_VERSIONS[v - 1];

export const C = {
  /** Minutes in the SLA window (7 game days). */
  SLA_WINDOW: 10080,
  BOOT: 12,
  FSCK: 40,
  SHUTDOWN: 5,
  JOB_RAID: 8,
  JOB_OS: 24,
  JOB_SVC: 12,
  /** Price per kWh. The economy is abstracted, see DECISIONS.md. */
  KWH: 2.5,
  /** Cooling units move this many watts of heat per watt of electricity. */
  COP: 3,
  T_AMBIENT: 22,
  T_THROTTLE: 35,
  T_SHUTDOWN: 45,
  FAN_PENALTY: 16,
  /** Extra heat capacity per watt of running equipment: a full room warms as slowly as an almost empty one. */
  CTH_PER_W: 2.5,
  /** Share of the cooling capacity that keeps running on emergency power during a grid outage. */
  COOL_EMERGENCY: 0.6,
  PDU_TRIP_AFTER: 8,
  UPS_TRIP_AFTER: 30,
  RACK_PRICE: 600,
  SHIPPING: 20,
  DELIVERY: 40,
  DELIVERY_EXPRESS: 10,
  REPAIR_COST: 200,
  REPAIR_TIME: 25,
  DDOS_SUB_FEE: 400,
  SCRUB_PRICE: 1500,
  GRACE: 720,
  REACH: 5,
  MAX_PLAYERS: 4,
  RAMP_SPOTS: 6,
  DAY: 1440,
  ROBOT_PRICE: 18000,
  /** Upkeep per robot and day. */
  ROBOT_FEE: 120,
  ROBOTS_PER_SITE: 3,
  /** Metres per game minute (one real second). */
  ROBOT_SPEED: 1.6,
  /** Minutes a robot needs to swap a part. */
  ROBOT_WORK: 1.5,
  /** A geo-redundant contract with only one of its two servers runs at most at this quality. */
  GEO_SINGLE: 0.85,
  /** Share of its traffic that the standby server of a geo-redundant contract sees (replication). */
  GEO_SYNC: 0.25,
  /** Minutes between checkpoints of an AI training run: a crash loses the work since the last one. */
  AI_CKPT: 120,
  /** Network traffic per AI user in Mbit/s. */
  AI_MBPS: 0.2,
  /** Minutes in which the users of the AI grow towards the demand, and leave when there is no room for them. */
  AI_GROW: 90,
  AI_LEAVE: 15,
  /** AI version 2 warns of failing hardware this many minutes earlier. */
  AI_WARN: 30,
  /** AI version 4 runs the cooling with this share of the electricity. */
  AI_COOL: 0.85,
  /** AI version 5 negotiates better contracts. */
  AI_PAY: 1.1,
  /** From version 6 on the own AI plans the maintenance: hardware fails this much less. */
  AI_FAIL: 0.85,
  /** Inference cards train at this share of their compute; a GPU bridge makes a rack's training this much faster. */
  INF_TRAIN: 0.25,
  CLUSTER_BOOST: 1.25,
  CLUSTER_PRICE: 15000,
  /** Offline: this share of the hourly income per real hour away, for at most this many hours. */
  OFFLINE_SHARE: 0.1,
  OFFLINE_MAX_H: 8,
  /** Shorter breaks do not count as time away (minutes). */
  OFFLINE_MIN: 10,
  /** The service bill takes between these shares of the offline income. */
  BILL_MIN: 0.2,
  BILL_MAX: 0.5,
  /** Blueprints a data center can keep. */
  MAX_PLANS: 8,
  /** Game days per season (spring, summer, autumn, winter). */
  SEASON_DAYS: 6,
  /** The green label: a day with at most this power usage effectiveness makes offers pay more the next day. */
  GREEN_PUE: 1.3,
  GREEN_PAY: 1.05,
  /** Waste heat sold to the district heating, per kWh of heat, by season. */
  HEAT_PRICE: [0.25, 0.05, 0.25, 0.6],
  HEAT_SALE_PRICE: 8000,
  MANAGER_PRICE: 6000,
  /** Liquid cooling moves this many watts of heat per watt of electricity, far better than room air. */
  LIQ_COP: 8,
  /** Minutes until the attack or power cut a career goal needs is announced (after reaching the stage, and after a try). */
  GOAL_FAULT_WAIT: 90,
  /** Customer rushes and tenders start with this career stage. */
  EVENT_STAGE: 6,
  TENDER_STAGE: 7,
  /** Career stage from which the challenges count. */
  CHAL_STAGE: 12,
  /** About this many mail customers share one server. */
  MAIL_SHARE: 4,
  /** Hardware fair: from career stage 4, every five to seven days, six game hours long. */
  FAIR_STAGE: 4,
  FAIR_LEN: 360,
  FAIR_OFF: 0.15,
  FAIR_OFF_KIND: 0.35,
  /** Instant sale at the workbench, and the used market: share of the new price and how long a buyer takes. */
  SELL_SHARE: 0.5,
  MARKET_SHARE: 0.7,
  MARKET_MIN: 90,
  MARKET_SPREAD: 240,
  MARKET_MAX: 12,
  /** The AI campus: from career stage 16; its room comes with this air cooling level. */
  CAMPUS_STAGE: 16,
  CAMPUS_COOL: 3,
  /** Daily tasks from career stage 2; the spot market from stage 6. */
  DAILY_STAGE: 2,
  SPOT_STAGE: 6,
  /** Spot prices per hour at a multiplier of 1: per free core and per GB of a free graphics card. */
  SPOT_CORE: 0.4,
  SPOT_VRAM: 0.05,
  /** Renting out pays only if it brings this much more than the extra electricity. */
  SPOT_MARGIN: 1.25,
  /** Quantum computer: price, how many, power while cold and while cooling down, minutes to cool and to warm up,
   *  share of its power that heats the room, pay per minute of computing, and the room temperatures it likes. */
  QPU_PRICE: 600000,
  QPU_MAX: 2,
  QPU_W: 22000,
  QPU_COOL_W: 35000,
  QPU_COOL: 240,
  QPU_WARM: 20,
  QPU_HEAT: 0.3,
  QPU_PAY: 150,
  QPU_TEMP_OK: 25,
  QPU_TEMP_BAD: 32,
  /** The office from career stage 5; a coffee makes a player walk faster for two game hours. */
  OFFICE_STAGE: 5,
  /** The sites in the north and the south: from the last career stage. */
  FAR_STAGE: 16,
  /** The underwater pod: from career stage 14, with robots; its parts fail this much less, its pumps use this share of the heat as power. */
  SEE_STAGE: 14,
  /** The second row of sites: from which career stage, and what makes each special. */
  CITY_STAGE: 10,
  BUNKER_STAGE: 12,
  FAR2_STAGE: 15,
  CITY_PAY: 1.15,
  /** Banks pay this much more for their strict demands; weather centres this much more for short, urgent runs. */
  BANK_PAY: 1.3,
  WEATHER_PAY: 1.25,
  /** Weather simulations come from this career stage, banks from this one (and only with the security subscription). */
  WEATHER_STAGE: 8,
  BANK_STAGE: 9,
  BUNKER_PAY: 1.2,
  ISLAND_FIBER: 0.5,
  /** The ship can be bought from this career stage. */
  SHIP_STAGE: 16,
  /** The moon base: its laser link, what customers pay more for data kept there, and how soon a solar storm or a
   *  meteorite is seen coming. */
  MOON_MBPS: 10000,
  MOON_PAY: 1.5,
  MOON_WARN: 180,
  WATER_FAIL: 0.35,
  WATER_PUMP: 0.03,
  /** Customer stories: at most this many at once, chapters pay this much more (and a little more each), hours between chapters. */
  STORIES_AT_ONCE: 2,
  STORY_PAY: 1.15,
  STORY_STEP: 0.05,
  STORY_GAP: 120,
  /** Company: colours and logo shapes to choose from, and what each decoration costs. */
  /** Own power plants: from career stage 8; surplus is sold at this share of the price; CO2 of grid power per kWh;
   *  green customers pay this much more while yesterday's green share was at least ECO_SHARE %. */
  PLANT_STAGE: 8,
  FEED_IN: 0.4,
  CO2_KG: 0.13,
  ECO_PAY: 1.2,
  ECO_SHARE: 50,
  /** Automatic restocking: checked every half game hour; it keeps this much money untouched. */
  RESTOCK_EVERY: 30,
  RESTOCK_RESERVE: 2000,
  RESTOCK_MAX: 20,
  CO_COLORS: 8,
  CO_LOGOS: 4,
  DECO_PRICE: { sign: 3000, plants: 800, logo: 1500, lights: 2000 } as Record<string, number>,
  COFFEE_TIME: 120,
  COFFEE_SPEED: 1.3,
  /** What the team does: setup jobs and repairs faster, offers pay more (and one more is open), parts cheaper, research faster. */
  TECH_FAST: 1.5,
  SALES_PAY: 1.08,
  BUY_OFF: 0.05,
  RES_FAST: 1.25,
  /** Security: the subscription per day, access control per building, restoring a server from the backup (minutes). */
  SEC_FEE: 300,
  ACCESS_PRICE: 9000,
  RESTORE: 20,
  /** A burglar takes at most this share of the store's value, and needs this long at the store (minutes). */
  THEFT_SHARE: 0.15,
  THEFT_TIME: 30,
  INTRUDER_SPEED: 1.2,
};

/** Solar roof per site: peak kilowatts and price. */
export const SOLAR_LEVELS = [{ kw: 0, price: 0 }, { kw: 20, price: 1200 }, { kw: 80, price: 4500 }, { kw: 250, price: 13000 }];
/** Battery storage per site: capacity in kWh, power in kW, price. */
/** Parts that wear out and are kept as spares: what the automatic restocking can keep in store. */
export const isSpare = (k: string) => k === 'disk' || k === 'psu' || k === 'fan' || k === 'gpu';

/** Shares in a wind farm (output follows the wind) and in a hydro plant (steady output). */
export const WIND_LEVELS = [{ kw: 0, price: 0 }, { kw: 300, price: 40000 }, { kw: 900, price: 110000 }, { kw: 2500, price: 280000 }];
export const HYDRO_LEVELS = [{ kw: 0, price: 0 }, { kw: 150, price: 50000 }, { kw: 500, price: 140000 }, { kw: 1500, price: 380000 }];
export const BATTERY_LEVELS = [{ kwh: 0, kw: 0, price: 0 }, { kwh: 100, kw: 25, price: 1500 }, { kwh: 400, kw: 100, price: 5500 }, { kwh: 1200, kw: 300, price: 15000 }];
