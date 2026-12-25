import type { Furn } from './furn';
// Data types shared by the simulation, the client and the server.
// Time unit of the simulation: one game minute. One real second advances one game minute.

export type PartKind = 'case' | 'mb' | 'cpu' | 'ram' | 'disk' | 'psu' | 'nic' | 'gpu' | 'switch' | 'fan';
export type RamType = 'DDR4' | 'DDR5';
export type DiskType = 'hdd' | 'ssd' | 'nvme';

interface PartBase {
  id: string;
  kind: PartKind;
  name: string;
  price: number;
  /** Power draw at full load in watts. */
  watts: number;
  /** Research node that unlocks the part (none: available from the start). */
  research?: string;
  /** How often it fails compared to a normal part: below 1 more reliable, above 1 less (disks, power supplies, graphics cards). */
  rel?: number;
}
/** `gpuMax`: graphics cards the case holds (else one per rack unit). */
export interface CasePart extends PartBase { kind: 'case'; u: 1 | 2 | 4; bays: number; gpuMax?: number }
/** `gpuSlots`: graphics cards the board takes; the case allows one per rack unit on top of that. */
export interface MbPart extends PartBase { kind: 'mb'; socket: string; ramType: RamType; ramSlots: number; cpuSlots: 1 | 2; nvmeSlots: number; minU: number; gpuSlots?: number }
export interface CpuPart extends PartBase { kind: 'cpu'; socket: string; cores: number; ghz: number }
export interface RamPart extends PartBase { kind: 'ram'; ramType: RamType; gb: number }
export interface DiskPart extends PartBase { kind: 'disk'; dtype: DiskType; tb: number }
export interface PsuPart extends PartBase { kind: 'psu'; cap: number; redundant: boolean }
export interface NicPart extends PartBase { kind: 'nic'; mbps: number }
/** A graphics card for AI work: memory in GB and compute in TFLOPS. */
/** `inf`: an inference card – quantized models take half the memory, but it trains slowly. */
export interface GpuPart extends PartBase { kind: 'gpu'; vram: number; tf: number; inf?: boolean }
export interface SwitchPart extends PartBase { kind: 'switch'; ports: number; mbps: number }
export interface FanPart extends PartBase { kind: 'fan' }
export type Part = CasePart | MbPart | CpuPart | RamPart | DiskPart | PsuPart | NicPart | GpuPart | SwitchPart | FanPart;

export type RaidLevel = 'single' | 'raid0' | 'raid1' | 'raid5' | 'raid10';
export type OsId = 'linux' | 'windows' | 'nasos';
/** Services customers rent. */
export type CustSvc = 'web' | 'db' | 'storage' | 'backup' | 'game' | 'gpu' | 'mail' | 'stream' | 'bank' | 'weather';
/** Services for the own AI: training it, and running it for its users (inference). */
export type AiSvc = 'train' | 'infer';
export type ServiceId = CustSvc | AiSvc;
export type RoomId = 'closet' | 'roomA' | 'roomB' | 'hall' | 'dc2' | 'dc2hall' | 'campus' | 'office' | 'nord' | 'sued' | 'see' | 'stadt' | 'bunker' | 'island' | 'wueste' | 'hafen' | 'alpen' | 'arktis' | 'tropen'
  | 'nord2' | 'stadt2' | 'hafen2' | 'wueste2' | 'island2' | 'tropen2' | 'alpen2' | 'mond' | 'schiff' | 'mars';
/** The headquarters and the second data center in another city. */
export type SiteId = 'hq' | 'dc2' | 'nord' | 'sued' | 'see' | 'stadt' | 'bunker' | 'island' | 'wueste' | 'hafen' | 'alpen' | 'arktis' | 'tropen'
  | 'nord2' | 'stadt2' | 'hafen2' | 'wueste2' | 'island2' | 'tropen2' | 'alpen2' | 'mond' | 'schiff' | 'mars';
export type Mode = 'career' | 'endless' | 'tutorial';

/** Where a carryable thing is. */
export type Loc =
  | { t: 'hand'; p: string }
  | { t: 'rack'; rack: string; u: number }
  | { t: 'bench'; slot: number }
  | { t: 'floor'; x: number; z: number; r: number }
  | { t: 'ramp'; i: number };

/** Disk health: 0 ok, 1 SMART warning, 2 failed, 3 rebuilding. */
export interface DiskInst { p: string; h: 0 | 1 | 2 | 3; rb?: number }

export type PowerState = 'off' | 'boot' | 'on' | 'down' | 'fail';

export interface Job { k: 'raid' | 'os' | 'svc' | 'restore'; v: string; left: number; total: number }

export interface Server {
  id: string;
  name: string;
  loc: Loc;
  /** When it first went into a rack (for the retrospective). */
  at?: number;
  case: string;
  mb: string | null;
  cpus: string[];
  ram: string[];
  disks: DiskInst[];
  psu: string | null;
  nic: string | null;
  gpus: string[];
  /** Health of each graphics card, like the disks: 0 ok, 1 warning, 2 failed. */
  gpuH: (0 | 1 | 2)[];
  /** Set up by itself after the first boot (built from a blueprint with setup): RAID, then system, then service. */
  auto?: { raid: RaidLevel | null; os: OsId | null; svc: ServiceId | null } | null;
  /** Inference: the most instances of the model the player lets this server run (null: as many as fit). */
  inst: number | null;
  /** Failed power supply modules. */
  psuBad: number;
  psuWarn: boolean;
  fanBad: boolean;
  fanWarn: boolean;
  pw: PowerState;
  /** Timer for boot and shutdown. */
  t: number;
  /** Result of the last power-on self-test (error codes). */
  post: string[];
  /** POST warnings that do not stop the boot. */
  warn: string[];
  /** True once a POST passed (used for statistics). */
  okOnce: boolean;
  raid: RaidLevel | null;
  /** Array lost: too many disks failed, data is gone until the array is rebuilt. */
  lost: boolean;
  os: OsId | null;
  svc: ServiceId | null;
  job: Job | null;
  /** Contracts this server serves; they all use its one service and share its cores, RAM and storage. */
  contracts: string[];
  /** Bandwidth throttle (DDoS counter-measure). */
  thr: boolean;
  /** Unclean shutdown: next boot runs a file system check. */
  dirty: boolean;
  /** On the moon: sent to sleep by the base computer for lack of power; the watts it will need when it wakes. */
  nap?: number;
  /** Its data was encrypted by ransomware: nothing runs until it is restored from a backup or set up anew. */
  enc?: boolean;
  // Derived each step:
  hasPw: boolean;
  online: boolean;
  /** Quality of the service 0..1. */
  q: number;
  draw: number;
  temp: number;
  nf: number;
}

export interface Switch {
  /** When it went into its rack (for the retrospective). */
  at?: number;
  id: string;
  model: string;
  rack: string;
  u: number;
  hasPw: boolean;
  up: boolean;
}

export interface Item {
  id: string;
  kind: 'crate' | 'part';
  /** For kind 'part'. */
  part?: string;
  /** For kind 'crate'. */
  parts?: Record<string, number>;
  loc: Loc;
}

export interface CableEnd { d: string; p: number }
export interface Cable {
  id: string;
  k: 'pwr' | 'net';
  a: CableEnd;
  b: CableEnd | null;
  /** Player carrying the loose end. */
  hold: string | null;
}

export interface Req {
  svc: ServiceId;
  cores?: number;
  ghz?: number;
  ram?: number;
  tb?: number;
  /** Minimum disk class: 1 HDD, 2 SSD, 3 NVMe. */
  tier?: number;
  /** Number of disks that may fail without data loss. */
  tol?: number;
  /** Minimum link speed of the network card in Mbit/s. */
  nic?: number;
  /** GPU cloud: working graphics cards, and the memory each of them needs at least (GB). */
  gpus?: number;
  vram?: number;
  os?: OsId;
}

export interface Offer {
  id: string;
  cust: string;
  req: Req;
  sla: number;
  pay: number;
  days: number;
  traffic: number;
  exp: number;
  tier: number;
  /** Renewal: the server that served the previous contract (and its replica for a geo-redundant one). */
  renew?: string;
  renew2?: string;
  /** Geo-redundant: needs one server in each data center. */
  geo?: boolean;
  /** A customer who wants green power. */
  eco?: boolean;
  /** A customer coming over from the rival after its outage. */
  switch?: boolean;
  /** A chapter of a customer story. */
  story?: string;
  chap?: number;
}

/** Decoration of a room: a neon sign with the company name, hanging plants, the logo on the floor, a light strip. */
export type DecoKind = 'sign' | 'plants' | 'logo' | 'lights';
/** The company: its name, colour and logo, the decoration of each room, and the highest title reached so far. */
export interface Company { name: string; color: number; logo: number; deco: Record<string, DecoKind[]>; title: number }

/** How far a customer story has come: the chapter to do next, when it may be offered, and whether it is finished. */
export interface StoryState { ch: number; next: number; done: boolean }

export interface Contract {
  id: string;
  cust: string;
  /** The worst share of the SLA's downtime budget used at any time (for the customer's review). */
  worst?: number;
  req: Req;
  sla: number;
  pay: number;
  days: number;
  traffic: number;
  tier: number;
  start: number;
  end: number;
  /** The server; for a geo-redundant contract the one at the headquarters. */
  server: string | null;
  /** Geo-redundant contracts only: the server in the second data center. */
  server2: string | null;
  geo?: boolean;
  /** A customer who wants green power: pays more while the green share is high. */
  eco?: boolean;
  /** A chapter of a customer story. */
  story?: string;
  chap?: number;
  /** Until this time a missing server does not count as downtime. */
  grace: number;
  /** Downtime account in minutes (leaky bucket over the SLA window). */
  D: number;
  /** How fast the downtime account grows right now, in minutes per game minute (0 while the customer is served well). */
  drain?: number;
  breach: boolean;
  /** A service of the colony on Mars: it stays, has no penalties, and can only be served from there. */
  colony?: boolean;
  earned: number;
  /** Traffic multiplier while under attack. */
  ddos: number;
  up: boolean;
  /** The tender this contract belongs to. */
  grp?: string;
}

/** Protection: a subscription that blocks ransomware, and access control per building that keeps burglars out. */
export interface Security { sub: boolean; access: Record<SiteId, boolean> }
export interface Intruder { site: SiteId; x: number; z: number; f: number; path: number[]; ph: 'in' | 'steal' | 'out'; t: number; inc: string }

/** A rush for one kind of service (a shopping day, a game launch): more traffic, and better pay for who keeps up. */
export interface CustEvent {
  id: string;
  k: 'shop' | 'launch' | 'quarter' | 'final' | 'xmas' | 'summer' | 'tax' | 'semester' | 'election' | 'esports'
    | 'payday' | 'storm' | 'photos' | 'newsletter' | 'aihype' | 'backupday' | 'ski' | 'mmo'
    | 'concert' | 'lottery' | 'heatwave' | 'greetings' | 'gamejam' | 'render' | 'archive'
    | 'marathon' | 'startup' | 'audit' | 'quizshow' | 'scan'
    | 'easter' | 'eclipse' | 'spam' | 'snowstorm' | 'satellite'
    | 'summersale' | 'photo' | 'league' | 'exams'
    | 'valentine' | 'pollen' | 'bookfair' | 'podcast' | 'census' | 'cartoon'
    | 'dividend' | 'ransomalert' | 'jobfair' | 'harvest' | 'deadline' | 'cupfinal'
    | 'yearbackup' | 'shopping' | 'filmarchive' | 'protein' | 'vote' | 'regatta'
    | 'mortgage' | 'migration' | 'aihack' | 'inventory' | 'drone' | 'retro'
    | 'clubnews' | 'yearbook' | 'fiscalarchive' | 'festtickets' | 'foehn' | 'bonus13'
    | 'insurance' | 'adfilm' | 'chessolymp' | 'invites' | 'snapshot' | 'skiopening'
    | 'hailstorm' | 'vrlaunch' | 'pension' | 'gardenshow' | 'holidays' | 'carnival';
  svc: CustSvc;
  at: number;
  until: number;
  /** Traffic and pay multipliers while it runs. */
  mult: number;
  bonus: number;
  /** Extra money earned during it. */
  earned: number;
}

/** A big order for several identical servers: open until `exp`, then a long preparation time and a bonus when all run. */
export interface Tender {
  id: string;
  cust: string;
  n: number;
  req: Req;
  sla: number;
  /** Pay per server and hour. */
  pay: number;
  days: number;
  traffic: number;
  tier: number;
  exp: number;
  /** Minutes from acceptance until all servers must run. */
  prep: number;
  bonus: number;
  /** Reputation needed to take part. */
  rep: number;
  /** After acceptance: its contracts and the time they must all be up by; done once decided. */
  contracts?: string[];
  due?: number;
  done?: boolean;
}

export type IncidentKind = 'disk' | 'psu' | 'fan' | 'gpu' | 'outage' | 'cooling' | 'ddos' | 'fiber' | 'heat' | 'ransom' | 'thief' | 'flare' | 'meteor';
/** Parts that wear out in a running server and get swapped. */
export type WearKind = 'disk' | 'psu' | 'fan' | 'gpu';
export interface Incident {
  id: string;
  k: IncidentKind;
  /** Server, room, site or contract id. */
  target: string;
  /** Disk index for disk incidents, traffic multiplier for DDoS. */
  n: number;
  at: number;
  until: number;
  /** 0 warning, 1 active. */
  ph: 0 | 1;
  scrub: boolean;
  /** Something went down because of this incident. */
  hurt: boolean;
}

/** What can be wrong in a customer's server room (calls.ts). */
export type FaultKind = 'off' | 'pwr' | 'net' | 'breaker' | 'psu' | 'fan' | 'disk' | 'uplink' | 'swpwr' | 'svc' | 'os' | 'raid0' | 'noram' | 'weak' | 'cooling' | 'hog' | 'ramtype' | 'nocpu' | 'enc';
/** One fault: its kind and the server, rack or room it is in. */
export interface CallFault { k: FaultKind; t: string }
/** A service call: which one, whose room, its faults, how many services have to run, when the work began (null: not yet),
 *  the time for three stars, tips taken and the fault the last one is about, how long everything has been running, and the result. */
export interface CallState { id: string; seed: number; lvl: number; theme: string; name: string; faults: CallFault[]; n: number; start: number | null; par: number; hints: number; hint: number | null; held: number; done: boolean; stars: number; time: number; /** A call somebody has made: all of it, to try again and to pass on. */ own?: import('./owncall').OwnCall }
/** The phone: does it ring at all, when next, the call waiting for an answer, calls done and stars earned. */
export interface RingState { ask: boolean; next: number; cur: { seed: number; lvl: number; until: number } | null; n: number; stars: number }
/** The storm watch: the storm it is at, the phase and when it ends, trust (0 to 100), points, when the next fault comes,
 *  the improvements picked and those on offer, and the share of customers online in this storm (sum and time). */
export interface WatchState { n: number; phase: 'prep' | 'storm' | 'over'; at: number; until: number; trust: number; score: number; next: number; boons: Record<string, number>; offer: string[]; sum: number; cnt: number; /** Power cuts so far in this storm. */ cuts: number }
/** The ship: the port it lies in or sails to, where it comes from while it is under way, when it left and arrives,
 *  whether it looks for the best port by itself, the ports it has seen and its crossings. */
export interface ShipState { port: string; from: string | null; at: number; eta: number; auto: boolean; seen: string[]; trips: number; /** When something happens on this crossing (a card), if anything does. */ card?: number }
export type TeamKind = 'heavy' | 'sync' | 'relay';
/** A team job: offered until `until`, and once taken (`on`) running until then. `n`: how many people it is for. */
export interface TeamJob {
  kind: TeamKind;
  on: boolean;
  at: number;
  until: number;
  n: number;
  /** Seconds in which fewer than two people were there. */
  alone: number;
  /** heavy: where the load lies, where it has to go, and who holds it. */
  x?: number; z?: number; gx?: number; gz?: number; hold?: string[];
  /** sync: the spots of this round, the round (from 0), and how long all of them have been covered. */
  spots?: { x: number; z: number }[]; round?: number; held?: number;
  /** relay: who built, racked and cabled each server that was started since. */
  by?: Record<string, { b?: string; r?: string; c?: string }>;
}
/** `n`: finished jobs; `next`: when the next offer comes; `asked`: when somebody may ask for one again. */
export interface TeamState { n: number; next: number; asked: number; cur: TeamJob | null; done: Record<TeamKind, number> }
export type StormPrep = 'gen' | 'filter' | 'crew';
/** One disaster night: when it starts, whether the player takes it on, what is hired, the wave that comes next, the
 *  customers of the evening (id and end of the contract), and the share online summed per wave. */
/** `had`: the customers online when it was taken on. */
export interface StormNight { had?: string[]; at: number; yes: boolean; prep: StormPrep[]; wave: number; base: Record<string, number> | null; sum: number[]; cnt: number[]; rate: number }
/** `ask`: nights are announced; `next`: when the next one may come; nights taken on, and the best stars. */
export interface StormState { ask: boolean; next: number; cur: StormNight | null; n: number; best: number; /** Strength of the next storm, 1 to 5. */ lvl: number }

export type PlanetId = 'merkur' | 'venus' | 'mars' | 'ceres' | 'europa' | 'titan' | 'uranus' | 'neptun' | 'pluto';
export type ModuleId = 'solar' | 'rtg' | 'dish' | 'shield' | 'cpu' | 'bot' | 'tank';
/** A flight: it starts at `at` (which may still lie ahead, when it waits for its window) and arrives at `eta`. `broke`: the
 *  module that breaks on the way; `card`: when something turns up. */
export interface Mission { id: string; to: PlanetId; at: number; eta: number; mods: ModuleId[]; broke: ModuleId | null; card?: number; paid: number }
/** Expeditions: stars of the outposts, flights, arrivals so far, and how often a robot saved a module. */
export interface SpaceState { out: Partial<Record<PlanetId, number>>; fly: Mission[]; n: number; saved: number }
/** Somebody in the office: minutes worked and the level that makes, mood (0 to 100), specialisation (0: none yet), the
 *  days of the last chat and bonus, and a raise that came with a promise to stay. */
export interface CrewMember { xp: number; lvl: number; mood: number; perk: 0 | 1 | 2; chat: number; gift: number; raise?: boolean }
export interface CrewState { m: Record<StaffRole, CrewMember>; tale: TaleState; /** When the next scene in which they talk to each other may come. */ duo?: number }
export interface TaleState { wait: string[]; done: string[]; f: Record<string, number>; /** The second book, once the career is over (see book.ts). */ book?: import('./book').BookState }
/** The colony on Mars: its level (0: nobody there) and the minutes everything has been running towards the next one. */
export interface MarsState { lvl: number; prog: number }

/** The moon base: level of the reactor, the shield, its own store of parts, the rocket under way, and the build-up plan. */
export interface MoonState {
  reactor: number;
  shield: boolean;
  stock: Record<string, number>;
  ship: { parts: Record<string, number>; at: number; eta: number; express: boolean } | null;
  /** Spare parts are flown in by themselves. */
  auto: boolean;
  /** A solar storm is raging. */
  flare: boolean;
  /** Finished steps of the build-up plan. */
  step: number;
  /** The step «a whole night»: 0 not yet, 1 this night is going well, 2 done. */
  night: 0 | 1 | 2;
  /** The lunar day whose evening warning was already given. */
  told: number;
  /** Meteorites the shield has caught. */
  hits: number;
}

/** `auto`: placed by the automatic restocking, delivered straight into the store. */
export interface Order { id: string; parts: Record<string, number>; eta: number; auto?: boolean }

export interface RoomState {
  id: RoomId;
  owned: boolean;
  /** When it was bought (for the retrospective). */
  since?: number;
  temp: number;
  cool: number;
  /** 0 ok, 1 warning, 2 failed, 3 being repaired. */
  coolBad: 0 | 1 | 2 | 3;
  /** Minutes the technician has known about a cooling unit in trouble (with that specialisation). */
  bad?: number;
  fix: number;
  heat: number;
}

/** `liq`: level of direct liquid cooling, which takes the heat of the rack's servers out before it reaches the room. */
export interface Rack { id: string; room: RoomId; slot: number; pdu: number; trip: boolean; ov: number; load: number; liq?: number; /** When it was set up (for the retrospective). */ at?: number; /** A fast GPU bridge between the servers of this rack: training together goes faster. */ cluster?: boolean }

export interface Player {
  id: string;
  name: string;
  col: number;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  on: boolean;
  /** `load`: one end of the heavy load of a team job. */
  hold: { k: 'server' | 'item' | 'cable' | 'load'; id: string } | null;
  /** Game time until which a coffee makes this player walk faster. */
  coffee?: number;
  /** The role this person took in co-op (counts with two or more online). */
  role?: PlayerRole | null;
  /** How the figure looks (only looks). */
  look?: Look | null;
}

/** A figure's look: jacket colour (-1: the co-op place's colour), headwear and clothing (ids in look.ts). */
export interface Look { jacket: number; head: string; wear: string }

/** Roles in co-op: tech (faster setups), logistics (walks faster, orders arrive sooner), sales (better pay), research. */
export type PlayerRole = 'tech' | 'logi' | 'sales' | 'lab';

/** The team in the office: a technician, a salesperson, a buyer and a researcher. */
export type StaffRole = 'tech' | 'sales' | 'buy' | 'res';

export interface Ledger { day: number; inc: number; power: number; rent: number; fees: number; pen: number; buy: number; /** Wages of the team. */ wage: number }

export interface Stats {
  earned: number;
  built: number;
  done: number;
  lost: number;
  outOk: number;
  ddosOk: number;
  coolOk: number;
  swaps: number;
  postFail: number;
  /** Time of the last SLA breach. */
  cleanAt: number;
  /** Consecutive days a 99.99 % contract was served within its SLA. */
  premiumDays: number;
  /** SLA breaches today, and finished days in a row with at most one (the career's «clean days»). */
  /** Weather simulations finished (for a challenge). */
  weather?: number;
  /** Reviews with four or five stars (for a daily task). */
  goodRev?: number;
  /** What the ports' bonuses have brought the ship so far. */
  wish?: number;
  /** Reviews with five stars. */
  fiveRev?: number;
  /** Megaproject stages finished (for a daily task). */
  megaDone?: number;
  /** Decision cards taken, and story chapters finished (for daily tasks and badges). */
  decided?: number;
  /** The most hearts of cosiness all rooms together ever had: each new one is worth a little reputation. */
  cosy?: number;
  /** Decision cards in a row that ran out without an answer: whoever leaves them alone gets fewer. */
  decSkip?: number;
  chapters?: number;
  dayBreaches?: number;
  goodDays?: number;
  /** The last days, newest in the lowest bit: 1 for a good day (at most one SLA breach). */
  dayHist?: number;
  /** Counters for the challenges: tenders delivered, rushes with income, customer training jobs finished, robot swaps, green days in a row. */
  tenders: number;
  rushes: number;
  jobs: number;
  rswaps: number;
  /** Parts players swapped (every kind; `swaps` counts only disks swapped while running). */
  fixes?: number;
  /** Infrastructure steps bought (cooling, UPS, uplink, fiber, power strips, liquid cooling, GPU bridges). */
  upgrades?: number;
  /** The last time a customer left, and how many left one after another since (each costs less reputation). */
  lostAt?: number;
  /** The same for customers whose SLA broke: when the last one did, and the how manieth of its run it was. */
  brkAt?: number;
  brkRun?: number;
  lostRun?: number;
  /** Contract penalties paid since the start (for the daily challenge's points). */
  pens?: number;
  greenRun: number;
  /** Offers accepted, parts sold on the used market, days with all daily tasks done. */
  accepted: number;
  sold: number;
  dailies: number;
  /** Quantum jobs finished. */
  qjobs: number;
  /** Customer stories finished. */
  stories: number;
}

export interface Infra {
  uplink: number;
  ddosSub: boolean;
  /** Demand on the uplink in Mbit/s. */
  wan: number;
  /** Leased fiber to the second data center: level 0 (none) and up. */
  fiber: number;
  /** A second fiber route: a cut halves the bandwidth instead of cutting the site off. */
  fiber2: boolean;
  /** The fiber is cut (incident). */
  fiberCut: boolean;
  /** Traffic on the fiber in Mbit/s. */
  fiberUse: number;
  /** Traffic on the fiber line of each remote site (derived). */
  uses?: Partial<Record<SiteId, number>>;
}

/** Power of one site: its grid connection and its UPS. */
export interface Power {
  ups: number;
  /** Battery charge in watt-minutes. */
  upsWm: number;
  upsOv: number;
  upsTrip: boolean;
  grid: boolean;
  /** Total electrical load in watts (IT and cooling). */
  load: number;
  itLoad: number;
  /** What hangs on the site's own UPS: everything but the AI campus, which has its own. */
  upsW?: number;
  /** Solar roof and battery storage levels, the battery's charge in kWh, and whether waste heat goes to the district heating. */
  solar: number;
  battery: number;
  bat: number;
  heatSale: boolean;
  // Derived each step:
  /** Solar output and what the site draws from the grid, in watts. */
  sun: number;
  grid2: number;
}

/** The electricity contract, the weather and how efficiently the data center uses its power. */
/** A quantum computer on a rack place: `cold` goes from 0 (room temperature) to 1 (ready to compute). */
export interface Qpu { id: string; cold: number; draw: number; job: string | null; q: number }
/** A research institute's job: minutes of computing at full quality, how far it is, and what it pays. */
export interface QJob { id: string; cust: string; need: number; done: number; pay: number; exp: number; due?: number }
export interface Quantum { offers: QJob[]; jobs: QJob[]; next: number }

export type DailyKind = 'earn' | 'accept' | 'build' | 'online' | 'swap' | 'research' | 'sell' | 'clean' | 'ai'
  | 'serve' | 'rate' | 'review' | 'job' | 'quantum' | 'green' | 'rush' | 'tender' | 'mega' | 'tb' | 'chapter'
  | 'spot' | 'gpus' | 'big' | 'finish' | 'traffic' | 'cores' | 'upgrade' | 'ram' | 'disks' | 'mid' | 'rep' | 'stock' | 'deco' | 'mix' | 'rack' | 'sla' | 'flash';
/** A daily task: `base` is the counter it watches at the start of the day. */
export interface DailyTask { k: DailyKind; need: number; base: number; done: boolean }
/** The tasks of one game day, the reward per task, and whether the bonus for all three was paid. */
export interface Daily { day: number; tasks: DailyTask[]; reward: number; all: boolean }
/** Renting out idle cores and graphics cards by the hour. `on` is the player's switch, the rest is derived. */
export interface Spot { on: boolean; mult: number; cores: number; gpus: number; inc: number; total: number }

/** A hardware fair: everything is cheaper for a few hours, one kind of part even more. */
export interface Fair { at: number; until: number; kind: PartKind }
/** Parts offered on the used market: a buyer pays the price at the time `sells`. */
export interface Listing { id: string; part: string; n: number; price: number; sells: number }

export interface Energy {
  /** Fixed price, or a dynamic one that is cheap at night and dear in the evening peak. */
  tariff: 'fix' | 'dyn';
  /** The energy manager picks the cheaper tariff hour by hour. */
  manager: boolean;
  /** Today's sunshine, 0.3 (overcast) to 1 (clear). */
  clouds: number;
  /** A heat wave is going on. */
  heat: boolean;
  /** Energy of the current day in kWh: IT equipment, cooling, solar. */
  it: number;
  cool: number;
  solarKwh: number;
  /** Yesterday's power usage effectiveness reached the green label: offers pay more today. */
  green: boolean;
  /** Yesterday's PUE (0: no data yet). */
  pueDay: number;
  // Derived each step:
  /** Price per kWh right now. */
  price: number;
  /** Outside temperature in °C. */
  out: number;
  pue: number;
  /** Hourly income from selling waste heat. */
  heatInc: number;
  /** Own power plants: output right now (W), today's energy from them and the sun (kWh), today's CO2 (kg),
   *  yesterday's CO2 and share of green power (%), and the hourly income from feeding surplus into the grid. */
  plantW: number;
  plantKwh: number;
  co2: number;
  co2Day: number;
  greenShare: number;
  feedInc: number;
}

/** What a robot is doing: fetching a part to a server, swapping it, or driving back to its dock. */
export interface RobotTask {
  k: WearKind;
  server: string;
  /** Disk index. */
  i: number;
  ph: 'go' | 'work' | 'back';
  t: number;
}
export interface Robot {
  id: string;
  name: string;
  site: SiteId;
  /** Parking place at the dock. */
  bay: number;
  x: number;
  z: number;
  /** Direction it faces: 0 down, 1 left, 2 up, 3 right. */
  f: number;
  on: boolean;
  task: RobotTask | null;
  /** Spare part it carries. */
  part: string | null;
  /** Waypoints still to drive, flattened x, z pairs. */
  path: number[];
}

/** A saved server build: its parts, and optionally the RAID, system and service it sets up by itself. */
export interface Plan {
  id: string;
  name: string;
  case: string;
  mb: string | null;
  cpus: string[];
  ram: string[];
  disks: string[];
  psu: string | null;
  nic: string | null;
  gpus: string[];
  raid: RaidLevel | null;
  os: OsId | null;
  svc: ServiceId | null;
}

/** A training run towards the next version of the own AI. Work is counted in TFLOPS-minutes. */
export interface AiRun { v: number; done: number; /** Work saved at the last checkpoint. */ ckpt: number; /** Time of the next checkpoint. */ next: number }
/** A customer's model to train on the own training servers: work in TFLOPS-minutes, cards with enough memory, a deadline. */
export interface TrainJob {
  id: string;
  cust: string;
  need: number;
  /** Memory each card needs to work on it (GB). */
  vram: number;
  /** Paid on completion. */
  pay: number;
  /** Minutes from acceptance to the deadline. */
  dur: number;
  /** Offers: open until then. */
  exp: number;
  done: number;
  /** Accepted: the deadline. */
  due?: number;
  /** Derived: compute on it right now. */
  tf?: number;
}

/** What one server does for the AI right now (derived each step). */
export interface AiNode { k: 'train' | 'infer'; /** Model instances running (inference). */ i: number; /** Users served (inference). */ u: number; /** Compute used in TFLOPS. */ tf: number; /** Why it does nothing, if it does nothing. */ why?: string }
/** The own AI: its versions, the training run and the users of the version that is live. */
export interface AiState {
  name: string;
  /** Highest version trained (0: none yet). */
  ver: number;
  /** Version the inference servers run (0: none). */
  live: number;
  run: AiRun | null;
  users: number;
  /** Customers' training jobs: offered, and accepted (they come before the own run). */
  offers: TrainJob[];
  jobs: TrainJob[];
  nextJob: number;
  // Derived each step:
  /** Users the inference servers could serve together. */
  cap: number;
  inst: number;
  /** Training speed in TFLOPS. */
  tf: number;
  /** Hourly income from the users. */
  inc: number;
  nodes: Record<string, AiNode>;
}

/** History for the statistics page: one sample per game hour (last 48) and one per day (last 30). */
export interface HistHour { h: number; inc: number; kw: number; users: number }
export interface HistDay { d: number; inc: number; cost: number; profit: number; rep: number; pue: number }
export interface History { h: HistHour[]; d: HistDay[] }

/** The bill for the time the game was closed: a small share of the income, minus the service technicians' work. */
export interface OfflineLine { k: 'disk' | 'psu' | 'fan' | 'gpu' | 'other' | 'callout' | 'flat' | 'discount'; part?: string; n: number; sum: number }
export interface OfflineReport { away: number; counted: number; gross: number; lines: OfflineLine[]; bill: number; net: number; at: number }

export interface SimState {
  mode: Mode;
  /** 0 peaceful, 1 easy, 2 normal, 3 hard. */
  diff: number;
  rng: number;
  nid: number;
  time: number;
  money: number;
  loan: number;
  rep: number;
  stage: number;
  stats: Stats;
  /** Endless with a calm start: the side systems open step by step; `calmLvl` steps are open (see calm.ts). */
  calm?: boolean;
  calmLvl?: number;
  ledger: Ledger;
  ledgerPrev: Ledger;
  ach: string[];
  inv: Record<string, number>;
  research: { done: string[]; cur: { id: string; left: number } | null };
  infra: Infra;
  power: Record<SiteId, Power>;
  energy: Energy;
  hist: History;
  security: Security;
  /** A burglar on the way to the parts store, there, or on the way out. */
  intruder: Intruder | null;
  events: CustEvent[];
  tenders: Record<string, Tender>;
  nextEvent: number;
  nextTender: number;
  nextInc: number;
  nextOffer: number;
  /** When the career needs an attack or a power cut for its goal: the time the next one is sure to be announced. */
  goalAt?: number;
  /** Hourly income currently earned (for display and goals). */
  rate: number;
  rooms: Record<string, RoomState>;
  racks: Record<string, Rack>;
  servers: Record<string, Server>;
  switches: Record<string, Switch>;
  items: Record<string, Item>;
  cables: Record<string, Cable>;
  offers: Record<string, Offer>;
  contracts: Record<string, Contract>;
  incidents: Record<string, Incident>;
  orders: Record<string, Order>;
  robots: Record<string, Robot>;
  players: Record<string, Player>;
  ai: AiState;
  plans: Record<string, Plan>;
  /** Challenges completed. */
  chal: string[];
  /** The next or current hardware fair, and when the one after it is planned. */
  fair: Fair | null;
  nextFair: number;
  /** Parts on the used market. */
  market: Listing[];
  daily: Daily | null;
  spot: Spot;
  /** Quantum computers by rack place, and the institutes' jobs. */
  qpus: Record<string, Qpu>;
  quantum: Quantum;
  /** Who works in the office. */
  staff: Record<StaffRole, boolean>;
  /** The people behind these jobs, and the scenes they tell. */
  crew: CrewState;
  stories: Record<string, StoryState>;
  company: Company;
  /** What the player has furnished the rooms with. */
  furn: Record<string, Furn>;
  /** The newspaper about this data center (see paper.ts). */
  paper: import('./paper').PaperState;
  /** Things from the history of computing found in the rooms (see finds.ts). */
  finds: import('./finds').FindState;
  /** Trophies brought into this data center (see CUPS in furn.ts). */
  cups?: string[];
  /** The company's history, written down by itself (see chron.ts). */
  chron?: import('./chron').ChronState;
  /** Who waves in the town (see city.ts). */
/** Visitors for a day from the school (see taster.ts). */
  taster?: import('./taster').TasterState;
  /** Broken parts that were swapped out and lie in the box under the bench. */
  junk?: number;
  /** Parts from overseas by container (see cargo.ts). */
  cargo?: import('./cargo').CargoState;
  /** Rounds with the torch (see nightround.ts). */
  nights?: import('./nightround').NightState;
  /** The house museum (see museum.ts). */
  museum?: import('./museum').MuseumState;
  city?: import('./city').CityState;
  /** Real holidays whose present has been handed over, with the year (see feasts.ts). */
  feasts?: Record<string, number>;
  /** The company's own server brand, once it has been founded (see brand.ts). */
  brand?: import('./brand').BrandState;
  /** The cat (see cat.ts). */
  cat: import('./cat').CatState;
  /** The auction that is open or running, and when the next one comes (see auction.ts). */
  auction: import('./auction').AuctionState;
  /** Contracts without a server get one automatically, when a fitting one is free. */
  autoAssign: boolean;
  /** The sandbox game: no leaderboard. */
  sandbox?: boolean;
  /** A sandbox built after a shared data center: the id of that creation on Toki (sharing it again names it as the original). */
  remixOf?: string;
  /** A build puzzle (see puzzles.ts): which one, CHF spent on purchases so far, and once solved its stars and value. */
  puzzle?: { id: string; spent: number; done: boolean; stars?: number; val?: number; /** Made, daily and random puzzles travel with the game. */ def?: import('./puzzles').PuzzleDef } | null;
  /** A scenario: its goal is checked until `until`; then it is done or failed. */
  scenario?: {
    id: string; until: number; done: boolean; failed: boolean;
    /** The daily challenge (id `today`): its UTC date, its focus, and the points it ended with. */
    date?: string; focus?: CustSvc | [CustSvc, CustSvc]; score?: number;
    /** One somebody has made (id `own`, see ownscen.ts): it travels with the game. */
    own?: import('./ownscen').OwnScen;
  } | null;
  /** The moon base (see moon.ts). */
  moon: MoonState;
  /** The disaster nights (see storm.ts). */
  storm: StormState;
  /** The team jobs of co-op rooms (see team.ts). */
  team: TeamState;
  /** The data center ship (see ship.ts). */
  ship: ShipState;
  space: SpaceState;
  /** The story of the career (null in every other game): scenes waiting to be seen, those seen, and what was decided. */
  tale: TaleState | null;
  mars: MarsState;
  /** The storm watch, in a game of that kind only (see watch.ts). */
  watch: WatchState | null;
  /** A service call, in a game of that kind only; and the phone that rings in a normal game (see calls.ts). */
  call: CallState | null;
  ring: RingState;
  /** Automatic restocking: keep at least `min` of each spare part in store; deliveries go straight into the store. */
  restock: { on: boolean; min: Record<string, number> };
  /** The open decision card, when the next one comes, and the effects decisions left for a while. */
  decision: Decision | null;
  nextDecision: number;
  mods: Mod[];
  /** The jury's notes for the running season, and the awards so far. */
  award: AwardTrack;
  awards: Award[];
  /** Megaprojects: finished stages, and when the stage being built is done. */
  mega: Record<string, { stage: number; until: number | null }>;
  /** The rival company (created when it first appears). */
  rival: Rival | null;
  /** Rivals bought: their name and what their customers bring every hour. */
  subs: { name: string; pay: number }[];
  /** Customer reviews: the latest ones, and how many there were with what total of stars. */
  reviews: Review[];
  revN: number;
  revSum: number;
  /** Shares in a wind farm and a hydro plant (levels). */
  plant: { wind: number; hydro: number };
  /** The last bill for time away (shown under finances). */
  offline: OfflineReport | null;
}

/** A decision card: amounts fixed when it came (`cost` of option A, `gain` of a bet or an investment, the dealer's part). */
export interface Decision { id: string; k: string; until: number; cost: number; gain?: number; part?: string; n?: number; /** The flight it is about. */ to?: PlanetId }
export type ModKind = 'pay' | 'res' | 'jobs' | 'kwh' | 'invest' | 'bet';
/** An effect for a while: a factor (`pay`, `res`, `jobs`, `kwh`), or money that comes at the end (`invest`, `bet` from `from`). */
export interface Mod { k: ModKind; until: number; v: number; from?: number; win?: boolean; /** The decision behind an `invest`. */ src?: string }

/** What the jury counts during a season: SLA breaches, lost customers, each day's PUE and green share. */
export interface AwardTrack { breaches: number; lost: number; pue: number[]; green: number[] }
/** An award: at time `t`, for a season or the year, its medal (3 gold … 0 none) and score. */
export interface Award { t: number; k: 'season' | 'year'; medal: number; score: number }

/** The rival: its size, reputation and hourly income, when the next news comes, whether the player is ahead (and since when). */
export interface Rival { on: boolean; name: string; servers: number; cust: number; rep: number; rate: number; next: number; ahead: boolean; flip: number; /** When it appeared: the race is judged a few hours later. */ born?: number; /** How many rivals were bought before this one. */ gen?: number }

/** A review when a contract ends: 1-5 stars and which of the sentences for that many stars (`i`). */
export interface Review { cust: string; svc: string; stars: number; i: number; t: number }

/** Entity collections of the state (everything else is a "global"). */
export const COLLECTIONS = ['rooms', 'racks', 'servers', 'switches', 'items', 'cables', 'offers', 'contracts', 'incidents', 'orders', 'robots', 'players', 'furn'] as const;
export type Collection = (typeof COLLECTIONS)[number];

export type Cmd =
  | { c: 'move'; x: number; z: number; yaw: number; pitch: number }
  | { c: 'grab'; id: string }
  | { c: 'drop'; x: number; z: number; r: number }
  | { c: 'unpack' }
  | { c: 'benchPlace'; slot: number }
  | { c: 'benchNew'; case: string; slot: number }
  | { c: 'benchAdd'; server: string; part: string }
  | { c: 'benchRemove'; server: string; kind: PartKind; i: number }
  | { c: 'benchTest'; server: string }
  | { c: 'scrap'; server: string }
  | { c: 'sell'; part: string; n: number }
  | { c: 'list'; part: string; n: number }
  | { c: 'unlist'; id: string }
  | { c: 'spot'; on: boolean }
  | { c: 'buyQpu'; room: RoomId; slot: number }
  | { c: 'qAccept'; id: string }
  | { c: 'qDecline'; id: string }
  | { c: 'hire'; role: StaffRole; on: boolean }
  | { c: 'role'; role: PlayerRole | null }
  | { c: 'look'; look: Look }
  | { c: 'coffee' }
  | { c: 'autoAssign'; on: boolean }
  | { c: 'moon'; what: 'reactor' | 'shield' | 'auto'; on?: boolean }
  | { c: 'moonShip'; parts: Record<string, number>; express?: boolean }
  | { c: 'restock'; on?: boolean; part?: string; min?: number }
  | { c: 'decide'; id: string; opt: number }
  | { c: 'call'; a: 'go' | 'hint' }
  | { c: 'ring'; a: 'no' }
  | { c: 'ring'; a: 'ask'; on: boolean }
  | { c: 'ring'; a: 'done'; stars: number }
  | { c: 'watch'; a: 'pick'; id: string }
  | { c: 'watch'; a: 'go' }
  | { c: 'ship'; a: 'sail'; port: string }
  | { c: 'ship'; a: 'auto'; on: boolean }
  /** The people in the office: a chat, a bonus of a day's wage, a specialisation. */
  | { c: 'crew'; a: 'chat' | 'gift'; role: StaffRole }
  | { c: 'crew'; a: 'perk'; role: StaffRole; perk: 1 | 2 }
  /** A scene of the story has been seen; `opt`: what was chosen in it. */
  | { c: 'tale'; id: string; opt?: number }
  /** An expedition: with `wait` it starts at the next window. */
  | { c: 'space'; a: 'go'; to: PlanetId; mods: ModuleId[]; wait?: boolean }
  | { c: 'space'; a: 'stop'; id: string }
  | { c: 'team'; a: 'yes' | 'no' | 'ask' | 'hold' | 'stop'; kind?: TeamKind }
  | { c: 'storm'; a: 'yes' | 'no' | 'ask'; on?: boolean }
  | { c: 'storm'; a: 'prep'; what: StormPrep }
  | { c: 'mega'; id: string }
  | { c: 'rival'; on: boolean }
  | { c: 'takeover' }
  | { c: 'company'; name?: string; color?: number; logo?: number }
  | { c: 'deco'; room: RoomId; k: DecoKind }
  /** Furnishing: buy and set up, move, sell, use. */
  | { c: 'furn'; a: 'put'; k: string; x: number; z: number; col?: number }
  | { c: 'furn'; a: 'move'; id: string; x: number; z: number; col?: number }
  | { c: 'furn'; a: 'sell' | 'use'; id: string }
  /** The newspaper: a story for the front page (`i`), or it has been read. */
  | { c: 'paper'; a: 'lead'; i: number }
  | { c: 'paper'; a: 'read' }
  /** The second book: open the doors for a day, send somebody to the gym, or come back from there. */
  | { c: 'book'; a: 'doors' | 'send' }
  | { c: 'book'; a: 'gym'; stars: number }
  /** Brings a trophy won in a quick round into this data center. */
  | { c: 'cup'; id: string }
  /** Broken parts from the box have been repaired and go to a second-hand shop. */
  | { c: 'junk'; n: number }
  /** A container from overseas: send one off, or answer the captain. */
  | { c: 'cargo'; a: 'go'; parts: Record<string, number>; route: string }
  | { c: 'cargo'; a: 'pick'; opt: number }
  /** A round with the torch is over. */
  | { c: 'night' }
  /** The museum: open it, put an exhibit in a place (null clears it), let Ruth set it up. */
  | { c: 'museum'; a: 'open' | 'auto' }
  | { c: 'museum'; a: 'set'; i: number; id: string | null }
  /** The taster day: take somebody along or not, an answer (0 good, 1 short, 2 a joke), goodbye, or no more visitors. */
  | { c: 'taster'; a: 'yes' | 'no' | 'bye' }
  | { c: 'taster'; a: 'say'; i: number }
  | { c: 'taster'; a: 'off'; on: boolean }
  /** To the door of whoever waves in the town. */
  | { c: 'city'; id: string }
  /** The present of a holiday, as the player's calendar says. */
  | { c: 'feast'; id: string; y: number }
  /** The own brand: found it, bring out a model (or a new edition of one), its price, take it off the market, build the workshop up, a large order for a model ('' to decline). */
  | { c: 'brand'; a: 'found' | 'lines' }
  | { c: 'brand'; a: 'launch'; d: import('./brand').Design; id?: string }
  | { c: 'brand'; a: 'price'; id: string; price: number }
  | { c: 'brand'; a: 'stop'; id: string }
  | { c: 'brand'; a: 'order'; id?: string }
  /** The cat: stroke it, or give it a name and a coat. */
  | { c: 'cat'; a: 'pet' }
  | { c: 'cat'; a: 'look'; name?: string; coat?: number }
  /** The auction: go in, bid (`steps` 1, or a leap), ask Nina, leave. */
  | { c: 'auction'; a: 'join' | 'leave' | 'ask' }
  | { c: 'auction'; a: 'bid'; jump?: boolean; /** The price one saw: a bid never costs more than that. */ at: number }
  /** Picks up the thing that lies there. */
  | { c: 'find' }
  /** A game on the arcade machine is over. */
  | { c: 'furn'; a: 'score'; id: string; g: string; n: number }
  | { c: 'furn'; a: 'text'; id: string; name: string }
  | { c: 'take'; part: string }
  | { c: 'rackInsert'; rack: string; u: number }
  | { c: 'cableStart'; dev: string; k: 'pwr' | 'net' }
  | { c: 'cableEnd'; dev: string }
  | { c: 'cableCancel' }
  | { c: 'unplug'; cable: string }
  | { c: 'power'; server: string; on: boolean; force?: boolean }
  | { c: 'setRaid'; server: string; level: RaidLevel }
  | { c: 'installOs'; server: string; os: OsId }
  | { c: 'installSvc'; server: string; svc: ServiceId }
  | { c: 'throttle'; server: string; on: boolean }
  | { c: 'swap'; server: string; i?: number }
  | { c: 'name'; server: string; name: string }
  | { c: 'order'; parts: Record<string, number>; express: boolean }
  | { c: 'accept'; offer: string }
  | { c: 'decline'; offer: string }
  /** `from`: with server null, take the contract off only this server (geo-redundant contracts have two). */
  | { c: 'assign'; contract: string; server: string | null; from?: string }
  | { c: 'cancel'; contract: string }
  | { c: 'research'; id: string }
  | { c: 'buyRoom'; room: RoomId }
  | { c: 'buyRack'; room: RoomId; slot: number }
  | { c: 'upgrade'; what: 'cool' | 'ups' | 'uplink' | 'pdu' | 'fiber' | 'fiber2' | 'liquid' | 'cluster'; target?: string }
  | { c: 'ddos'; a: 'sub' | 'unsub' | 'scrub' }
  | { c: 'repair'; room: RoomId }
  | { c: 'breaker'; rack: string }
  | { c: 'loan'; a: 'take' | 'repay'; n: number }
  | { c: 'ping'; x: number; y: number; z: number }
  | { c: 'travel'; to?: SiteId; fast?: boolean }
  | { c: 'buyRobot'; site: SiteId }
  | { c: 'robot'; id: string; on: boolean }
  /** Saves a server as a blueprint; `setup` includes its RAID, system and service. */
  | { c: 'planSave'; server: string; name: string; setup: boolean }
  | { c: 'planDel'; id: string }
  /** Assembles a server from a blueprint on the workbench, with parts from the store. */
  | { c: 'planBuild'; id: string; slot: number }
  | { c: 'tender'; id: string; accept: boolean }
  /** Ransomware: lock the accounts while the attack is only being prepared. */
  | { c: 'secure'; server: string }
  /** After ransomware: restore from a backup, or wipe and set up anew. */
  | { c: 'restore'; server: string; how: 'backup' | 'wipe' }
  | { c: 'security'; what: 'sub' | 'unsub' | 'access'; site?: SiteId }
  | { c: 'trainJob'; id: string; accept: boolean }
  | { c: 'tariff'; tariff: 'fix' | 'dyn' }
  | { c: 'energy'; what: 'solar' | 'battery' | 'heatSale' | 'manager' | 'wind' | 'hydro'; site?: SiteId }
  | { c: 'aiTrain' }
  | { c: 'aiStop' }
  | { c: 'aiDeploy'; v: number }
  | { c: 'aiName'; name: string }
  /** n null: as many instances as fit. */
  | { c: 'aiInst'; server: string; n: number | null };

export type ToastLevel = 'info' | 'good' | 'warn' | 'bad';
export type SimEvent =
  | { e: 'toast'; key: string; p?: Record<string, string | number>; lvl: ToastLevel; to?: string }
  | { e: 'sfx'; id: string; x?: number; z?: number }
  | { e: 'ach'; id: string }
  /** Somebody used a thing: a score (`best`: a new one), something it says, or it went on or off. */
  | { e: 'furn'; id: string; k: string; pid: string; n: number; best?: boolean; /** The game on the arcade machine. */ g?: string }
  /** The container: the captain calls (`id`: what about), or it has arrived with `n` parts. */
  | { e: 'cargo'; k: 'call' | 'in'; id?: string; n?: number }
  /** The taster day: somebody is at the door, asks something, would like to say goodbye, has gone home; or the apprentice starts. */
  | { e: 'taster'; k: 'come' | 'ask' | 'end' | 'home' | 'app'; seed: number; mark?: number; id?: string; pid?: string }
  | { e: 'ping'; pid: string; x: number; y: number; z: number }
  | { e: 'stage'; n: number }
  /** A scenario ended: reached (with the game minutes it took) or not. */
  | { e: 'scenario'; id: string; done: boolean; time: number }
  /** The daily challenge of a date ended with these points. */
  | { e: 'today'; date: string; score: number }
  /** A service call is done: the time on site with the tips, the par time and the stars. */
  | { e: 'call'; id: string; lvl: number; time: number; par: number; stars: number; hints: number }
  /** A storm of the storm watch is over: how many customers stayed online and what it brought. */
  | { e: 'watchStorm'; n: number; share: number; bonus: number }
  /** The trust is gone: points and the storm it ended in. */
  | { e: 'watchEnd'; n: number; score: number }
  | { e: 'puzzle'; id: string; stars: number; val: number }
  | { e: 'mega'; id: string; stage: number }
  | { e: 'takeover'; name: string; pay: number }
  /** An expedition has arrived: its stars, the first outpost there or a better one, what broke, and whether the robot saved it. */
  | { e: 'space'; to: PlanetId; stars: number; was: number; broke: ModuleId | null; saved: boolean; prize: number }
  | { e: 'colony'; lvl: number; prize: number }
  | { e: 'team'; kind: TeamKind; ok: boolean; reward: number; fast: boolean; time: number; level: number; up: boolean }
  | { e: 'storm'; stars: number; share: number; reward: number; waves: (number | null)[]; prep: number; lvl: number }
  /** A new issue of the newspaper. */
  | { e: 'paper'; no: number }
  /** The second book: a chapter is done (with its thanks), an open day has begun or is over, the machine in the gym runs. */
  | { e: 'book'; k: 'done'; ch: number; pay: number }
  | { e: 'book'; k: 'open'; pid: string }
  | { e: 'book'; k: 'doors'; n: number; bad: boolean }
  | { e: 'book'; k: 'gym'; stars: number }
  /** Somebody was at the door of a customer who waved: what there was, and how much of it. */
  | { e: 'city'; k: import('./city').Wave; id: string; svc: string; cust: string; n: number; furn?: string; visits: number; pid: string }
  /** Somebody has unwrapped the present of a holiday. */
  | { e: 'feast'; id: string; pid: string }
  /** The own brand: somebody wants a lot of servers, the order is done, too late or gone. */
  | { e: 'brand'; k: 'order' | 'done' | 'late' | 'gone' | 'launch'; n?: number; m?: string; pid?: string }
  /** The cat: petted by somebody, or it has brought something. */
  | { e: 'cat'; k: 'pet'; pid: string; n: number }
  | { e: 'cat'; k: 'gift'; id: import('./cat').CatGift; part?: string }
  /** What happens in the auction room. */
  | { e: 'auction'; ev: import('./auction').AuctionNews }
  /** Somebody has picked up a find; `row`: it completes a row. */
  | { e: 'find'; id: string; pid: string; row: import('./finds').FindSet | null }
  | { e: 'award'; k: 'season' | 'year'; medal: number; score: number; prize: number; parts?: { up: number; pue: number; green: number; tidy: number } }
  | { e: 'save' };

/** `scenario`: start one of the scenarios; `sandbox`: everything unlocked, plenty of money, no faults. */
export interface NewGameOpts { /** A scenario somebody has made (see ownscen.ts). */ own?: import('./ownscen').OwnScen; mode: Mode; diff?: number; capital?: number; seed?: number; scenario?: string; sandbox?: boolean; /** Endless: open the side systems step by step (default on). */ calm?: boolean; /** The daily challenge of this UTC date (YYYY-MM-DD). */ today?: string; /** A storm watch (watch.ts). */ watch?: boolean; /** A service call (calls.ts): one of the fixed ones by id, or a random one. */ call?: string | { seed: number; lvl: number } | { own: import('./owncall').OwnCall }; /** A build puzzle (puzzles.ts): one of the fixed ones by id, or any other one. */ puzzle?: string; puzzleDef?: import('./puzzles').PuzzleDef }
