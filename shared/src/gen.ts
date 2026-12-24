// Seeded random numbers and the generator for customer offers.
import { housePay } from './book';
import { referenceBuild } from './build';
import { modMul } from './decisions';
import { RIVAL_LEAD } from './rival';
import { FOCUS_SHARE, SCENARIO_BY_ID } from './scenarios';
import { servicesUnlocked, stageOf } from './career';
import { C } from './catalog';
import { salesPay } from './crew';
import { seasonOf } from './energy';
import type { CustEvent, CustSvc, Offer, Req, SimState, Tender, TrainJob } from './types';

/** Deterministic random number in [0, 1). The generator state is part of the game state. */
export function rnd(s: SimState): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: SimState, list: readonly T[]): T => list[Math.floor(rnd(s) * list.length)];

/** Customer names: a place or a word, then a word for the trade (exported for the build puzzles). */
export const NAME_A = ['Alpen', 'Glarus', 'Sihl', 'Blauberg', 'Mondschein', 'Furka', 'Tödi', 'Albula', 'Silvretta', 'Nord', 'Rhein', 'Helvet', 'Quanta', 'Pixel', 'Limmat', 'Säntis', 'Nova', 'Delta', 'Kiwi', 'Orbit', 'Lumen', 'Vektor', 'Zephyr', 'Kobalt', 'Aare', 'Gotthard', 'Neon', 'Fjord', 'Mosaik', 'Echo', 'Tessin', 'Bernina',
  'Rigi', 'Pilatus', 'Emme', 'Jura', 'Saphir', 'Komet', 'Falke', 'Atlas', 'Lötschberg', 'Engadin', 'Polar', 'Basalt', 'Iris', 'Matterhorn', 'Linth', 'Rhone',
  'Brienz', 'Sarnen', 'Weissenstein', 'Chasseral', 'Napf', 'Grimsel', 'Maloja', 'Bergell', 'Toggenburg', 'Zugerberg', 'Moléson', 'Calanda'];
export const NAME_B: Record<CustSvc, string[]> = {
  web: ['Shop', 'Media', 'Web', 'Travel', 'News', 'Design', 'Tickets', 'Mode', 'Reisen', 'Blog', 'Agentur', 'Markt', 'Portal', 'Café', 'Buchhandlung'],
  db: ['Bank', 'Finanz', 'Analytics', 'Logistik', 'Versicherung', 'Labs', 'Spedition', 'Apotheken', 'Hotels', 'Kliniken'],
  storage: ['Archiv', 'Cloud', 'Foto', 'Studio', 'Research', 'Film', 'Bibliothek', 'Vermessung', 'Architekten', 'Archäologie'],
  backup: ['Treuhand', 'Praxis', 'Kanzlei', 'Backup', 'Verwaltung', 'Notariat', 'Steuerbüro', 'Spital'],
  game: ['Games', 'Arena', 'Play', 'Esports', 'Craft', 'Quest', 'Pixelarena', 'Legends', 'Dungeon', 'Racing', 'Arcade', 'Speedrun'],
  gpu: ['Render', 'Vision', 'Robotik', 'Labor', 'Pixelwerk', 'Simulation', 'Animation', 'Sprachmodell'],
  mail: ['Bäckerei', 'Garage', 'Verein', 'Praxis', 'Schreinerei', 'Coiffeur', 'Gemeinde', 'Metzgerei', 'Gärtnerei', 'Kita', 'Bauernhof', 'Velowerkstatt', 'Musikschule'],
  stream: ['TV', 'Stream', 'Kino', 'Sport', 'Radio', 'Live', 'Podcast', 'Konzert', 'Theater', 'Festival'],
  bank: ['Privatbank', 'Kantonalbank', 'Börse', 'Vermögen', 'Bank', 'Zahlungen', 'Kreditbank', 'Wertschriften'],
  weather: ['Meteo', 'Wetterdienst', 'Klima', 'Prognose', 'Lawinendienst', 'Hagelwarnung', 'Flugwetter'],
};

const T = {
  web: { cores: [4, 8, 12, 16, 32, 64], ram: [8, 16, 32, 64, 128, 256], traffic: [15, 40, 110, 320, 900, 2500] },
  db: { cores: [4, 4, 8, 16, 32, 64], ram: [16, 32, 64, 128, 256, 512], tb: [0.5, 1, 2, 4, 8, 12], tier: [1, 2, 2, 3, 3, 3], tol: [0, 1, 1, 1, 1, 1], traffic: [5, 10, 30, 80, 200, 500] },
  storage: { cores: [4, 4, 4, 8, 8, 16], ram: [8, 8, 16, 32, 64, 64], tb: [4, 10, 24, 60, 140, 320], tol: [0, 1, 1, 1, 1, 1], traffic: [10, 30, 80, 250, 700, 2000] },
  backup: { cores: [4, 4, 4, 4, 8, 8], ram: [8, 8, 8, 16, 16, 32], tb: [6, 14, 36, 90, 200, 340], tol: [0, 0, 1, 1, 1, 1], traffic: [8, 20, 60, 150, 400, 1000] },
  game: { cores: [4, 8, 8, 12, 16, 32], ghz: [3.4, 3.6, 4.0, 4.0, 4.2, 4.4], ram: [16, 16, 32, 64, 128, 256], traffic: [10, 25, 60, 150, 400, 1000] },
  gpu: { cores: [4, 8, 8, 16, 16, 32], ram: [16, 32, 64, 128, 128, 256], gpus: [1, 1, 2, 2, 4, 4], vram: [16, 16, 16, 48, 48, 80], traffic: [20, 40, 80, 150, 300, 600] },
  // Small businesses: a few of them fit on one server, they pay little but stay for a long time.
  mail: { cores: [1, 1, 2, 2, 4, 4], ram: [2, 4, 4, 8, 8, 16], tb: [0.2, 0.5, 1, 1, 2, 4], tol: [0, 0, 1, 1, 1, 1], traffic: [2, 3, 5, 8, 15, 30] },
  // Video: lots of bandwidth and storage.
  stream: { cores: [4, 4, 8, 8, 16, 32], ram: [8, 16, 16, 32, 64, 128], tb: [2, 4, 10, 24, 60, 120], tol: [0, 0, 1, 1, 1, 1], traffic: [40, 100, 280, 700, 1800, 4500] },
  // Banks: fast and redundant disks, strict SLAs (and the security subscription), little traffic.
  bank: { cores: [4, 8, 8, 16, 32, 64], ram: [16, 32, 64, 128, 256, 512], tb: [0.5, 1, 2, 4, 8, 16], tier: [2, 2, 2, 3, 3, 3], tol: [1, 1, 1, 1, 1, 1], traffic: [5, 10, 25, 60, 150, 400] },
  // Weather simulations: many cores and much memory for a day or two.
  weather: { cores: [16, 24, 32, 48, 96, 128], ram: [32, 64, 96, 128, 256, 512], tb: [0.5, 1, 1, 2, 4, 8], tier: [1, 1, 2, 2, 3, 3], traffic: [5, 10, 15, 30, 60, 100] },
};
const SLA_BY_TIER = [[0.99], [0.99, 0.995], [0.99, 0.995, 0.999], [0.995, 0.999], [0.995, 0.999, 0.9999], [0.999, 0.9999]];
export const SLA_MULT: Record<string, number> = { '0.99': 1, '0.995': 1.12, '0.999': 1.35, '0.9999': 1.75 };
/** A geo-redundant contract needs two servers and pays nearly twice as much. */
export const GEO_PAY = 1.9;

export function reqFor(svc: CustSvc, tier: number): { req: Req; traffic: number } {
  const i = tier - 1;
  const t = T[svc] as Record<string, number[]>;
  const req: Req = { svc, cores: t.cores[i], ram: t.ram[i] };
  if (t.tb) req.tb = t.tb[i];
  if (t.tier && t.tier[i] > 1) req.tier = t.tier[i];
  if (t.tol && t.tol[i]) req.tol = t.tol[i];
  if (t.ghz) req.ghz = t.ghz[i];
  if (t.gpus) { req.gpus = t.gpus[i]; req.vram = t.vram[i]; }
  const traffic = t.traffic[i];
  if (traffic > 800) req.nic = 10000;
  return { req, traffic };
}

/** Hourly pay for a requirement. */
/** What a GB of graphics memory adds to a contract's value. */
export const GPU_GB_PAY = 3.5;

export function payFor(req: Req, traffic: number, sla: number, rep: number, refPrice: number): number {
  const diskVal = req.tier === 3 ? 2.2 : req.tier === 2 ? 1.2 : 0.35;
  let v = (req.cores ?? 0) * 1.1 + (req.ram ?? 0) * 0.12 + (req.tb ?? 0) * diskVal + traffic * 0.02;
  if (req.tol) v += 3;
  // Graphics cards are dear: their memory is worth this much, so a GPU server pays back about as fast as other servers
  // (it used to sit at the lower limit below, paying back in over two days whatever the reputation).
  if (req.gpus) v += req.gpus * (req.vram ?? 16) * GPU_GB_PAY;
  if (req.ghz) v += (req.ghz - 3) * 10;
  if (req.os === 'windows') v *= 1.1;
  const base = (10 + v * 1.8) * (SLA_MULT[String(sla)] ?? 1) * (1 + rep / 250);
  // Every contract pays back its hardware in about two game days at the latest.
  return Math.max(base, refPrice / (24 * 2.2));
}

export function maxTier(s: SimState): number {
  return Math.max(1, Math.min(stageOf(s).tier, 1 + Math.floor(s.rep / 16)));
}

/** Creates an offer that can be fulfilled with the parts researched so far. */
export function makeOffer(s: SimState, id: string, force?: { svc?: CustSvc; tier?: number }): Offer {
  const svcs = servicesUnlocked(s);
  // A scenario's own service comes more often (when it can be offered at all).
  const want = s.scenario ? SCENARIO_BY_ID[s.scenario.id]?.focus ?? s.scenario.focus : undefined;
  const focus = Array.isArray(want) ? want[rnd(s) < 0.5 ? 0 : 1] : want;
  const svc = force?.svc ?? (focus && svcs.includes(focus) && rnd(s) < FOCUS_SHARE ? focus : pick(s, svcs.length ? svcs : (['web'] as CustSvc[])));
  const top = maxTier(s);
  let tier = force?.tier ?? Math.max(1, top - Math.floor(rnd(s) * rnd(s) * 3));
  let r = reqFor(svc, tier);
  let ref = referenceBuild(r.req, s.research.done);
  while (!ref && tier > 1) {
    tier--;
    r = reqFor(svc, tier);
    ref = referenceBuild(r.req, s.research.done);
  }
  const slas = svc === 'backup' || svc === 'weather' ? [0.99, 0.995].slice(0, svc === 'backup' ? 1 : 2) : svc === 'bank' ? [0.999, 0.9999] : SLA_BY_TIER[tier - 1];
  const sla = pick(s, slas);
  if (svc !== 'storage' && svc !== 'backup' && svc !== 'stream' && svc !== 'weather' && (tier >= 2 || svc === 'bank') && rnd(s) < (svc === 'bank' ? 0.4 : 0.2)) r.req.os = 'windows';
  // Mail customers share a server, so the hardware floor counts only a part of one.
  const refPrice = (ref?.price ?? 600) / (svc === 'mail' ? C.MAIL_SHARE : 1);
  const pay = payFor(r.req, r.traffic, sla, s.rep, refPrice) * (0.92 + rnd(s) * 0.2) * (svc === 'bank' ? C.BANK_PAY : svc === 'weather' ? C.WEATHER_PAY : 1);
  const offer: Offer = {
    id,
    cust: pick(s, NAME_A) + ' ' + pick(s, NAME_B[svc]),
    req: r.req,
    sla,
    pay: Math.round(pay),
    days: svc === 'weather' ? 1 + Math.floor(rnd(s) * 2) : (2 + Math.floor(rnd(s) * (3 + tier))) * (svc === 'mail' ? 2 : 1),
    traffic: r.traffic,
    exp: s.time + 420 + Math.floor(rnd(s) * 240),
    tier,
  };
  // With a second data center, some larger customers want their service in both cities at once.
  if (!force && s.rooms.dc2?.owned && s.infra.fiber > 0 && tier >= 3 && svc !== 'backup' && rnd(s) < 0.3) {
    offer.geo = true;
    offer.sla = Math.max(sla, 0.999);
    offer.pay = Math.round(payFor(r.req, r.traffic, offer.sla, s.rep, refPrice) * GEO_PAY * (0.92 + rnd(s) * 0.2));
  }
  // From version 5 on, the own AI negotiates for the data center.
  if ((s.ai?.ver ?? 0) >= 5) offer.pay = Math.round(offer.pay * C.AI_PAY);
  // An efficient data center (green label from yesterday) wins customers that pay a little more.
  if (s.energy?.green) offer.pay = Math.round(offer.pay * C.GREEN_PAY);
  // With a high share of green power, some customers come for it and pay more.
  if (!force && (s.energy?.greenShare ?? 0) >= C.ECO_SHARE && rnd(s) < 0.3) { offer.eco = true; offer.pay = Math.round(offer.pay * C.ECO_PAY); }
  // A salesperson in the office negotiates a little more.
  if (s.staff?.sales) offer.pay = Math.round(offer.pay * salesPay(s));
  // Ahead of the rival: the market leader gets a little more.
  if (s.rival?.on && s.rival.ahead) offer.pay = Math.round(offer.pay * RIVAL_LEAD);
  // An advertising campaign from a decision.
  const ad = modMul(s, 'pay');
  if (ad !== 1) offer.pay = Math.round(offer.pay * ad);
  // A house that belongs to everybody: the whole town recommends it.
  if (housePay(s) !== 1) offer.pay = Math.round(offer.pay * housePay(s));
  return offer;
}

/** Customer rushes: which service they hit, how much more traffic it gets and how much better it pays. */
/** `season`: a rush that only comes in that season (1 summer, 3 winter), and then more often than the others. */
export const EVENT_KINDS: { k: CustEvent['k']; svc: CustSvc; mult: number; bonus: number; season?: number }[] = [
  { k: 'shop', svc: 'web', mult: 3, bonus: 1.5 },
  { k: 'launch', svc: 'game', mult: 3, bonus: 1.6 },
  { k: 'quarter', svc: 'db', mult: 2.5, bonus: 1.5 },
  { k: 'final', svc: 'stream', mult: 2.5, bonus: 1.6 },
  { k: 'xmas', svc: 'web', mult: 3.5, bonus: 1.8, season: 3 },
  { k: 'summer', svc: 'stream', mult: 3, bonus: 1.7, season: 1 },
  { k: 'tax', svc: 'db', mult: 2.5, bonus: 1.6, season: 0 },
  { k: 'semester', svc: 'web', mult: 2.5, bonus: 1.5, season: 2 },
  { k: 'election', svc: 'stream', mult: 3, bonus: 1.6 },
  { k: 'esports', svc: 'game', mult: 3, bonus: 1.7 },
  { k: 'payday', svc: 'bank', mult: 2.5, bonus: 1.6 },
  { k: 'storm', svc: 'weather', mult: 3, bonus: 1.7 },
  { k: 'photos', svc: 'storage', mult: 2.5, bonus: 1.5, season: 1 },
  { k: 'newsletter', svc: 'mail', mult: 3, bonus: 1.5 },
  { k: 'aihype', svc: 'gpu', mult: 2.5, bonus: 1.6 },
  { k: 'backupday', svc: 'backup', mult: 3, bonus: 1.5, season: 0 },
  { k: 'ski', svc: 'stream', mult: 3, bonus: 1.6, season: 3 },
  { k: 'mmo', svc: 'game', mult: 3, bonus: 1.6, season: 2 },
  { k: 'concert', svc: 'web', mult: 4, bonus: 1.8 },
  { k: 'lottery', svc: 'db', mult: 2.5, bonus: 1.6 },
  { k: 'render', svc: 'gpu', mult: 2.5, bonus: 1.7 },
  { k: 'heatwave', svc: 'weather', mult: 3, bonus: 1.6, season: 1 },
  { k: 'greetings', svc: 'mail', mult: 3, bonus: 1.5, season: 3 },
  { k: 'gamejam', svc: 'game', mult: 2.5, bonus: 1.5, season: 0 },
  { k: 'archive', svc: 'backup', mult: 3, bonus: 1.5, season: 2 },
  { k: 'marathon', svc: 'stream', mult: 3, bonus: 1.6 },
  { k: 'startup', svc: 'web', mult: 3, bonus: 1.6 },
  { k: 'quizshow', svc: 'game', mult: 3, bonus: 1.6 },
  { k: 'scan', svc: 'storage', mult: 2.5, bonus: 1.5 },
  { k: 'audit', svc: 'bank', mult: 2.5, bonus: 1.7, season: 3 },
  { k: 'easter', svc: 'web', mult: 3, bonus: 1.6, season: 0 },
  { k: 'eclipse', svc: 'stream', mult: 3.5, bonus: 1.7 },
  { k: 'spam', svc: 'mail', mult: 3, bonus: 1.5 },
  { k: 'snowstorm', svc: 'weather', mult: 3, bonus: 1.7, season: 3 },
  { k: 'satellite', svc: 'storage', mult: 2.5, bonus: 1.6 },
  { k: 'summersale', svc: 'web', mult: 3, bonus: 1.6, season: 1 },
  { k: 'photo', svc: 'storage', mult: 2.5, bonus: 1.5 },
  { k: 'league', svc: 'game', mult: 3, bonus: 1.6 },
  { k: 'exams', svc: 'db', mult: 2.5, bonus: 1.5 },
  { k: 'valentine', svc: 'web', mult: 3, bonus: 1.6, season: 3 },
  { k: 'pollen', svc: 'weather', mult: 3, bonus: 1.6, season: 0 },
  { k: 'bookfair', svc: 'web', mult: 2.5, bonus: 1.5, season: 2 },
  { k: 'podcast', svc: 'stream', mult: 3, bonus: 1.6 },
  { k: 'census', svc: 'db', mult: 2.5, bonus: 1.6 },
  { k: 'cartoon', svc: 'gpu', mult: 3, bonus: 1.7 },
  { k: 'dividend', svc: 'bank', mult: 2.5, bonus: 1.6, season: 0 },
  { k: 'ransomalert', svc: 'backup', mult: 3, bonus: 1.6 },
  { k: 'jobfair', svc: 'mail', mult: 3, bonus: 1.5 },
  { k: 'harvest', svc: 'weather', mult: 3, bonus: 1.6, season: 2 },
  { k: 'deadline', svc: 'gpu', mult: 2.5, bonus: 1.6 },
  { k: 'cupfinal', svc: 'stream', mult: 3, bonus: 1.6, season: 1 },
  { k: 'yearbackup', svc: 'backup', mult: 3, bonus: 1.6, season: 3 },
  { k: 'shopping', svc: 'bank', mult: 2.5, bonus: 1.6, season: 2 },
  { k: 'filmarchive', svc: 'storage', mult: 2.5, bonus: 1.5 },
  { k: 'protein', svc: 'gpu', mult: 2.5, bonus: 1.7 },
  { k: 'vote', svc: 'mail', mult: 3, bonus: 1.5 },
  { k: 'regatta', svc: 'weather', mult: 3, bonus: 1.6, season: 1 },
  { k: 'mortgage', svc: 'bank', mult: 2.5, bonus: 1.6 },
  { k: 'migration', svc: 'backup', mult: 3, bonus: 1.5 },
  { k: 'aihack', svc: 'gpu', mult: 2.5, bonus: 1.7 },
  { k: 'inventory', svc: 'db', mult: 2.5, bonus: 1.5, season: 0 },
  { k: 'drone', svc: 'storage', mult: 2.5, bonus: 1.6, season: 1 },
  { k: 'retro', svc: 'game', mult: 3, bonus: 1.6, season: 3 },
  { k: 'clubnews', svc: 'mail', mult: 3, bonus: 1.5 },
  { k: 'yearbook', svc: 'storage', mult: 2.5, bonus: 1.5 },
  { k: 'fiscalarchive', svc: 'backup', mult: 3, bonus: 1.6, season: 0 },
  { k: 'festtickets', svc: 'db', mult: 2.5, bonus: 1.6, season: 1 },
  { k: 'foehn', svc: 'weather', mult: 3, bonus: 1.6, season: 2 },
  { k: 'bonus13', svc: 'bank', mult: 2.5, bonus: 1.6, season: 3 },
  { k: 'insurance', svc: 'bank', mult: 2.5, bonus: 1.5 },
  { k: 'adfilm', svc: 'gpu', mult: 2.5, bonus: 1.7 },
  { k: 'chessolymp', svc: 'game', mult: 3, bonus: 1.5 },
  { k: 'invites', svc: 'mail', mult: 3, bonus: 1.5, season: 0 },
  { k: 'snapshot', svc: 'backup', mult: 3, bonus: 1.5, season: 1 },
  { k: 'skiopening', svc: 'stream', mult: 3, bonus: 1.6, season: 3 },
  { k: 'hailstorm', svc: 'weather', mult: 2.5, bonus: 1.6 },
  { k: 'vrlaunch', svc: 'game', mult: 3, bonus: 1.5 },
  { k: 'pension', svc: 'bank', mult: 2.5, bonus: 1.5 },
  { k: 'gardenshow', svc: 'web', mult: 3, bonus: 1.5, season: 0 },
  { k: 'holidays', svc: 'db', mult: 2.5, bonus: 1.6, season: 1 },
  { k: 'carnival', svc: 'stream', mult: 3, bonus: 1.6, season: 3 },
];

/** A rush announced one game day ahead, for a service customers already ask for. */
export function makeEvent(s: SimState, id: string): CustEvent | null {
  const svcs = servicesUnlocked(s);
  // The rush starts a day later: it belongs to the season of that day.
  const at = s.time + C.DAY, season = seasonOf(at);
  const kinds = EVENT_KINDS.filter((k) => svcs.includes(k.svc) && (k.season === undefined || k.season === season));
  if (!kinds.length) return null;
  const seasonal = kinds.filter((k) => k.season !== undefined);
  const e = seasonal.length && rnd(s) < 0.5 ? pick(s, seasonal) : pick(s, kinds);
  return { id, k: e.k, svc: e.svc, at, until: at + 180 + Math.round(rnd(s) * 120), mult: e.mult, bonus: e.bonus, earned: 0 };
}

const TENDER_CUST = ['Kanton', 'Stadtverwaltung', 'Spitalverbund', 'Bundesamt', 'Verkehrsbetriebe', 'Hochschule', 'Kantonalbank', 'Energiewerk', 'Wetterdienst', 'Bahnbetrieb', 'Post', 'Forschungsanstalt',
  'Flughafen', 'Feuerwehrverband', 'Zollverwaltung', 'Gemeindeverband', 'Schulamt', 'Wasserversorgung', 'Seilbahnverbund', 'Staatsarchiv'];

/** A tender: several servers of one kind for one large customer, with time to prepare and a bonus for being on time. */
export function makeTender(s: SimState, id: string): Tender | null {
  const svcs = servicesUnlocked(s).filter((x) => x !== 'backup' && x !== 'mail');
  if (!svcs.length) return null;
  const svc = pick(s, svcs);
  let tier = Math.max(1, maxTier(s) - 1);
  let r = reqFor(svc, tier), ref = referenceBuild(r.req, s.research.done);
  while (!ref && tier > 1) { tier--; r = reqFor(svc, tier); ref = referenceBuild(r.req, s.research.done); }
  if (!ref) return null;
  const n = Math.min(8, 3 + Math.floor(rnd(s) * (2 + s.stage / 4)));
  const sla = pick(s, SLA_BY_TIER[tier - 1]);
  const pay = Math.round(payFor(r.req, r.traffic, sla, s.rep, ref.price) * 1.3 * (0.95 + rnd(s) * 0.15));
  return {
    id, cust: pick(s, NAME_A) + ' ' + pick(s, TENDER_CUST), n, req: r.req, sla, pay, days: 4 + Math.floor(rnd(s) * 4), traffic: r.traffic, tier,
    exp: s.time + C.DAY, prep: 360 + n * 60, bonus: Math.round(pay * n * 12), rep: Math.min(60, 10 + tier * 8),
  };
}

/** What a customer pays per TFLOPS-minute of a training job (was 0.05: a training server rarely paid for itself). */
export const TRAIN_PAY = 0.07;

const JOB_CUST = ['Robotik', 'Sprachlabor', 'Bildanalyse', 'Wetterdienst', 'Genomik', 'Übersetzung', 'Chatwerk', 'Prognose',
  'Musikgenerator', 'Medizinbild', 'Verkehrsmodell', 'Agrarsensorik', 'Spracherkennung', 'Videoanalyse'];

/** A customer's training job: bigger with the stage, paid on completion, with a deadline that leaves room. */
export function makeTrainJob(s: SimState, id: string): TrainJob {
  const big = s.research.done.includes('gpu2');
  const need = Math.round((30000 + rnd(s) * 120000) * (1 + (s.ai?.ver ?? 0) * 0.4) / 1000) * 1000;
  const vram = pick(s, big ? [16, 48, 48, 80] : [16, 16, 48]);
  return {
    id, cust: pick(s, NAME_A) + ' ' + pick(s, JOB_CUST), need, vram, pay: Math.round(need * TRAIN_PAY * (vram >= 48 ? 1.2 : 1)),
    dur: Math.max(360, Math.round(need / 100)), exp: s.time + 720, done: 0,
  };
}
