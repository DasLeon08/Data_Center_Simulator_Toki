// Versioned save games with migrations. A save is plain JSON and lives in each player's localStorage.
import { checkScen } from './ownscen';
import { cargoValid } from './cargo';
import { museumValid } from './museum';
import { nightValid } from './nightround';
import { tasterValid } from './taster';
import { C, PARTS } from './catalog';
import { newMars } from './mars';
import { newPaper } from './paper';
import { newFinds } from './finds';
import { newAuctions } from './auction';
import { newCat } from './cat';
import { newMoon } from './moon';
import { newSpace } from './space';
import { newTale } from './tale';
import { bookValid } from './book';
import { brandValid } from './brand';
import { chronValid } from './chron';
import { cityValid } from './city';
import { crewWho, newCrew, newMember } from './crew';
import { PORT, newShip } from './ship';
import { watchValid } from './watch';
import { callValid, newRing } from './calls';
import { newStorm } from './storm';
import { newTeam } from './team';
import type { Mode, SimState, StaffRole } from './types';
import { FIX, ROOMS, SITE_IDS } from './world';

export const SAVE_VERSION = 45;

export interface SaveMeta {
  /** Stable id of this game, used to match co-op copies to a slot. */
  gid: string;
  name: string;
  mode: Mode;
  created: number;
  updated: number;
  /** Seconds played. */
  played: number;
}
export interface SaveGame { v: number; meta: SaveMeta; state: SimState }

type Migration = (save: any) => void;
/** migrations[n] upgrades a save from version n to n + 1. */
const migrations: Record<number, Migration> = {
  // Version 0 was the pre-release format: no loan, no ledger for the previous day.
  0: (save) => {
    const s = save.state;
    s.loan ??= 0;
    s.ledgerPrev ??= { day: -1, inc: 0, power: 0, rent: 0, fees: 0, pen: 0, buy: 0 };
    s.ach ??= [];
  },
  // Version 1 had one contract per server (`contract`); from version 2 on a server serves a list of them.
  1: (save) => {
    for (const sv of Object.values(save.state.servers ?? {}) as any[]) {
      sv.contracts = sv.contract ? [sv.contract] : [];
      delete sv.contract;
    }
  },
  // Version 3 adds the second data center: power per site, the fiber, robots and geo-redundant contracts.
  2: (save) => {
    const s = save.state;
    const f = s.infra ?? {};
    s.power = {
      hq: { ups: f.ups ?? 0, upsWm: f.upsWm ?? 0, upsOv: f.upsOv ?? 0, upsTrip: !!f.upsTrip, grid: f.grid ?? true, load: f.load ?? 0, itLoad: f.itLoad ?? 0 },
      dc2: { ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, load: 0, itLoad: 0 },
    };
    s.infra = { uplink: f.uplink ?? 0, ddosSub: !!f.ddosSub, wan: f.wan ?? 0, fiber: 0, fiber2: false, fiberCut: false, fiberUse: 0 };
    s.robots ??= {};
    for (const c of Object.values(s.contracts ?? {}) as any[]) c.server2 ??= null;
    for (const inc of Object.values(s.incidents ?? {}) as any[]) if (inc.k === 'outage') inc.target = 'hq';
    if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  },
  // Version 4 adds graphics cards, the own AI and the bill for time away.
  3: (save) => {
    const s = save.state;
    for (const sv of Object.values(s.servers ?? {}) as any[]) { sv.gpus ??= []; sv.inst ??= null; }
    s.ai ??= { name: 'Atlas', ver: 0, live: 0, run: null, users: 0, offers: [], jobs: [], nextJob: 0, cap: 0, inst: 0, tf: 0, inc: 0, nodes: {} };
    s.offline ??= null;
  },
  // Version 5 adds the health of graphics cards and server blueprints.
  4: (save) => {
    const s = save.state;
    for (const sv of Object.values(s.servers ?? {}) as any[]) sv.gpuH ??= (sv.gpus ?? []).map(() => 0);
    s.plans ??= {};
  },
  // Version 6 adds the weather, the electricity contract, solar roofs, batteries and the sale of waste heat.
  5: (save) => {
    const s = save.state;
    for (const p of Object.values(s.power ?? {}) as any[]) { p.solar ??= 0; p.battery ??= 0; p.bat ??= 0; p.heatSale ??= false; p.sun ??= 0; p.grid2 ??= 0; }
    s.hist ??= { h: [], d: [] };
    s.energy ??= { tariff: 'fix', manager: false, clouds: 1, heat: false, it: 0, cool: 0, solarKwh: 0, green: false, pueDay: 0, price: C.KWH, out: 15, pue: 1, heatInc: 0 };
  },
  // Version 7 adds customer rushes, tenders, the GPU cloud and security.
  6: (save) => {
    const s = save.state;
    s.events ??= [];
    s.tenders ??= {};
    s.nextEvent ??= (s.time ?? 0) + C.DAY;
    s.nextTender ??= (s.time ?? 0) + C.DAY;
    if (s.ai) { s.ai.offers ??= []; s.ai.jobs ??= []; s.ai.nextJob ??= 0; }
    s.security ??= { sub: false, access: { hq: false, dc2: false } };
    s.intruder ??= null;
  },
  // Version 8 adds liquid cooling per rack and the challenges.
  7: (save) => {
    const s = save.state;
    for (const r of Object.values(s.racks ?? {}) as any[]) r.liq ??= 0;
    s.chal ??= [];
    if (s.stats) for (const k of ['tenders', 'rushes', 'jobs', 'rswaps', 'greenRun']) s.stats[k] ??= 0;
  },
  // Version 9 adds the hardware fair and the used market.
  8: (save) => {
    const s = save.state;
    s.fair ??= null;
    s.nextFair ??= (s.time ?? 0) + 2 * C.DAY;
    s.market ??= [];
  },
  // Version 10 adds the AI campus.
  9: (save) => {
    const s = save.state;
    if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  },
  // Version 11 adds daily tasks and the spot market.
  10: (save) => {
    const s = save.state;
    s.daily ??= null;
    s.spot ??= { on: false, mult: 1, cores: 0, gpus: 0, inc: 0, total: 0 };
    if (s.stats) for (const k of ['accepted', 'sold', 'dailies']) s.stats[k] ??= 0;
  },
  // Version 12 adds quantum computers.
  11: (save) => {
    const s = save.state;
    s.qpus ??= {};
    s.quantum ??= { offers: [], jobs: [], next: (s.time ?? 0) + 60 };
    if (s.stats) s.stats.qjobs ??= 0;
  },
  // Version 13 adds the office and the team.
  12: (save) => {
    const s = save.state;
    s.staff ??= { tech: false, sales: false, buy: false, res: false };
    if (s.ledger) s.ledger.wage ??= 0;
    if (s.ledgerPrev) s.ledgerPrev.wage ??= 0;
    if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  },
  // Version 14 adds the sites in the north and the south.
  13: (save) => {
    const s = save.state;
    if (s.power) for (const id of ['nord', 'sued']) s.power[id] ??= { ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, load: 0, itLoad: 0, solar: 0, battery: 0, bat: 0, heatSale: false, sun: 0, grid2: 0 };
    if (s.security?.access) for (const id of ['nord', 'sued']) s.security.access[id] ??= false;
    if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  },
  // Version 15 adds customer stories and the company (name, colour, logo, decoration, title).
  14: (save) => {
    const s = save.state;
    s.stories ??= {};
    s.company ??= { name: '', color: 0, logo: 0, deco: {}, title: 0 };
    if (s.stats) s.stats.stories ??= 0;
  },
  // Version 16 adds own power plants, CO2 and green customers.
  15: (save) => {
    const s = save.state;
    s.plant ??= { wind: 0, hydro: 0 };
    if (s.energy) for (const k of ['plantW', 'plantKwh', 'co2', 'co2Day', 'greenShare', 'feedInc']) s.energy[k] ??= 0;
  },
  // Version 17 adds the underwater pod.
  16: (save) => {
    const s = save.state;
    if (s.power) s.power.see ??= { ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, load: 0, itLoad: 0, solar: 0, battery: 0, bat: 0, heatSale: false, sun: 0, grid2: 0 };
    if (s.security?.access) s.security.access.see ??= false;
    if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  },
  // Version 18 adds the automatic assignment.
  17: (save) => {
    save.state.autoAssign ??= false;
  },
  // Version 19 adds new graphics cards, inference cards, GPU bridges and AI version 6 (nothing to convert:
  // the number only keeps older game versions from loading saves that use them).
  18: () => {},
  // Version 20 adds four sites: city, bunker, Iceland and desert.
  19: (save) => {
    const s = save.state;
    for (const id of ['stadt', 'bunker', 'island', 'wueste']) {
      if (s.power) s.power[id] ??= { ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, load: 0, itLoad: 0, solar: 0, battery: 0, bat: 0, heatSale: false, sun: 0, grid2: 0 };
      if (s.security?.access) s.security.access[id] ??= false;
    }
    if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  },
  // Version 21 adds automatic restocking.
  20: (save) => {
    save.state.restock ??= { on: false, min: {} };
  },
  // Version 22 adds scenarios and the sandbox (older games are neither).
  21: (save) => {
    save.state.scenario ??= null;
  },
  22: (save) => {
    save.state.decision ??= null;
    save.state.nextDecision ??= save.state.time + 360;
    save.state.mods ??= [];
  },
  23: (save) => {
    save.state.award ??= { breaches: 0, lost: 0, pue: [], green: [] };
    save.state.awards ??= [];
  },
  24: (save) => {
    save.state.mega ??= {};
  },
  25: (save) => {
    save.state.rival ??= null;
  },
  26: (save) => {
    save.state.subs ??= [];
    if (save.state.rival) save.state.rival.gen ??= 0;
  },
  27: (save) => {
    save.state.reviews ??= [];
    save.state.revN ??= 0;
    save.state.revSum ??= 0;
  },
  28: (save) => {
    // A broken save may lack its statistics: validation after the migrations reports it.
    // The clean days already earned count on (they were the time since the last breach).
    const s = save.state;
    if (s?.stats) { s.stats.dayBreaches ??= 0; s.stats.goodDays ??= typeof s.time === 'number' && typeof s.stats.cleanAt === 'number' ? Math.max(0, Math.floor((s.time - s.stats.cleanAt) / C.DAY)) : 0; }
  },
  // Version 30 adds two sites: the harbour and the mountain station.
  29: (save) => addSites(save, ['hafen', 'alpen']),
  // Version 31 adds two more: the arctic station and the tropics.
  30: (save) => addSites(save, ['arktis', 'tropen']),
  // Version 32 adds the calm start in endless mode; games that exist already go on with everything open.
  31: (save) => {
    if (save.state && typeof save.state === 'object') save.state.calm ??= false;
  },
  // Version 33 adds seven sites at second places on the earth (a second desert, harbour, city …).
  // Version 45 adds the newspaper (its first issue compares with the day the game was opened again) and the finds, the auctions and the cat.
  44: (save) => { const s = save.state; if (s && typeof s === 'object') { s.paper ??= newPaper(Number(s.rng) || 0); s.finds ??= newFinds(Number(s.time) || 0); s.auction ??= newAuctions(Number(s.time) || 0); s.cat ??= newCat(Number(s.rng) || 0); } },
  // Version 44 adds the furniture the player sets up.
  43: (save) => { const s = save.state; if (s && typeof s === 'object') s.furn ??= {}; },
  // Version 43 makes people of the team. Those already hired have introduced themselves long ago; they start with a
  // little experience, everybody a different one, so that their scenes do not come all at once.
  42: (save) => {
    const s = save.state; if (!s || typeof s !== 'object' || s.crew) return;
    s.crew = newCrew();
    const have: [StaffRole, number][] = [['tech', 0.85], ['sales', 0.55], ['buy', 0.3], ['res', 0]];
    for (const [r, days] of have) if (s.staff?.[r]) { s.crew.m[r] = newMember(days * 1440); s.crew.tale.done.push(crewWho(r) + 1); }
  },
  // Version 42 adds the story: a career under way meets its people first and goes on from its next stage.
  41: (save) => { const s = save.state; if (s && typeof s === 'object') s.tale ??= s.mode === 'career' ? newTale((s.stage ?? 1) > 1 ? 'back' : 'st1') : null; },
  // Version 41 adds the expeditions and the base on Mars.
  40: (save) => { addSites(save, ['mars']); if (save.state && typeof save.state === 'object') { save.state.space ??= newSpace(); save.state.mars ??= newMars(); } },
  // Version 40 brings home what got stuck on the moon: parts its cabinet cannot hand out, and quantum computers it cannot feed (money back).
  39: (save) => {
    const s = save.state;
    if (!s || typeof s !== 'object') return;
    for (const [id, n] of Object.entries(s.moon?.stock ?? {}) as [string, number][]) if (!['disk', 'psu', 'fan', 'gpu', 'switch'].includes(PARTS[id]?.kind as string)) { if (s.inv) s.inv[id] = (s.inv[id] ?? 0) + n; delete s.moon.stock[id]; }
    for (const id of Object.keys(s.qpus ?? {})) if (id.startsWith('mond')) { delete s.qpus[id]; if (typeof s.money === 'number') s.money += C.QPU_PRICE; }
  },
  // Version 39 adds the service calls.
  38: (save) => { if (save.state && typeof save.state === 'object') { save.state.call ??= null; save.state.ring ??= newRing(); } },
  // Version 38 adds the storm watch (older games are none).
  37: (save) => { if (save.state && typeof save.state === 'object') save.state.watch ??= null; },
  // Version 37 adds the data center ship.
  36: (save) => { addSites(save, ['schiff']); if (save.state && typeof save.state === 'object') save.state.ship ??= newShip(); },
  // Version 36 adds the team jobs of co-op rooms.
  35: (save) => { if (save.state && typeof save.state === 'object') save.state.team ??= newTeam(); },
  // Version 35 adds the disaster nights.
  34: (save) => { if (save.state && typeof save.state === 'object') save.state.storm ??= newStorm(); },
  // Version 34 adds the moon base.
  33: (save) => { addSites(save, ['mond']); if (save.state && typeof save.state === 'object') save.state.moon ??= newMoon(); },
  32: (save) => addSites(save, ['nord2', 'stadt2', 'hafen2', 'wueste2', 'island2', 'tropen2', 'alpen2']),
};

/** New sites in an older save: their power line, their access control and their rooms, all unbought. */
function addSites(save: any, ids: string[]) {
  const s = save.state;
  if (!s || typeof s !== 'object') return;
  for (const id of ids) {
    if (s.power) s.power[id] ??= { ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, load: 0, itLoad: 0, solar: 0, battery: 0, bat: 0, heatSale: false, sun: 0, grid2: 0 };
    if (s.security?.access) s.security.access[id] ??= false;
  }
  if (s.rooms && typeof s.rooms === 'object') for (const r of ROOMS) s.rooms[r.id] ??= { id: r.id, owned: false, temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
}

export class SaveError extends Error {}

/** Brings a save of any older version up to date and checks its shape. Throws SaveError. */
export function migrate(raw: unknown): SaveGame {
  if (!raw || typeof raw !== 'object') throw new SaveError('not_a_save');
  const save = raw as any;
  if (typeof save.v !== 'number' || !save.state || typeof save.state !== 'object') throw new SaveError('not_a_save');
  if (save.v > SAVE_VERSION) throw new SaveError('too_new');
  while (save.v < SAVE_VERSION) {
    const m = migrations[save.v];
    if (!m) throw new SaveError('no_migration');
    m(save);
    save.v++;
  }
  const s = save.state as SimState;
  for (const k of ['rooms', 'racks', 'servers', 'switches', 'items', 'cables', 'offers', 'contracts', 'incidents', 'orders'] as const) {
    if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) throw new SaveError('broken');
  }
  for (const k of ['time', 'money', 'rep', 'stage', 'nid', 'rng', 'diff'] as const) {
    if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) throw new SaveError('broken');
  }
  if (!s.infra || !s.stats || !s.ledger || !s.research || !Array.isArray(s.research.done) || !Array.isArray(s.ach) || !s.inv) throw new SaveError('broken');
  if (!s.power || !SITE_IDS.every((id) => s.power[id]) || !s.robots || typeof s.robots !== 'object') throw new SaveError('broken');
  if (!s.ai || typeof s.ai !== 'object' || typeof s.ai.ver !== 'number' || !s.ai.nodes) throw new SaveError('broken');
  if (!s.plans || typeof s.plans !== 'object' || Array.isArray(s.plans)) throw new SaveError('broken');
  if (!Array.isArray(s.chal) || !Array.isArray(s.market) || !s.spot || typeof s.spot !== 'object' || !s.qpus || !s.quantum || !s.staff || !s.crew?.m || !s.furn || typeof s.furn !== 'object' || !s.paper || !Array.isArray(s.paper.issues) || !s.finds || !Array.isArray(s.finds.got) || !s.auction?.free || !s.cat || typeof s.cat.love !== 'number' || !s.company || !s.stories || !s.plant) throw new SaveError('broken');
  // A second book that makes no sense begins anew; the rest of the career is not touched.
  if (s.tale?.book !== undefined && !bookValid(s.tale.book)) delete s.tale.book;
  if (s.brand !== undefined && !brandValid(s, s.brand)) delete s.brand;
  if (s.cups !== undefined && !(Array.isArray(s.cups) && s.cups.length < 50 && s.cups.every((x) => typeof x === 'string'))) delete s.cups;
  if (s.chron !== undefined && !chronValid(s.chron)) delete s.chron;
  if (s.city !== undefined && !cityValid(s.city)) delete s.city;
  if (s.taster !== undefined && !tasterValid(s.taster)) delete s.taster;
  if (s.museum !== undefined && !museumValid(s.museum)) delete s.museum;
  if (s.nights !== undefined && !nightValid(s.nights)) delete s.nights;
  if (s.cargo !== undefined && !cargoValid(s.cargo)) delete s.cargo;
  if (s.junk !== undefined && !(Number.isInteger(s.junk) && s.junk >= 0 && s.junk <= 20)) delete s.junk;
  if (s.scenario && (s.scenario.own !== undefined || s.scenario.id === 'own')) { const own = checkScen(s.scenario.own); if (own && s.scenario.id === 'own') s.scenario.own = own; else s.scenario = null; }
  if (s.feasts !== undefined && (!s.feasts || typeof s.feasts !== 'object' || Array.isArray(s.feasts) || Object.values(s.feasts).some((y) => !Number.isFinite(y)))) delete s.feasts;
  if (!s.moon || typeof s.moon !== 'object' || !s.moon.stock || typeof s.moon.stock !== 'object') throw new SaveError('broken');
  if (!watchValid(s.watch) || !callValid(s.call) || !s.ring || typeof s.ring !== 'object') throw new SaveError('broken');
  if (!s.ship || typeof s.ship !== 'object' || !PORT[s.ship.port] || (s.ship.from !== null && !PORT[s.ship.from]) || !Array.isArray(s.ship.seen)) throw new SaveError('broken');
  if (!s.storm || typeof s.storm !== 'object' || !s.team || typeof s.team !== 'object' || !s.team.done) throw new SaveError('broken');
  if (!s.energy || typeof s.energy !== 'object' || (s.energy.tariff !== 'fix' && s.energy.tariff !== 'dyn')) throw new SaveError('broken');
  if (!s.hist || !Array.isArray(s.hist.h) || !Array.isArray(s.hist.d)) throw new SaveError('broken');
  if (!Array.isArray(s.events) || !s.tenders || typeof s.tenders !== 'object' || !s.security?.access || !SITE_IDS.every((id) => id in s.security.access)) throw new SaveError('broken');
  if (!['career', 'endless', 'tutorial'].includes(s.mode)) throw new SaveError('broken');
  for (const r of ROOMS) if (!s.rooms[r.id]) throw new SaveError('broken');
  save.meta = {
    gid: String(save.meta?.gid ?? newGid()).slice(0, 24),
    name: String(save.meta?.name ?? 'Data Center').slice(0, 32),
    mode: s.mode,
    created: Number(save.meta?.created) || Date.now(),
    updated: Number(save.meta?.updated) || Date.now(),
    played: Number(save.meta?.played) || 0,
  };
  normalize(s);
  return save as SaveGame;
}

/** Removes everything that belongs to a session rather than to the game: players and what they carried. */
export function normalize(s: SimState) {
  s.players = {};
  // A team job ends with the session: nobody is there any more.
  if (s.team) s.team.cur = null;
  const floor = { t: 'floor' as const, x: FIX.spawn.x, z: FIX.spawn.z, r: 0 };
  let n = 0;
  const put = () => ({ ...floor, x: FIX.spawn.x + (n % 3) * 0.6 - 0.6, z: FIX.spawn.z + Math.floor(n++ / 3) * 0.6 });
  for (const sv of Object.values(s.servers)) if (sv.loc.t === 'hand') sv.loc = put();
  for (const it of Object.values(s.items)) if (it.loc.t === 'hand') it.loc = put();
  for (const c of Object.values(s.cables)) if (!c.b) delete s.cables[c.id];
}

export function newGid(): string {
  return Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);
}

/** Wraps a state into a save. The state is copied and stripped of session data. */
export function toSave(state: SimState, meta: SaveMeta): SaveGame {
  const copy = JSON.parse(JSON.stringify(state)) as SimState;
  normalize(copy);
  return { v: SAVE_VERSION, meta: { ...meta, mode: copy.mode, updated: Date.now() }, state: copy };
}

export const MAX_SAVE_BYTES = 3_000_000;
export const DAY_MINUTES = C.DAY;
