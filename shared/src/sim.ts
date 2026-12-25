// The authoritative simulation. It runs unchanged in the browser (solo) and on the server (co-op).
import { aiFit, canInstall, cardTf, liveGpus, osSupports, postCheck, raidAlive, raidInfo, rebuildTime, serverDraw, specs, trainTf, unmetShared, swapSlot } from './build';
import { CHALLENGES, chalFacts, chalProgress, challengesOpen } from './challenges';
import { fairNow, listingPrice, listingTime, makeFair, partPrice, shipping } from './market';
import { cleanHolds, dailyOpen, dailyProgress, makeDaily } from './daily';
import { spotEligible, spotOffer, spotBase, spotOpen } from './spot';
import { SCENARIO_BY_ID, applyStart, scenarioProgress } from './scenarios';
import { skyOf } from './forecast';
import { cargoGo, cargoPick, stepCargo } from './cargo';
import { NIGHT_MOOD, nightDone } from './nightround';
import { MUSEUM_FEE, museumAuto, museumDay, museumReady, museumSet, newMuseum } from './museum';
import { appFast, stepTaster, tasterHome, tasterNo, tasterSay, tasterSees, tasterYes } from './taster';
import { applyScen, checkScen, scenLock, scenRule, scenTime } from './ownscen';
import { applyToday, todayScore } from './today';
import { applyPuzzle, puzzleDefOf, puzzleOn, puzzleServed, puzzleStars, puzzleValue } from './puzzles';
import { validLook } from './look';
import { ROLES, ROLE_JOB, ROLE_PAY, ROLE_RES, ROLE_SHIP, roleOf, roleOnline } from './roles';
import { RIVAL_GAP, RIVAL_WAIT, RIVAL_NAMES, RIVAL_SPREAD, RIVAL_SWITCH, TAKEOVER_SHARE, canTakeover, growRival, newRival, nextRival, rivalFar, rivalOn, rivalOpen, takeoverPrice } from './rival';
import { MEGA_BY_ID, MEGA_STAGES, megaOpen, megaPay, megaRes, megaStage, megaTrain, uplinkMbps } from './mega';
import { AWARD_HOURS, AWARD_MIN, AWARD_MIN_CUST, AWARD_REP, YEAR_HOURS, YEAR_MIN, YEAR_REP, YEAR_SCORE, awardParts, awardTotal, awardsOpen, medalOf, newAward } from './awards';
import { DECISION_BY_ID, DECISION_REST, DECISION_REST_MAX, COMET_WAIT, COMET_RES, COMET_TIME, SWING_LEFT, PROBE_WAIT, PROBE_REP, CLASS_REP, FILM_WAIT, WHALE_WAIT, WHALE_REP, SOS_WAIT, SOS_REP, FLOTSAM_WAIT, FREIGHT_WAIT, KITE_LEFT, SQUALL_LEFT, STOW_JOBS, STOW_TIME, EQUATOR_REP, EQUATOR_RES, EQUATOR_TIME, FIRE_JOBS, FIRE_REP, FIRE_TIME, GUEST_RES, GUEST_TIME, HELP_PAY, HELP_REP, HELP_TIME, JURY_REP, JURY_RES, JURY_TIME, MASCOT_REP, PRICETEST_PAY, PRICETEST_REP, PRICETEST_TIME, AIRCON_JOBS, AIRCON_KWH, AIRCON_TIME, AUDIT2_JOBS, AUDIT2_JOBS_TIME, AUDIT2_PAY, AUDIT2_REP, AUDIT2_TIME, ECO_KWH, ECO_RES, ECO_TIME, LEASE_PAY, LEASE_TIME, ONBOARD_FAST, ONBOARD_SLOW, ONBOARD_SLOW_TIME, ONBOARD_TIME, PRIZE_RES, PRIZE_TIME, CONSULT_JOBS, CONSULT_RES, CONSULT_TIME, FANTEST_KWH, FANTEST_REP, FANTEST_TIME, PEAK_KWH, PEAK_PAY, PEAK_TIME, SCHOLAR_REP, SCHOLAR_RES, SCHOLAR_TIME, SHOW_JOBS, SHOW_JOBS_TIME, SHOW_PAY, SHOW_REP, SHOW_TIME, SWAP_JOBS, SWAP_TIME, BACK_JOBS, BACK_TIME, BETA_RES, BETA_TIME, OPENDATA_PAY, OPENDATA_REP, OPENDATA_TIME, POOL_KWH, POOL_TIME, RECYCLE_REP, TRAINEE_JOBS, TRAINEE_REP, TRAINEE_RES, TRAINEE_TIME, COOP_PAY, COOP_RES, COOP_TIME, EXCL_PAY, EXCL_RES, EXCL_TIME, PIZZA_JOBS, PIZZA_TIME, RAIN_KWH, RAIN_TIME, REPAIR_REP, RUN_JOBS, RUN_REP, RUN_TIME, COFFEE_JOBS, COFFEE_TIME, LECTURE_REP, LECTURE_RES, LECTURE_TIME, INNOV_JOBS, INNOV_JOBS_TIME, INNOV_RES, INNOV_TIME, SOLARCLEAN_KWH, SOLARCLEAN_TIME, SUBLET_JOBS, SUBLET_TIME, GAUDIT_KWH, GAUDIT_REP, GAUDIT_TIME, MNIGHT_JOBS, MNIGHT_JOBS_TIME, MNIGHT_KWH, MNIGHT_KWH_TIME, NEWS_PAY, NEWS_TIME, PARTY_JOBS, PARTY_TIME, DONATEHW_REP, FRESHAIR_KWH, FRESHAIR_TIME, MEETUP_RES, MEETUP_TIME, OPENDAY_JOBS, OPENDAY_REP, OPENDAY_TIME, REF_PAY, REF_REP, REF_TIME, WORKSHOP_JOBS, WORKSHOP_JOBS_TIME, WORKSHOP_PAY, WORKSHOP_TIME, DONATE_JOBS, DONATE_TIME, LOYALTY_PAY, LOYALTY_TIME, PLEDGE_KWH, PLEDGE_TIME, RCONF_RES, RCONF_TIME, TOUR_JOBS, TOUR_TIME, BONUS_MUL, BONUS_TIME, CYCLING_PAY, CYCLING_TIME, MENTOR_JOBS, MENTOR_TIME, TRIP_RES, TRIP_TIME, WEATHER_KWH, WEATHER_TIME, APPRENTICE_JOBS, APPRENTICE_TIME, AUDIT_KWH, AUDIT_TIME, CERT_PAY, CERT_TIME, EXPO_PAY, EXPO_TIME, OPEN_RES, OPEN_TIME, PATENT_REP, COOL_KWH, COOL_TIME, GRANT_RES, GRANT_TIME, HEAT_TIME, SPONSOR_PAY, SPONSOR_TIME, UNI_RES, CONF_PAY, CONF_TIME, CREDITS_KWH, CREDITS_TIME, NIGHT_JOBS, NIGHT_TIME, TEAM_RES, TEAM_TIME, TV_PAY, TV_TIME, ADS_PAY, ADS_TIME, BET_TIME, DECISIONS, DECISION_GAP, DECISION_SPREAD, INTERN_JOBS, INTERN_TIME, OVERTIME_RES, OVERTIME_TIME, POWER_KWH, POWER_TIME, STARTUP_TIME, STARTUP_WIN, decisionsOpen, makeDecision, modMul } from './decisions';
import { STORIES, STORY_BY_ID, chapterReady, storyOpen } from './stories';
import { calmAdvance, calmOpen } from './calm';
import { makeQJob, qQueued, qpuOnCampus, qpuQuality, qpuSite, slotFree } from './quantum';
import { ACHIEVEMENTS, CLEAN_WINDOW, titleOf, LAST_STAGE, RESEARCH, RESEARCH_BY_ID, STAGES, faultStage, servedTb, faultsEnabled, goalProgress, roomUnlocked, stageOf, ownMoney } from './career';
import { JUNK_MAX, JUNK_PAY, AI_SERVICES, HYDRO_LEVELS, STAFF, isSpare, WIND_LEVELS, isCampusSvc, BATTERY_LEVELS, LIQUID_LEVELS, SOLAR_LEVELS, relOf, C, COOL_LEVELS, FIBER2, FIBER_LEVELS, OS_LIST, PARTS, PDU_LEVELS, SERVICES, UPLINK_LEVELS, UPS_LEVELS, aiVersion, partOf } from './catalog';
import { CARGO, CARGO_KEEP, CARGO_KINDS, MOON, MOON_CUST, MOON_STEPS, REACTOR_LEVELS, SHIELD_PRICE, isMoonSvc, moonBatteryW, moonCool, moonCustomers, moonDay, moonLacks, moonLeft, moonLink, moonProgress, moonServers, moonSun, moonSupply, newMoon, nightNeed, reactorW, sitePrice } from './moon';
import { CALL_BY_ID, CALL_HOLD, GYM_CALL, RING_FIRST, RING_GAP, RING_SPREAD, applyCall, callFixed, callServices, callStars, callTime, callTip, newRing, newRingCall, randomCall, ringOpen, ringPay, ringRep } from './calls';
import { WATCH_DIESEL, WATCH_HEAL, WATCH_BONUS, WATCH_LEAD, WATCH_MONEY, WATCH_PICK, WATCH_PREP, WATCH_TRUST, applyWatch, watchUpsCap, watchCustomer, watchCut, watchDrain, watchGap, watchKinds, watchLen, watchOffer, watchPoints, watchServed } from './watch';
import { BREAK, FLIGHTS, SPACE_CARD, SPACE_CARD_MIN, SPACE_PRIZE, SPACE_REP, arrived, cargoSlots, covered, flightDelay, flightPrice, flightTime, inFlight, isModule, missionTo, newSpace, nextWindow, planetOpen, starsFor } from './space';
import { checkOwn, ownDef } from './owncall';
import { FEAST_BY_ID, feastHad } from './feasts';
import { stepChron } from './chron';
import { WAVE_GIFTS, WAVE_MOOD, WAVE_REP, cityHash, cityNext, stepCity, waveTip } from './city';
import { BRAND_FEE, BRAND_LAUNCH, BRAND_MAX, WORKS, brandHour, brandOpen, checkDesign, fitsOrder, launch, markName, newBrand, test } from './brand';
import { BOOK, BOOK_CH, DOORS_LEN, GYM_SENT, VOTE_MAX, bookOf, bookProgress, bookReady, chapterOn, chapterPay, doorsBad, doorsCost, doorsMess, doorsVotes, newBook, noaFast, roomRent, votes } from './book';
import { CAT_COATS, catGift, catName, catNight, feedCat, newCat, petCat } from './cat';
import { AUCTION_ASKS, AUCTION_GAP, AUCTION_OPEN, JUMP, auctionsOn, bidPrice, newAuctions, ninaHint, openAuction, placeBid, startLot, stepAuction } from './auction';
import { FIND_REACH, newFinds, stepFinds, takeFind } from './finds';
import { PAPER_DAYS, PAPER_FX, PAPER_KINDS, PAPER_LEADS, newPaper, paperMark, paperOn, printPaper } from './paper';
import { signText, CUPS, ARCADE_CAP, ARCADE_GAMES, ARCADE_LIST, FURN_AGAIN, FURN_BACK, FURN_BY_ID, FURN_SAYS, allHearts, furnBad, furnSpot, roomHearts } from './furn';
import { TALE_BY_ID, newTale, stageScene, taleMoney } from './tale';
import { DUO_BY_ID, DUO_FIRST, DUO_GAP, duoNext, CHAT_MOOD, CREW_BY_ID, EXPRESS_MOOD, FIRE_MOOD, GIFT_MOOD, MOOD_START, PERK, PERK_CHANGE, PERK_LEVEL, TEACH, TREATS, TREAT_MOOD, crewDue, crewLevel, crewWage, crewWages, crewWho, crewWish, expressFree, hasPerk, newCrew, resFast, techFast } from './crew';
import { NEPTUNE_WARN, PLANET, PLUTO_REP, URANUS_SAVE, VENUS_COOL, outpost } from './planets';
import { COLONY, COLONY_MAX, COLONY_NEEDS, MARS, MARS_MBPS, MARS_PAY, colonyContract, colonyId, colonyNeeds, colonyPay, colonyUp, marsPrice, marsSun, newMars, placeOk } from './mars';
import { PILOT_STAY, PORT, SHIP, CARD_CHANCE, CARD_MIN, shipDelay, atSea, bestPort, newShip, portFee, sailTime, seaLink, shipPay, wishOf } from './ship';
import { HEAVY_APART, HEAVY_GOAL, HEAVY_REACH, HEAVY_START, SYNC_HOLD, SYNC_NEAR, SYNC_ROUNDS, TEAM_ALONE, TEAM_FAST, TEAM_FIRST, TEAM_GAP, TEAM_REP, TEAM_REST, JOB_TIME, TEAM_WAIT, heavyGoal, newTeam, relayOk, syncSpots, teamKinds, teamLevel, teamOnline, teamOpen, teamPay, teamReward } from './team';
import { STORM_CUST, STORM_CUT_GEN, STORM_DDOS, STORM_FIRST, STORM_GAP, STORM_LEN, STORM_LEVELS, STORM_NOON, STORM_PREPS, STORM_REP, STORM_SLA, STORM_START, STORM_WAVES, newNight, newStorm, stormCut, stormGen, stormUnits, stormVictims, stormNow, stormOpen, stormPrice, stormResult, stormReward, stormShare, stormStars } from './storm';
import { climateOf, plantPower, capFactor, copFactor, newEnergy, outsideTemp, priceNow, seasonOf, siteTemp, sunFactor, upsLoad } from './energy';
import { SLA_MULT, makeEvent, makeOffer, makeTender, makeTrainJob, rnd } from './gen';
import { findPath, workSpot } from './path';
import type { Mission, AiNode, AiState, CustEvent, Plan, WearKind, Cable, Cmd, Contract, Incident, IncidentKind, Item, Ledger, NewGameOpts, Offer, Daily, DailyTask, Player, Power, Req, Robot, RoomId, Server, SimEvent, SimState, SiteId, StormNight, TeamJob, TeamKind, ToastLevel, StaffRole } from './types';
import { FIX, FIX2, OFFICE, RACK, REMOTE, ROOM, ROOMS, SITES, SITE_IDS, WORLD_X, WORLD_Z, fiberDev, fiberSite, perSite, siteArg, siteOwned, devPos, hasSite2, rackDef, rackId, rackSite, roomAt, siteAt, siteKind, siteOf, unitsOf, type Vec3 } from './world';

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 64;
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const emptyLedger = (day: number): Ledger => ({ day, inc: 0, power: 0, rent: 0, fees: 0, pen: 0, buy: 0, wage: 0 });
/** Parts a blueprint takes from the store, by part id. */
export function planParts(p: Plan): Record<string, number> {
  const need: Record<string, number> = {};
  for (const id of [p.case, p.mb, ...p.cpus, ...p.ram, ...p.disks, p.psu, p.nic, ...p.gpus]) if (id) need[id] = (need[id] ?? 0) + 1;
  return need;
}
/** The customer rush running right now for a service, if any. */
export const rushFor = (s: SimState, svc: string): CustEvent | undefined => s.events?.find((e) => e.svc === svc && s.time >= e.at && s.time < e.until);
export const newAi = (): AiState => ({ name: 'Atlas', ver: 0, live: 0, run: null, users: 0, offers: [], jobs: [], nextJob: 0, cap: 0, inst: 0, tf: 0, inc: 0, nodes: {} });
export const newPower = (): Power => ({ ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, load: 0, itLoad: 0, solar: 0, battery: 0, bat: 0, heatSale: false, sun: 0, grid2: 0 });

function newServer(id: string, caseId: string, loc: Server['loc']): Server {
  return {
    id, name: 'SRV-' + id.slice(1).padStart(3, '0'), loc, case: caseId, mb: null, cpus: [], ram: [], disks: [], psu: null, nic: null, gpus: [], gpuH: [], inst: null,
    psuBad: 0, psuWarn: false, fanBad: false, fanWarn: false, pw: 'off', t: 0, post: [], warn: [], okOnce: false,
    raid: null, lost: false, os: null, svc: null, job: null, contracts: [], thr: false, dirty: false,
    hasPw: false, online: false, q: 0, draw: 0, temp: C.T_AMBIENT, nf: 1,
  };
}

export function newGame(o: NewGameOpts): SimState {
  const s: SimState = {
    mode: o.mode,
    diff: o.mode === 'tutorial' ? 0 : (o.diff ?? 2),
    rng: (o.seed ?? Math.floor(Math.random() * 2 ** 31)) | 0,
    nid: 1,
    time: 8 * 60,
    money: o.capital ?? (o.mode === 'tutorial' ? 2000 : 2500),
    loan: 0,
    rep: 10,
    stage: 1,
    stats: { earned: 0, built: 0, done: 0, lost: 0, outOk: 0, ddosOk: 0, coolOk: 0, swaps: 0, postFail: 0, cleanAt: 0, premiumDays: 0, tenders: 0, rushes: 0, jobs: 0, rswaps: 0, greenRun: 0, accepted: 0, sold: 0, dailies: 0, qjobs: 0, stories: 0, dayBreaches: 0, goodDays: 0 },
    ledger: emptyLedger(0),
    ledgerPrev: emptyLedger(-1),
    ach: [],
    inv: {},
    research: { done: [], cur: null },
    infra: { uplink: 0, ddosSub: false, wan: 0, fiber: 0, fiber2: false, fiberCut: false, fiberUse: 0 },
    power: perSite(() => newPower()),
    energy: newEnergy(),
    hist: { h: [], d: [] },
    security: { sub: false, access: perSite(() => false) },
    intruder: null,
    events: [],
    tenders: {},
    nextEvent: 8 * 60 + C.DAY,
    nextTender: 8 * 60 + C.DAY,
    nextInc: 8 * 60 + 600,
    nextOffer: 8 * 60 + 5,
    rate: 0,
    rooms: {}, racks: {}, servers: {}, switches: {}, items: {}, cables: {}, offers: {}, contracts: {}, incidents: {}, orders: {}, robots: {}, players: {},
    ai: newAi(),
    plans: {},
    chal: [],
    fair: null,
    nextFair: 2 * C.DAY,
    market: [],
    daily: null,
    spot: { on: false, mult: 1, cores: 0, gpus: 0, inc: 0, total: 0 },
    qpus: {},
    quantum: { offers: [], jobs: [], next: 60 },
    staff: { tech: false, sales: false, buy: false, res: false },
    crew: newCrew(),
    furn: {},
    stories: {},
    company: { name: '', color: 0, logo: 0, deco: {}, title: 0 },
    plant: { wind: 0, hydro: 0 },
    autoAssign: false,
    restock: { on: false, min: {} },
    decision: null,
    nextDecision: 0,
    mods: [],
    finds: newFinds(),
    auction: newAuctions(),
    cat: newCat(o.seed ?? Math.floor(Math.random() * 1e6)),
    paper: newPaper(o.seed ?? Math.floor(Math.random() * 1e6)),
    award: newAward(),
    awards: [],
    mega: {},
    moon: newMoon(),
    storm: newStorm(),
    team: newTeam(),
    ship: newShip(),
    space: newSpace(),
    mars: newMars(),
    tale: o.mode === 'career' ? newTale() : null,
    watch: null,
    call: null,
    ring: newRing(),
    rival: null,
    subs: [],
    reviews: [],
    revN: 0,
    revSum: 0,
    offline: null,
  };
  for (const r of ROOMS) s.rooms[r.id] = { id: r.id, owned: r.id === 'closet', temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  const rk = rackId('closet', 0);
  s.racks[rk] = { id: rk, room: 'closet', slot: 0, pdu: 0, liq: 0, trip: false, ov: 0, load: 0 };
  // The first rack comes with a small switch that is already powered.
  const sw = 'w' + s.nid++;
  s.switches[sw] = { id: sw, model: 'sw8', rack: rk, u: RACK.units, hasPw: true, up: false };
  const c1 = 'c' + s.nid++;
  s.cables[c1] = { id: c1, k: 'pwr', a: { d: sw, p: 0 }, b: { d: 'pdu:' + rk, p: 0 }, hold: null };
  if (o.mode !== 'tutorial') {
    const c2 = 'c' + s.nid++;
    s.cables[c2] = { id: c2, k: 'net', a: { d: sw, p: 0 }, b: { d: 'router', p: 0 }, hold: null };
  }
  if (o.mode === 'tutorial') {
    const id = 'o' + s.nid++;
    // The tutorial customer wants a server that survives a disk failure, so the first build already has a RAID 1.
    s.offers[id] = { id, cust: 'Alpen Shop', req: { svc: 'web', cores: 4, ram: 8, tol: 1 }, sla: 0.99, pay: 24, days: 3, traffic: 15, exp: 1e9, tier: 1 };
  } else {
    for (let i = 0; i < 2; i++) { const id = 'o' + s.nid++; s.offers[id] = makeOffer(s, id, { svc: 'web', tier: 1 }); }
    // The first customer of the story really is one.
    if (s.tale) Object.values(s.offers)[0].cust = 'Kurier Flitz';
  }
  if (o.mode === 'endless' && (o.scenario || o.sandbox)) applyStart(s, o.scenario, o.sandbox);
  else if (o.mode === 'endless' && o.today) applyToday(s, o.today);
  else if (o.mode === 'endless' && checkScen(o.own)) applyScen(s, checkScen(o.own)!);
  else if (o.mode === 'endless' && o.call) { const own = typeof o.call === 'object' && 'own' in o.call ? checkOwn(o.call.own) : null, def = own ? ownDef(own) : typeof o.call === 'string' ? CALL_BY_ID[o.call] : 'own' in o.call ? null : randomCall(o.call.seed, o.call.lvl); if (def) applyCall(s, def, (id, cs, rack, u) => newServer(id, cs, { t: 'rack', rack, u })); if (own && s.call) s.call.own = own; }
  else if (o.mode === 'endless' && o.watch) applyWatch(s, (id, cs, rack, u) => newServer(id, cs, { t: 'rack', rack, u }));
  else if (o.mode === 'endless' && (o.puzzleDef || o.puzzle)) applyPuzzle(s, o.puzzleDef ?? o.puzzle!);
  // A normal endless game starts calm unless the player asked for everything at once.
  else if (o.mode === 'endless' && o.calm !== false) { s.calm = true; s.calmLvl = 0; }
  return s;
}

/** Largest loan the bank grants: a fixed amount to start with, later what the customers under contract pay in a day (one big penalty would otherwise ruin a big company for good). */
export const maxLoan = (s: SimState) => {
  let pay = 0;
  for (const c of Object.values(s.contracts)) pay += c.pay;
  return Math.max(2000 * Math.max(1, Math.min(s.stage, LAST_STAGE)) * (s.mode === 'endless' ? 5 : 1), Math.floor((pay * 24) / 1000) * 1000);
};
/** Customers forgive more on the easy difficulty: reputation losses from breaches and lost contracts are halved. */
export const repLoss = (s: SimState) => (s.diff <= 1 ? 0.5 : 1) * (hasPerk(s, 'sales', 1) ? PERK.loyal : 1);
export const costFactor = (s: SimState) => (s.mode === 'tutorial' ? 0 : s.diff === 3 ? 1.25 : s.diff <= 1 ? 0.8 : 1);
export const slaBudget = (sla: number) => (1 - sla) * C.SLA_WINDOW;
/** The downtime account at which a customer leaves: three times the SLA's budget and three quarters of an hour more. */
export const lossLimit = (sla: number) => slaBudget(sla) * 3 + 45;
/** Game minutes until this customer leaves if nothing changes, or null while its downtime account does not grow. */
export const lossIn = (c: Contract): number | null => (c.drain && c.drain > 0 ? Math.max(0, (lossLimit(c.sla) - c.D) / c.drain) : null);
/** Customers leaving within this many game minutes of the one before count as one run: the n-th of a run costs 1/n of the reputation. */
export const LOSS_RUN = 60;
/** Minutes on the downtime account that a customer over the limit forgets at least per day of good service (or as much as the SLA allows, if that is more). */
export const SLA_HEAL = 240;
/** What a parts cabinet hands out. */
const TAKE_KINDS = ['disk', 'psu', 'fan', 'gpu', 'switch'];
/** So many hearts of cosiness bring reputation, one each. */
export const COSY_REP = 20;
/** Toni pays a little more than others. */
export const TONI_PAY = 1.15;
/** Sentences per number of stars, and how many reviews the state keeps. */
export const REVIEW_LINES = 12, REVIEWS_KEPT = 20;
export const availability = (c: Contract) => 1 - c.D / C.SLA_WINDOW;
export const upsRuntime = (s: SimState, site: SiteId = 'hq') => { const p = s.power[site], w = upsLoad(p); return w > 0 ? p.upsWm / w : p.upsWm > 0 ? Infinity : 0; };
/** Total electrical load of all sites. */
/** Bandwidth of the fiber to the second site right now: a cut halves it with a second route, else cuts it off. */
export function fiberMbps(s: SimState): number {
  const f = s.infra;
  if (!f.fiber || !hasSite2(s)) return 0;
  const m = FIBER_LEVELS[f.fiber]?.mbps ?? 0;
  return f.fiberCut ? (f.fiber2 ? m / 2 : 0) : m;
}
/** True while a contract waits for a server: a geo-redundant one wants one in each city. */
export const needsServer = (c: Contract) => (c.geo ? !c.server || !c.server2 : !c.server);
export const totalLoad = (s: SimState) => SITE_IDS.reduce((a, id) => a + (s.power[id]?.load ?? 0), 0);

export class Sim {
  s: SimState;
  emit: (ev: SimEvent) => void = () => {};
  private tick = 0;
  private warned = new Set<string>();
  /** Game minute of the last challenge check, and of the last spot price move. */
  private chalAt = -1;
  private decAt = -1;
  private rivalAt = -1;
  private lastDecision = '';
  private spotAt = -1;
  /** When automatic restocking looks next. */
  private restockAt = 0;
  /** Game minute of the last automatic assignment. */
  private autoAt = -1;
  /** How busy renting out on the spot market makes each server (0..1), for its power draw. */
  private spotLoad = new Map<string, number>();
  /** How busy each AI server was in the last step (0..1), for its power draw. */
  private aiLoad = new Map<string, number>();

  /** `room`: the game runs in a room on the server, for several players. */
  constructor(state: SimState, readonly room = false) {
    this.s = state;
  }

  // ---------------------------------------------------------------- helpers

  private nid(prefix: string): string {
    return prefix + this.s.nid++;
  }
  private toast(key: string, lvl: ToastLevel, p?: Record<string, string | number>, to?: string) {
    this.emit({ e: 'toast', key, lvl, p, to });
  }
  private sfx(id: string, at?: Vec3 | null) {
    this.emit(at ? { e: 'sfx', id, x: at.x, z: at.z } : { e: 'sfx', id });
  }
  private ach(id: (typeof ACHIEVEMENTS)[number]) {
    // The sandbox starts with everything: achievements would be a gift there.
    // So does the storm watch, with twelve customers from the first second.
    if (this.s.sandbox || this.s.watch || this.s.call || this.s.ach.includes(id)) return;
    this.s.ach.push(id);
    this.emit({ e: 'ach', id });
  }
  /** Turns an offer into a contract; a renewal stays on the server (or the two servers) that served it so far, if they still fit. */
  private acceptOffer(o: Offer): Contract {
    const s = this.s, id = this.nid('k');
    const c: Contract = {
      id, cust: o.cust, req: o.req, sla: o.sla, pay: o.pay, days: o.days, traffic: o.traffic, tier: o.tier,
      start: s.time, end: s.time + o.days * C.DAY, server: null, server2: null, grace: puzzleOn(s) ? 1e12 : s.time + C.GRACE, D: 0, breach: false, earned: 0, ddos: 1, up: false,
    };
    if (o.geo) c.geo = true;
    if (o.story) { c.story = o.story; c.chap = o.chap; }
    if (o.eco) c.eco = true;
    s.contracts[id] = c;
    delete s.offers[o.id];
    for (const [k, sid] of [['server', o.renew], ['server2', o.renew2]] as const) {
      const v = sid ? s.servers[sid] : null;
      if (v && !unmetShared(v, o.req, this.reqsOn(v)).length) { v.contracts.push(id); c[k] = v.id; }
    }
    return c;
  }
  private has(research: string) {
    return this.s.research.done.includes(research);
  }
  /** The share of a setup's time when this person starts it: less for a technician in co-op. */
  private jobFor(pl: Player) { return roleOf(this.s, pl.id) === 'tech' ? ROLE_JOB : 1; }
  private spend(n: number, key: keyof Ledger) {
    this.s.money -= n;
    (this.s.ledger[key] as number) += n;
    if (key === 'pen') this.s.stats.pens = (this.s.stats.pens ?? 0) + n;
    if (key === 'buy' && puzzleOn(this.s)) this.s.puzzle!.spent += n;
  }
  private near(pl: Player, pos: Vec3 | null, r = C.REACH): boolean {
    return !!pos && Math.hypot(pl.x - pos.x, pl.z - pos.z) <= r;
  }
  /** Server screens are used at the machine; managing from elsewhere needs the remote management research. */
  private atServer(pl: Player, sv: Server): boolean {
    return this.has('ipmi') || this.near(pl, devPos(this.s, sv.id));
  }
  /** The stock of parts is reached at the workbench and at the spare parts cabinet of every remote site. */
  private atStock(pl: Player): boolean {
    return this.near(pl, FIX.bench) || REMOTE.some((r) => siteOwned(this.s, r) && this.near(pl, SITES[r].shelf!));
  }
  /** The store a player at a cabinet or the bench reaches into: the moon has one of its own. */
  private stockOf(pl: Player): Record<string, number> {
    return siteAt(pl.x, pl.z) === MOON ? this.s.moon.stock : this.s.inv;
  }
  private cablesOf(dev: string): Cable[] {
    return Object.values(this.s.cables).filter((c) => c.a.d === dev || c.b?.d === dev);
  }
  private removeCables(dev: string) {
    for (const c of this.cablesOf(dev)) this.dropCable(c);
  }
  private dropCable(c: Cable) {
    if (c.hold) { const p = this.s.players[c.hold]; if (p?.hold?.id === c.id) p.hold = null; }
    delete this.s.cables[c.id];
  }
  /** Number of ports of a kind a device offers. */
  portCap(dev: string, k: 'pwr' | 'net'): number {
    const s = this.s;
    if (dev === 'router') return k === 'net' ? UPLINK_LEVELS[s.infra.uplink].ports : 0;
    if (fiberSite(dev)) return k === 'net' ? FIBER_LEVELS[s.infra.fiber]?.ports ?? 0 : 0;
    if (dev.startsWith('pdu:')) { const r = s.racks[dev.slice(4)]; return r && k === 'pwr' ? PDU_LEVELS[r.pdu].outlets : 0; }
    const sv = s.servers[dev];
    if (sv) return sv.loc.t !== 'rack' ? 0 : k === 'pwr' ? 1 : sv.nic ? 1 : 0;
    const sw = s.switches[dev];
    if (sw) return k === 'pwr' ? 1 : (partOf(sw.model, 'switch')?.ports ?? 0);
    return 0;
  }
  private freePort(dev: string, k: 'pwr' | 'net'): number {
    const used = new Set<number>();
    for (const c of this.cablesOf(dev)) if (c.k === k) used.add(c.a.d === dev ? c.a.p : c.b!.p);
    const cap = this.portCap(dev, k);
    for (let i = 0; i < cap; i++) if (!used.has(i)) return i;
    return -1;
  }
  private rackOfDev(dev: string): string | null {
    const sv = this.s.servers[dev];
    if (sv) return sv.loc.t === 'rack' ? sv.loc.rack : null;
    return this.s.switches[dev]?.rack ?? null;
  }
  /** Occupied units of a rack (index 1..units). */
  occupied(rack: string): boolean[] {
    const occ: boolean[] = Array(RACK.units + 1).fill(false);
    for (const sv of Object.values(this.s.servers)) if (sv.loc.t === 'rack' && sv.loc.rack === rack) {
      for (let i = 0; i < unitsOf(sv.case); i++) occ[sv.loc.u + i] = true;
    }
    for (const sw of Object.values(this.s.switches)) if (sw.rack === rack) occ[sw.u] = true;
    return occ;
  }
  private fitUnit(rack: string, want: number, h: number): number {
    const occ = this.occupied(rack);
    const ok = (u: number) => { if (u < 1 || u + h - 1 > RACK.units) return false; for (let i = 0; i < h; i++) if (occ[u + i]) return false; return true; };
    for (let d = 0; d <= RACK.units; d++) { if (ok(want - d)) return want - d; if (ok(want + d)) return want + d; }
    return -1;
  }
  private supply(site: SiteId): boolean {
    const f = this.s.power[site];
    return f.grid || stormGen(this.s) || (f.ups > 0 && f.upsWm > 0 && !f.upsTrip);
  }
  private feedOf(dev: string): string | null {
    for (const c of this.cablesOf(dev)) if (c.k === 'pwr' && c.b) {
      const other = c.a.d === dev ? c.b.d : c.a.d;
      if (other.startsWith('pdu:')) return other.slice(4);
    }
    return null;
  }
  private powered(dev: string): boolean {
    const rk = this.feedOf(dev);
    const rack = rk ? this.s.racks[rk] : null;
    return !!rack && !rack.trip && this.supply(rackSite(rack.id));
  }
  private hasBackup(): boolean {
    return Object.values(this.s.servers).some((v) => v.svc === 'backup' && v.pw === 'on' && v.online && !v.lost);
  }
  private wipe(sv: Server) {
    sv.raid = null; sv.lost = false; sv.os = null; sv.svc = null; sv.job = null;
  }
  private checkArray(sv: Server) {
    if (sv.raid && !sv.lost && !raidAlive(sv.raid, sv.disks)) {
      sv.lost = true; sv.os = null; sv.svc = null; sv.job = null;
      this.toast('t.dataLost', 'bad', { s: sv.name });
      this.sfx('error', devPos(this.s, sv.id));
    }
  }
  /** Power is cut without a clean shutdown. */
  private hardOff(sv: Server, why: string) {
    const wasOn = sv.pw === 'on';
    if (sv.pw === 'off') return;
    sv.pw = 'off'; sv.t = 0; sv.job = null;
    if (wasOn && sv.os) sv.dirty = true;
    this.toast(why, 'bad', { s: sv.name });
    // A crashed training node throws the run back to its last checkpoint.
    const run = this.s.ai.run;
    if (wasOn && run && sv.svc === 'train' && trainTf(sv, run.v) > 0 && run.done > run.ckpt) {
      run.done = run.ckpt;
      this.toast('t.aiCrash', 'bad', { n: this.s.ai.name, s: sv.name, p: Math.floor((run.ckpt / aiVersion(run.v).need) * 100) });
    }
    if (wasOn && this.s.mode !== 'tutorial' && rnd(this.s) < 0.05) {
      const ok = sv.disks.filter((d) => d.h === 0);
      if (ok.length) { ok[Math.floor(rnd(this.s) * ok.length)].h = 2; this.toast('t.diskDamaged', 'warn', { s: sv.name }); this.checkArray(sv); }
    }
  }
  private markPost(sv: Server, to?: string) {
    const res = postCheck(sv);
    sv.post = res.errors; sv.warn = res.warnings;
    if (res.errors.length) {
      this.s.stats.postFail++;
      this.ach('boot-fail');
      this.toast('t.postFail', 'warn', { s: sv.name }, to);
      this.sfx('error', devPos(this.s, sv.id));
    } else {
      if (!sv.okOnce) { sv.okOnce = true; this.s.stats.built++; this.ach('first-server'); }
      this.sfx('beep', devPos(this.s, sv.id));
    }
    return res;
  }
  private unassign(sv: Server) {
    for (const id of sv.contracts) {
      const c = this.s.contracts[id];
      if (c?.server === sv.id) c.server = null;
      if (c?.server2 === sv.id) c.server2 = null;
    }
    sv.contracts = [];
  }
  /** Takes a contract off its servers, or off just one of them. */
  private detach(c: Contract, only?: string) {
    for (const k of ['server', 'server2'] as const) {
      const id = c[k];
      if (!id || (only && id !== only)) continue;
      const sv = this.s.servers[id];
      if (sv) sv.contracts = sv.contracts.filter((x) => x !== c.id);
      c[k] = null;
    }
  }
  /** Where a contract runs can be worth more: close to the customers in the city, and safe in the bunker for strict SLAs. */
  private sitePay(c: Contract): number {
    const site = c.server ? siteOf(this.s, c.server) : null;
    const kind = site ? siteKind(site) : null;
    return kind === 'stadt' ? C.CITY_PAY : kind === 'bunker' && c.sla >= 0.999 ? C.BUNKER_PAY : kind === MOON ? C.MOON_PAY : kind === MARS && !c.colony ? MARS_PAY : kind === SHIP ? shipPay(this.s, c.req.svc) : 1;
  }
  /** Which of its two places a geo-redundant contract would take on a server: one per site. */
  private geoSlot(sv: Server): 'server' | 'server2' {
    return siteOf(this.s, sv.id) === 'dc2' ? 'server2' : 'server';
  }
  /** Requirements of the contracts a server serves, without `except`. */
  private reqsOn(sv: Server, except?: string): Req[] {
    return sv.contracts.flatMap((id) => (id !== except && this.s.contracts[id] ? [this.s.contracts[id].req] : []));
  }

  // ---------------------------------------------------------------- players

  addPlayer(pid: string, name: string): Player {
    const s = this.s;
    let p = s.players[pid];
    const clean = String(name || 'Tech').replace(/[<>&"']/g, '').slice(0, 16) || 'Tech';
    if (p) { p.on = true; p.name = clean; }
    else {
      const used = new Set(Object.values(s.players).map((q) => q.col));
      let col = 0;
      while (used.has(col)) col++;
      const n = Object.keys(s.players).length;
      p = s.players[pid] = { id: pid, name: clean, col, x: FIX.spawn.x + (n % 2) * 0.8, z: FIX.spawn.z + Math.floor(n / 2) * 0.8, yaw: 0, pitch: 0, on: true, hold: null };
    }
    const online = Object.values(s.players).filter((q) => q.on).length;
    if (online >= 2) this.ach('coop');
    if (online >= 4) this.ach('full-house');
    return p;
  }

  /** A player lost the connection: what they carried is put down. */
  dropPlayer(pid: string) {
    const p = this.s.players[pid];
    if (!p) return;
    this.release(p);
    p.on = false;
  }
  removePlayer(pid: string) {
    this.dropPlayer(pid);
    delete this.s.players[pid];
  }
  private release(p: Player) {
    const h = p.hold;
    if (!h) return;
    const room = roomAt(p.x, p.z);
    const at = room && this.s.rooms[room.id].owned ? { x: p.x, z: p.z } : SITES[siteAt(p.x, p.z)].arrive;
    const loc = { t: 'floor' as const, x: r2(at.x), z: r2(at.z), r: 0 };
    if (h.k === 'server' && this.s.servers[h.id]) this.s.servers[h.id].loc = loc;
    if (h.k === 'item' && this.s.items[h.id]) this.s.items[h.id].loc = loc;
    if (h.k === 'cable' && this.s.cables[h.id]) delete this.s.cables[h.id];
    if (h.k === 'load') this.letGo(p.id);
    p.hold = null;
  }

  // ---------------------------------------------------------------- commands

  /** Applies a player input. Invalid input is rejected with a message for that player. */
  apply(pid: string, cmd: Cmd): boolean {
    const pl = this.s.players[pid];
    if (!pl || !cmd || typeof cmd !== 'object') return false;
    // Ids come from clients: only plain tokens that cannot name inherited object properties.
    for (const [k, v] of Object.entries(cmd)) {
      if (typeof v === 'string' && k !== 'name' && (!/^[A-Za-z0-9_:]{1,40}$/.test(v) || v in Object.prototype)) return false;
    }
    try {
      const err = this.exec(pl, cmd);
      if (err) { this.toast('r.' + err, 'warn', undefined, pid); return false; }
      // Whoever is here for a taster day watches, and may have a question.
      if (this.s.taster?.cur) { const q = tasterSees(this.s, pid, cmd); if (q) this.emit({ e: 'taster', ...q }); }
      return true;
    } catch {
      return false;
    }
  }

  private exec(pl: Player, cmd: Cmd): string | void {
    const s = this.s;
    // On a service call the clock runs from the first thing done at the latest, whether the order was read or not.
    if (s.call && s.call.start === null && !['move', 'look', 'ping', 'call', 'role'].includes(cmd.c)) s.call.start = s.time;
    // A scenario of somebody's making may forbid some things.
    if (scenLock(s, cmd)) return 'sc_lock';
    switch (cmd.c) {
      case 'move': {
        if (!num(cmd.x) || !num(cmd.z) || !num(cmd.yaw) || !num(cmd.pitch)) return;
        pl.x = r2(Math.max(-2, Math.min(WORLD_X, cmd.x))); pl.z = r2(Math.max(-2, Math.min(WORLD_Z, cmd.z)));
        pl.yaw = r2(cmd.yaw); pl.pitch = r2(cmd.pitch);
        return;
      }
      case 'ping': {
        if (!num(cmd.x) || !num(cmd.y) || !num(cmd.z)) return;
        this.emit({ e: 'ping', pid: pl.id, x: r2(cmd.x), y: r2(cmd.y), z: r2(cmd.z) });
        return;
      }
      case 'grab': {
        if (pl.hold) return 'hands_full';
        if (!str(cmd.id)) return 'gone';
        const pos = devPos(s, cmd.id);
        const sv = s.servers[cmd.id];
        if (sv) {
          if (sv.loc.t === 'hand') return 'taken';
          if (!this.near(pl, pos)) return 'too_far';
          if (sv.loc.t === 'rack') { if (sv.pw !== 'off') return 'power_off_first'; this.removeCables(sv.id); }
          sv.loc = { t: 'hand', p: pl.id }; pl.hold = { k: 'server', id: sv.id };
          this.sfx('grab', pos);
          return;
        }
        const it = s.items[cmd.id];
        if (it) {
          if (it.loc.t === 'hand') return 'taken';
          if (!this.near(pl, pos)) return 'too_far';
          it.loc = { t: 'hand', p: pl.id }; pl.hold = { k: 'item', id: it.id };
          this.sfx('grab', pos);
          return;
        }
        const sw = s.switches[cmd.id];
        if (sw) {
          if (!this.near(pl, pos)) return 'too_far';
          this.removeCables(sw.id);
          delete s.switches[sw.id];
          const id = this.nid('i');
          s.items[id] = { id, kind: 'part', part: sw.model, loc: { t: 'hand', p: pl.id } };
          pl.hold = { k: 'item', id };
          this.sfx('grab', pos);
          return;
        }
        return 'gone';
      }
      case 'drop': {
        const h = pl.hold;
        if (!h) return;
        if (h.k === 'cable') { const c = s.cables[h.id]; if (c) this.dropCable(c); pl.hold = null; return; }
        if (h.k === 'load') { this.letGo(pl.id); return; }
        if (!num(cmd.x) || !num(cmd.z)) return 'bad_spot';
        const room = roomAt(cmd.x, cmd.z);
        if (!room || !s.rooms[room.id].owned || Math.hypot(cmd.x - pl.x, cmd.z - pl.z) > 4) return 'bad_spot';
        const x = Math.max(room.x0 + 0.4, Math.min(room.x1 - 0.4, cmd.x));
        const z = Math.max(room.z0 + 0.4, Math.min(room.z1 - 0.4, cmd.z));
        const loc = { t: 'floor' as const, x: r2(x), z: r2(z), r: num(cmd.r) ? r2(cmd.r) : 0 };
        if (h.k === 'server') s.servers[h.id].loc = loc; else s.items[h.id].loc = loc;
        pl.hold = null;
        this.sfx('drop', { x, y: 0, z });
        return;
      }
      case 'unpack': {
        const h = pl.hold;
        if (!h || h.k !== 'item') return 'nothing_to_unpack';
        if (!this.atStock(pl)) return 'too_far';
        const it = s.items[h.id], inv = this.stockOf(pl);
        if (it.kind === 'crate') {
          // Nobody builds servers up there: what the cabinet on the moon cannot give out again flies home.
          let back = 0;
          for (const [p, n] of Object.entries(it.parts ?? {})) { const to = inv === s.inv || TAKE_KINDS.includes(PARTS[p]?.kind) ? inv : s.inv; to[p] = (to[p] ?? 0) + n; if (to !== inv) back += n; }
          if (back) this.toast('t.moonBack', 'info', { n: back }, pl.id);
        } else if (it.part) inv[it.part] = (inv[it.part] ?? 0) + 1;
        delete s.items[it.id];
        pl.hold = null;
        this.sfx('unpack', FIX.bench);
        return;
      }
      case 'benchPlace': {
        const h = pl.hold;
        if (!h || h.k !== 'server') return 'need_server';
        if (!this.near(pl, FIX.bench)) return 'too_far';
        const slot = this.freeBench(cmd.slot);
        if (slot < 0) return 'bench_full';
        s.servers[h.id].loc = { t: 'bench', slot };
        pl.hold = null;
        this.sfx('drop', FIX.bench);
        return;
      }
      case 'benchNew': {
        if (!partOf(cmd.case, 'case') || !(s.inv[cmd.case] > 0)) return 'no_part';
        const slot = this.freeBench(cmd.slot);
        if (slot < 0) return 'bench_full';
        s.inv[cmd.case]--;
        const id = this.nid('s');
        s.servers[id] = newServer(id, cmd.case, { t: 'bench', slot });
        this.sfx('click', FIX.bench);
        return;
      }
      case 'benchAdd': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const p = PARTS[cmd.part];
        if (!p || !(s.inv[cmd.part] > 0)) return 'no_part';
        const err = canInstall(sv, cmd.part);
        if (err) return 'bench_' + err;
        s.inv[cmd.part]--;
        if (p.kind === 'mb') sv.mb = p.id;
        else if (p.kind === 'cpu') sv.cpus.push(p.id);
        else if (p.kind === 'ram') sv.ram.push(p.id);
        else if (p.kind === 'disk') { sv.disks.push({ p: p.id, h: 0 }); this.wipe(sv); }
        else if (p.kind === 'psu') { sv.psu = p.id; sv.psuBad = 0; sv.psuWarn = false; }
        else if (p.kind === 'nic') sv.nic = p.id;
        else if (p.kind === 'gpu') { sv.gpus.push(p.id); sv.gpuH.push(0); }
        sv.post = []; sv.warn = [];
        this.relay('b', sv.id, pl.id);
        this.sfx('click', FIX.bench);
        return;
      }
      case 'benchRemove': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const back = (id: string | null) => { if (id) s.inv[id] = (s.inv[id] ?? 0) + 1; };
        const i = num(cmd.i) ? Math.floor(cmd.i) : 0;
        if (cmd.kind === 'cpu') back(sv.cpus.splice(i, 1)[0] ?? null);
        else if (cmd.kind === 'ram') back(sv.ram.splice(i, 1)[0] ?? null);
        else if (cmd.kind === 'nic') { back(sv.nic); sv.nic = null; }
        else if (cmd.kind === 'gpu') { const h = sv.gpuH.splice(i, 1)[0]; const g = sv.gpus.splice(i, 1)[0] ?? null; if (h !== 2) back(g); }
        else if (cmd.kind === 'psu') { if (sv.psuBad === 0) back(sv.psu); sv.psu = null; sv.psuBad = 0; sv.psuWarn = false; }
        else if (cmd.kind === 'disk') { const d = sv.disks.splice(i, 1)[0]; if (d && d.h !== 2) back(d.p); this.wipe(sv); }
        else if (cmd.kind === 'mb') {
          back(sv.mb); sv.mb = null;
          sv.cpus.forEach(back); sv.cpus = [];
          sv.ram.forEach(back); sv.ram = [];
          back(sv.nic); sv.nic = null;
          sv.gpus.forEach((g, k) => { if (sv.gpuH[k] !== 2) back(g); }); sv.gpus = []; sv.gpuH = [];
          const keep = sv.disks.filter((d) => partOf(d.p, 'disk')?.dtype !== 'nvme');
          if (keep.length !== sv.disks.length) { sv.disks.forEach((d) => { if (!keep.includes(d) && d.h !== 2) back(d.p); }); sv.disks = keep; this.wipe(sv); }
        }
        sv.post = []; sv.warn = [];
        this.sfx('click', FIX.bench);
        return;
      }
      case 'benchTest': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const res = this.markPost(sv, pl.id);
        if (!res.errors.length) this.toast('t.postOk', 'good', { s: sv.name }, pl.id);
        return;
      }
      case 'scrap': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        // Nothing of a customer's is taken apart for good.
        if (s.call) return 'bad_choice';
        const back = (id: string | null) => { if (id) s.inv[id] = (s.inv[id] ?? 0) + 1; };
        back(sv.case); back(sv.mb); sv.cpus.forEach(back); sv.ram.forEach(back); back(sv.nic); sv.gpus.forEach((g, k) => { if (sv.gpuH[k] !== 2) back(g); });
        if (sv.psuBad === 0) back(sv.psu);
        sv.disks.forEach((d) => { if (d.h !== 2) back(d.p); });
        this.unassign(sv);
        delete s.servers[sv.id];
        return;
      }
      case 'sell': {
        const p = PARTS[cmd.part];
        const n = num(cmd.n) ? Math.floor(cmd.n) : 0;
        if (!p || n < 1 || !(s.inv[cmd.part] >= n)) return 'no_part';
        // At a customer's the spare parts are for the repair.
        if (s.call) return 'bad_choice';
        s.inv[cmd.part] -= n;
        s.money += Math.round(p.price * C.SELL_SHARE * n);
        this.sfx('cash');
        return;
      }
      case 'list': {
        const p = PARTS[cmd.part];
        const n = num(cmd.n) ? Math.floor(cmd.n) : 0;
        if (!p || n < 1 || n > 99 || !(s.inv[cmd.part] >= n)) return 'no_part';
        if (s.mode === 'tutorial') return 'not_now';
        if (s.market.length >= C.MARKET_MAX) return 'market_full';
        s.inv[cmd.part] -= n;
        s.market.push({ id: this.nid('m'), part: p.id, n, price: listingPrice(s, p.id, n), sells: listingTime(s) });
        return;
      }
      case 'buyQpu': {
        const def = ROOM[cmd.room];
        // The moon base cannot feed one: its own computer could not even put it to sleep.
        if (!def || def.moon || !s.rooms[cmd.room]?.owned) return 'bad_choice';
        if (!this.has('quantum')) return 'need_research';
        const slot = num(cmd.slot) ? Math.floor(cmd.slot) : -1;
        const id = rackId(def.id, slot);
        if (!def.slots[slot] || !slotFree(s, id)) return 'bad_choice';
        if (Object.keys(s.qpus).length >= C.QPU_MAX) return 'max_level';
        if (C.QPU_PRICE > s.money) return 'no_money';
        this.spend(C.QPU_PRICE, 'buy');
        s.qpus[id] = { id, cold: 0, draw: 0, job: null, q: 1 };
        s.quantum.next = Math.min(s.quantum.next, s.time + 30);
        this.toast('t.qpuBought', 'good');
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'qAccept': {
        const Q = s.quantum, o = Q.offers.find((x) => x.id === cmd.id);
        if (!o) return 'gone';
        const n = Object.keys(s.qpus).length;
        if (!n) return 'need_qpu';
        Q.offers.splice(Q.offers.indexOf(o), 1);
        // Generous deadline: twice the work waiting before it and its own, plus six hours.
        o.due = s.time + Math.round(((qQueued(s) / n + o.need) * 2) + 360);
        Q.jobs.push(o);
        this.toast('t.accepted', 'good', { c: o.cust });
        return;
      }
      case 'qDecline': {
        const Q = s.quantum, i = Q.offers.findIndex((x) => x.id === cmd.id);
        if (i < 0) return 'gone';
        Q.offers.splice(i, 1);
        return;
      }
      case 'look': {
        if (!validLook(cmd.look)) return 'bad_choice';
        pl.look = { jacket: cmd.look.jacket, head: cmd.look.head, wear: cmd.look.wear };
        return;
      }
      case 'role': {
        if (cmd.role !== null && !ROLES.includes(cmd.role)) return 'bad_choice';
        pl.role = cmd.role;
        return;
      }
      case 'hire': {
        const role = STAFF.find((x) => x.id === cmd.role);
        if (!role) return 'bad_choice';
        if (cmd.on && !s.rooms.office?.owned) return 'need_office';
        const was = s.staff[role.id], me = s.crew.m[role.id];
        s.staff[role.id] = !!cmd.on;
        if (!cmd.on && was) {
          // Whoever leaves is missed by the others, and takes the stories not yet told along.
          for (const r of STAFF) if (s.staff[r.id]) this.cheer(r.id, FIRE_MOOD);
          s.crew.tale.wait = s.crew.tale.wait.filter((x) => !x.startsWith(crewWho(role.id)) && !DUO_BY_ID[x]?.with.includes(role.id));
        }
        if (cmd.on && !was) { me.mood = Math.max(MOOD_START, me.mood); this.tellCrew(role.id); }
        if (cmd.on) { this.toast('t.hired', 'good', { r: role.id }); this.sfx('good'); }
        return;
      }
      case 'call': {
        const c = s.call;
        if (!c || c.done) return 'bad_choice';
        if (cmd.a === 'go') { if (c.start === null) c.start = s.time; return; }
        if (cmd.a !== 'hint' || c.start === null) return 'bad_choice';
        // The tip on the table is still good: nothing new, nothing to pay.
        const i = callTip(s);
        if (i < 0 || c.hint === i) return;
        c.hint = i; c.hints++;
        this.sfx('ping');
        return;
      }
      case 'ring': {
        const g = s.ring;
        if (cmd.a === 'ask') { g.ask = !!cmd.on; if (!g.ask) g.cur = null; g.next = s.time + RING_GAP / 2; return; }
        if (!g.cur) return 'gone';
        if (cmd.a === 'no') { g.cur = null; g.next = s.time + RING_GAP + rnd(s) * RING_SPREAD; return; }
        if (cmd.a !== 'done') return 'bad_choice';
        const stars = Math.max(0, Math.min(3, Math.floor(num(cmd.stars) ? cmd.stars : 0))), pay = ringPay(s, g.cur.lvl, stars);
        g.cur = null; g.next = s.time + RING_GAP + rnd(s) * RING_SPREAD;
        if (!stars) return;
        // A prize, not income from operations, like the awards.
        s.money += pay; s.rep = Math.min(100, s.rep + ringRep(stars)); g.n++; g.stars += stars;
        this.toast('t.ringPaid', 'good', { n: pay, s: '★'.repeat(stars) });
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'watch': {
        const w = s.watch;
        if (!w || w.phase !== 'prep') return 'bad_choice';
        if (cmd.a === 'pick') { if (!w.offer.includes(cmd.id)) return 'bad_choice'; this.watchPick(cmd.id); return; }
        if (cmd.a !== 'go' || w.offer.length) return 'bad_choice';
        w.until = Math.min(w.until, s.time + 1);
        return;
      }
      case 'ship': {
        const sh = s.ship;
        if (!s.rooms[SHIP].owned) return 'bad_choice';
        if (cmd.a === 'auto') { sh.auto = !!cmd.on; return; }
        if (cmd.a !== 'sail' || !str(cmd.port) || !Object.hasOwn(PORT, cmd.port)) return 'bad_choice';
        if (atSea(s)) return 'ship_sea';
        if (cmd.port === sh.port) return 'bad_choice';
        this.setSail(cmd.port);
        return;
      }
      case 'cup': {
        const id = str(cmd.id) && Object.hasOwn(CUPS, cmd.id) ? cmd.id : ''; if (!id || !paperOn(s) || s.cups?.includes(id)) return 'gone';
        (s.cups ??= []).push(id); s.auction.free[id] = (s.auction.free[id] ?? 0) + 1; this.emit({ e: 'save' }); return;
      }
      case 'junk': { const n = num(cmd.n) ? Math.floor(cmd.n) : 0; if (n < 1 || n > 5 || !((s.junk ?? 0) >= n)) return 'gone'; s.junk! -= n; s.money += n * JUNK_PAY; return; }
      case 'cargo': {
        if (cmd.a === 'pick') return cargoPick(s, cmd.opt) ? undefined : s.cargo?.cur?.ev ? 'no_money' : 'gone';
        const no = cmd.a === 'go' ? cargoGo(s, cmd.parts, cmd.route) : 'bad_choice'; if (no) return no; this.spend(s.cargo!.cur!.paid, 'buy'); this.sfx('cash'); this.emit({ e: 'save' }); return;
      }
      case 'night': { if (!nightDone(s)) return 'gone'; for (const r of STAFF) if (s.staff[r.id]) this.cheer(r.id, NIGHT_MOOD); this.emit({ e: 'save' }); return; }
      case 'museum': {
        if (cmd.a === 'open') { if (s.museum || !museumReady(s)) return 'gone'; if (s.money < MUSEUM_FEE) return 'no_money'; this.spend(MUSEUM_FEE, 'buy'); s.museum = newMuseum(); this.sfx('good'); this.emit({ e: 'save' }); return; }
        if (!s.museum) return 'gone';
        if (cmd.a === 'auto') { museumAuto(s); return; }
        return cmd.a === 'set' && museumSet(s, cmd.i, cmd.id) ? undefined : 'bad_choice';
      }
      case 'taster': {
        if (!paperOn(s) || !s.taster) return 'gone';
        if (cmd.a === 'yes') return tasterYes(s, pl.id) ? undefined : 'gone';
        if (cmd.a === 'no') return tasterNo(s) ? undefined : 'gone';
        if (cmd.a === 'say') return tasterSay(s, cmd.i) ? undefined : 'gone';
        if (cmd.a === 'off') { if (cmd.on) s.taster.off = true; else delete s.taster.off; if (cmd.on && s.taster.ask) tasterNo(s); return; }
        if (!s.taster.cur?.end) return 'gone';
        for (const e of tasterHome(s)) this.emit({ e: 'taster', ...e, pid: pl.id }); this.emit({ e: 'save' }); return;
      }
      case 'city': {
        const st = s.city, c = st?.who && st.who === cmd.id ? s.contracts[st.who] : null; if (!st || !c || !paperOn(s)) return 'gone';
        let k = st.k, n = 0, furn: string | undefined; const team = STAFF.filter((r) => s.staff[r.id]);
        if (k === 'cake' && team.length) for (const r of team) this.cheer(r.id, WAVE_MOOD);
        else if (k === 'tip') { n = waveTip(c); s.money += n; s.stats.earned += n; s.ledger.inc += n; }
        else if (k === 'gift') { furn = WAVE_GIFTS[cityHash(c.id + st.n) % WAVE_GIFTS.length]; s.auction.free[furn] = (s.auction.free[furn] ?? 0) + 1; }
        else { if (k === 'cake') k = 'word'; n = WAVE_REP; s.rep = Math.min(100, s.rep + n); }
        st.n++; st.who = null; st.next = cityNext(s, st.n);
        this.emit({ e: 'city', k, id: c.id, svc: c.req.svc, cust: c.cust, n, ...(furn ? { furn } : {}), visits: st.n, pid: pl.id }); this.emit({ e: 'save' }); return;
      }
      case 'feast': {
        const f = str(cmd.id) && Object.hasOwn(FEAST_BY_ID, cmd.id) ? FEAST_BY_ID[cmd.id] : null; if (!f || !paperOn(s) || !num(cmd.y) || cmd.y < 2026 || cmd.y > 2080 || feastHad(s, f.id, cmd.y)) return 'gone';
        (s.feasts ??= {})[f.id] = Math.floor(cmd.y); s.auction.free[f.gift] = (s.auction.free[f.gift] ?? 0) + 1; for (const r of STAFF) if (s.staff[r.id]) this.cheer(r.id, 6);
        this.emit({ e: 'feast', id: f.id, pid: pl.id }); this.emit({ e: 'save' }); return;
      }
      case 'brand': {
        if (!brandOpen(s)) return 'bad_choice';
        if (cmd.a === 'found') { if (s.brand) return 'gone'; if (s.money < BRAND_FEE) return 'no_money'; this.spend(BRAND_FEE, 'buy'); s.brand = newBrand(s.time); this.sfx('good'); return; }
        const b = s.brand; if (!b) return 'bad_choice';
        if (cmd.a === 'lines') { const next = WORKS[b.lines + 1]; if (!next) return 'gone'; if (s.money < next.cost) return 'no_money'; this.spend(next.cost, 'buy'); b.lines++; this.sfx('good'); return; }
        if (cmd.a === 'launch') {
          const old = cmd.id === undefined ? undefined : b.models.find((m) => m.id === cmd.id), d = checkDesign(s, cmd.d);
          if (!d || (cmd.id !== undefined && !old)) return 'bad_choice'; if (!old && b.models.length >= BRAND_MAX) return 'br_full'; if (s.money < BRAND_LAUNCH) return 'no_money';
          this.spend(BRAND_LAUNCH, 'buy'); const m = launch(s, d, this.nid('m'), old);
          // The first model of all gets a pedestal.
          if (!b.sold && b.models.length === 1 && !old && !Object.values(s.furn).some((f) => f.k === 'podium')) s.auction.free.podium = 1;
          this.emit({ e: 'brand', k: 'launch', m: markName(m), pid: pl.id }); this.emit({ e: 'save' }); return;
        }
        if (cmd.a === 'order') { const o = b.order; if (!o || o.model) return 'gone'; if (!cmd.id) { b.order = null; return; } const m = b.models.find((x) => x.id === cmd.id); if (!m) return 'gone'; if (!fitsOrder(o, m)) return 'br_wish'; o.model = m.id; m.acc = 0; this.sfx('good'); return; }
        if (cmd.a !== 'price' && cmd.a !== 'stop') return 'bad_choice';
        const m = b.models.find((x) => x.id === cmd.id); if (!m) return 'gone'; if (b.order?.model === m.id) return 'br_busy';
        if (cmd.a === 'stop') { b.models.splice(b.models.indexOf(m), 1); return; }
        if (!num(cmd.price)) return 'bad_choice'; m.price = Math.max(100, Math.min(200_000, Math.round(cmd.price / 10) * 10)); m.grades = test(m); return;
      }
      case 'book': {
        const b = bookOf(s), ch = chapterOn(s);
        if (!b || !ch) return 'bad_choice';
        if (cmd.a === 'doors') {
          const bad = doorsBad(s); if (bad) return bad;
          this.spend(doorsCost(s), 'buy'); b.open = { until: s.time + DOORS_LEN, bad: 0, n: 0 }; b.days++; b.last = Math.floor(s.time / C.DAY);
          this.emit({ e: 'book', k: 'open', pid: pl.id }); this.sfx('good'); return;
        }
        if (ch !== 4 || b.gym) return 'gone';
        if (cmd.a === 'send') { if (b.sent) return 'gone'; b.sent = s.time + GYM_SENT; this.sfx('ping'); return; }
        if (cmd.a !== 'gym') return 'bad_choice';
        const stars = Math.max(0, Math.min(3, Math.floor(num(cmd.stars) ? cmd.stars : 0))); if (!stars) return;
        s.money += ringPay(s, GYM_CALL.lvl, stars); s.rep = Math.min(100, s.rep + ringRep(stars)); this.gymRuns(stars); this.sfx('cash');
        return;
      }
      case 'cat': {
        if (s.call) return 'bad_choice';
        if (cmd.a === 'pet') { this.emit({ e: 'cat', k: 'pet', pid: pl.id, n: petCat(s) }); return; }
        if (cmd.a !== 'look') return 'bad_choice';
        if (cmd.name !== undefined) s.cat.name = catName(cmd.name);
        if (num(cmd.coat)) s.cat.coat = Math.max(0, Math.min(CAT_COATS - 1, Math.floor(cmd.coat)));
        return;
      }
      case 'auction': {
        const a = s.auction.cur;
        if (!a) return 'gone';
        if (cmd.a === 'join') { if (a.ph === 'done') return 'gone'; if (!a.in.includes(pl.id)) a.in.push(pl.id); if (a.ph === 'open') { a.ph = 'live'; a.asks = s.staff.buy ? AUCTION_ASKS + (s.crew.m.buy.lvl >= 3 ? 1 : 0) : 0; startLot(s, a); this.emit({ e: 'auction', ev: { k: 'start', n: 0 } }); } return; }
        if (cmd.a === 'leave') { a.in = a.in.filter((x) => x !== pl.id); if (a.ph === 'live' && !a.in.length) { a.ph = 'done'; a.until = s.time; } return; }
        if (a.ph !== 'live' || a.gap > 0 || !a.in.includes(pl.id)) return 'not_now';
        if (cmd.a === 'ask') { if (a.asks < 1) return 'au_noasks'; a.asks--; a.hint = ninaHint(a); return; }
        if (cmd.a !== 'bid') return 'bad_choice';
        const steps = cmd.jump === true ? JUMP : 1, price = bidPrice(a, steps);
        if (a.lead === pl.id) return 'au_lead';
        // Somebody else was faster: nobody pays more than the price they saw.
        if (!num(cmd.at) || price > cmd.at) return 'au_late';
        if (price > s.money) return 'no_money';
        placeBid(s, a, pl.id, steps, true); this.emit({ e: 'auction', ev: { k: 'bid', who: pl.id, n: a.price, steps } });
        return;
      }
      case 'find': {
        const f = s.finds.cur;
        if (!f) return 'gone';
        if (Math.hypot(pl.x - f.x, pl.z - f.z) > FIND_REACH) return 'too_far';
        const got = takeFind(s)!;
        this.emit({ e: 'find', id: got.id, pid: pl.id, row: got.row });
        return;
      }
      case 'paper': {
        const p = s.paper, is = p.issues[0];
        if (!is) return 'gone';
        if (cmd.a === 'read') { p.read = is.no; return; }
        if (cmd.a !== 'lead' || !num(cmd.i) || !Number.isInteger(cmd.i) || cmd.i < 0 || cmd.i >= Math.min(PAPER_LEADS, is.st.length)) return 'bad_choice';
        if (is.lead !== null) return 'pp_printed';
        is.lead = cmd.i; p.read = is.no;
        const tone = PAPER_KINDS[is.st[cmd.i].k]?.tone, team = STAFF.filter((r) => s.staff[r.id]);
        if (tone === 'mood' && team.length) for (const r of team) this.cheer(r.id, PAPER_FX.mood);
        else if (tone === 'jobs') s.nextOffer = Math.min(s.nextOffer, s.time + PAPER_FX.jobs);
        else s.rep = Math.min(100, s.rep + PAPER_FX.rep);
        return;
      }
      case 'crew': {
        const role = STAFF.find((x) => x.id === cmd.role)?.id, m = role && s.crew.m[role];
        if (!role || !m || !s.staff[role]) return 'bad_choice';
        const today = Math.floor(s.time / C.DAY);
        if (cmd.a === 'chat') { if (m.chat !== today) { m.chat = today; this.cheer(role, CHAT_MOOD); } return; }
        if (cmd.a === 'gift') {
          const n = crewWage(s, role);
          if (m.gift === today) return 'crew_gift';
          if (s.money < n) return 'no_money';
          m.gift = today; this.spend(n, 'wage'); this.cheer(role, GIFT_MOOD); this.sfx('cash');
          return;
        }
        if (cmd.a !== 'perk' || (cmd.perk !== 1 && cmd.perk !== 2)) return 'bad_choice';
        if (m.lvl < PERK_LEVEL) return 'crew_level';
        if (m.perk === cmd.perk) return;
        if (m.perk) { const n = crewWage(s, role) * PERK_CHANGE; if (s.money < n) return 'no_money'; this.spend(n, 'wage'); }
        m.perk = cmd.perk;
        this.sfx('good');
        return;
      }
      case 'tale': {
        const crew = CREW_BY_ID[cmd.id], sc = crew ?? TALE_BY_ID[cmd.id], tl = crew ? s.crew.tale : s.tale;
        // In co-op both read it; the first one through it decides for the room.
        if (!tl || !sc || !tl.wait.includes(sc.id)) return;
        tl.wait = tl.wait.filter((x) => x !== sc.id);
        tl.done.push(sc.id);
        const o = cmd.opt === 0 || cmd.opt === 1 ? sc.choice?.[cmd.opt] : undefined;
        if (o) {
          const money = taleMoney(s, o.fx);
          tl.f['o_' + sc.id] = cmd.opt! + 1;
          if (o.fx.flag) tl.f[o.fx.flag] = 1;
          if (o.fx.rep) s.rep = Math.max(0, Math.min(100, s.rep + o.fx.rep));
          if (money) s.money += money;
          if (o.fx.cost && s.money > 0) this.spend(Math.min(o.fx.cost, Math.floor(s.money)), crew ? 'wage' : 'buy');
          // (Somebody who has chosen in the tablet meanwhile keeps that.)
          if (o.fx.perk && !s.crew.m[o.fx.perk[0]].perk) s.crew.m[o.fx.perk[0]].perk = o.fx.perk[1];
          if (o.fx.raise) s.crew.m[o.fx.raise].raise = true;
          for (const r of STAFF) if (s.staff[r.id]) this.cheer(r.id, (o.fx.mood?.[r.id] ?? 0) + (o.fx.all ?? 0));
          if (o.fx.mod) s.mods.push({ k: o.fx.mod[0], v: o.fx.mod[1], until: s.time + o.fx.mod[2], from: s.time });
        }
        if (sc.offer) {
          const id = this.nid('o'), of = makeOffer(s, id);
          s.offers[id] = { ...of, cust: sc.offer, pay: Math.round(of.pay * TONI_PAY), exp: s.time + C.DAY };
        }
        this.emit({ e: 'save' });
        return;
      }
      case 'space': {
        if (cmd.a === 'stop') {
          // Only what has not left the ground yet can be called off, and then the whole price comes back.
          const i = s.space.fly.findIndex((m) => m.id === cmd.id), m = s.space.fly[i];
          if (!m || inFlight(s, m)) return 'gone';
          s.space.fly.splice(i, 1);
          s.money += m.paid; s.ledger.buy = Math.max(0, s.ledger.buy - m.paid);
          return;
        }
        if (cmd.a !== 'go' || !Object.hasOwn(PLANET, String(cmd.to))) return 'bad_choice';
        if (!planetOpen(s, cmd.to)) return 'need_space';
        if (missionTo(s, cmd.to) || s.space.fly.length >= FLIGHTS) return 'space_busy';
        if (!Array.isArray(cmd.mods) || !cmd.mods.length || cmd.mods.length > cargoSlots(s) || !cmd.mods.every(isModule)) return 'bad_choice';
        if (!starsFor(covered(cmd.to, cmd.mods))) return 'space_weak';
        const mods = [...cmd.mods], at = cmd.wait ? Math.round(nextWindow(cmd.to, s.time)) : s.time, paid = flightPrice(cmd.to, at, mods);
        if (paid > s.money) return 'no_money';
        this.spend(paid, 'buy');
        const eta = at + flightTime(s, cmd.to, at, mods), parts = mods.filter((m) => m !== 'bot' && m !== 'tank');
        const broke = parts.length && rnd(s) < BREAK ? parts[Math.floor(rnd(s) * parts.length)] : null;
        const m: Mission = { id: this.nid('f'), to: cmd.to, at, eta, mods, broke, paid };
        if (eta - at >= SPACE_CARD_MIN && rnd(s) < SPACE_CARD) m.card = Math.round(at + (eta - at) * (0.2 + 0.5 * rnd(s)));
        s.space.fly.push(m);
        this.toast(cmd.wait ? 't.spaceWait' : 't.spaceGo', 'info', { p: cmd.to, t: at - s.time });
        if (!cmd.wait) this.sfx('launch');
        this.emit({ e: 'save' });
        return;
      }
      case 'team': {
        const tm = s.team, j = tm.cur;
        if (cmd.a === 'ask') {
          // Whoever does not want to wait for the next offer asks for one.
          if (j) return 'team_busy';
          if (!teamOpen(s)) return 'team_two';
          if (s.time < tm.asked) return 'team_rest';
          const kinds = teamKinds(s), kind = cmd.kind && kinds.includes(cmd.kind) ? cmd.kind : null;
          if (cmd.kind && !kind) return 'bad_choice';
          this.teamOffer(kind ?? kinds[Math.floor(rnd(s) * kinds.length)]);
          this.teamStart();
          return;
        }
        if (!j) return 'gone';
        if (cmd.a === 'yes') { if (!j.on) this.teamStart(); return; }
        if (cmd.a === 'no') { if (j.on) return 'gone'; tm.cur = null; tm.next = s.time + TEAM_GAP; return; }
        if (cmd.a === 'stop') { if (j.on) this.teamEnd(false); return; }
        if (cmd.a === 'hold') {
          if (!j.on || j.kind !== 'heavy') return 'gone';
          if (j.hold!.includes(pl.id)) { this.letGo(pl.id); return; }
          if (pl.hold) return 'hands_full';
          if (j.hold!.length >= 2) return 'taken';
          if (Math.hypot(pl.x - j.x!, pl.z - j.z!) > HEAVY_REACH) return 'too_far';
          j.hold!.push(pl.id); pl.hold = { k: 'load', id: 'load' };
          this.sfx('grab', { x: j.x!, y: 0, z: j.z! });
          return;
        }
        return 'bad_choice';
      }
      case 'storm': {
        const st = s.storm, c = st.cur;
        if (cmd.a === 'ask') { st.ask = !!cmd.on; return; }
        // Everything is decided before the first lightning.
        if (!c || s.time >= c.at) return 'gone';
        if (cmd.a === 'no') { st.cur = null; return; }
        if (cmd.a === 'yes') { if (!c.yes) { c.yes = true; c.had = Object.values(s.contracts).filter((x) => x.up && !x.colony).map((x) => x.id); this.sfx('good'); } return; }
        if (cmd.a !== 'prep' || !STORM_PREPS.includes(cmd.what)) return 'bad_choice';
        if (!c.yes || c.prep.includes(cmd.what)) return 'bad_choice';
        const price = stormPrice(s);
        if (price > s.money) return 'no_money';
        this.spend(price, 'fees');
        c.prep.push(cmd.what);
        this.sfx('cash');
        return;
      }
      case 'decide': {
        const d = s.decision;
        if (!d || d.id !== cmd.id) return 'gone';
        s.stats.decSkip = 0;
        if (cmd.opt !== 0) { s.decision = null; this.toast('t.decNo', 'info', { k: d.k }); return; }
        // The solar subsidy is for one level: bought by hand meanwhile, the card has run out.
        if (d.k === 'solar' && d.n !== undefined && s.power.hq.solar + 1 !== d.n) { s.decision = null; return 'gone'; }
        if (d.cost > s.money) return 'no_money';
        s.decision = null;
        // Option A costs its price up front (an investment: it stays out of the daily profit).
        if (d.cost) this.spend(d.cost, 'buy');
        if (TREATS.has(d.k)) for (const r of STAFF) if (s.staff[r.id]) this.cheer(r.id, TREAT_MOOD);
        const mod = (k: 'pay' | 'res' | 'jobs' | 'kwh' | 'invest' | 'bet', v: number, time: number) => s.mods.push({ k, v, until: s.time + time, from: s.time });
        switch (d.k) {
          case 'press': s.rep = Math.min(100, s.rep + 4); break;
          // At sea: a stop costs time, the wind saves some.
          case 'whales': shipDelay(s, s.ship.eta - s.time + WHALE_WAIT); s.rep = Math.min(100, s.rep + WHALE_REP); break;
          case 'sos': shipDelay(s, s.ship.eta - s.time + SOS_WAIT); s.rep = Math.min(100, s.rep + SOS_REP); break;
          case 'flotsam': shipDelay(s, s.ship.eta - s.time + FLOTSAM_WAIT); if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); break;
          case 'freight': shipDelay(s, s.ship.eta - s.time + FREIGHT_WAIT); s.money += d.gain ?? 0; break;
          case 'kite': shipDelay(s, (s.ship.eta - s.time) * KITE_LEFT); break;
          // Straight through the squall: sooner there, but a fan on board gets wet feet.
          case 'squall': { shipDelay(s, (s.ship.eta - s.time) * SQUALL_LEFT); const v = this.targetsFor('fan').find((id) => siteOf(s, id) === SHIP); if (v) this.spawnIncident('fan', v); break; }
          case 'stowaway': mod('jobs', STOW_JOBS, STOW_TIME); break;
          // On an expedition: a detour costs time, a swing-by saves some.
          case 'comet': case 'swingby': case 'oldprobe': case 'spacefilm': {
            const m = d.to && missionTo(s, d.to);
            if (!m || !inFlight(s, m)) break;
            flightDelay(s, m, d.k === 'swingby' ? (m.eta - s.time) * SWING_LEFT : m.eta - s.time + (d.k === 'comet' ? COMET_WAIT : d.k === 'oldprobe' ? PROBE_WAIT : FILM_WAIT));
            if (d.k === 'comet') mod('res', COMET_RES, COMET_TIME);
            if (d.k === 'oldprobe') s.rep = Math.min(100, s.rep + PROBE_REP);
            if (d.gain) s.money += d.gain;
            break;
          }
          case 'classcall': s.rep = Math.min(100, s.rep + CLASS_REP); break;
          case 'equator': mod('res', EQUATOR_RES, EQUATOR_TIME); s.rep = Math.min(100, s.rep + EQUATOR_REP); break;
          case 'school': s.rep = Math.min(100, s.rep + 3); break;
          case 'ads': mod('pay', ADS_PAY, ADS_TIME); break;
          case 'overtime': mod('res', OVERTIME_RES, OVERTIME_TIME); break;
          case 'intern': mod('jobs', INTERN_JOBS, INTERN_TIME); break;
          case 'hackathon': if (s.research.cur) s.research.cur.left = Math.max(1, Math.round(s.research.cur.left * 0.75)); s.rep = Math.min(100, s.rep + 1); break;
          case 'parts': if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); break;
          // The outcome of the investment is drawn now and stays hidden until it is paid out.
          case 'startup': { const win = rnd(s) < STARTUP_WIN; s.mods.push({ k: 'invest', v: win ? d.gain ?? 0 : Math.round(d.cost * 0.5), until: s.time + STARTUP_TIME, win }); break; }
          case 'bet': mod('bet', d.gain ?? 0, BET_TIME); break;
          // Cheaper power for a day, and the grid operator tests a cut at the headquarters, announced as always.
          case 'power': mod('kwh', POWER_KWH, POWER_TIME); this.spawnIncident('outage', 'hq', 180); break;
          case 'conference': mod('pay', CONF_PAY, CONF_TIME); s.rep = Math.min(100, s.rep + 2); break;
          case 'tv': mod('pay', TV_PAY, TV_TIME); s.rep = Math.min(100, s.rep + 1); break;
          case 'teamday': mod('res', TEAM_RES, TEAM_TIME); s.rep = Math.min(100, s.rep + 1); break;
          // Cloud credits: money now, but a day of dearer power.
          case 'credits': s.money += d.gain ?? 0; mod('kwh', CREDITS_KWH, CREDITS_TIME); break;
          case 'ram': if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); break;
          case 'solar': if (s.power.hq.solar < SOLAR_LEVELS.length - 1) s.power.hq.solar++; break;
          case 'charity': s.rep = Math.min(100, s.rep + 2); break;
          case 'night': mod('jobs', NIGHT_JOBS, NIGHT_TIME); break;
          case 'podcast': s.rep = Math.min(100, s.rep + 2); break;
          case 'university': if (s.research.cur) s.research.cur.left = Math.max(1, Math.round(s.research.cur.left * UNI_RES)); s.rep = Math.min(100, s.rep + 1); break;
          case 'cooling': mod('kwh', COOL_KWH, COOL_TIME); break;
          case 'sponsor': mod('pay', SPONSOR_PAY, SPONSOR_TIME); s.rep = Math.min(100, s.rep + 1); break;
          // Money now, but the paperwork slows the research for half a day.
          case 'grant': s.money += d.gain ?? 0; mod('res', GRANT_RES, GRANT_TIME); break;
          case 'heatgrid': s.mods.push({ k: 'invest', v: d.gain ?? 0, until: s.time + HEAT_TIME, win: true, src: 'heatgrid' }); break;
          case 'bugbounty': s.rep = Math.min(100, s.rep + 3); break;
          case 'cpus': case 'gpus': case 'disks': case 'nics': case 'cases': case 'psus': case 'switches': case 'mbs': if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); break;
          case 'energyaudit': mod('kwh', AUDIT_KWH, AUDIT_TIME); break;
          // Money now, but selling the patent costs some goodwill among the experts.
          case 'patent': s.money += d.gain ?? 0; s.rep = Math.max(0, s.rep - PATENT_REP); break;
          case 'opensource': s.rep = Math.min(100, s.rep + 3); mod('res', OPEN_RES, OPEN_TIME); break;
          case 'apprentice': mod('jobs', APPRENTICE_JOBS, APPRENTICE_TIME); break;
          case 'expo': mod('pay', EXPO_PAY, EXPO_TIME); s.rep = Math.min(100, s.rep + 2); break;
          case 'certificate': mod('pay', CERT_PAY, CERT_TIME); s.rep = Math.min(100, s.rep + 4); break;
          case 'teamtrip': mod('res', TRIP_RES, TRIP_TIME); s.rep = Math.min(100, s.rep + 1); break;
          // Time for the start-ups: a good name, but the team works a little slower for a while.
          case 'mentoring': s.rep = Math.min(100, s.rep + 2); mod('jobs', MENTOR_JOBS, MENTOR_TIME); break;
          case 'carbon': s.rep = Math.min(100, s.rep + 3); break;
          case 'bonus': mod('jobs', BONUS_MUL, BONUS_TIME); mod('res', BONUS_MUL, BONUS_TIME); break;
          case 'cycling': mod('pay', CYCLING_PAY, CYCLING_TIME); s.rep = Math.min(100, s.rep + 2); break;
          case 'weatherdata': mod('kwh', WEATHER_KWH, WEATHER_TIME); break;
          case 'interview': s.rep = Math.min(100, s.rep + 2); break;
          // Green power bought on top: a better name, a day of dearer power.
          case 'greenpledge': s.rep = Math.min(100, s.rep + 3); mod('kwh', PLEDGE_KWH, PLEDGE_TIME); break;
          // A guided tour pays a little; the guests are in the way for a while.
          case 'tour': s.money += d.gain ?? 0; mod('jobs', TOUR_JOBS, TOUR_TIME); break;
          case 'researchconf': mod('res', RCONF_RES, RCONF_TIME); break;
          case 'donatecompute': s.rep = Math.min(100, s.rep + 4); mod('jobs', DONATE_JOBS, DONATE_TIME); break;
          case 'loyalty': mod('pay', LOYALTY_PAY, LOYALTY_TIME); break;
          // Open doors: a better name, and the guests are in the way for a while.
          case 'openday': s.rep = Math.min(100, s.rep + OPENDAY_REP); mod('jobs', OPENDAY_JOBS, OPENDAY_TIME); break;
          case 'meetup': mod('res', MEETUP_RES, MEETUP_TIME); break;
          // A workshop with the customers: they pay a little more, and it keeps the team busy for a while.
          case 'workshop': mod('pay', WORKSHOP_PAY, WORKSHOP_TIME); mod('jobs', WORKSHOP_JOBS, WORKSHOP_JOBS_TIME); break;
          case 'freshair': mod('kwh', FRESHAIR_KWH, FRESHAIR_TIME); break;
          case 'reference': s.rep = Math.min(100, s.rep + REF_REP); mod('pay', REF_PAY, REF_TIME); break;
          // A party: the team works a little faster for a day.
          case 'teamparty': mod('jobs', PARTY_JOBS, PARTY_TIME); break;
          case 'greenaudit': s.rep = Math.min(100, s.rep + GAUDIT_REP); mod('kwh', GAUDIT_KWH, GAUDIT_TIME); break;
          case 'newsletter': mod('pay', NEWS_PAY, NEWS_TIME); break;
          // A night of maintenance: cheaper power for half a day, a tired team in the morning.
          case 'maintnight': mod('kwh', MNIGHT_KWH, MNIGHT_KWH_TIME); mod('jobs', MNIGHT_JOBS, MNIGHT_JOBS_TIME); break;
          case 'donatehw': s.rep = Math.min(100, s.rep + DONATEHW_REP); break;
          case 'coffee': mod('jobs', COFFEE_JOBS, COFFEE_TIME); break;
          // A day of ideas: research runs faster, the daily work waits a little.
          case 'innovation': mod('res', INNOV_RES, INNOV_TIME); mod('jobs', INNOV_JOBS, INNOV_JOBS_TIME); break;
          case 'solarclean': mod('kwh', SOLARCLEAN_KWH, SOLARCLEAN_TIME); break;
          // Renting out the store room: money now, a little less room to work for a day.
          case 'sublet': s.money += d.gain ?? 0; mod('jobs', SUBLET_JOBS, SUBLET_TIME); break;
          // A guest lecture: goodwill, and the students' questions bring new ideas.
          case 'lecture': s.rep = Math.min(100, s.rep + LECTURE_REP); mod('res', LECTURE_RES, LECTURE_TIME); break;
          case 'run': s.rep = Math.min(100, s.rep + RUN_REP); mod('jobs', RUN_JOBS, RUN_TIME); break;
          case 'pizza': mod('jobs', PIZZA_JOBS, PIZZA_TIME); break;
          case 'exclusive': mod('pay', EXCL_PAY, EXCL_TIME); mod('res', EXCL_RES, EXCL_TIME); break;
          case 'coop': mod('res', COOP_RES, COOP_TIME); mod('pay', COOP_PAY, COOP_TIME); break;
          case 'rainwater': mod('kwh', RAIN_KWH, RAIN_TIME); break;
          // Waste heat for the swimming pool: money now, and the cooling works less for a day.
          case 'poolheat': s.money += d.gain ?? 0; mod('kwh', POOL_KWH, POOL_TIME); break;
          case 'betatest': if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); mod('res', BETA_RES, BETA_TIME); break;
          case 'trainee': s.rep = Math.min(100, s.rep + TRAINEE_REP); mod('jobs', TRAINEE_JOBS, TRAINEE_TIME); mod('res', TRAINEE_RES, TRAINEE_TIME); break;
          case 'opendata': s.rep = Math.min(100, s.rep + OPENDATA_REP); mod('pay', OPENDATA_PAY, OPENDATA_TIME); break;
          case 'backcourse': mod('jobs', BACK_JOBS, BACK_TIME); break;
          case 'recycling': s.money += d.gain ?? 0; s.rep = Math.min(100, s.rep + RECYCLE_REP); break;
          case 'leaseback': s.money += d.gain ?? 0; mod('pay', LEASE_PAY, LEASE_TIME); break;
          case 'ecomode': mod('kwh', ECO_KWH, ECO_TIME); mod('res', ECO_RES, ECO_TIME); break;
          // A day of showing the newcomer around: slower for a few hours, faster for the rest of the day.
          case 'onboarding': mod('jobs', ONBOARD_SLOW, ONBOARD_SLOW_TIME); mod('jobs', ONBOARD_FAST, ONBOARD_TIME); break;
          case 'researchprize': s.money += d.gain ?? 0; mod('res', PRIZE_RES, PRIZE_TIME); break;
          case 'aircon': mod('kwh', AIRCON_KWH, AIRCON_TIME); mod('jobs', AIRCON_JOBS, AIRCON_TIME); break;
          case 'auditprep': s.rep = Math.min(100, s.rep + AUDIT2_REP); mod('pay', AUDIT2_PAY, AUDIT2_TIME); mod('jobs', AUDIT2_JOBS, AUDIT2_JOBS_TIME); break;
          case 'firedrill': s.rep = Math.min(100, s.rep + FIRE_REP); mod('jobs', FIRE_JOBS, FIRE_TIME); break;
          case 'jury': s.rep = Math.min(100, s.rep + JURY_REP); mod('res', JURY_RES, JURY_TIME); break;
          case 'pricetest': s.rep = Math.max(0, s.rep - PRICETEST_REP); mod('pay', PRICETEST_PAY, PRICETEST_TIME); break;
          case 'helpdesk': s.rep = Math.min(100, s.rep + HELP_REP); mod('pay', HELP_PAY, HELP_TIME); break;
          case 'guestresearch': mod('res', GUEST_RES, GUEST_TIME); break;
          case 'mascot': s.rep = Math.min(100, s.rep + MASCOT_REP); break;
          case 'peakdeal': mod('pay', PEAK_PAY, PEAK_TIME); mod('kwh', PEAK_KWH, PEAK_TIME); break;
          case 'spareswap': if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); mod('jobs', SWAP_JOBS, SWAP_TIME); break;
          case 'streamshow': s.rep = Math.min(100, s.rep + SHOW_REP); mod('pay', SHOW_PAY, SHOW_TIME); mod('jobs', SHOW_JOBS, SHOW_JOBS_TIME); break;
          case 'consulting': s.money += d.gain ?? 0; mod('jobs', CONSULT_JOBS, CONSULT_TIME); mod('res', CONSULT_RES, CONSULT_TIME); break;
          case 'fantest': s.rep = Math.max(0, s.rep - FANTEST_REP); mod('kwh', FANTEST_KWH, FANTEST_TIME); break;
          case 'scholarship': s.rep = Math.min(100, s.rep + SCHOLAR_REP); mod('res', SCHOLAR_RES, SCHOLAR_TIME); break;
          case 'repaircafe': s.rep = Math.min(100, s.rep + REPAIR_REP); if (d.part) s.inv[d.part] = (s.inv[d.part] ?? 0) + (d.n ?? 0); break;
        }
        s.stats.decided = (s.stats.decided ?? 0) + 1;
        this.toast('t.decYes', 'good', { k: d.k });
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'mega': {
        const d = MEGA_BY_ID[cmd.id];
        if (!d) return 'bad_choice';
        if (!megaOpen(s)) return 'need_stage';
        const m = (s.mega[d.id] ??= { stage: 0, until: null });
        if (m.until !== null) return 'busy';
        if (m.stage >= MEGA_STAGES) return 'max_level';
        const cost = d.cost[m.stage];
        if (cost > s.money) return 'no_money';
        this.spend(cost, 'buy');
        m.until = s.time + d.hours[m.stage] * 60;
        this.toast('t.megaStart', 'good', { k: d.id, n: m.stage + 1 });
        this.sfx('cash');
        return;
      }
      case 'rival': {
        if (!s.rival) return 'bad_choice';
        s.rival.on = !!cmd.on;
        return;
      }
      case 'takeover': {
        const r = s.rival;
        if (!r || !rivalOpen(s)) return 'bad_choice';
        if (!canTakeover(s, r)) return 'not_ahead';
        const price = takeoverPrice(r);
        if (price > s.money) return 'no_money';
        this.spend(price, 'buy');
        const pay = Math.round(r.rate * TAKEOVER_SHARE);
        s.subs.push({ name: r.name, pay });
        s.rep = Math.min(100, s.rep + 5);
        s.rival = nextRival(s, r);
        this.toast('t.rival.bought', 'good', { co: r.name, n: pay });
        this.toast('t.rival.hello', 'info', { co: s.rival.name });
        this.emit({ e: 'takeover', name: r.name, pay });
        this.sfx('good');
        this.emit({ e: 'save' });
        return;
      }
      case 'moon': {
        if (!s.rooms.mond.owned) return 'bad_choice';
        const m = s.moon;
        if (cmd.what === 'auto') { m.auto = !!cmd.on; return; }
        if (cmd.what === 'reactor') {
          const next = REACTOR_LEVELS[m.reactor + 1];
          if (!next) return 'max_level';
          if (next.price > s.money) return 'no_money';
          this.spend(next.price, 'buy');
          m.reactor++;
        } else if (cmd.what === 'shield') {
          if (m.shield) return 'max_level';
          if (SHIELD_PRICE > s.money) return 'no_money';
          this.spend(SHIELD_PRICE, 'buy');
          m.shield = true;
        } else return 'bad_choice';
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'moonShip': {
        if (!s.rooms.mond.owned || !cmd.parts || typeof cmd.parts !== 'object') return 'bad_choice';
        if (s.moon.ship) return 'moon_busy';
        const parts: Record<string, number> = {};
        let n = 0;
        for (const [id, v] of Object.entries(cmd.parts)) {
          const p = Object.hasOwn(PARTS, id) ? PARTS[id] : null, k = num(v) ? Math.floor(v) : 0;
          if (k <= 0) continue;
          if (!p || !(CARGO_KINDS as readonly string[]).includes(p.kind)) return 'bad_choice';
          if (!((s.inv[id] ?? 0) >= k)) return 'no_part';
          parts[id] = k; n += k;
        }
        if (!n) return 'no_part';
        if (n > CARGO.max) return 'moon_full';
        if ((cmd.express ? CARGO.fast : CARGO.price) > s.money) return 'no_money';
        for (const [id, k] of Object.entries(parts)) s.inv[id] -= k;
        this.moonLaunch(parts, !!cmd.express);
        return;
      }
      case 'restock': {
        if (typeof cmd.on === 'boolean') s.restock.on = cmd.on;
        if (typeof cmd.part === 'string') {
          const p = PARTS[cmd.part];
          if (!p || !isSpare(p.kind)) return 'bad_choice';
          const n = num(cmd.min) ? Math.max(0, Math.min(C.RESTOCK_MAX, Math.floor(cmd.min))) : 0;
          if (n) s.restock.min[p.id] = n; else delete s.restock.min[p.id];
        }
        return;
      }
      case 'autoAssign': {
        s.autoAssign = !!cmd.on;
        return;
      }
      case 'coffee': {
        if (!s.rooms.office?.owned) return 'need_office';
        const m = OFFICE.coffee;
        if (!this.near(pl, { x: m.x, y: 0, z: m.z }, C.REACH + 0.6)) return 'too_far';
        pl.coffee = s.time + C.COFFEE_TIME;
        this.sfx('click', { x: m.x, y: 0, z: m.z });
        this.toast('t.coffee', 'good', undefined, pl.id);
        return;
      }
      case 'company': {
        const co = s.company;
        if (typeof cmd.name === 'string') co.name = cmd.name.replace(/[<>&"'\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
        if (num(cmd.color)) co.color = Math.max(0, Math.min(C.CO_COLORS - 1, Math.floor(cmd.color)));
        if (num(cmd.logo)) co.logo = Math.max(0, Math.min(C.CO_LOGOS - 1, Math.floor(cmd.logo)));
        return;
      }
      case 'deco': {
        const room = s.rooms[cmd.room], price = C.DECO_PRICE[cmd.k];
        if (!room?.owned || !price) return 'bad_choice';
        const have = (s.company.deco[room.id] ??= []);
        if (have.includes(cmd.k)) return 'max_level';
        if (price > s.money) return 'no_money';
        this.spend(price, 'buy');
        // The first decoration of a room impresses visitors a little.
        if (!have.length) s.rep = Math.min(100, s.rep + 1);
        have.push(cmd.k);
        this.sfx('cash');
        return;
      }
      case 'furn': {
        if (s.call || s.watch || puzzleOn(s)) return 'bad_choice';
        if (cmd.a === 'put' || cmd.a === 'move') {
          const old = cmd.a === 'move' ? s.furn[cmd.id] : null, k = cmd.a === 'put' ? cmd.k : old?.k, d = typeof k === 'string' && Object.hasOwn(FURN_BY_ID, k) ? FURN_BY_ID[k] : undefined;
          if (!d || !num(cmd.x) || !num(cmd.z)) return cmd.a === 'move' ? 'gone' : 'bad_choice';
          const at = furnSpot(d.id, cmd.x, cmd.z);
          if (!at || at.room !== roomAt(pl.x, pl.z) || Math.hypot(at.x - pl.x, (d.wall ? pl.z : at.z) - pl.z) > 4.5) return 'too_far';
          const bad = furnBad(s, d.id, cmd.x, cmd.z, old?.id);
          if (bad) return bad;
          const c = num(cmd.col) ? Math.max(0, Math.min((d.cols ?? 1) - 1, Math.floor(cmd.col))) : old?.c ?? 0;
          if (old) Object.assign(old, { room: at.room.id, x: at.x, z: at.z, c });
          else {
            // Won at an auction: paid for already.
            const free = s.auction.free, won = (free[d.id] ?? 0) > 0;
            if (!won && d.gift) return 'bad_choice';
            if (!won && d.price > s.money) return 'no_money';
            if (won) { if (!--free[d.id]) delete free[d.id]; } else this.spend(d.price, 'buy');
            const id = this.nid('u');
            s.furn[id] = { id, k: d.id, room: at.room.id, x: at.x, z: at.z, c };
          }
          this.sfx('drop', { x: at.x, y: 0, z: at.z });
          // Each heart of cosiness the company has never had before is worth a little reputation.
          const n = allHearts(s), best = s.stats.cosy ?? 0;
          if (n > best) { s.stats.cosy = n; if (best < COSY_REP) { s.rep = Math.min(100, s.rep + 1); this.toast('t.cosy', 'good', { room: at.room.id, n: roomHearts(s, at.room.id) }); } }
          return;
        }
        const f = s.furn[cmd.id], d = f && FURN_BY_ID[f.k];
        if (!f || !d) return 'gone';
        if (cmd.a === 'sell') { delete s.furn[f.id]; if (d.gift) { s.auction.free[f.k] = (s.auction.free[f.k] ?? 0) + 1; return; } s.money += Math.round(d.price * FURN_BACK); this.sfx('cash'); return; }
        if (cmd.a === 'score') {
          if (d.use !== 'play' || !(ARCADE_GAMES as readonly string[]).includes(cmd.g) || !num(cmd.n) || cmd.n < 0) return 'bad_choice';
          // One franc a game, as the sign on the machine says.
          const n = Math.min(ARCADE_CAP, Math.floor(cmd.n)), list = ((f.hs ??= {})[cmd.g] ??= []), best = n > 0 && n > (list[0]?.[0] ?? 0);
          s.money -= 1;
          if (n > 0) { list.push([n, pl.name || '']); list.sort((a, b) => b[0] - a[0]); list.length = Math.min(list.length, ARCADE_LIST); }
          f.t = s.time;
          this.emit({ e: 'furn', id: f.id, k: f.k, pid: pl.id, n, g: cmd.g, ...(best ? { best } : {}) });
          return;
        }
        if (cmd.a === 'text') { if (d.use !== 'text') return 'bad_choice'; const x = signText(cmd.name); if (x) f.tx = x; else delete f.tx; return; }
        if (cmd.a !== 'use' || !d.use || d.use === 'play' || d.use === 'text' || Math.hypot(Math.max(0, Math.abs(f.x - pl.x) - d.hx), Math.max(0, Math.abs(f.z - pl.z) - d.hz)) > 1.6) return 'too_far';
        if (d.use === 'toggle') { f.off = !f.off; if (!f.off) delete f.off; this.emit({ e: 'furn', id: f.id, k: f.k, pid: pl.id, n: f.off ? 0 : 1 }); return; }
        if (f.t !== undefined && s.time - f.t < FURN_AGAIN) return 'fu_again';
        f.t = s.time;
        if (f.k === 'bowl') feedCat(s);
        if (d.use === 'say') { this.emit({ e: 'furn', id: f.id, k: f.k, pid: pl.id, n: Math.floor(rnd(s) * (FURN_SAYS[f.k] ?? 1)) }); return; }
        const n = f.k === 'dart' ? 3 * (1 + Math.floor(rnd(s) * 20)) + 3 * Math.floor(rnd(s) * 40) : Math.floor(rnd(s) * 11), best = n > (f.hi ?? 0);
        if (best) { f.hi = n; f.by = pl.name || ''; }
        this.emit({ e: 'furn', id: f.id, k: f.k, pid: pl.id, n, ...(best ? { best } : {}) });
        return;
      }
      case 'spot': {
        if (!spotOpen(s)) return 'need_stage';
        s.spot.on = !!cmd.on;
        return;
      }
      case 'unlist': {
        const l = s.market.find((x) => x.id === cmd.id);
        if (!l) return 'gone';
        s.market.splice(s.market.indexOf(l), 1);
        s.inv[l.part] = (s.inv[l.part] ?? 0) + l.n;
        return;
      }
      case 'take': {
        if (pl.hold) return 'hands_full';
        const p = PARTS[cmd.part];
        if (!p || !TAKE_KINDS.includes(p.kind)) return 'no_part';
        const inv = this.stockOf(pl);
        if (!(inv[cmd.part] > 0)) return 'no_part';
        if (!this.atStock(pl)) return 'too_far';
        inv[cmd.part]--;
        const id = this.nid('i');
        s.items[id] = { id, kind: 'part', part: p.id, loc: { t: 'hand', p: pl.id } };
        pl.hold = { k: 'item', id };
        this.sfx('grab', FIX.bench);
        return;
      }
      case 'rackInsert': {
        const h = pl.hold;
        const rack = s.racks[cmd.rack];
        if (!h || !rack) return 'need_device';
        if (!num(cmd.u)) return 'no_space';
        const d = rackDef(rack.id)!;
        if (!this.near(pl, { x: d.x, y: 0, z: d.z })) return 'too_far';
        if (h.k === 'server') {
          const sv = s.servers[h.id];
          const svc = sv.svc ?? sv.auto?.svc ?? null;
          if (ROOM[rack.room]?.campus && svc && !isCampusSvc(svc)) return 'campus_ai';
          if (ROOM[rack.room]?.moon && svc && !isMoonSvc(svc)) return 'moon_lag';
          const u = this.fitUnit(rack.id, Math.floor(cmd.u), unitsOf(sv.case));
          if (u < 0) return 'no_space';
          sv.loc = { t: 'rack', rack: rack.id, u };
          sv.at ??= s.time;
          pl.hold = null;
          this.relay('r', sv.id, pl.id);
        } else if (h.k === 'item' && partOf(s.items[h.id]?.part, 'switch')) {
          const u = this.fitUnit(rack.id, Math.floor(cmd.u), 1);
          if (u < 0) return 'no_space';
          const id = this.nid('w');
          s.switches[id] = { id, model: s.items[h.id].part!, rack: rack.id, u, hasPw: false, up: false, at: s.time };
          delete s.items[h.id];
          pl.hold = null;
        } else return 'need_device';
        this.sfx('rack', { x: d.x, y: 0, z: d.z });
        return;
      }
      case 'cableStart': {
        if (pl.hold) return 'hands_full';
        if (!str(cmd.dev) || (cmd.k !== 'pwr' && cmd.k !== 'net')) return 'bad_port';
        const pos = devPos(s, cmd.dev);
        if (!this.near(pl, pos)) return 'too_far';
        if (this.portCap(cmd.dev, cmd.k) < 1) return cmd.k === 'net' && s.servers[cmd.dev] ? 'no_nic' : 'bad_port';
        const p = this.freePort(cmd.dev, cmd.k);
        if (p < 0) return 'no_free_port';
        const id = this.nid('c');
        s.cables[id] = { id, k: cmd.k, a: { d: cmd.dev, p }, b: null, hold: pl.id };
        pl.hold = { k: 'cable', id };
        this.sfx('plug', pos);
        return;
      }
      case 'cableEnd': {
        const h = pl.hold;
        const c = h?.k === 'cable' ? s.cables[h.id] : null;
        if (!c) return 'need_cable';
        if (!str(cmd.dev) || cmd.dev === c.a.d) return 'bad_port';
        const pos = devPos(s, cmd.dev);
        if (!this.near(pl, pos)) return 'too_far';
        const a = c.a.d, b = cmd.dev;
        if (this.portCap(b, c.k) < 1) return c.k === 'net' && s.servers[b] ? 'no_nic' : 'bad_port';
        if (c.k === 'pwr') {
          const pdu = a.startsWith('pdu:') ? a : b.startsWith('pdu:') ? b : null;
          const dev = pdu === a ? b : a;
          if (!pdu || dev.startsWith('pdu:')) return 'pwr_needs_pdu';
          if (this.rackOfDev(dev) !== pdu.slice(4)) return 'cable_short';
        } else {
          const kind = (d: string) => (d === 'router' || fiberSite(d) ? 'R' : s.servers[d] ? 'S' : 'W');
          const pair = kind(a) + kind(b);
          if (pair === 'SS' || pair === 'RR') return 'bad_link';
          // Between the sites only the leased fiber carries data.
          if (siteOf(s, a) !== siteOf(s, b)) return 'other_site';
          if (Object.values(s.cables).some((x) => x.k === 'net' && x.b && ((x.a.d === a && x.b.d === b) || (x.a.d === b && x.b.d === a)))) return 'already_linked';
        }
        const p = this.freePort(b, c.k);
        if (p < 0) return 'no_free_port';
        c.b = { d: b, p }; c.hold = null; pl.hold = null;
        if (c.k === 'pwr') this.relay('c', s.servers[a] ? a : b, pl.id);
        this.sfx('plug', pos);
        return;
      }
      case 'cableCancel': {
        if (pl.hold?.k === 'cable') { const c = s.cables[pl.hold.id]; if (c) this.dropCable(c); pl.hold = null; }
        return;
      }
      case 'unplug': {
        const c = s.cables[cmd.cable];
        if (!c) return 'gone';
        if (c.hold) return 'taken';
        if (!this.near(pl, devPos(s, c.a.d)) && !(c.b && this.near(pl, devPos(s, c.b.d)))) return 'too_far';
        this.sfx('plug', devPos(s, c.a.d));
        delete s.cables[c.id];
        return;
      }
      case 'power': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'rack') return 'not_in_rack';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (cmd.on) {
          if (sv.pw !== 'off') return;
          if (!this.powered(sv.id)) return 'no_power';
          delete sv.nap;
          sv.pw = 'boot'; sv.t = C.BOOT + (sv.dirty ? C.FSCK : 0); sv.post = []; sv.warn = [];
          this.sfx('click', devPos(s, sv.id));
        } else {
          if (sv.pw === 'off' || sv.pw === 'down') return;
          if (cmd.force || sv.pw !== 'on') { if (sv.pw === 'on' && sv.os) sv.dirty = true; sv.pw = 'off'; sv.t = 0; sv.job = null; }
          else { sv.pw = 'down'; sv.t = C.SHUTDOWN; sv.job = null; }
          this.sfx('click', devPos(s, sv.id));
        }
        return;
      }
      case 'setRaid': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.pw !== 'on') return 'not_running';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (sv.job) return 'busy';
        if ((cmd.level === 'raid5' || cmd.level === 'raid10') && !this.has('raid5')) return 'need_research';
        const info = raidInfo(cmd.level, sv.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0));
        if (!info || !info.valid) return 'raid_disks';
        if (sv.disks.some((d) => d.h >= 2)) return 'raid_bad_disk';
        sv.raid = null; sv.lost = false; sv.os = null; sv.svc = null; sv.auto = null;
        { const t = Math.round(C.JOB_RAID * this.jobFor(pl)); sv.job = { k: 'raid', v: cmd.level, left: t, total: t }; }
        return;
      }
      case 'installOs': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.pw !== 'on') return 'not_running';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (sv.job) return 'busy';
        if (!sv.raid || sv.lost) return 'need_raid';
        const os = OS_LIST.find((o) => o.id === cmd.os);
        if (!os) return 'bad_choice';
        if (os.id === 'windows' && partOf(sv.mb, 'mb')?.socket === 'ARM1') return 'arm_windows';
        if (os.price > s.money) return 'no_money';
        if (os.price) this.spend(os.price, 'buy');
        const t = Math.round(C.JOB_OS * (this.hasBackup() ? 0.5 : 1) * this.jobFor(pl));
        sv.os = null; sv.svc = null; sv.auto = null;
        sv.job = { k: 'os', v: os.id, left: t, total: t };
        return;
      }
      case 'installSvc': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.pw !== 'on') return 'not_running';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (sv.job) return 'busy';
        if (!sv.os || sv.lost) return 'need_os';
        const ai = (AI_SERVICES as string[]).includes(cmd.svc);
        if (!(ai || (SERVICES as string[]).includes(cmd.svc)) || !osSupports(sv.os, cmd.svc)) return 'os_no_svc';
        if (sv.loc.t === 'rack' && ROOM[s.racks[sv.loc.rack]?.room]?.campus && !isCampusSvc(cmd.svc)) return 'campus_ai';
        if (sv.loc.t === 'rack' && ROOM[s.racks[sv.loc.rack]?.room]?.moon && !isMoonSvc(cmd.svc)) return 'moon_lag';
        if (ai && !this.has('ai')) return 'need_research';
        if (ai && !sv.gpus.length) return 'need_gpu';
        if (cmd.svc === 'gpu' && !this.has('gpu')) return 'need_research';
        if (cmd.svc === 'gpu' && !sv.gpus.length) return 'need_gpu';
        const t = Math.round(C.JOB_SVC * (this.hasBackup() ? 0.5 : 1) * this.jobFor(pl));
        sv.svc = null; sv.auto = null;
        sv.job = { k: 'svc', v: cmd.svc, left: t, total: t };
        return;
      }
      case 'throttle': {
        const sv = s.servers[cmd.server];
        if (sv) sv.thr = !!cmd.on;
        return;
      }
      case 'name': {
        const sv = s.servers[cmd.server];
        if (sv && typeof cmd.name === 'string') sv.name = cmd.name.replace(/[<>&"']/g, '').trim().slice(0, 14) || sv.name;
        return;
      }
      case 'swap': {
        const h = pl.hold;
        const sv = s.servers[cmd.server];
        const it = h?.k === 'item' ? s.items[h.id] : null;
        const p = it?.part ? PARTS[it.part] : null;
        if (!sv || !it || !p) return 'need_spare';
        if (!this.near(pl, devPos(s, sv.id))) return 'too_far';
        // The pod is sealed and full of dry nitrogen: only robots swap parts there.
        if (sv.loc.t === 'rack' && ROOM[s.racks[sv.loc.rack]?.room]?.water) return 'robots_only';
        const err = this.swapIn(sv, p.id, num(cmd.i) ? Math.floor(cmd.i) : undefined);
        if (err) return err;
        s.stats.fixes = (s.stats.fixes ?? 0) + 1; if (paperOn(s)) s.junk = Math.min(JUNK_MAX, (s.junk ?? 0) + 1);
        delete s.items[it.id];
        pl.hold = null;
        this.sfx('click', devPos(s, sv.id));
        this.toast('t.swapped', 'good', { s: sv.name }, pl.id);
        return;
      }
      case 'order': {
        if (!cmd.parts || typeof cmd.parts !== 'object') return 'bad_order';
        let cost = 0, count = 0;
        const parts: Record<string, number> = {};
        for (const [id, n] of Object.entries(cmd.parts)) {
          const p = PARTS[id];
          if (!p || !num(n) || n < 1 || n > 99) return 'bad_order';
          if (p.research && !this.has(p.research)) return 'need_research';
          parts[id] = Math.floor(n); cost += partPrice(s, id) * Math.floor(n); count += Math.floor(n);
        }
        if (!count || count > 200) return 'bad_order';
        cost += cmd.express && !expressFree(s) ? Math.max(60, Math.round(cost * 0.12)) : shipping(s);
        if (cost > s.money) return 'no_money';
        this.spend(cost, 'buy');
        // Express is money that runs, says the buyer.
        if (cmd.express && s.staff.buy && !expressFree(s)) this.cheer('buy', EXPRESS_MOOD);
        const id = this.nid('d');
        const fast = s.mode === 'tutorial' ? 8 : Math.round((cmd.express ? C.DELIVERY_EXPRESS : C.DELIVERY) * (roleOf(s, pl.id) === 'logi' ? ROLE_SHIP : 1));
        s.orders[id] = { id, parts, eta: s.time + fast };
        this.sfx('cash');
        this.toast('t.ordered', 'info', { t: fast });
        return;
      }
      case 'accept': {
        const o = s.offers[cmd.offer];
        if (!o) return 'gone';
        const k = this.acceptOffer(o);
        if (roleOf(s, pl.id) === 'sales') k.pay = Math.round(k.pay * ROLE_PAY * 100) / 100;
        s.stats.accepted++;
        this.toast('t.accepted', 'good', { c: o.cust });
        this.emit({ e: 'save' });
        return;
      }
      case 'decline': {
        // A declined story chapter comes back later.
        const o = s.offers[cmd.offer];
        if (o?.story && s.stories[o.story]) s.stories[o.story].next = s.time + C.DAY / 2;
        delete s.offers[cmd.offer];
        return;
      }
      case 'assign': {
        const c = s.contracts[cmd.contract];
        if (!c) return 'gone';
        if (cmd.server === null) { this.detach(c, str(cmd.from) ? cmd.from : undefined); return; }
        const sv = s.servers[cmd.server];
        if (!sv) return 'gone';
        if (c.server === sv.id || c.server2 === sv.id) return;
        // A server serves several contracts, as long as each fits and together they fit into its cores, RAM and storage.
        const far = placeOk(s, sv, c);
        if (far) return far;
        const miss = unmetShared(sv, c.req, this.reqsOn(sv));
        if (miss.length) return 'req_' + miss[0];
        // A geo-redundant contract has one place at the headquarters and one at the second site; a normal one moves.
        if (c.geo && siteOf(s, sv.id) !== 'hq' && siteOf(s, sv.id) !== 'dc2') return 'geo_site';
        const slot = c.geo ? this.geoSlot(sv) : 'server';
        if (c.geo) { const old = c[slot]; if (old) this.detach(c, old); } else this.detach(c);
        c[slot] = sv.id; sv.contracts.push(c.id);
        this.toast('t.assigned', 'good', { s: sv.name, c: c.cust });
        return;
      }
      case 'cancel': {
        const c = s.contracts[cmd.contract];
        if (!c) return 'gone';
        // A customer who rang for help is not sent away.
        if (s.call) return 'bad_choice';
        // The colony has nobody else.
        if (c.colony) return 'bad_choice';
        // Nor may anybody get out of a storm watch by having no customers left.
        if (s.watch) return 'not_now';
        this.endContract(c);
        this.storyAgain(c);
        const pen = Math.round(c.pay * 12);
        this.spend(pen, 'pen');
        s.rep = Math.max(0, s.rep - 2);
        this.toast('t.cancelled', 'warn', { c: c.cust, n: pen });
        return;
      }
      case 'research': {
        const n = RESEARCH_BY_ID[cmd.id];
        if (!n || this.has(n.id)) return 'bad_choice';
        if (s.research.cur) return 'research_busy';
        if (s.mode === 'career' && s.stage < n.stage) return 'need_stage';
        if (n.req.some((r) => !this.has(r))) return 'need_research';
        if (n.cost > s.money) return 'no_money';
        this.spend(n.cost, 'buy');
        s.research.cur = { id: n.id, left: n.time };
        return;
      }
      case 'buyRoom': {
        const def = ROOM[cmd.room];
        const room = s.rooms[cmd.room];
        if (!def || !room || room.owned) return 'bad_choice';
        if (!roomUnlocked(s, def.id)) return def.moon ? 'need_moon' : def.mars ? 'need_mars' : 'need_stage';
        if (def.campus && !s.rooms.dc2?.owned) return 'need_site2';
        // Nobody works inside the pod: without robots it could not be maintained.
        if (def.water && !this.has('robots')) return 'need_research';
        const cost = def.mars ? marsPrice(s) : def.price;
        if (cost > s.money) return 'no_money';
        this.spend(cost, 'buy');
        room.owned = true; room.temp = C.T_AMBIENT; room.since = s.time;
        if (def.campus) room.cool = Math.max(room.cool, C.CAMPUS_COOL);
        // The base lands with its first radiators already unfolded.
        if (def.moon || def.mars) room.cool = Math.max(room.cool, 1);
        if (def.id === 'hall') this.ach('the-hall');
        if (def.moon) this.tell('moon');
        if (def.mars) this.tell('mars');
        // The second data center comes with a first fiber line to the headquarters.
        // Every remote site comes with a first fiber line to the headquarters.
        if ((REMOTE as string[]).includes(def.id)) s.infra.fiber = Math.max(1, s.infra.fiber);
        if (def.id === 'dc2') this.ach('second-site');
        this.toast('t.roomBought', 'good');
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'buyRack': {
        const def = ROOM[cmd.room];
        if (!def || !s.rooms[cmd.room]?.owned) return 'bad_choice';
        const slot = num(cmd.slot) ? Math.floor(cmd.slot) : -1;
        const id = rackId(def.id, slot);
        if (!def.slots[slot] || !slotFree(s, id)) return 'bad_choice';
        const price = sitePrice(def.site, C.RACK_PRICE);
        if (price > s.money) return 'no_money';
        this.spend(price, 'buy');
        // In the AI campus every rack comes with the largest power strip and liquid cooling.
        const top = def.campus;
        s.racks[id] = { id, room: def.id, slot, at: s.time, pdu: top ? PDU_LEVELS.length - 1 : 0, liq: top ? LIQUID_LEVELS.length - 1 : 0, trip: false, ov: 0, load: 0 };
        this.sfx('cash');
        return;
      }
      case 'upgrade': {
        const cap = stageOf(s);
        if (cmd.what === 'cool') {
          const room = s.rooms[cmd.target ?? ''];
          const def = ROOM[cmd.target ?? ''];
          if (!room?.owned || !def) return 'bad_choice';
          const next = room.cool + 1;
          if (next > def.maxCool || !COOL_LEVELS[next]) return 'max_level';
          if (next > cap.cool) return 'need_stage';
          if (next >= 3 && !this.has('cool2')) return 'need_research';
          const price = sitePrice(def.site, COOL_LEVELS[next].price);
          if (price > s.money) return 'no_money';
          this.spend(price, 'buy');
          room.cool = next;
        } else if (cmd.what === 'ups') {
          // In the storm watch the battery grows with the improvements picked, not with money.
          if (s.watch) return 'not_now';
          const site = siteArg(s, cmd.target ?? 'hq');
          // The moon has a reactor and a battery instead.
          if (!site || site === MOON) return 'bad_choice';
          const pw = s.power[site];
          const next = pw.ups + 1;
          if (!UPS_LEVELS[next]) return 'max_level';
          if (next > cap.ups) return 'need_stage';
          if (next >= 3 && !this.has('ups2')) return 'need_research';
          if (UPS_LEVELS[next].price > s.money) return 'no_money';
          this.spend(UPS_LEVELS[next].price, 'buy');
          pw.ups = next; pw.upsWm = UPS_LEVELS[next].wm;
        } else if (cmd.what === 'fiber') {
          if (!REMOTE.some((r) => siteOwned(s, r))) return 'bad_choice';
          const next = s.infra.fiber + 1;
          if (!FIBER_LEVELS[next]) return 'max_level';
          if (FIBER_LEVELS[next].price > s.money) return 'no_money';
          this.spend(FIBER_LEVELS[next].price, 'buy');
          s.infra.fiber = next;
        } else if (cmd.what === 'fiber2') {
          if (!hasSite2(s)) return 'bad_choice';
          if (s.infra.fiber2) return 'max_level';
          if (FIBER2.price > s.money) return 'no_money';
          this.spend(FIBER2.price, 'buy');
          s.infra.fiber2 = true;
        } else if (cmd.what === 'uplink') {
          const next = s.infra.uplink + 1;
          if (!UPLINK_LEVELS[next]) return 'max_level';
          if (next > cap.uplink) return 'need_stage';
          if (UPLINK_LEVELS[next].price > s.money) return 'no_money';
          this.spend(UPLINK_LEVELS[next].price, 'buy');
          s.infra.uplink = next;
        } else if (cmd.what === 'pdu') {
          const rack = s.racks[cmd.target ?? ''];
          if (!rack) return 'bad_choice';
          const next = rack.pdu + 1;
          if (!PDU_LEVELS[next]) return 'max_level';
          if (!this.has(PDU_LEVELS[next].research ?? 'pdu2')) return 'need_research';
          const price = sitePrice(rackSite(rack.id), PDU_LEVELS[next].price);
          if (price > s.money) return 'no_money';
          this.spend(price, 'buy');
          rack.pdu = next;
        } else if (cmd.what === 'liquid') {
          const rack = s.racks[cmd.target ?? ''];
          if (!rack) return 'bad_choice';
          const next = (rack.liq ?? 0) + 1;
          if (!LIQUID_LEVELS[next]) return 'max_level';
          if (!this.has(LIQUID_LEVELS[next].research ?? 'liquid')) return 'need_research';
          const price = sitePrice(rackSite(rack.id), LIQUID_LEVELS[next].price);
          if (price > s.money) return 'no_money';
          this.spend(price, 'buy');
          rack.liq = next;
        } else if (cmd.what === 'cluster') {
          const rack = s.racks[cmd.target ?? ''];
          if (!rack) return 'bad_choice';
          if (rack.cluster) return 'max_level';
          if (!this.has('cluster')) return 'need_research';
          if (C.CLUSTER_PRICE > s.money) return 'no_money';
          this.spend(C.CLUSTER_PRICE, 'buy');
          rack.cluster = true;
        } else return 'bad_choice';
        s.stats.upgrades = (s.stats.upgrades ?? 0) + 1;
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'ddos': {
        if (cmd.a === 'sub') { if (!this.has('ddos')) return 'need_research'; s.infra.ddosSub = true; }
        else if (cmd.a === 'unsub') s.infra.ddosSub = false;
        else if (cmd.a === 'scrub') {
          const inc = Object.values(s.incidents).find((i) => i.k === 'ddos' && !i.scrub);
          if (!inc) return 'bad_choice';
          if (C.SCRUB_PRICE > s.money) return 'no_money';
          this.spend(C.SCRUB_PRICE, 'fees');
          inc.scrub = true;
          this.toast('t.scrubOn', 'good');
        }
        return;
      }
      case 'repair': {
        const room = s.rooms[cmd.room];
        if (!room || !room.owned || room.coolBad === 0 || room.coolBad === 3) return 'nothing_to_repair';
        this.spend(C.REPAIR_COST, 'fees');
        if (room.coolBad === 1) { room.coolBad = 0; this.toast('t.coolServiced', 'good'); }
        else { const fix = Math.round(C.REPAIR_TIME / techFast(s)); room.coolBad = 3; room.fix = fix; this.toast('t.coolRepair', 'info', { t: fix }); }
        return;
      }
      case 'breaker': {
        const rack = s.racks[cmd.rack];
        if (!rack || !rack.trip) return;
        rack.trip = false; rack.ov = 0;
        this.sfx('click');
        return;
      }
      case 'travel': {
        const here = siteAt(pl.x, pl.z);
        const owned = SITE_IDS.filter((id) => id !== here && siteOwned(s, id));
        if (!owned.length) return 'bad_choice';
        // From the map one travels from anywhere; otherwise from the door to the street.
        if (!cmd.fast && !this.near(pl, SITES[here].exit, 1.6)) return 'too_far';
        // Where to: the site asked for, else the headquarters (or, from there, the first other site).
        const dest = cmd.to && owned.includes(cmd.to) ? cmd.to : owned.includes('hq') ? 'hq' : owned[0];
        // A cable cannot be pulled to another city.
        if (pl.hold?.k === 'cable') { const c = s.cables[pl.hold.id]; if (c) this.dropCable(c); pl.hold = null; }
        const to = SITES[dest].arrive;
        pl.x = to.x; pl.z = to.z;
        this.toast('t.arrived', 'info', { site: dest }, pl.id);
        return;
      }
      case 'buyRobot': {
        if (!this.has('robots')) return 'need_research';
        const site = siteArg(s, cmd.site ?? 'hq');
        if (!site) return 'bad_choice';
        const mine = Object.values(s.robots).filter((r) => r.site === site);
        if (mine.length >= C.ROBOTS_PER_SITE) return 'max_level';
        if (C.ROBOT_PRICE > s.money) return 'no_money';
        this.spend(C.ROBOT_PRICE, 'buy');
        this.addRobot(site);
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'trainJob': {
        const ai = s.ai, o = ai.offers.find((x) => x.id === cmd.id);
        if (!o) return 'gone';
        ai.offers.splice(ai.offers.indexOf(o), 1);
        if (!cmd.accept) return;
        if (!this.has('ai')) return 'need_research';
        o.due = s.time + o.dur;
        ai.jobs.push(o);
        this.toast('t.jobAccepted', 'info', { c: o.cust });
        return;
      }
      case 'secure': {
        const inc = Object.values(s.incidents).find((i) => i.k === 'ransom' && i.ph === 0 && i.target === cmd.server);
        if (!inc) return 'nothing_to_secure';
        delete s.incidents[inc.id];
        this.toast('t.secured', 'good', { s: s.servers[cmd.server]?.name ?? '' });
        return;
      }
      case 'restore': {
        const sv = s.servers[cmd.server];
        if (!sv || !sv.enc) return 'gone';
        if (cmd.how === 'wipe') { sv.enc = false; sv.os = null; sv.svc = null; sv.job = null; this.toast('t.wiped', 'warn', { s: sv.name }); return; }
        if (!this.hasBackup()) return 'need_backup';
        if (sv.pw !== 'on') return 'not_running';
        if (sv.job) return 'busy';
        { const t = Math.round(C.RESTORE * this.jobFor(pl)); sv.job = { k: 'restore', v: '', left: t, total: t }; }
        return;
      }
      case 'security': {
        const sec = s.security;
        if (cmd.what === 'unsub') { sec.sub = false; return; }
        if (!this.has('security')) return 'need_research';
        if (cmd.what === 'sub') { sec.sub = true; return; }
        const site = siteArg(s, cmd.site ?? 'hq');
        if (!site) return 'bad_choice';
        if (sec.access[site]) return 'max_level';
        if (C.ACCESS_PRICE > s.money) return 'no_money';
        this.spend(C.ACCESS_PRICE, 'buy');
        sec.access[site] = true;
        this.sfx('cash');
        return;
      }
      case 'tender': {
        const tn = s.tenders[cmd.id];
        if (!tn || tn.contracts) return 'gone';
        if (!cmd.accept) { delete s.tenders[tn.id]; return; }
        if (s.rep < tn.rep) return 'tender_rep';
        tn.contracts = [];
        tn.due = s.time + tn.prep;
        for (let i = 0; i < tn.n; i++) {
          const id = this.nid('k');
          s.contracts[id] = {
            id, cust: tn.cust + ' ' + (i + 1) + '/' + tn.n, req: { ...tn.req }, sla: tn.sla, pay: tn.pay, days: tn.days, traffic: tn.traffic, tier: tn.tier,
            start: s.time, end: s.time + tn.prep + tn.days * C.DAY, server: null, server2: null, grace: tn.due, D: 0, breach: false, earned: 0, ddos: 1, up: false, grp: tn.id,
          };
          tn.contracts.push(id);
        }
        this.toast('t.tenderWon', 'good', { c: tn.cust, n: tn.n });
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'tariff': {
        if (cmd.tariff !== 'fix' && cmd.tariff !== 'dyn') return 'bad_choice';
        s.energy.tariff = cmd.tariff;
        return;
      }
      case 'energy': {
        if (!this.has('energy')) return 'need_research';
        if (cmd.what === 'wind' || cmd.what === 'hydro') {
          if (s.mode === 'career' && s.stage < C.PLANT_STAGE) return 'need_stage';
          const levels = cmd.what === 'wind' ? WIND_LEVELS : HYDRO_LEVELS, next = s.plant[cmd.what] + 1;
          if (!levels[next]) return 'max_level';
          if (levels[next].price > s.money) return 'no_money';
          this.spend(levels[next].price, 'buy');
          s.plant[cmd.what] = next;
        } else if (cmd.what === 'manager') {
          if (s.energy.manager) return 'max_level';
          if (C.MANAGER_PRICE > s.money) return 'no_money';
          this.spend(C.MANAGER_PRICE, 'buy');
          s.energy.manager = true;
        } else {
          const site = siteArg(s, cmd.site ?? 'hq');
          if (!site) return 'bad_choice';
          const pw = s.power[site];
          if (cmd.what === 'heatSale') {
            // Nobody lives next door up there.
            if (site === MOON) return 'bad_choice';
            if (pw.heatSale) return 'max_level';
            if (C.HEAT_SALE_PRICE > s.money) return 'no_money';
            this.spend(C.HEAT_SALE_PRICE, 'buy');
            pw.heatSale = true;
          } else {
            const levels = cmd.what === 'solar' ? SOLAR_LEVELS : BATTERY_LEVELS;
            const next = (cmd.what === 'solar' ? pw.solar : pw.battery) + 1;
            if (!levels[next]) return 'max_level';
            const price = sitePrice(site, levels[next].price);
            if (price > s.money) return 'no_money';
            this.spend(price, 'buy');
            if (cmd.what === 'solar') pw.solar = next; else pw.battery = next;
          }
        }
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'planSave': {
        const sv = s.servers[cmd.server];
        if (!sv) return 'gone';
        if (Object.keys(s.plans).length >= C.MAX_PLANS) return 'plans_full';
        const name = typeof cmd.name === 'string' ? cmd.name.replace(/[<>&"']/g, '').trim().slice(0, 20) : '';
        const id = this.nid('b');
        const setup = !!cmd.setup && !!sv.raid;
        s.plans[id] = {
          id, name: name || sv.name, case: sv.case, mb: sv.mb, cpus: [...sv.cpus], ram: [...sv.ram], disks: sv.disks.map((d) => d.p), psu: sv.psu, nic: sv.nic, gpus: [...sv.gpus],
          raid: setup ? sv.raid : null, os: setup ? sv.os : null, svc: setup ? sv.svc : null,
        };
        this.toast('t.planSaved', 'good', { n: s.plans[id].name }, pl.id);
        return;
      }
      case 'planDel': {
        if (!s.plans[cmd.id]) return 'gone';
        delete s.plans[cmd.id];
        return;
      }
      case 'planBuild': {
        const plan = s.plans[cmd.id];
        if (!plan) return 'gone';
        const need = planParts(plan);
        if (Object.entries(need).some(([p, n]) => (s.inv[p] ?? 0) < n)) return 'plan_missing';
        const slot = this.freeBench(num(cmd.slot) ? cmd.slot : 0);
        if (slot < 0) return 'bench_full';
        for (const [p, n] of Object.entries(need)) s.inv[p] -= n;
        const id = this.nid('s');
        const sv = newServer(id, plan.case, { t: 'bench', slot });
        sv.mb = plan.mb; sv.cpus = [...plan.cpus]; sv.ram = [...plan.ram]; sv.disks = plan.disks.map((p) => ({ p, h: 0 as const }));
        sv.psu = plan.psu; sv.nic = plan.nic; sv.gpus = [...plan.gpus]; sv.gpuH = plan.gpus.map(() => 0 as const);
        if (plan.raid) sv.auto = { raid: plan.raid, os: plan.os, svc: plan.svc };
        s.servers[id] = sv;
        this.relay('b', id, pl.id);
        this.sfx('click', FIX.bench);
        this.toast('t.planBuilt', 'good', { n: plan.name, s: sv.name }, pl.id);
        return;
      }
      case 'aiTrain': {
        const ai = s.ai;
        if (!this.has('ai')) return 'need_research';
        if (ai.run) return 'ai_busy';
        const ver = aiVersion(ai.ver + 1);
        if (!ver) return 'max_level';
        if (ver.cost > s.money) return 'no_money';
        this.spend(ver.cost, 'buy');
        ai.run = { v: ver.v, done: 0, ckpt: 0, next: s.time + C.AI_CKPT };
        this.toast('t.aiStart', 'info', { n: ai.name, v: ver.v });
        this.emit({ e: 'save' });
        return;
      }
      case 'aiStop': {
        if (!s.ai.run) return 'gone';
        s.ai.run = null;
        this.toast('t.aiStopped', 'warn', { n: s.ai.name });
        return;
      }
      case 'aiDeploy': {
        if (!num(cmd.v)) return 'bad_choice';
        const v = Math.floor(cmd.v);
        if (v < 0 || v > s.ai.ver) return 'bad_choice';
        s.ai.live = v;
        if (v) this.toast('t.aiLive', 'good', { n: s.ai.name, v });
        return;
      }
      case 'aiName': {
        if (typeof cmd.name === 'string') s.ai.name = cmd.name.replace(/[<>&"']/g, '').trim().slice(0, 16) || s.ai.name;
        return;
      }
      case 'aiInst': {
        const sv = s.servers[cmd.server];
        if (!sv) return 'gone';
        sv.inst = cmd.n === null ? null : num(cmd.n) ? Math.max(0, Math.min(64, Math.floor(cmd.n))) : sv.inst;
        return;
      }
      case 'robot': {
        const r = s.robots[cmd.id];
        if (!r) return 'gone';
        r.on = !!cmd.on;
        return;
      }
      case 'loan': {
        const n = num(cmd.n) ? Math.floor(cmd.n) : 0;
        if (n <= 0) return 'bad_choice';
        if (cmd.a === 'take') {
          if (s.loan + n > maxLoan(s)) return 'loan_max';
          s.loan += n; s.money += n;
        } else {
          const pay = Math.min(n, Math.ceil(s.loan), Math.floor(s.money));
          if (pay <= 0) return 'no_money';
          s.loan = Math.max(0, s.loan - pay); s.money -= pay;
        }
        this.sfx('cash');
        return;
      }
      default:
        return 'bad_choice';
    }
  }

  /** Puts a spare part into a server in place of a broken or warning one. Used by players and robots. */
  private swapIn(sv: Server, partId: string, at?: number): string | void {
    const s = this.s, p = PARTS[partId], i = swapSlot(sv, partId, at);
    if (typeof i === 'string') return i;
    if (p.kind === 'fan') { sv.fanBad = false; sv.fanWarn = false; }
    else if (p.kind === 'psu') {
      if (sv.pw === 'fail') sv.pw = 'off';
      sv.psu = p.id; sv.psuBad = 0; sv.psuWarn = false;
    } else if (p.kind === 'disk') {
      const live = !!sv.raid && !sv.lost;
      sv.disks[i] = live ? { p: p.id, h: 3, rb: rebuildTime(p.id) } : { p: p.id, h: 0 };
      if (live) this.checkArray(sv);
      if (sv.pw === 'on' && !sv.lost) { s.stats.swaps++; this.ach('hot-swap'); }
    } else { sv.gpus[i] = p.id; sv.gpuH[i] = 0; }
  }

  private freeBench(want: number): number {
    const used = new Set<number>();
    for (const sv of Object.values(this.s.servers)) if (sv.loc.t === 'bench') used.add(sv.loc.slot);
    const n = FIX.benchSlots.length;
    if (num(want) && want >= 0 && want < n && !used.has(Math.floor(want))) return Math.floor(want);
    for (let i = 0; i < n; i++) if (!used.has(i)) return i;
    return -1;
  }

  private endContract(c: Contract) {
    this.detach(c);
    for (const inc of Object.values(this.s.incidents)) if (inc.k === 'ddos' && inc.target === c.id) delete this.s.incidents[inc.id];
    delete this.s.contracts[c.id];
  }

  // ---------------------------------------------------------------- simulation step

  /** Advances the simulation by dt game minutes. */
  step(dt: number) {
    const s = this.s;
    s.time += dt;
    this.tick++;
    this.stepDeliveries();
    this.stepResearch(dt);
    this.stepServers(dt);
    this.stepPower(dt);
    this.stepNetwork();
    this.stepThermal(dt);
    this.stepContracts(dt);
    this.stepAi(dt);
    this.stepSpot(dt);
    this.stepQuantum(dt);
    this.stepMega(dt);
    this.stepCosts(dt);
    this.stepMoon();
    this.stepShip();
    this.stepSpace();
    this.stepMars();
    this.stepWatch(dt);
    this.stepCall(dt);
    this.stepRing();
    this.stepIncidents();
    this.stepRobots(dt);
    this.stepIntruder(dt);
    this.stepOffers();
    this.stepEvents();
    this.stepStorm();
    this.stepTeam(dt);
    this.stepCrew(dt * 4);
    this.runAuction(dt);
    this.stepStories();
    this.stepAutoAssign();
    this.stepRestock();
    this.stepDecisions();
    this.stepRival();
    if (this.tick % 8 === 0) { this.stepProgress(); calmAdvance(s); }
    this.record();
    const day = Math.floor(s.time / C.DAY);
    if (day > s.ledger.day) {
      // Good days (at most one SLA breach) among the last few: one bad day no longer wipes a whole streak.
      const mask = (1 << CLEAN_WINDOW) - 1;
      const hist = s.stats.dayHist ?? (1 << Math.min(CLEAN_WINDOW, s.stats.goodDays ?? 0)) - 1;
      s.stats.dayHist = ((hist << 1) | ((s.stats.dayBreaches ?? 0) <= 1 ? 1 : 0)) & mask;
      let good = 0;
      for (let h = s.stats.dayHist; h; h >>= 1) good += h & 1;
      s.stats.goodDays = good;
      s.stats.dayBreaches = 0;
      this.endEnergyDay();
      if (paperOn(s)) museumDay(s);
      const L = s.ledger, cost = L.power + L.rent + L.fees + L.pen;
      s.hist.d.push({ d: L.day, inc: Math.round(L.inc), cost: Math.round(cost), profit: Math.round(L.inc) - Math.round(cost), rep: Math.round(s.rep), pue: s.energy.pueDay });
      if (s.hist.d.length > 30) s.hist.d.shift();
      s.ledgerPrev = s.ledger;
      s.ledger = emptyLedger(day);
      if (s.loan > 0) s.loan = Math.round(s.loan * 1.03);
      this.emit({ e: 'save' });
    }
    // After the books of the day are closed: the new tasks look at yesterday, not the day before.
    this.stepDaily();
    this.stepPaper();
    for (const e of stepTaster(this.s)) this.emit({ e: 'taster', ...e });
    for (const e of stepCargo(this.s)) this.emit({ e: 'cargo', ...e });
    stepFinds(this.s); stepCity(this.s); if (Math.floor(s.time) % 15 === 0) stepChron(this.s);
    this.callAuction();
    this.stepBook();
    this.stepBrand();
    const gift = catGift(this.s); if (gift) this.emit({ e: 'cat', k: 'gift', ...gift });
  }

  private stepDeliveries() {
    const s = this.s;
    for (const o of Object.values(s.orders)) {
      if (s.time < o.eta) continue;
      // Restocking orders go straight into the store: nobody has to unpack them.
      if (o.auto) {
        for (const [p, n] of Object.entries(o.parts)) s.inv[p] = (s.inv[p] ?? 0) + n;
        delete s.orders[o.id];
        this.toast('t.restocked', 'info', { n: Object.values(o.parts).reduce((a, b) => a + b, 0) });
        continue;
      }
      const used = new Set<number>();
      for (const it of Object.values(s.items)) if (it.loc.t === 'ramp') used.add(it.loc.i);
      let spot = -1;
      for (let i = 0; i < C.RAMP_SPOTS; i++) if (!used.has(i)) { spot = i; break; }
      if (spot < 0) {
        if (!this.warned.has('ramp')) { this.warned.add('ramp'); this.toast('t.rampFull', 'warn'); }
        continue;
      }
      this.warned.delete('ramp');
      const id = this.nid('i');
      s.items[id] = { id, kind: 'crate', parts: o.parts, loc: { t: 'ramp', i: spot } };
      delete s.orders[o.id];
      this.toast('t.delivered', 'info');
      this.sfx('delivery', FIX.rampSpots[spot] ? { ...FIX.rampSpots[spot], y: 0 } : null);
    }
  }

  private stepResearch(dt: number) {
    const cur = this.s.research.cur;
    if (!cur) return;
    cur.left -= dt * resFast(this.s) * modMul(this.s, 'res') * megaRes(this.s) * (roleOnline(this.s, 'lab') ? ROLE_RES : 1);
    if (cur.left > 0) return;
    this.s.research.done.push(cur.id);
    this.s.research.cur = null;
    this.toast('t.researchDone', 'good', { r: cur.id });
    if (hasPerk(this.s, 'res', 2)) { const n = Math.round(Math.max(PERK.ideaMin, this.s.rate) / 100) * 100; this.s.money += n; this.s.rep = Math.min(100, this.s.rep + PERK.ideaRep); this.toast('t.crewIdea', 'good', { n }); }
    this.sfx('good');
    if (this.s.research.done.length >= RESEARCH.length) this.ach('research-all');
    this.emit({ e: 'save' });
  }

  private stepServers(dt: number) {
    for (const sv of Object.values(this.s.servers)) {
      if (sv.pw === 'boot') {
        sv.t -= dt;
        if (sv.t <= 0) {
          const res = this.markPost(sv);
          sv.pw = res.errors.length ? 'fail' : 'on';
          sv.t = 0;
          if (!res.errors.length) sv.dirty = false;
        }
      } else if (sv.pw === 'down') {
        sv.t -= dt;
        if (sv.t <= 0) { sv.pw = 'off'; sv.t = 0; sv.dirty = false; }
      } else if (sv.pw === 'on') {
        if (sv.auto && !sv.job) this.autoSetup(sv);
        const job = sv.job;
        if (job) {
          job.left = r2(job.left - dt * appFast(this.s) * techFast(this.s) * modMul(this.s, 'jobs') * noaFast(this.s));
          if (job.left <= 0) {
            sv.job = null;
            if (job.k === 'raid') { sv.raid = job.v as Server['raid']; sv.lost = false; if (job.v !== 'single' && job.v !== 'raid0') this.ach('first-raid'); }
            else if (job.k === 'os') sv.os = job.v as Server['os'];
            else if (job.k === 'restore') { sv.enc = false; this.toast('t.restored', 'good', { s: sv.name }); }
            else sv.svc = job.v as Server['svc'];
            this.sfx('beep', devPos(this.s, sv.id));
          }
        }
        for (const d of sv.disks) if (d.h === 3) {
          d.rb = r2((d.rb ?? 0) - dt);
          if (d.rb <= 0) { d.h = 0; delete d.rb; this.toast('t.rebuilt', 'good', { s: sv.name }); }
        }
      }
    }
  }

  private stepPower(dt: number) {
    const s = this.s;
    const supply = perSite((id) => this.supply(id));
    const eff = this.has('eff') ? 0.88 : 1;
    const feed = new Map<string, string>();
    for (const c of Object.values(s.cables)) if (c.k === 'pwr' && c.b) {
      const pdu = c.a.d.startsWith('pdu:') ? c.a.d : c.b.d;
      feed.set(pdu === c.a.d ? c.b.d : c.a.d, pdu.slice(4));
    }
    for (const r of Object.values(s.racks)) r.load = 0;
    // The AI campus has its own power line with a built-in UPS: it never loses power.
    const live = (dev: string) => { const r = s.racks[feed.get(dev) ?? '']; return !!r && !r.trip && (supply[rackSite(r.id)] || !!ROOM[r.room]?.campus); };
    for (const sv of Object.values(s.servers)) {
      sv.hasPw = sv.loc.t === 'rack' && live(sv.id);
      if (!sv.hasPw && sv.pw !== 'off') {
        this.hardOff(sv, 't.powerLost');
        const site = sv.loc.t === 'rack' ? rackSite(sv.loc.rack) : null;
        if (site && !s.power[site].grid) for (const inc of Object.values(s.incidents)) if (inc.k === 'outage' && inc.ph === 1 && inc.target === site) inc.hurt = true;
      }
      const serving = sv.pw === 'on' && sv.contracts.some((id) => s.contracts[id]?.up);
      const busy = sv.pw === 'on' ? Math.max(serving ? 1 : 0.2, this.aiLoad.get(sv.id) ?? 0, this.spotLoad.get(sv.id) ?? 0) : 0;
      sv.draw = sv.hasPw ? serverDraw(sv, sv.pw === 'on' ? busy : sv.pw === 'boot' ? 0.5 : 0.1, eff) : 0;
      if (sv.hasPw) s.racks[feed.get(sv.id)!].load += sv.draw;
    }
    for (const sw of Object.values(s.switches)) {
      sw.hasPw = live(sw.id);
      if (sw.hasPw) s.racks[feed.get(sw.id)!].load += partOf(sw.model, 'switch')?.watts ?? 0;
    }
    const it = perSite(() => 0);
    /** Load on the site's own UPS: everything but the campus. */
    const onUps = perSite(() => 0);
    for (const r of Object.values(s.racks)) {
      const cap = PDU_LEVELS[r.pdu].cap;
      if (r.trip) { r.load = 0; continue; }
      if (r.load > cap) {
        if (r.ov === 0) { this.toast('t.pduOver', 'warn', { r: r.id, t: C.PDU_TRIP_AFTER }); this.sfx('alarm'); }
        r.ov = r2(r.ov + dt);
        if (r.ov >= C.PDU_TRIP_AFTER) { r.trip = true; r.ov = 0; this.toast('t.pduTrip', 'bad', { r: r.id }); this.sfx('trip'); }
      } else r.ov = 0;
      it[rackSite(r.id)] += r.load;
      if (!ROOM[r.room]?.campus) onUps[rackSite(r.id)] += r.load;
    }
    // Quantum computers: their cryo plant draws a lot while cooling down, less once cold; without power they warm up.
    for (const q of Object.values(s.qpus)) {
      const site = qpuSite(q), campus = qpuOnCampus(q);
      q.draw = campus || supply[site] ? (q.cold < 1 ? C.QPU_COOL_W : C.QPU_W) : 0;
      it[site] += q.draw;
      if (!campus) onUps[site] += q.draw;
    }
    // Every site has its own grid connection and its own UPS.
    const gen = stormGen(s);
    for (const site of SITE_IDS) {
      const f = s.power[site];
      f.itLoad = Math.round(it[site]); f.upsW = Math.round(onUps[site]);
      const ups = UPS_LEVELS[f.ups];
      if (!f.grid) {
        // While the hired generator runs, the battery rests.
        if (f.ups > 0 && !f.upsTrip && f.upsWm > 0 && !gen) {
          f.upsWm = Math.max(0, Math.round(f.upsWm - onUps[site] * dt));
          if (onUps[site] > ups.cap) {
            if (f.upsOv === 0) this.toast('t.upsOver', 'bad', { t: C.UPS_TRIP_AFTER, site });
            f.upsOv = r2(f.upsOv + dt);
            if (f.upsOv >= C.UPS_TRIP_AFTER) { f.upsTrip = true; this.toast('t.upsTrip', 'bad', { site }); this.sfx('trip'); }
          } else f.upsOv = 0;
          if (f.upsWm <= 0) this.toast('t.upsEmpty', 'bad', { site });
        }
      } else {
        f.upsTrip = false; f.upsOv = 0;
        if (f.upsWm < ups.wm) f.upsWm = Math.min(ups.wm, Math.round(f.upsWm + ups.cap * 0.6 * dt));
      }
    }
  }

  /** Bandwidth of the fiber to the second site right now: a cut halves it with a second route, else cuts it off. */
  private fiberMbps(): number { return fiberMbps(this.s); }

  private stepNetwork() {
    const s = this.s;
    const adj = new Map<string, { to: string; cable: string }[]>();
    const link = (a: string, b: string, cable: string) => { (adj.get(a) ?? adj.set(a, []).get(a)!).push({ to: b, cable }); };
    for (const c of Object.values(s.cables)) if (c.k === 'net' && c.b) { link(c.a.d, c.b.d, c.id); link(c.b.d, c.a.d, c.id); }
    // Leased fiber lines join the network of every remote site to the headquarters, and so to the internet.
    const fiberCap = new Map<string, number>();
    for (const site of REMOTE) {
      if (!siteOwned(s, site)) continue;
      const mbps = site === MOON ? moonLink(s) : site === MARS ? MARS_MBPS : (site === 'dc2' ? this.fiberMbps() : FIBER_LEVELS[s.infra.fiber]?.mbps ?? 0) * (siteKind(site) === 'island' && megaStage(s, 'cable') < MEGA_STAGES ? C.ISLAND_FIBER : 1) * (site === SHIP ? seaLink(s) : 1);
      if (mbps <= 0) continue;
      const dev = fiberDev(site), cable = site === 'dc2' ? 'fiber-link' : 'fiber-link:' + site;
      fiberCap.set(dev, mbps);
      link('router', dev, cable); link(dev, 'router', cable);
    }
    const via = new Map<string, { parent: string; cable: string }>();
    const seen = new Set<string>(['router']);
    const queue = ['router'];
    while (queue.length) {
      const n = queue.shift()!;
      for (const e of adj.get(n) ?? []) {
        if (seen.has(e.to)) continue;
        seen.add(e.to);
        via.set(e.to, { parent: n, cable: e.cable });
        const sw = s.switches[e.to];
        if ((sw && sw.hasPw) || fiberSite(e.to)) queue.push(e.to);
      }
    }
    for (const sw of Object.values(s.switches)) sw.up = sw.hasPw && seen.has(sw.id);
    const speed = (d: string) => (d === 'router' ? Math.max(1000, uplinkMbps(s)) : fiberSite(d) ? fiberCap.get(d) ?? 0 : s.servers[d] ? (partOf(s.servers[d].nic, 'nic')?.mbps ?? 0) : (partOf(s.switches[d]?.model, 'switch')?.mbps ?? 0));
    const load = new Map<string, number>();
    const demand = new Map<string, number>();
    let total = 0;
    for (const sv of Object.values(s.servers)) sv.online = sv.pw === 'on' && !!sv.nic && seen.has(sv.id);
    // A geo-redundant contract is served from the headquarters while that server is fine; the other one only keeps in sync.
    const share = (sv: Server, c: Contract) => {
      if (!c.geo) return 1;
      const o = s.servers[(sv.id === c.server ? c.server2 : c.server) ?? ''];
      if (!o || !o.online || !this.ready(o, c)) return 1;
      return sv.id === c.server ? 1 : C.GEO_SYNC;
    };
    for (const sv of Object.values(s.servers)) {
      if (!sv.online) continue;
      // All contracts of a server share its network card and the path to the router.
      let d = 0;
      for (const id of sv.contracts) {
        const c = s.contracts[id];
        if (c && this.ready(sv, c)) d += c.traffic * (c.ddos > 1 && !sv.thr ? c.ddos : 1) * share(sv, c) * (rushFor(s, c.req.svc)?.mult ?? 1);
      }
      // The users of the own AI talk to the inference servers.
      if (sv.svc === 'infer') d += (s.ai.nodes[sv.id]?.u ?? 0) * C.AI_MBPS;
      if (!d) continue;
      demand.set(sv.id, d);
      total += d;
      for (let n = sv.id; via.has(n); n = via.get(n)!.parent) load.set(via.get(n)!.cable, (load.get(via.get(n)!.cable) ?? 0) + d);
    }
    const wanF = total > 0 ? Math.min(1, uplinkMbps(s) / total) : 1;
    s.infra.wan = Math.round(total);
    s.infra.fiberUse = Math.round(load.get('fiber-link') ?? 0);
    s.infra.uses = Object.fromEntries(REMOTE.filter((r) => siteOwned(s, r)).map((r) => [r, Math.round(load.get(r === 'dc2' ? 'fiber-link' : 'fiber-link:' + r) ?? 0)]));
    for (const sv of Object.values(s.servers)) {
      // The colony lives next door: its data never leaves Mars.
      let nf = sv.contracts.length && sv.contracts.every((id) => s.contracts[id]?.colony) ? 1 : wanF;
      if (demand.has(sv.id)) for (let n = sv.id; via.has(n); n = via.get(n)!.parent) {
        const e = via.get(n)!;
        const cap = Math.min(speed(n), speed(e.parent));
        const l = load.get(e.cable) ?? 0;
        if (l > cap) nf = Math.min(nf, cap / l);
      }
      sv.nf = r2(nf);
    }
  }

  /**
   * Is the server ready to serve the contract? Contracts are served in the order they were assigned: when parts
   * were taken out later and the server no longer has enough for all, the last ones go without.
   */
  private ready(sv: Server, c: Contract): boolean {
    if (sv.pw !== 'on' || sv.job || !sv.os || !sv.svc || !sv.raid || sv.lost || sv.enc) return false;
    if (this.s.rooms[MARS].owned && placeOk(this.s, sv, c)) return false;
    const i = sv.contracts.indexOf(c.id);
    const before = sv.contracts.slice(0, Math.max(0, i)).flatMap((id) => (this.s.contracts[id] ? [this.s.contracts[id].req] : []));
    return unmetShared(sv, c.req, before).length === 0;
  }

  private stepThermal(dt: number) {
    const s = this.s;
    const heat: Record<string, number> = {}, rackHeat: Record<string, number> = {};
    for (const sv of Object.values(s.servers)) if (sv.loc.t === 'rack' && sv.draw) rackHeat[sv.loc.rack] = (rackHeat[sv.loc.rack] ?? 0) + sv.draw;
    for (const sw of Object.values(s.switches)) if (sw.hasPw) rackHeat[sw.rack] = (rackHeat[sw.rack] ?? 0) + (partOf(sw.model, 'switch')?.watts ?? 0);
    for (const q of Object.values(s.qpus)) {
      const room = rackDef(q.id)?.room;
      if (room && q.draw) heat[room] = (heat[room] ?? 0) + q.draw * C.QPU_HEAT;
    }
    const coolEl = perSite(() => 0);
    // Liquid-cooled racks give most of their heat to the water loop; only the rest warms the room.
    for (const [id, w] of Object.entries(rackHeat)) {
      const r = s.racks[id];
      if (!r) continue;
      const site = rackSite(id);
      const liq = LIQUID_LEVELS[r.liq ?? 0]?.cap ?? 0;
      const took = liq ? Math.min(w, liq * (s.power[site].grid || ROOM[r.room]?.campus ? 1 : C.COOL_EMERGENCY)) : 0;
      if (took) coolEl[site] += took / C.LIQ_COP;
      heat[r.room] = (heat[r.room] ?? 0) + w - took;
    }
    // The weather outside: hot days cost cooling capacity and efficiency, cool ones make cooling cheaper.
    // The weather outside: every site has its own climate.
    s.energy.out = outsideTemp(s);
    const outAt = perSite((id) => siteTemp(s, id));
    for (const room of Object.values(s.rooms)) {
      if (!room.owned) continue;
      const def = ROOM[room.id];
      const h = heat[room.id] ?? 0;
      if (room.coolBad === 3) { room.fix = r2(room.fix - dt); if (room.fix <= 0) { room.coolBad = 0; room.fix = 0; this.toast('t.coolFixed', 'good'); } }
      const capF = capFactor(outAt[def.site]), copF = copFactor(outAt[def.site]);
      // Under water the lake takes all the heat; only the pumps need a little power.
      // No air on the moon: radiators send the heat into space, better in the dark than in the sun, and only the pumps
      // need a little power.
      let cap = def.moon ? COOL_LEVELS[room.cool].cap * (this.has('contain') ? 1.3 : 1) * moonCool(s.time) : def.water ? h * 2 + 100000 : COOL_LEVELS[room.cool].cap * (this.has('contain') ? 1.3 : 1) * capF;
      if (room.coolBad >= 2) cap = 0;
      else if (!s.power[def.site].grid && !def.campus) cap *= C.COOL_EMERGENCY;
      const cool = Math.min(cap, Math.max(0, h + (room.temp - C.T_AMBIENT) * def.loss * 5));
      coolEl[def.site] += def.water || def.moon ? cool * C.WATER_PUMP : (cool / (C.COP * copF)) * (s.ai.ver >= 4 ? C.AI_COOL : 1) * (1 - VENUS_COOL * outpost(s, 'venus'));
      const dT = ((h - cool - (room.temp - C.T_AMBIENT) * def.loss) / (def.cth + h * C.CTH_PER_W)) * dt;
      room.temp = Math.round(Math.max(10, Math.min(90, room.temp + dT)) * 1000) / 1000;
      room.heat = Math.round(h);
      const hot = room.temp >= 32;
      if (hot && !this.warned.has('hot:' + room.id)) { this.warned.add('hot:' + room.id); this.toast('t.roomHot', 'warn', { room: room.id, t: Math.round(room.temp) }); this.sfx('alarm'); }
      if (!hot && room.temp < 29) this.warned.delete('hot:' + room.id);
    }
    for (const site of SITE_IDS) { const p = s.power[site]; p.load = Math.round(p.itLoad + (p.grid ? coolEl[site] : 0)); }
    for (const sv of Object.values(s.servers)) {
      const rack = sv.loc.t === 'rack' ? s.racks[sv.loc.rack] : null;
      const base = rack ? s.rooms[rack.room].temp : C.T_AMBIENT;
      sv.temp = r1(base + (sv.pw !== 'off' ? 2 + (sv.fanBad ? C.FAN_PENALTY : 0) : 0));
      if (sv.pw !== 'off' && sv.temp >= C.T_SHUTDOWN) {
        this.hardOff(sv, 't.thermalOff');
        if (rack) for (const inc of Object.values(s.incidents)) if (inc.k === 'cooling' && inc.target === rack.room) inc.hurt = true;
      }
    }
  }

  private stepContracts(dt: number) {
    const s = this.s;
    let rate = 0;
    const decay = Math.exp(-dt / C.SLA_WINDOW);
    // In a disaster night the customers are patient; a team that works well together earns a little more.
    const storming = stormNow(s), attuned = teamPay(s), sailing = atSea(s);
    // Quality per contract and server; a server shows the worst of its contracts.
    const quality = new Map<string, number>();
    for (const sv of Object.values(s.servers)) {
      if (sv.contracts.some((id) => !s.contracts[id])) sv.contracts = sv.contracts.filter((id) => s.contracts[id]);
      let worst = sv.contracts.length ? 1 : 0;
      for (const id of sv.contracts) {
        const c = s.contracts[id];
        let q = 0;
        if (sv.online && this.ready(sv, c)) q = r2(Math.min(sv.nf, sv.temp >= C.T_THROTTLE ? 0.6 : 1, sv.thr && c.ddos > 1 ? 0.6 : 1));
        quality.set(sv.id + '|' + id, q);
        worst = Math.min(worst, q);
      }
      sv.q = r2(worst);
    }
    for (const c of Object.values(s.contracts)) {
      for (const k of ['server', 'server2'] as const) if (c[k] && !s.servers[c[k]!]?.contracts.includes(c.id)) c[k] = null;
      const q1 = c.server ? quality.get(c.server + '|' + c.id) ?? 0 : 0;
      let q = q1;
      const wasUp = c.up;
      if (c.geo) {
        // Either server can carry the customer alone; with only one of them the contract is not redundant and pays less.
        const q2 = c.server2 ? quality.get(c.server2 + '|' + c.id) ?? 0 : 0;
        q = c.server && c.server2 ? Math.max(q1, q2) : Math.min(Math.max(q1, q2), C.GEO_SINGLE);
        if (wasUp && c.server && c.server2 && Math.max(q1, q2) >= 0.9 && Math.min(q1, q2) === 0) {
          const down = s.servers[q1 === 0 ? c.server : c.server2];
          if (down && !down.online) this.ach('geo-saved');
        }
      }
      c.up = q >= 0.5;
      if (c.up && !wasUp) { this.ach('first-contract'); c.grace = 0; }
      // A rush pays more to whoever keeps up. While one runs, slowdowns are forgiven for every customer (the rush
      // shares the uplink with everybody); only a real outage counts.
      const rush = rushFor(s, c.req.svc), rushing = s.events.some((e) => s.time >= e.at && s.time < e.until);
      if (q > 0) {
        // A green customer pays the extra only while the data center runs on green power.
        const eco = c.eco && (s.energy.greenShare ?? 0) < C.ECO_SHARE ? 1 / C.ECO_PAY : 1;
        const base = c.pay * eco * attuned * this.sitePay(c) * (q >= 0.9 ? 1 : q) * (c.breach ? 0.5 : 1);
        const hourly = base * (rush && q >= 0.9 ? rush.bonus : 1);
        const inc = (hourly * dt) / 60;
        s.money += inc; s.ledger.inc += inc; s.stats.earned += inc; c.earned = r2(c.earned + inc);
        // What the port's wish adds, for the ship's window, a challenge and a scenario.
        if (c.server && s.rooms[SHIP].owned && siteOf(s, c.server) === SHIP) { const f = shipPay(s, c.req.svc); if (f > 1) s.stats.wish = r2((s.stats.wish ?? 0) + inc * (1 - 1 / f)); }
        if (rush) rush.earned = r2(rush.earned + ((hourly - base) * dt) / 60);
        rate += hourly;
      }
      // A throttled server under attack serves its customer slowly on purpose: that keeps the SLA, it only pays less.
      const shielded = c.ddos > 1 && [c.server, c.server2].some((id) => id && s.servers[id]?.thr);
      // At sea the satellite link is slow, and the ship's customers know it: slow costs money there, but no SLA.
      const crossing = sailing && !!c.server && siteOf(s, c.server) === SHIP && q > 0;
      const counts = s.time >= c.grace && !((rushing || shielded) && q >= 0.5) && !crossing && !c.colony;
      c.drain = counts && q < 0.9 ? r2(1 - q) : 0;
      if (counts) c.D += (q >= 0.9 ? 0 : 1 - q) * dt * (storming ? STORM_SLA : 1);
      c.D = Math.round(c.D * decay * 1000) / 1000;
      const budget = slaBudget(c.sla);
      // A customer over the limit who is served well again gets over it within half a day or so, not only when the outage leaves the seven days.
      if (c.D > budget && c.up && !c.drain && s.time >= c.grace) c.D = Math.max(budget, Math.round((c.D - dt * (Math.max(budget, SLA_HEAL) / C.DAY)) * 1000) / 1000);
      const breach = c.D > budget;
      const used = Math.round((c.D / Math.max(0.01, budget)) * 100) / 100;
      if (used > (c.worst ?? 0)) c.worst = used;
      if (breach && !c.breach) {
        const pen = Math.round(c.pay * 6);
        this.spend(pen, 'pen');
        // One incident often hits everybody at once: like customers leaving, each further one costs less reputation.
        const run = s.time - (s.stats.brkAt ?? -1e9) <= LOSS_RUN ? (s.stats.brkRun ?? 0) + 1 : 1;
        s.stats.brkAt = s.time; s.stats.brkRun = run;
        s.rep = Math.max(0, s.rep - (2 * repLoss(s)) / run);
        s.stats.cleanAt = s.time;
        s.stats.dayBreaches = (s.stats.dayBreaches ?? 0) + 1;
        s.award.breaches++;
        this.toast('t.breach', 'bad', { c: c.cust, n: pen });
        this.sfx('alarm');
        this.hurtDdos(c);
      } else if (!breach && c.breach) this.toast('t.breachOver', 'good', { c: c.cust });
      c.breach = breach;
      // Word gets around only while they are served badly. Once everything runs again they pay half until the account is
      // back within the SLA, but no longer pull the reputation down for days.
      if (breach) { if (c.drain) s.rep = Math.max(0, s.rep - (dt / C.DAY) * 4 * repLoss(s)); }
      else if (c.up) s.rep = Math.min(100, s.rep + (dt / C.DAY) * 1.0 * (1 - s.rep / 108));
      if (c.D > lossLimit(c.sla)) {
        const pen = Math.round(c.pay * 24);
        this.spend(pen, 'pen');
        // Several customers leaving one after another (mostly after one incident) cost less each: the second half, the third a third.
        const run = s.time - (s.stats.lostAt ?? -1e9) <= LOSS_RUN ? (s.stats.lostRun ?? 0) + 1 : 1;
        s.stats.lostAt = s.time; s.stats.lostRun = run;
        s.rep = Math.max(0, s.rep - ((4 + c.tier) * repLoss(s)) / run);
        s.stats.lost++;
        this.tell('lost');
        s.award.lost++;
        this.review(c, true);
        this.endContract(c);
        this.storyAgain(c);
        this.toast('t.lost', 'bad', { c: c.cust, n: pen });
        this.hurtDdos(c);
        this.emit({ e: 'save' });
        continue;
      }
      if (s.time >= c.end) {
        const bonus = Math.round(c.pay * 24 * c.days * 0.08);
        s.money += bonus; s.ledger.inc += bonus; s.stats.earned += bonus; s.stats.done++;
        if (!c.breach) s.rep = Math.min(100, s.rep + 1 + c.tier * 0.4);
        const server = c.server, server2 = c.server2;
        this.review(c, false);
        this.endContract(c);
        this.toast('t.completed', 'good', { c: c.cust, n: bonus });
        this.sfx('good');
        // A story chapter leads to the next one instead of a plain renewal.
        if (c.story) { if (c.breach) this.storyAgain(c); else this.storyNext(c); }
        else if (!c.breach && s.mode !== 'tutorial') {
          const id = this.nid('o');
          s.offers[id] = { id, cust: c.cust, req: c.req, sla: c.sla, pay: Math.round(c.pay * 1.06), days: c.days, traffic: c.traffic, exp: s.time + 600, tier: c.tier, renew: server ?? undefined };
          if (c.geo) { s.offers[id].geo = true; if (server2) s.offers[id].renew2 = server2; }
          // Mail customers are loyal: they simply stay, on the same server.
          if (c.req.svc === 'mail') { this.acceptOffer(s.offers[id]); this.toast('t.mailRenewed', 'good', { c: c.cust }); }
        }
        this.emit({ e: 'save' });
      }
    }
    s.rate = r1(rate);
    s.rep = r2(s.rep);
    s.money = r2(s.money);
  }

  /**
   * A breach spoils a running attack only when the attack caused it: the attacked customer, or a customer whose server
   * sat behind a congested link. A broken disk elsewhere does not count.
   */
  private hurtDdos(c: Contract) {
    for (const inc of Object.values(this.s.incidents)) if (inc.k === 'ddos' && inc.ph === 1 && inc.target === c.id) inc.hurt = true;
  }

  private stepCosts(dt: number) {
    const s = this.s;
    const f = costFactor(s);
    const energy = this.stepEnergy(dt);
    if (!f) return;
    const power = energy * f;
    let rent = 0;
    for (const r of Object.values(s.rooms)) if (r.owned) rent += roomRent(s, r.id);
    // The ship pays the harbour it lies in.
    rent += portFee(s);
    rent = (rent / C.DAY) * dt * f;
    // Every remote site leases its own fiber line; the second route exists only to the second site.
    const lines = REMOTE.filter((r) => siteOwned(s, r)).length;
    const fiber = lines * (FIBER_LEVELS[s.infra.fiber]?.fee ?? 0) + (hasSite2(s) && s.infra.fiber2 ? FIBER2.fee : 0);
    const robots = Object.keys(s.robots).length * C.ROBOT_FEE;
    // The team's wages: per day, paid by the minute.
    const wage = (crewWages(s) / C.DAY) * dt * f;
    s.ledger.wage += wage; s.money = r2(s.money - wage);
    const fees = ((UPLINK_LEVELS[s.infra.uplink].fee + (s.infra.ddosSub ? C.DDOS_SUB_FEE : 0) + (s.security.sub ? C.SEC_FEE : 0) + fiber + robots) / C.DAY) * dt * f;
    s.ledger.power += power; s.ledger.rent += rent; s.ledger.fees += fees;
    s.money = r2(s.money - power - rent - fees);
  }

  /**
   * Electricity of both sites for one step: solar first, then the battery (charged from the sun and at cheap hours,
   * discharged at dear ones), the rest from the grid at the current price. Also sells waste heat. Returns the cost.
   */
  private stepEnergy(dt: number): number {
    const s = this.s, e = s.energy;
    e.price = r2(priceNow(s));
    const cheap = e.price <= C.KWH * 0.6, dear = e.price >= C.KWH;
    const sunF = sunFactor(s), season = seasonOf(s.time);
    const kwh = (w: number) => (w * dt) / 60000;
    let grid = 0, raw = 0, it = 0, cool = 0, solar = 0, heatInc = 0, greenGrid = 0;
    for (const site of SITE_IDS) {
      const p = s.power[site];
      if (!siteOwned(s, site)) { p.sun = 0; p.grid2 = 0; continue; }
      if (site === MOON) { this.moonPower(dt); it += p.itLoad; cool += Math.max(0, p.load - p.itLoad); solar += p.load; continue; }
      const clim = climateOf(s, site);
      const sun = SOLAR_LEVELS[p.solar].kw * 1000 * sunF * clim.sun * (site === MARS ? marsSun(s) : 1);
      let net = p.load - sun;
      const b = BATTERY_LEVELS[p.battery];
      if (b.kwh) {
        const maxW = b.kw * 1000, roomW = ((b.kwh - p.bat) * 60000) / dt, haveW = (p.bat * 60000) / dt;
        if (net < 0) { const c = Math.min(-net, maxW, roomW); p.bat += kwh(c); net = 0; }
        else if (cheap) { const c = Math.min(maxW, roomW); p.bat += kwh(c); net += c; }
        else if (dear) { const d = Math.min(maxW, net, haveW); p.bat -= kwh(d); net -= d; }
        p.bat = Math.round(Math.max(0, Math.min(b.kwh, p.bat)) * 1e6) / 1e6;
      }
      net = Math.max(0, net);
      p.sun = Math.round(sun); p.grid2 = Math.round(net);
      // Hydro in the north and geothermal power in Iceland are green too.
      const gg = net * (clim.green ?? 0);
      grid += net * clim.price; raw += net; greenGrid += gg; it += p.itLoad; cool += Math.max(0, p.load - p.itLoad); solar += Math.min(sun, p.load) + gg;
      // The heat the cooling takes out of the rooms warms houses instead.
      if (p.heatSale) {
        let heat = 0;
        for (const r of Object.values(s.rooms)) if (r.owned && ROOM[r.id].site === site && r.coolBad < 2) heat += r.heat;
        heatInc += (heat / 1000) * C.HEAT_PRICE[season];
      }
    }
    // Fine steps: a small data center uses only a few watt-hours per step.
    const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
    // Own power plants: their output stands in for grid power at every site; what is left over is sold.
    const plantW = plantPower(s), used = Math.min(plantW, raw - greenGrid), surplus = plantW - used;
    grid = Math.max(0, grid - used);
    e.plantW = Math.round(plantW);
    e.plantKwh = r6(e.plantKwh + kwh(used));
    e.co2 = r6(e.co2 + kwh(Math.max(0, raw - greenGrid - used)) * C.CO2_KG);
    const feed = (surplus / 1000) * e.price * C.FEED_IN;
    e.feedInc = r1(feed);
    if (feed > 0) {
      const inc = (feed * dt) / 60;
      s.money += inc; s.ledger.inc += inc; s.stats.earned += inc;
      s.rate = r1(s.rate + feed);
    }
    e.it = r6(e.it + kwh(it)); e.cool = r6(e.cool + kwh(cool)); e.solarKwh = r6(e.solarKwh + kwh(solar));
    e.pue = it > 0 ? r2((it + cool) / it) : 1;
    e.heatInc = r1(heatInc);
    if (heatInc > 0) {
      const inc = (heatInc * dt) / 60;
      s.money += inc; s.ledger.inc += inc; s.stats.earned += inc;
      s.rate = r1(s.rate + heatInc);
    }
    return (grid / 1000) * (e.price / 60) * dt;
  }

  /** One sample per game hour for the statistics page. */
  private record() {
    const s = this.s, h = Math.floor(s.time / 60), list = s.hist.h;
    if (list.length && list[list.length - 1].h === h) return;
    list.push({ h, inc: Math.round(s.rate), kw: Math.round(totalLoad(s) / 100) / 10, users: Math.round(s.ai.users) });
    if (list.length > 48) list.shift();
  }

  /** At midnight: the day's power usage effectiveness decides the green label, and tomorrow's weather is drawn. */
  private endEnergyDay() {
    const s = this.s, e = s.energy;
    if (e.it > 1) {
      e.pueDay = r2((e.it + e.cool) / e.it);
      s.award.pue.push(e.pueDay);
      const green = e.pueDay <= C.GREEN_PUE;
      if (green && !e.green) this.toast('t.greenOn', 'good', { p: e.pueDay.toFixed(2) });
      else if (!green && e.green) this.toast('t.greenOff', 'warn', { p: e.pueDay.toFixed(2) });
      if (green) s.rep = Math.min(100, s.rep + 1);
      s.stats.greenRun = green ? s.stats.greenRun + 1 : 0;
      e.green = green;
    }
    // Yesterday's share of green power (sun and own plants) and its CO2.
    const total = e.it + e.cool;
    e.greenShare = total > 0.01 ? Math.min(100, Math.round(((e.solarKwh + e.plantKwh) / total) * 100)) : 0;
    if (total > 0.01) s.award.green.push(e.greenShare);
    e.co2Day = Math.round(e.co2);
    e.it = 0; e.cool = 0; e.solarKwh = 0; e.plantKwh = 0; e.co2 = 0;
    // The sunshine comes from the number of the day, like the wind, so that the weather station can foretell it. (The draw
    // it used to take stays, so that nothing else in a game changes.)
    rnd(s); e.clouds = skyOf(Math.floor(s.time / C.DAY));
    catNight(s);
    const before = seasonOf(s.time - 1);
    if (seasonOf(s.time) !== before && s.mode !== 'tutorial') { this.toast('t.season' + seasonOf(s.time), 'info'); this.endSeason(); }
  }

  /** The jury at the end of a season, and at the end of a year the data center of the year. */
  private endSeason() {
    const s = this.s, a = s.award;
    s.award = newAward();
    if (!awardsOpen(s)) return;
    if (Object.values(s.contracts).filter((c) => c.up).length < AWARD_MIN_CUST) { this.toast('t.awardSkip', 'info'); return; }
    const parts = awardParts(s, a), score = awardTotal(parts), medal = medalOf(score);
    const round = (n: number) => Math.round(n / 100) * 100;
    // Prizes are not income from operations: they stay out of the daily profit, like the challenge rewards.
    const prize = medal ? round(Math.max(AWARD_MIN[medal], s.rate * AWARD_HOURS[medal])) : 0;
    s.money += prize;
    s.rep = Math.min(100, s.rep + AWARD_REP[medal]);
    s.awards.push({ t: s.time, k: 'season', medal, score });
    this.emit({ e: 'award', k: 'season', medal, score, prize, parts });
    if (medal) this.sfx('good');
    // A new year begins with spring: four good seasons in a row make the data center of the year.
    if (seasonOf(s.time) !== 0) return;
    const last = s.awards.filter((x) => x.k === 'season').slice(-4);
    if (last.length < 4 || s.time - last[0].t > 4 * C.SEASON_DAYS * C.DAY) return;
    const yr = Math.round(last.reduce((x, y) => x + y.score, 0) / 4);
    if (yr < YEAR_SCORE) return;
    const big = round(Math.max(YEAR_MIN, s.rate * YEAR_HOURS));
    s.money += big;
    s.rep = Math.min(100, s.rep + YEAR_REP);
    s.awards.push({ t: s.time, k: 'year', medal: 3, score: yr });
    this.emit({ e: 'award', k: 'year', medal: 3, score: yr, prize: big });
  }

  // ---------------------------------------------------------------- incidents

  private stepIncidents() {
    const s = this.s;
    for (const inc of Object.values(s.incidents)) {
      // Whoever has already dealt with what was announced is not kept waiting for it.
      if (inc.ph === 0) { if (s.time >= inc.at || this.settled(inc)) this.activate(inc); }
      else this.runIncident(inc);
    }
    this.goalFaults();
    if (s.diff === 0 || s.mode === 'tutorial' || s.time < s.nextInc) return;
    const serving = Object.values(s.contracts).some((c) => c.up);
    if (!serving) { s.nextInc = s.time + 120; return; }
    const kind = this.chooseIncident();
    if (!kind) { s.nextInc = s.time + 90; return; }
    this.spawnIncident(kind);
    const st = faultStage(s);
    // Normal: a fault about every 12 real minutes early on, every 5 at the end of the career.
    const base = s.diff === 1 ? 800 : s.diff === 3 ? 380 : 560;
    const stageF = 1.3 - 0.75 * Math.min(1, Math.max(0, (st - 2) / 14));
    s.nextInc = Math.round(s.time + base * stageF * (0.7 + rnd(s) * 0.6) * (hasPerk(s, 'tech', 1) ? PERK.careGap : 1));
  }

  /**
   * A career goal that needs a DDoS attack or a power cut to get through does not wait for chance: one is announced
   * soon after the stage is reached, and again soon after every try, whatever else is going on.
   */
  private goalFaults() {
    const s = this.s;
    if (s.mode !== 'career' || s.stage > LAST_STAGE) { s.goalAt = undefined; return; }
    const need = STAGES[s.stage - 1].goals.find((g) => (g.k === 'ddosOk' || g.k === 'outOk') && !goalProgress(s, g).done);
    const k: IncidentKind | null = need ? (need.k === 'ddosOk' ? 'ddos' : 'outage') : null;
    if (!k || Object.values(s.incidents).some((i) => i.k === k)) { s.goalAt = undefined; return; }
    if (s.goalAt === undefined) { s.goalAt = s.time + C.GOAL_FAULT_WAIT; return; }
    if (s.time < s.goalAt) return;
    // Without a running contract there is nothing to attack yet: try again in a minute.
    s.goalAt = this.spawnIncident(k) ? undefined : s.time + 60;
  }

  private targetsFor(k: IncidentKind): string[] {
    const s = this.s;
    const busy = new Set(Object.values(s.incidents).filter((i) => i.k === k).map((i) => i.target));
    const running = Object.values(s.servers).filter((v) => v.pw === 'on' && v.loc.t === 'rack' && !busy.has(v.id));
    switch (k) {
      case 'disk': return running.filter((v) => v.disks.some((d) => d.h === 0) && !v.disks.some((d) => d.h === 1)).map((v) => v.id);
      case 'psu': return running.filter((v) => v.psu && !v.psuWarn && v.psuBad === 0).map((v) => v.id);
      // Fans have nothing to blow in a vacuum: up there cold plates do the work.
      case 'fan': return running.filter((v) => !v.fanBad && !v.fanWarn && siteOf(s, v.id) !== MOON).map((v) => v.id);
      case 'gpu': return running.filter((v) => v.gpuH.some((h) => h === 0) && !v.gpuH.some((h) => h === 1)).map((v) => v.id);
      // The bunker in the mountain has its own protected supply: no power cuts from outside.
      case 'outage': return busy.size ? [] : SITE_IDS.filter((id) => siteOwned(s, id) && s.power[id].grid && id !== 'bunker' && id !== MOON && !(id === SHIP && atSea(s)));
      case 'fiber': return hasSite2(s) && s.infra.fiber > 0 && !s.infra.fiberCut && !busy.size ? ['fiber'] : [];
      case 'heat': return seasonOf(s.time) === 1 && !s.energy.heat && !busy.size ? ['weather'] : [];
      case 'ransom': return running.filter((v) => v.online && v.contracts.length && !v.enc).map((v) => v.id);
      case 'thief': {
        const stock = Object.values(s.inv).some((n) => n > 0);
        return busy.size || s.intruder || !stock ? [] : SITE_IDS.filter((id) => siteOwned(s, id) && !s.security.access[id] && id !== 'see' && id !== 'bunker' && id !== MOON && id !== MARS && !(id === SHIP && atSea(s)));
      }
      // The dangers of space only matter once something runs up there.
      case 'flare': case 'meteor': return !busy.size && s.rooms.mond.owned && moonServers(s).some((v) => v.pw === 'on') ? [MOON] : [];
      case 'cooling': return Object.values(s.rooms).filter((r) => r.owned && r.coolBad === 0 && r.heat > 0 && !busy.has(r.id) && !ROOM[r.id].water).map((r) => r.id);
      // A healthy running contract that lasts beyond the attack (warning and attack take at most eight minutes).
      case 'ddos': return Object.values(s.contracts).filter((c) => c.up && !c.colony && !c.breach && c.end - s.time > 600 && !busy.has(c.id)).map((c) => c.id);
    }
  }

  private chooseIncident(): IncidentKind | null {
    const s = this.s;
    const major = (k: IncidentKind) => k === 'outage' || k === 'cooling' || k === 'ddos' || k === 'fiber' || k === 'heat' || k === 'flare' || k === 'meteor';
    // A failed cooling unit waits for the player's repair; it must not hold back every other fault meanwhile.
    const active = Object.values(s.incidents).filter((i) => !(i.k === 'cooling' && i.ph === 1));
    const majors = active.filter((i) => major(i.k)).length;
    const minors = active.length - majors;
    const hard = s.diff === 3 ? 1 : 0;
    const weights: Record<IncidentKind, number> = { disk: 4, psu: 1.5, fan: 2, gpu: 0.8, cooling: 1.3, outage: 1.2, ddos: 1.5, fiber: 0.8, heat: 1, ransom: 0.7, thief: 0.7, flare: s.moon.shield ? 0.3 : 0.7, meteor: s.moon.shield ? 0.3 : 0.6 };
    const options = faultsEnabled(s).filter((k) => (major(k) ? majors < 1 + hard : minors < 2 + hard) && this.targetsFor(k).length > 0);
    // Hardware faults come as often as the parts in use are unreliable: enterprise parts make them rarer.
    for (const k of ['disk', 'psu', 'gpu'] as const) if (options.includes(k)) weights[k] *= this.avgRel(k);
    if (!options.length) return null;
    const fresh = options.find((k) => !s.ach.includes('seen:' + k));
    if (fresh) return fresh;
    let roll = rnd(s) * options.reduce((a, k) => a + weights[k], 0);
    for (const k of options) { roll -= weights[k]; if (roll <= 0) return k; }
    return options[0];
  }

  /** A random element, drawn with the given weights. */
  private pickWeighted<T>(list: T[], w: (x: T) => number): T {
    const ws = list.map(w), sum = ws.reduce((a, b) => a + b, 0);
    let roll = rnd(this.s) * sum;
    for (let i = 0; i < list.length; i++) { roll -= ws[i]; if (roll < 0) return list[i]; }
    return list[list.length - 1];
  }

  /** How likely a server is to have this kind of fault: the failure factors of its healthy parts of that kind. */
  private wearWeight(k: IncidentKind, id: string): number {
    const sv = this.s.servers[id];
    if (!sv) return 1;
    if (k === 'disk') return sv.disks.reduce((a, d) => a + (d.h === 0 ? relOf(d.p) : 0), 0) || 1;
    if (k === 'gpu') return sv.gpus.reduce((a, g, i) => a + (sv.gpuH[i] === 0 ? relOf(g) : 0), 0) || 1;
    if (k === 'psu') return relOf(sv.psu);
    return 1;
  }

  /** Average failure factor of the parts of one kind that could fail right now. */
  private avgRel(k: 'disk' | 'psu' | 'gpu'): number {
    let sum = 0, n = 0;
    for (const id of this.targetsFor(k)) {
      const sv = this.s.servers[id];
      if (k === 'disk') for (const d of sv.disks) { if (d.h === 0) { sum += relOf(d.p); n++; } }
      else if (k === 'gpu') sv.gpus.forEach((g, i) => { if (sv.gpuH[i] === 0) { sum += relOf(g); n++; } });
      else { sum += relOf(sv.psu); n++; }
    }
    return n ? sum / n : 1;
  }

  /** Starts an incident with a warning phase. Also used by tests. */
  spawnIncident(k: IncidentKind, target?: string, lead?: number): Incident | null {
    const s = this.s;
    const targets = target ? [target] : this.targetsFor(k);
    if (!targets.length) return null;
    // Less reliable parts fail more often: the target is drawn by the failure factors of its parts.
    const t = this.pickWeighted(targets, (id) => this.wearWeight(k, id));
    // Parts in the sealed underwater pod fail far less often; from version 6 on the own AI plans the maintenance.
    const hwKind = k === 'disk' || k === 'psu' || k === 'fan' || k === 'gpu';
    if (hwKind && !target && s.ai.ver >= 6 && rnd(s) > C.AI_FAIL) return null;
    // Diamond parts from Uranus last longer.
    if (hwKind && !target && outpost(s, 'uranus') && rnd(s) < URANUS_SAVE * outpost(s, 'uranus')) return null;
    if (hwKind && !target && s.servers[t]?.loc.t === 'rack' && ROOM[s.racks[(s.servers[t].loc as { rack: string }).rack]?.room]?.water && rnd(s) > C.WATER_FAIL) return null;
    const hw = k === 'disk' || k === 'psu' || k === 'fan' || k === 'gpu';
    const warnFor = lead ?? (s.diff === 3 ? 80 : 120) + (this.has('monitor') ? 60 : 0) + (hw && s.ai.ver >= 2 ? C.AI_WARN : 0) + (lead === undefined ? NEPTUNE_WARN * outpost(s, 'neptun') : 0);
    const st = faultStage(s), space = k === 'flare' || k === 'meteor';
    const inc: Incident = { id: this.nid('x'), k, target: t, n: 0, at: s.time + (space ? lead ?? C.MOON_WARN : warnFor), until: 0, ph: 0, scrub: false, hurt: false };
    const first = !s.ach.includes('seen:' + k);
    if (first) s.ach.push('seen:' + k);
    const sv = s.servers[t];
    if (k === 'disk') {
      const idx = sv.disks.map((d, i) => (d.h === 0 ? i : -1)).filter((i) => i >= 0);
      inc.n = this.pickWeighted(idx, (i) => relOf(sv.disks[i].p));
      sv.disks[inc.n].h = 1;
      this.toast('i.diskWarn', 'warn', { s: sv.name, n: inc.n + 1, t: warnFor });
    } else if (k === 'psu') { sv.psuWarn = true; this.toast('i.psuWarn', 'warn', { s: sv.name, t: warnFor }); }
    else if (k === 'fan') { sv.fanWarn = true; this.toast('i.fanWarn', 'warn', { s: sv.name, t: warnFor }); }
    else if (k === 'gpu') {
      const idx = sv.gpuH.map((h, i) => (h === 0 ? i : -1)).filter((i) => i >= 0);
      inc.n = this.pickWeighted(idx, (i) => relOf(sv.gpus[i]));
      sv.gpuH[inc.n] = 1;
      this.toast('i.gpuWarn', 'warn', { s: sv.name, n: inc.n + 1, t: warnFor });
    }
    else if (k === 'outage') {
      // One to a little over three hours: a battery sized for the load bridges it, an overloaded one does not.
      inc.until = inc.at + 60 + Math.round(rnd(s) * (60 + st * 5));
      const pw = s.power[t as SiteId];
      // The very first one, met without a UPS, is a lesson and not a catastrophe: it is over before most customers mind.
      if (first && pw.ups === 0 && s.diff < 3) inc.until = inc.at + 35 + Math.round(rnd(s) * 15);
      if (stormNow(s)) this.toast('i.stormCut', 'warn', { t: warnFor, site: t });
      else this.toast(t === MARS ? 'i.dustWarn' : REMOTE.some((r) => siteOwned(s, r)) ? 'i.outageWarnSite' : 'i.outageWarn', 'warn', { t: warnFor, site: t });
      // Fair warning when the battery cannot carry what is running: there is still time to shut servers down.
      const ups = UPS_LEVELS[pw.ups];
      if (pw.ups > 0 && upsLoad(pw) > ups.cap) this.toast('i.upsSmall', 'bad', { l: Math.round(upsLoad(pw)), c: ups.cap });
      else if (pw.ups === 0) this.toast('i.upsNone', 'warn');
      if (pw.ups > 0) for (const room of Object.values(s.rooms)) {
        const cap = COOL_LEVELS[room.cool].cap * (this.has('contain') ? 1.3 : 1) * C.COOL_EMERGENCY;
        if (room.owned && ROOM[room.id].site === t && room.heat > cap) this.toast('i.coolEmergency', 'warn', { room: room.id, h: room.heat, c: Math.round(cap) });
      }
    } else if (k === 'flare') {
      inc.until = inc.at + 60 + Math.round(rnd(s) * 60);
      this.toast(s.moon.shield ? 'i.flareWarn2' : 'i.flareWarn', s.moon.shield ? 'info' : 'warn', { t: inc.at - s.time });
    } else if (k === 'meteor') this.toast(s.moon.shield ? 'i.meteorWarn2' : 'i.meteorWarn', s.moon.shield ? 'info' : 'warn', { t: inc.at - s.time });
    else if (k === 'ransom') this.toast('i.ransomWarn', 'warn', { s: sv.name, t: warnFor });
    else if (k === 'thief') this.toast('i.thiefWarn', 'warn', { site: t, t: warnFor });
    else if (k === 'heat') {
      // The weather service warns early: a few hours of heat that cost the cooling some capacity.
      inc.until = inc.at + 90 + Math.round(rnd(s) * 60);
      this.toast('i.heatWarn', 'warn', { t: warnFor });
    } else if (k === 'fiber') {
      // Construction work: the line may be dug up. Nothing stops it; a second route or geo-redundancy softens it.
      inc.until = inc.at + 30 + Math.round(rnd(s) * 60);
      this.toast(s.infra.fiber2 ? 'i.fiberWarn2' : 'i.fiberWarn', 'warn', { t: warnFor });
    } else if (k === 'cooling') { s.rooms[t].coolBad = 1; this.toast('i.coolWarn', 'warn', { room: t, t: warnFor }); }
    else if (k === 'ddos') {
      inc.n = Math.round(6 + rnd(s) * (4 + st * 0.5));
      inc.until = inc.at + 150 + Math.round(rnd(s) * 150);
      this.toast('i.ddosWarn', 'warn', { c: s.contracts[t]?.cust ?? '', t: warnFor });
    }
    s.incidents[inc.id] = inc;
    this.sfx('warn');
    return inc;
  }

  /** Is the worn part swapped, the cooling unit serviced, before it failed? */
  private settled(inc: Incident): boolean {
    const s = this.s, sv = s.servers[inc.target];
    switch (inc.k) {
      case 'disk': return sv?.disks[inc.n]?.h !== 1;
      case 'psu': return !sv?.psuWarn;
      case 'fan': return !sv?.fanWarn;
      case 'gpu': return sv?.gpuH[inc.n] !== 1;
      case 'cooling': return s.rooms[inc.target]?.coolBad !== 1;
      default: return false;
    }
  }
  private activate(inc: Incident) {
    const s = this.s;
    inc.ph = 1;
    const sv = s.servers[inc.target];
    const end = () => { delete s.incidents[inc.id]; };
    switch (inc.k) {
      case 'disk': {
        const d = sv?.disks[inc.n];
        if (!sv || !d || d.h !== 1) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        d.h = 2;
        this.toast('i.diskFail', 'bad', { s: sv.name, n: inc.n + 1 });
        this.sfx('error', devPos(s, sv.id));
        this.checkArray(sv);
        return end();
      }
      case 'psu': {
        if (!sv || !sv.psuWarn) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        sv.psuWarn = false; sv.psuBad++;
        const redundant = partOf(sv.psu, 'psu')?.redundant && sv.psuBad < 2;
        if (redundant) this.toast('i.psuDegraded', 'warn', { s: sv.name });
        else this.hardOff(sv, 'i.psuFail');
        this.sfx('error', devPos(s, sv.id));
        return end();
      }
      case 'fan': {
        if (!sv || !sv.fanWarn) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        sv.fanWarn = false; sv.fanBad = true;
        this.toast('i.fanFail', 'bad', { s: sv.name });
        this.sfx('error', devPos(s, sv.id));
        return end();
      }
      case 'gpu': {
        if (!sv || sv.gpuH[inc.n] !== 1) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        const run = s.ai.run;
        const counted = !!run && sv.svc === 'train' && sv.pw === 'on' && trainTf(sv, run.v) > 0;
        sv.gpuH[inc.n] = 2;
        this.toast('i.gpuFail', 'bad', { s: sv.name, n: inc.n + 1 });
        this.sfx('error', devPos(s, sv.id));
        // A card that dies in the middle of training takes the run down with it.
        if (counted && run && run.done > run.ckpt) {
          run.done = run.ckpt;
          this.toast('t.aiCrash', 'bad', { n: s.ai.name, s: sv.name, p: Math.floor((run.ckpt / aiVersion(run.v).need) * 100) });
        }
        return end();
      }
      case 'outage': {
        const pw = s.power[inc.target as SiteId];
        if (!pw) return end();
        pw.grid = false;
        this.toast(inc.target === MARS ? 'i.dust' : REMOTE.some((r) => siteOwned(s, r)) ? 'i.outageSite' : 'i.outage', 'bad', { t: Math.round(inc.until - s.time), site: inc.target });
        this.sfx('alarm');
        return;
      }
      case 'ransom': {
        if (!sv) return end();
        if (s.security.sub) { this.toast('i.ransomBlocked', 'good', { s: sv.name }); return end(); }
        if (!sv.online) { this.toast('i.ransomOffline', 'good', { s: sv.name }); return end(); }
        sv.enc = true; sv.job = null;
        this.toast('i.ransom', 'bad', { s: sv.name });
        this.sfx('alarm');
        return end();
      }
      case 'thief': {
        const site = inc.target as SiteId;
        if (s.security.access[site] || s.intruder || (site === SHIP && atSea(s))) return end();
        const a = SITES[site].arrive, to = this.stockSpot(site);
        s.intruder = { site, x: a.x, z: a.z, f: 3, path: findPath(s, site, a.x, a.z, to.x, to.z) ?? [to.x, to.z], ph: 'in', t: 0, inc: inc.id };
        this.toast('i.thief', 'bad', { site });
        this.sfx('alarm');
        return;
      }
      case 'heat':
        s.energy.heat = true;
        this.toast('i.heat', 'bad', { t: Math.round(inc.until - s.time) });
        return;
      case 'flare': {
        // Without a shield the storm drowns the link and may crash up to two servers; with it the link only gets slower.
        s.moon.flare = true;
        this.toast(s.moon.shield ? 'i.flare2' : 'i.flare', s.moon.shield ? 'info' : 'bad', { t: Math.round(inc.until - s.time) });
        if (s.moon.shield) return;
        inc.hurt = true;
        this.sfx('alarm');
        for (const v of moonServers(s).filter((x) => x.pw === 'on').slice(0, 2)) if (rnd(s) < 0.5) this.hardOff(v, 'i.flareCrash');
        return;
      }
      case 'meteor': {
        const room = s.rooms.mond;
        if (s.moon.shield) { s.moon.hits++; this.toast('i.meteorSafe', 'good'); return end(); }
        // It tears a hole into a radiator, like a failed cooling unit anywhere else.
        if (room.coolBad < 2) room.coolBad = 2;
        this.toast('i.meteor', 'bad');
        this.sfx('alarm');
        return end();
      }
      case 'fiber':
        s.infra.fiberCut = true;
        this.toast(s.infra.fiber2 ? 'i.fiberCut2' : 'i.fiberCut', 'bad', { t: Math.round(inc.until - s.time) });
        this.sfx('alarm');
        return;
      case 'cooling': {
        const room = s.rooms[inc.target];
        if (!room || room.coolBad !== 1) { this.toast('i.coolAvoided', 'good'); return end(); }
        room.coolBad = 2;
        this.toast('i.coolFail', 'bad', { room: room.id });
        this.sfx('alarm');
        return;
      }
      case 'ddos':
        if (!s.contracts[inc.target]) return end();
        // Filtered traffic is no emergency.
        this.toast('i.ddos', s.infra.ddosSub || inc.scrub ? 'info' : 'bad', { c: s.contracts[inc.target].cust });
        this.sfx(s.infra.ddosSub || inc.scrub ? 'warn' : 'alarm');
        return;
    }
  }

  private runIncident(inc: Incident) {
    const s = this.s;
    if (inc.k === 'outage') {
      if (s.time < inc.until) return;
      const pw = s.power[inc.target as SiteId];
      if (pw) pw.grid = true;
      if (!inc.hurt) { s.stats.outOk++; this.ach('first-outage'); }
      this.toast(inc.hurt ? 'i.outageOverHurt' : 'i.outageOver', inc.hurt ? 'warn' : 'good');
      delete s.incidents[inc.id];
    } else if (inc.k === 'thief') {
      if (!s.intruder || s.intruder.inc !== inc.id) delete s.incidents[inc.id];
    } else if (inc.k === 'heat') {
      if (s.time < inc.until) return;
      s.energy.heat = false;
      this.toast('i.heatOver', 'good');
      delete s.incidents[inc.id];
    } else if (inc.k === 'flare') {
      if (s.time < inc.until) return;
      s.moon.flare = false;
      if (inc.hurt) this.toast('i.flareOver', 'good');
      delete s.incidents[inc.id];
    } else if (inc.k === 'fiber') {
      if (s.time < inc.until) return;
      s.infra.fiberCut = false;
      this.toast('i.fiberOver', 'good');
      delete s.incidents[inc.id];
    } else if (inc.k === 'cooling') {
      const room = s.rooms[inc.target];
      if (room && room.coolBad !== 0) return;
      if (!inc.hurt) { s.stats.coolOk++; this.ach('cool-head'); }
      delete s.incidents[inc.id];
    } else if (inc.k === 'ddos') {
      const c = s.contracts[inc.target];
      if (!c) { delete s.incidents[inc.id]; return; }
      if (s.time >= inc.until) {
        c.ddos = 1;
        if (!inc.hurt) { s.stats.ddosOk++; this.ach('ddos-survived'); }
        // Say why it did not count, so nobody waits for a goal without knowing what went wrong.
        this.toast(inc.hurt ? 'i.ddosOverHurt' : 'i.ddosOver', inc.hurt ? 'warn' : 'good', { c: c.cust });
        delete s.incidents[inc.id];
        return;
      }
      c.ddos = s.infra.ddosSub || inc.scrub ? r2(1 + (inc.n - 1) * 0.04) : inc.n;
    } else delete s.incidents[inc.id];
  }

  // ---------------------------------------------------------------- the moon base

  /** Power on the moon for one step: the sun and the reactor carry the load, the battery takes what is left over and gives
   *  back what is missing. */
  private moonPower(dt: number) {
    const s = this.s, p = s.power.mond, b = BATTERY_LEVELS[p.battery], kwh = (w: number) => (w * dt) / 60000;
    const net = p.load - moonSupply(s);
    if (b.kwh) {
      const w = Math.min(Math.abs(net), b.kw * 1000);
      p.bat = Math.round(Math.max(0, Math.min(b.kwh, p.bat + kwh(net < 0 ? w : -w))) * 1e6) / 1e6;
    }
    p.sun = Math.round(moonSun(s)); p.grid2 = 0;
  }

  /** Once a game minute: the base computer sends servers to sleep when power runs short and wakes them when there is enough. */
  private stepMoon() {
    const s = this.s, m = s.moon;
    if (this.tick % 4 !== 0 || !s.rooms.mond.owned) return;
    const day = moonDay(s.time), here = moonServers(s);
    // A napping server that was carried away or taken apart is simply switched off.
    for (const v of Object.values(s.servers)) if (v.nap && (v.pw !== 'off' || !here.includes(v))) delete v.nap;
    const paid = (v: Server) => v.contracts.some((id) => s.contracts[id]);
    // The rocket has landed.
    if (m.ship && s.time >= m.ship.eta) {
      let n = 0;
      for (const [p, k] of Object.entries(m.ship.parts)) { m.stock[p] = (m.stock[p] ?? 0) + k; n += k; }
      m.ship = null;
      this.toast('t.moonCargo', 'good', { n });
    }
    if (m.auto && !m.ship && s.time % 60 < 1) this.moonRestock(here);
    // A robot patches a torn radiator by itself.
    const room = s.rooms.mond;
    if (room.coolBad === 2 && Object.values(s.robots).some((r) => r.site === MOON && r.on)) { room.coolBad = 3; room.fix = C.REPAIR_TIME; this.toast('t.moonPatch', 'good'); }

    // Too little power: servers without customers go first, those with customers only when nothing else is left.
    const p = s.power.mond, over = p.itLoad > 0 ? p.load / p.itLoad : 1;
    let load = p.load, slept = 0;
    const awake = here.filter((v) => v.pw === 'on' && !v.job).sort((a, b) => Number(paid(a)) - Number(paid(b)) || b.draw - a.draw);
    for (const v of awake) {
      const short = paid(v) ? load > moonSupply(s) + moonBatteryW(s) : moonLacks(s, load);
      if (!short) break;
      if (paid(v)) m.night = m.night === 2 ? 2 : 0;
      const w = Math.max(1, Math.round(v.draw));
      v.nap = w; v.pw = 'off'; v.t = 0;
      load -= w * over; slept++;
    }
    if (slept) this.toast('t.moonSleep', 'info', { n: slept });
    // Enough again: one server after the other (the next one when the last has booted and its load is known), customers first.
    else if (!here.some((v) => v.pw === 'boot')) {
      const next = here.filter((v) => v.nap && this.powered(v.id)).sort((a, b) => Number(paid(b)) - Number(paid(a)) || a.nap! - b.nap!)[0];
      if (next && !moonLacks(s, (load + next.nap!) * 1.05, true)) { delete next.nap; next.pw = 'boot'; next.t = C.BOOT; next.post = []; next.warn = []; }
    }

    // Two hours before sunset: say what the night will bring, but only if it will bring something.
    const no = Math.floor(s.time / C.DAY);
    if (day && moonLeft(s.time) <= 120 && m.told !== no) {
      m.told = no;
      const need = nightNeed(s, here.filter((v) => v.pw === 'on' && paid(v)).reduce((a, v) => a + v.draw, 0) * over), all = nightNeed(s, p.load);
      if (need > p.bat + 0.5) this.toast('t.moonNightBad', 'warn', { n: Math.ceil(need), b: Math.floor(p.bat) });
      else if (all > p.bat + 0.5) this.toast('t.moonNight', 'info');
    }
    // The step «a whole night»: it counts from sunset to sunrise without a customer's server going to sleep.
    if (m.night !== 2 && MOON_STEPS[m.step]?.id === 'night') {
      const left = moonLeft(s.time);
      if (!day && left > C.DAY - 5) m.night = moonCustomers(s) >= MOON_CUST ? 1 : 0;
      else if (!day && moonCustomers(s) < MOON_CUST) m.night = 0;
      else if (day && m.night === 1) m.night = 2;
    }
    const step = MOON_STEPS[m.step], at = moonProgress(s);
    if (step && at.cur >= at.max) {
      m.step++;
      if (!s.sandbox) s.money += step.reward;
      this.toast('t.moonStep', 'good', { k: step.id, n: s.sandbox ? 0 : step.reward });
      this.sfx('good');
      this.emit({ e: 'save' });
    }
  }

  /** Loads the rocket with these parts and pays for the flight. */
  private moonLaunch(parts: Record<string, number>, express: boolean) {
    const s = this.s;
    this.spend(express ? CARGO.fast : CARGO.price, 'fees');
    s.moon.ship = { parts, at: s.time, eta: s.time + (express ? CARGO.fastTime : CARGO.time), express };
    this.toast('t.moonLaunch', 'info', { n: Object.values(parts).reduce((a, b) => a + b, 0) });
    this.sfx('launch');
  }

  /** The automatic supply: a few of every disk, power supply and card that runs up there, from the store or bought new. */
  private moonRestock(here: Server[]) {
    const s = this.s, m = s.moon, parts: Record<string, number> = {};
    const used = new Set(here.flatMap((v) => [...v.disks.map((d) => d.p), v.psu ?? '', ...v.gpus]).filter(Boolean));
    let n = 0, cost = CARGO.price;
    for (const id of used) {
      const k = Math.min(CARGO_KEEP - (m.stock[id] ?? 0), CARGO.max - n);
      if (k <= 0) continue;
      parts[id] = k; n += k;
      cost += Math.max(0, k - (s.inv[id] ?? 0)) * partPrice(s, id);
    }
    if (!n) return;
    if (s.money - cost < C.RESTOCK_RESERVE) { if (!this.warned.has('moonstock')) { this.warned.add('moonstock'); this.toast('t.restockMoney', 'warn'); } return; }
    this.warned.delete('moonstock');
    this.spend(cost - CARGO.price, 'buy');
    for (const [id, k] of Object.entries(parts)) s.inv[id] = Math.max(0, (s.inv[id] ?? 0) - k);
    this.moonLaunch(parts, false);
  }

  // ---------------------------------------------------------------- robots

  private stepRobots(dt: number) {
    const s = this.s;
    for (const r of Object.values(s.robots)) {
      const t = r.task;
      // Switched off on the way: it turns round and brings the part back.
      if (!r.on && t?.ph === 'go') { this.robotHome(r); continue; }
      if (r.path.length) { this.drive(r, dt); continue; }
      if (!t) { if (r.on && this.tick % 4 === 0) this.robotPick(r); continue; }
      const sv = s.servers[t.server];
      if (t.ph === 'go') {
        const at = sv ? devPos(s, sv.id) : null;
        if (!sv || !at || Math.hypot(at.x - r.x, at.z - r.z) > 1.3) { this.robotHome(r); continue; }
        t.ph = 'work'; t.t = C.ROBOT_WORK;
        r.f = at.z < r.z ? 2 : 0;
      } else if (t.ph === 'work') {
        t.t = r2(t.t - dt);
        if (t.t > 0) continue;
        if (r.part && sv && this.stillBroken(r, sv, t.k, t.i) && !this.swapIn(sv, r.part, t.k === 'disk' || t.k === 'gpu' ? t.i : undefined)) {
          r.part = null;
          this.toast('t.robotSwapped', 'good', { r: r.name, s: sv.name, p: t.k });
          this.sfx('click', devPos(s, sv.id));
          this.ach('robot-swap');
          s.stats.rswaps++;
        }
        this.robotHome(r);
      } else {
        if (r.part) { const inv = this.robotStock(r); inv[r.part] = (inv[r.part] ?? 0) + 1; r.part = null; }
        r.task = null;
        r.f = SITES[r.site].dock.z < r.z ? 2 : 0;
      }
    }
  }

  /** A robot takes its parts from the store of its site: the moon has one of its own, all others share one. */
  private robotStock(r: Robot) { return r.site === MOON ? this.s.moon.stock : this.s.inv; }
  private stillBroken(r: Robot, sv: Server, k: WearKind, i: number): boolean {
    if (sv.loc.t !== 'rack' || rackSite(sv.loc.rack) !== r.site) return false;
    return k === 'disk' ? sv.disks[i]?.h === 2 : k === 'gpu' ? sv.gpuH[i] === 2 : k === 'psu' ? sv.psuBad > 0 : sv.fanBad;
  }

  /** The spare part for a job: the same model if it is in stock, else the cheapest one that fits. */
  private spareFor(sv: Server, k: WearKind, i: number, inv: Record<string, number>): string | null {
    const have = (id: string | null | undefined): id is string => !!id && (inv[id] ?? 0) > 0;
    const cheapest = (ok: (id: string) => boolean) => Object.values(PARTS).filter((p) => have(p.id) && ok(p.id)).sort((a, b) => a.price - b.price || (a.id < b.id ? -1 : 1))[0]?.id ?? null;
    if (k === 'fan') return cheapest((id) => !!partOf(id, 'fan'));
    if (k === 'gpu') {
      const old = partOf(sv.gpus[i], 'gpu');
      if (!old) return null;
      return have(old.id) ? old.id : cheapest((id) => { const g = partOf(id, 'gpu'); return !!g && g.vram >= old.vram; });
    }
    if (k === 'psu') {
      const cur = partOf(sv.psu, 'psu');
      if (have(sv.psu)) return sv.psu;
      return cheapest((id) => { const p = partOf(id, 'psu'); return !!p && (!cur || (p.cap >= cur.cap && (p.redundant || !cur.redundant))); });
    }
    const old = sv.disks[i], oldP = old ? partOf(old.p, 'disk') : null;
    if (!old || !oldP) return null;
    if (have(old.p)) return old.p;
    const live = !!sv.raid && !sv.lost;
    return cheapest((id) => { const p = partOf(id, 'disk'); return !!p && (p.dtype === 'nvme') === (oldP.dtype === 'nvme') && (!live || p.tb >= oldP.tb); });
  }

  /** An idle robot looks for a broken part at its site that no other robot is on yet. */
  private robotPick(r: Robot) {
    const s = this.s;
    const taken = new Set(Object.values(s.robots).flatMap((o) => (o.task ? [o.task.server + ':' + o.task.k + ':' + o.task.i] : [])));
    const jobs: { sv: Server; k: WearKind; i: number }[] = [];
    for (const sv of Object.values(s.servers)) {
      if (sv.loc.t !== 'rack' || rackSite(sv.loc.rack) !== r.site) continue;
      if (sv.psuBad > 0) jobs.push({ sv, k: 'psu', i: 0 });
      if (sv.fanBad) jobs.push({ sv, k: 'fan', i: 0 });
      sv.disks.forEach((d, i) => { if (d.h === 2) jobs.push({ sv, k: 'disk', i }); });
      sv.gpuH.forEach((h, i) => { if (h === 2) jobs.push({ sv, k: 'gpu', i }); });
    }
    for (const j of jobs) {
      if (taken.has(j.sv.id + ':' + j.k + ':' + j.i) || j.sv.loc.t !== 'rack') continue;
      const key = 'robot:' + j.sv.id + ':' + j.k + ':' + j.i;
      const part = this.spareFor(j.sv, j.k, j.i, this.robotStock(r));
      if (!part) {
        if (!this.warned.has(key)) { this.warned.add(key); this.toast('t.robotNoPart', 'warn', { r: r.name, s: j.sv.name, p: j.k }); }
        continue;
      }
      const spot = workSpot(j.sv.loc.rack);
      const path = spot ? findPath(s, r.site, r.x, r.z, spot.x, spot.z) : null;
      if (!path) {
        if (!this.warned.has(key + ':way')) { this.warned.add(key + ':way'); this.toast('t.robotNoWay', 'warn', { r: r.name, s: j.sv.name }); }
        continue;
      }
      this.warned.delete(key);
      this.robotStock(r)[part]--;
      r.part = part;
      r.task = { k: j.k, server: j.sv.id, i: j.i, ph: 'go', t: 0 };
      r.path = path;
      return;
    }
  }

  /** Where a burglar heads for: in front of the workbench, or of the parts cabinet of the second site. */
  private stockSpot(site: SiteId): { x: number; z: number } {
    const sh = SITES[site].shelf;
    return site === 'hq' || !sh ? { x: FIX.bench.x, z: FIX.bench.z + FIX.bench.hz + 0.45 } : { x: sh.x, z: sh.z + sh.hz + 0.45 };
  }

  /** The burglar walks to the store, takes parts, and leaves; anybody coming close chases them away. */
  private stepIntruder(dt: number) {
    const s = this.s, b = s.intruder;
    if (!b) return;
    const home = SITES[b.site].arrive;
    const leave = () => { b.ph = 'out'; b.path = findPath(s, b.site, b.x, b.z, home.x, home.z) ?? [home.x, home.z]; };
    if (b.ph !== 'out' && Object.values(s.players).some((p) => p.on && siteAt(p.x, p.z) === b.site && Math.hypot(p.x - b.x, p.z - b.z) < 3)) {
      leave();
      this.toast('t.thiefFled', 'good');
      return;
    }
    if (b.path.length) { this.drive(b, dt, C.INTRUDER_SPEED); return; }
    if (b.ph === 'in') { b.ph = 'steal'; b.t = C.THEFT_TIME; b.f = 2; return; }
    if (b.ph === 'steal') {
      b.t = r2(b.t - dt);
      if (b.t > 0) return;
      // A bag full of parts: random ones, up to a share of what the store is worth.
      const all = Object.entries(s.inv).filter(([, n]) => n > 0);
      const worth = all.reduce((a, [id, n]) => a + (PARTS[id]?.price ?? 0) * n, 0);
      let took = 0, n = 0;
      while (n < 10 && took < worth * C.THEFT_SHARE) {
        const left = Object.entries(s.inv).filter(([, k]) => k > 0);
        if (!left.length) break;
        const [id] = left[Math.floor(rnd(s) * left.length)];
        s.inv[id]--; took += PARTS[id]?.price ?? 0; n++;
      }
      this.toast(n ? 't.stolen' : 't.stolenNothing', n ? 'bad' : 'info', { n: Math.round(took) });
      // A negative timer marks a burglar who carries loot (for the picture).
      b.t = n ? -1 : 0;
      leave();
      return;
    }
    s.intruder = null;
  }

  /** Sends a robot back to its parking place at the dock. */
  private robotHome(r: Robot) {
    const bay = SITES[r.site].bays[r.bay] ?? SITES[r.site].bays[0];
    r.path = findPath(this.s, r.site, r.x, r.z, bay.x, bay.z) ?? [bay.x, bay.z];
    if (r.task) { r.task.ph = 'back'; r.task.t = 0; }
    else r.task = { k: 'disk', server: '', i: 0, ph: 'back', t: 0 };
  }

  private drive(r: { x: number; z: number; f: number; path: number[] }, dt: number, speed = C.ROBOT_SPEED) {
    let left = speed * dt;
    while (left > 1e-9 && r.path.length >= 2) {
      const dx = r.path[0] - r.x, dz = r.path[1] - r.z, d = Math.hypot(dx, dz);
      if (d > 1e-6) r.f = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 3 : 1) : dz > 0 ? 0 : 2;
      if (d <= left) { r.x = r.path[0]; r.z = r.path[1]; r.path = r.path.slice(2); left -= d; }
      else { r.x += (dx / d) * left; r.z += (dz / d) * left; left = 0; }
    }
    if (r.path.length < 2) r.path = [];
    r.x = Math.round(r.x * 1000) / 1000; r.z = Math.round(r.z * 1000) / 1000;
  }

  /** A server built from a blueprint sets itself up: RAID, then system, then service, one job after the other. */
  private autoSetup(sv: Server) {
    const a = sv.auto!, s = this.s;
    const stop = () => { sv.auto = null; this.toast('t.autoStop', 'warn', { s: sv.name }); };
    if (a.raid && sv.raid !== a.raid) {
      const info = raidInfo(a.raid, sv.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0));
      if (!info.valid || sv.disks.some((d) => d.h >= 2) || ((a.raid === 'raid5' || a.raid === 'raid10') && !this.has('raid5'))) return stop();
      sv.raid = null; sv.lost = false; sv.os = null; sv.svc = null;
      sv.job = { k: 'raid', v: a.raid, left: C.JOB_RAID, total: C.JOB_RAID };
      return;
    }
    if (a.os && sv.os !== a.os) {
      const os = OS_LIST.find((o) => o.id === a.os);
      if (!os || sv.lost) return stop();
      if (os.price > s.money) return;
      if (os.price) this.spend(os.price, 'buy');
      const t = Math.round(C.JOB_OS * (this.hasBackup() ? 0.5 : 1));
      sv.svc = null;
      sv.job = { k: 'os', v: os.id, left: t, total: t };
      return;
    }
    if (a.svc && sv.svc !== a.svc) {
      const ai = (AI_SERVICES as string[]).includes(a.svc);
      if (!sv.os || !osSupports(sv.os, a.svc) || (ai && (!this.has('ai') || !sv.gpus.length))) return stop();
      const t = Math.round(C.JOB_SVC * (this.hasBackup() ? 0.5 : 1));
      sv.job = { k: 'svc', v: a.svc, left: t, total: t };
      return;
    }
    sv.auto = null;
    this.toast('t.autoDone', 'good', { s: sv.name });
  }

  // ---------------------------------------------------------------- the own AI

  /** Why a server cannot do AI work right now, or null. */
  private aiWhy(sv: Server): string | null {
    if (sv.loc.t !== 'rack') return 'not_racked';
    if (sv.pw !== 'on') return 'off';
    if (sv.job || !sv.os || !sv.raid || sv.lost || sv.enc) return 'setup';
    if (!sv.gpus.length) return 'no_gpu';
    return null;
  }

  private stepAi(dt: number) {
    const s = this.s, ai = s.ai;
    const nodes: Record<string, AiNode> = {};
    const hot = (sv: Server) => (sv.temp >= C.T_THROTTLE ? 0.6 : 1);
    this.aiLoad.clear();
    // Training: each card works on the first job it can hold - customers' jobs by deadline, then the own run.
    const run = ai.run;
    const jobs = [...ai.jobs].sort((a, b) => (a.due ?? 0) - (b.due ?? 0));
    const tasks: { vram: number; tf: number; job?: (typeof jobs)[number] }[] = jobs.map((j) => ({ vram: j.vram, tf: 0, job: j }));
    const own = run ? { vram: aiVersion(run.v).vram, tf: 0 } : null;
    if (own) tasks.push(own);
    const trainMates = new Map<string, number>();
    for (const sv of Object.values(s.servers)) if (sv.svc === 'train' && sv.pw === 'on' && sv.loc.t === 'rack') trainMates.set(sv.loc.rack, (trainMates.get(sv.loc.rack) ?? 0) + 1);
    for (const sv of Object.values(s.servers)) {
      if (sv.svc !== 'train') continue;
      let why = this.aiWhy(sv) ?? (tasks.length ? null : 'idle');
      let t = 0;
      // Training servers that share a rack with a GPU bridge work faster together.
      const rack = sv.loc.t === 'rack' ? s.racks[sv.loc.rack] : null;
      const boost = (rack?.cluster && (trainMates.get(rack.id) ?? 0) > 1 ? C.CLUSTER_BOOST : 1) * megaTrain(s);
      if (!why) for (const g of liveGpus(sv)) { const task = tasks.find((x) => g.vram >= x.vram); if (task) { const tf = cardTf(g) * hot(sv) * boost; task.tf += tf; t += tf; } }
      if (!why && !t) why = 'vram';
      nodes[sv.id] = why ? { k: 'train', i: 0, u: 0, tf: 0, why } : { k: 'train', i: 0, u: 0, tf: Math.round(t) };
      if (t) this.aiLoad.set(sv.id, 1);
    }
    const tf = own?.tf ?? 0;
    ai.tf = Math.round(tf);
    for (const task of tasks) {
      const j = task.job;
      if (!j) continue;
      j.tf = Math.round(task.tf);
      j.done = Math.min(j.need, Math.round(j.done + task.tf * dt));
      if (j.done >= j.need) {
        s.money += j.pay; s.ledger.inc += j.pay; s.stats.earned += j.pay;
        ai.jobs.splice(ai.jobs.indexOf(j), 1);
        s.stats.jobs++;
        this.toast('t.jobDone', 'good', { c: j.cust, n: j.pay });
        this.sfx('cash');
      } else if (s.time >= (j.due ?? 0)) {
        const pen = Math.round(j.pay * 0.25);
        this.spend(pen, 'pen');
        s.rep = Math.max(0, s.rep - 2);
        ai.jobs.splice(ai.jobs.indexOf(j), 1);
        this.toast('t.jobLate', 'bad', { c: j.cust, n: pen });
      }
    }
    // New customer jobs now and then, once the data center can train; offers stay open half a day.
    ai.offers = ai.offers.filter((o) => s.time < o.exp);
    if (this.has('ai') && s.mode !== 'tutorial' && s.time >= ai.nextJob) {
      // With training servers, customers come every 6-12 game hours, more often with more servers (up to four times);
      // without one, now and then as a hint. A training server used to sit idle most of the time.
      const trainers = Math.min(4, Object.values(s.servers).filter((v) => v.svc === 'train' && v.gpus.length && v.loc.t === 'rack').length);
      ai.nextJob = s.time + Math.round(trainers ? (C.DAY / 4 + (rnd(s) * C.DAY) / 4) / trainers : (1 + rnd(s)) * C.DAY);
      if (ai.offers.length < 2 + Math.min(2, trainers)) { const o = makeTrainJob(s, this.nid('j')); ai.offers.push(o); this.toast('t.jobNew', 'info', { c: o.cust }); }
    }
    if (run) {
      const need = aiVersion(run.v).need;
      run.done = Math.min(need, Math.round(run.done + tf * dt));
      if (s.time >= run.next) { run.ckpt = run.done; run.next = s.time + C.AI_CKPT; }
      if (run.done >= need) {
        ai.ver = run.v; ai.run = null;
        if (!ai.live) ai.live = run.v;
        this.toast('t.aiTrained', 'good', { n: ai.name, v: run.v });
        this.sfx('good');
        this.ach('ai-trained');
        this.emit({ e: 'save' });
      }
    }
    // Inference: each server runs as many instances of the live version as fit (or as the player allows).
    const L = aiVersion(ai.live);
    let cap = 0, inst = 0;
    const caps: [Server, number][] = [];
    for (const sv of Object.values(s.servers)) {
      if (sv.svc !== 'infer') continue;
      let why = this.aiWhy(sv) ?? (!L ? 'no_model' : !sv.online ? 'offline' : null);
      let n = 0, c = 0;
      if (!why && L) {
        const fit = aiFit(sv, L.v);
        n = sv.inst === null ? fit : Math.min(fit, sv.inst);
        if (!fit) why = 'vram';
        else if (!n) why = 'limit';
        c = n * L.users * Math.min(1, sv.nf) * hot(sv);
      }
      nodes[sv.id] = why ? { k: 'infer', i: 0, u: 0, tf: 0, why } : { k: 'infer', i: n, u: 0, tf: n * (L?.tfInst ?? 0) };
      if (c > 0) { caps.push([sv, c]); cap += c; inst += n; }
    }
    // Users come while there is demand and room for them, and leave quickly when there is none.
    const target = L ? L.demand * (0.4 + (0.6 * s.rep) / 100) : 0;
    const goal = Math.min(target, cap);
    const k = 1 - Math.exp(-dt / (goal >= ai.users ? C.AI_GROW : C.AI_LEAVE));
    const next = ai.users + (goal - ai.users) * k;
    ai.users = !L ? 0 : Math.abs(goal - next) < 0.5 ? r1(goal) : r2(next);
    const served = Math.min(ai.users, cap);
    for (const [sv, c] of caps) {
      const u = (served * c) / cap;
      nodes[sv.id].u = Math.round(u);
      this.aiLoad.set(sv.id, 0.2 + 0.8 * (u / c));
    }
    const hourly = L ? served * L.price : 0;
    if (hourly > 0) {
      const inc = (hourly * dt) / 60;
      s.money = r2(s.money + inc); s.ledger.inc += inc; s.stats.earned += inc;
      s.rate = r1(s.rate + hourly);
    }
    ai.cap = Math.round(cap); ai.inst = inst; ai.inc = r1(hourly); ai.nodes = nodes;
    if (served >= 5000) this.ach('ai-crowd');
  }

  // ---------------------------------------------------------------- customer rushes and tenders

  private stepEvents() {
    const s = this.s;
    if (s.mode === 'tutorial') return;
    const career = s.mode === 'career';
    // Rushes: announced a day ahead, a toast when they start and a summary when they end.
    if (s.time >= s.nextEvent) {
      s.nextEvent = s.time + Math.round((2 + rnd(s)) * C.DAY);
      if (career ? s.stage >= C.EVENT_STAGE : calmOpen(s, 'events')) {
        const e = makeEvent(s, this.nid('e'));
        if (e) { s.events.push(e); this.toast('t.rushAnnounced', 'info', { k: e.k, t: Math.round((e.at - s.time) / 60) }); }
      }
    }
    for (const e of s.events) {
      const key = 'rush:' + e.id;
      if (s.time >= e.at && s.time < e.until && !this.warned.has(key)) { this.warned.add(key); this.toast('t.rushStart', 'info', { k: e.k }); this.sfx('offer'); }
    }
    for (const e of s.events.filter((x) => s.time >= x.until)) {
      this.toast('t.rushEnd', e.earned > 0 ? 'good' : 'info', { k: e.k, n: Math.round(e.earned) });
      if (e.earned > 0) s.stats.rushes++;
      s.events.splice(s.events.indexOf(e), 1);
    }
    // Hardware fair: announced a day ahead, a few hours of discounts in the shop, then again in about a week.
    if ((!career || s.stage >= C.FAIR_STAGE) && !s.fair && s.time >= s.nextFair) {
      s.fair = makeFair(s);
      s.nextFair = s.fair.until + Math.round((5 + rnd(s) * 2) * C.DAY);
      this.toast('t.fairAnnounced', 'info', { k: s.fair.kind });
    }
    if (s.fair) {
      const key = 'fair:' + s.fair.at;
      if (fairNow(s) && !this.warned.has(key)) { this.warned.add(key); this.toast('t.fairStart', 'info', { k: s.fair.kind }); this.sfx('offer'); }
      if (s.time >= s.fair.until) s.fair = null;
    }
    // Used market: a buyer pays when the time comes. Like selling at the bench, this is not income from operations.
    for (const l of s.market.filter((x) => s.time >= x.sells)) {
      s.market.splice(s.market.indexOf(l), 1);
      s.money += l.price;
      s.stats.sold += l.n;
      this.toast('t.marketSold', 'good', { p: l.part, k: l.n, n: l.price });
      this.sfx('cash');
    }
    // Tenders: one now and then; open for a day; once accepted, a bonus if all servers run in time.
    if (s.time >= s.nextTender) {
      s.nextTender = s.time + Math.round((2.5 + rnd(s) * 1.5) * C.DAY);
      if ((career ? s.stage >= C.TENDER_STAGE : calmOpen(s, 'events')) && !Object.values(s.tenders).some((x) => !x.contracts)) {
        const tn = makeTender(s, this.nid('n'));
        if (tn) { s.tenders[tn.id] = tn; this.toast('t.tenderNew', 'info', { c: tn.cust, n: tn.n }); this.sfx('offer'); }
      }
    }
    for (const tn of Object.values(s.tenders)) {
      if (!tn.contracts) { if (s.time >= tn.exp) delete s.tenders[tn.id]; continue; }
      const live = tn.contracts.filter((id) => s.contracts[id]);
      if (!live.length) { delete s.tenders[tn.id]; continue; }
      if (tn.done) continue;
      if (live.length === tn.n && live.every((id) => s.contracts[id].up)) {
        tn.done = true;
        s.money += tn.bonus; s.ledger.inc += tn.bonus; s.stats.earned += tn.bonus;
        s.rep = Math.min(100, s.rep + 3);
        s.stats.tenders++;
        this.toast('t.tenderDone', 'good', { c: tn.cust, n: tn.bonus });
        this.sfx('good');
        this.emit({ e: 'save' });
      } else if (s.time >= (tn.due ?? 0)) {
        tn.done = true;
        this.toast('t.tenderLate', 'warn', { c: tn.cust });
      }
    }
  }

  // ---------------------------------------------------------------- service calls

  /** On a call: done once every service runs, nothing is broken any more, and that for a few seconds. */
  private stepCall(dt: number) {
    const s = this.s, c = s.call;
    if (!c || c.done || c.start === null) return;
    const fixed = callFixed(s);
    if (c.hint !== null && fixed[c.hint]) c.hint = null;
    c.held = fixed.every(Boolean) && callServices(s).filter((x) => x.up).length >= c.n ? c.held + dt : 0;
    if (c.held < CALL_HOLD) return;
    const time = callTime(s);
    c.done = true; c.time = Math.round(time); c.stars = callStars(time, c.par); s.scenario!.done = true;
    this.emit({ e: 'call', id: c.id, lvl: c.lvl, time: c.time, par: c.par, stars: c.stars, hints: c.hints });
    this.sfx('good');
  }
  /** Once a game minute: the phone rings by day, when nothing else is going on; unanswered it stops. */
  private stepRing() {
    const s = this.s, g = s.ring;
    // In a room nobody could take the call: leaving for a customer is for one alone.
    if (this.tick % 4 !== 0 || this.room) return;
    if (g.cur) { if (s.time >= g.cur.until) { g.cur = null; g.next = s.time + RING_GAP + rnd(s) * RING_SPREAD; } return; }
    if (!g.ask || !ringOpen(s)) return;
    if (!g.next) { g.next = s.time + RING_FIRST; return; }
    const h = (s.time % C.DAY) / 60;
    if (s.time < g.next || h < 8 || h >= 17 || s.storm.cur || s.decision || Object.keys(s.incidents).length) return;
    g.cur = newRingCall(s);
    this.sfx('phone');
  }

  // ---------------------------------------------------------------- the storm watch

  /** Puts a robot into its bay. */
  private addRobot(site: SiteId) {
    const s = this.s, used = new Set(Object.values(s.robots).filter((r) => r.site === site).map((r) => r.bay));
    let bay = 0;
    while (used.has(bay)) bay++;
    const at = SITES[site].bays[bay], id = this.nid('r');
    s.robots[id] = { id, name: 'R-' + (Object.keys(s.robots).length + 1), site, bay, x: at.x, z: at.z, f: 0, on: true, task: null, part: null, path: [] };
  }
  private watchPick(id: string) {
    const s = this.s, w = s.watch!;
    w.boons[id] = (w.boons[id] ?? 0) + 1;
    w.offer = [];
    w.until = s.time + WATCH_PREP;
    if (id === 'robot') { if (!s.research.done.includes('robots')) s.research.done.push('robots'); this.addRobot('hq'); }
    else if (id === 'spare') for (const [p, n] of [['hdd2', 6], ['psu300', 3], ['fan', 4]] as const) s.inv[p] = (s.inv[p] ?? 0) + n;
    else if (id === 'trust') w.trust = Math.min(100, w.trust + WATCH_TRUST);
    else if (id === 'cust') for (let i = 0; i < 3; i++) watchCustomer(s);
    else if (id === 'filter') s.infra.ddosSub = true;
    else if (id === 'cool') { s.staff.tech = true; for (const r of ['closet', 'roomA'] as const) { s.rooms[r].cool++; s.rooms[r].coolBad = 0; } }
    else if (id === 'access') s.security.access.hq = true;
    else if (id === 'virus') s.security.sub = true;
    this.sfx('good');
  }
  private stepWatch(dt: number) {
    const s = this.s, w = s.watch;
    if (!w || w.phase === 'over') return;
    // The battery of this small data center bridges seconds, not hours; a server that lost power needs no long check.
    const pw = s.power.hq;
    pw.upsWm = Math.min(pw.upsWm, watchUpsCap(s));
    for (const v of Object.values(s.servers)) {
      v.dirty = false;
      if (w.boons.auto && v.pw === 'off' && v.loc.t === 'rack' && pw.grid && this.powered(v.id) && !v.psuBad) { v.pw = 'boot'; v.t = C.BOOT; v.post = []; v.warn = []; }
    }
    if (w.phase === 'prep') {
      if (w.offer.length) { if (s.time - w.at > WATCH_PICK) this.watchPick(w.offer[0]); return; }
      if (s.time < w.until) return;
      w.phase = 'storm'; w.at = s.time; w.until = s.time + watchLen(w.n); w.next = s.time + 4; w.sum = 0; w.cnt = 0; w.cuts = 0;
      this.toast('t.watchStart', 'warn', { n: w.n });
      this.sfx('thunder');
      return;
    }
    const { n, of } = watchServed(s), share = of ? n / of : 0;
    w.sum += share * dt; w.cnt += dt;
    w.score += n * watchPoints(w.n) * dt;
    w.trust = Math.max(0, w.trust - (1 - share) * watchDrain(w.n) * dt);
    if (w.trust <= 0) {
      w.phase = 'over'; w.score = Math.round(w.score); s.scenario!.done = true;
      this.emit({ e: 'watchEnd', n: w.n, score: w.score });
      this.sfx('alarm');
      this.emit({ e: 'save' });
      return;
    }
    if (s.time >= w.until) { this.watchCalm(w.sum / Math.max(0.01, w.cnt)); return; }
    if (s.time < w.next || w.until - s.time < 12) return;
    // Every storm opens with lightning; after that chance decides.
    const first = w.next === w.at + 4, kinds = watchKinds(s).filter(([k]) => this.targetsFor(k).length > 0);
    const k: IncidentKind | undefined = first ? 'outage' : kinds.length ? this.pickWeighted(kinds, (x) => x[1])[0] : undefined;
    const inc = k && this.targetsFor(k).length ? this.spawnIncident(k, undefined, WATCH_LEAD) : null;
    if (inc?.k === 'outage') { w.cuts++; inc.until = inc.at + Math.round(watchCut(w.n) * (1 - WATCH_DIESEL * (w.boons.diesel ?? 0))); this.sfx('thunder'); }
    if (inc?.k === 'ddos') inc.until = inc.at + 45;
    w.next = s.time + watchGap(w.n) * (0.75 + rnd(s) * 0.5);
  }
  /** The storm has passed: the power is back, the attack over, points, money and a choice for the next one. */
  private watchCalm(share: number) {
    const s = this.s, w = s.watch!, bonus = Math.round(WATCH_BONUS * w.n * share);
    for (const inc of Object.values(s.incidents)) if (inc.k === 'outage' || inc.k === 'ddos') { if (inc.ph === 1) inc.until = s.time; else delete s.incidents[inc.id]; }
    w.score += bonus; w.trust = Math.min(100, w.trust + WATCH_HEAL); s.money += WATCH_MONEY;
    w.n++; w.phase = 'prep'; w.at = s.time; w.until = s.time + WATCH_PREP; w.offer = watchOffer(s);
    this.emit({ e: 'watchStorm', n: w.n - 1, share, bonus });
    this.emit({ e: 'save' });
  }

  // ---------------------------------------------------------------- the people in the office
  private cheer(r: StaffRole, n: number) { const m = this.s.crew.m[r]; m.mood = Math.max(0, Math.min(100, m.mood + n)); }
  /** Puts the scenes somebody has reached on the list. */
  private tellCrew(r: StaffRole) {
    const tl = this.s.crew.tale;
    for (const id of crewDue(r, this.s.crew.m[r].lvl)) if (!tl.done.includes(id) && !tl.wait.includes(id)) tl.wait.push(id);
  }
  /** Every fourth step (once a minute): everybody at work learns, and the mood drifts to where the day takes it. */
  private stepCrew(dt: number) {
    const s = this.s;
    if (this.tick % 4) return;
    const all = s.research.done.length >= RESEARCH.length;
    for (const { id: r } of STAFF) {
      if (!s.staff[r]) continue;
      const m = s.crew.m[r];
      m.xp += dt * (all && s.staff.res && r !== 'res' ? TEACH : 1);
      m.mood += ((crewWish(s, r, all).to - m.mood) * dt) / 600;
      const lvl = crewLevel(m.xp);
      if (lvl > m.lvl) { m.lvl = lvl; this.toast('t.crewUp', 'good', { r, n: lvl }); this.tellCrew(r); }
    }
    // Now and then they have something to say to each other.
    const duo = duoNext(s); if (duo) { s.crew.duo ??= Math.round(s.time + DUO_FIRST); if (s.time >= s.crew.duo && !s.crew.tale.wait.length) { s.crew.tale.wait.push(duo); s.crew.duo = Math.round(s.time + DUO_GAP[0] + rnd(s) * (DUO_GAP[1] - DUO_GAP[0])); } }
    // The technician's second specialisation: a cooling unit in trouble is dealt with before anybody asks.
    if (hasPerk(s, 'tech', 2) && !s.call && !puzzleOn(s)) for (const room of Object.values(s.rooms)) {
      if (!room.owned || (room.coolBad !== 1 && room.coolBad !== 2)) { if (room.bad) delete room.bad; continue; }
      room.bad = (room.bad ?? 0) + dt;
      if (room.bad < PERK.fixAfter || s.money < C.REPAIR_COST) continue;
      delete room.bad;
      this.spend(C.REPAIR_COST, 'fees');
      if (room.coolBad === 1) room.coolBad = 0; else { room.coolBad = 3; room.fix = Math.round(C.REPAIR_TIME / techFast(s)); }
      this.toast('t.crewFix', 'good', { room: room.id });
    }
  }

  /** Puts a scene of the story on the list, once in a career. */
  private tell(id: string) {
    const tl = this.s.tale;
    if (tl && TALE_BY_ID[id] && !tl.done.includes(id) && !tl.wait.includes(id)) tl.wait.push(id);
  }

  // ---------------------------------------------------------------- the own server brand
  private brandAt = -1;
  /** Once an hour of the game. */
  private stepBrand() {
    const h = Math.floor(this.s.time / 60); if (!this.s.brand || h === this.brandAt) return;
    const first = this.brandAt < 0; this.brandAt = h; if (first) return;
    for (const n of brandHour(this.s, () => this.nid('g'))) this.emit({ e: 'brand', k: n.k, ...(n.n !== undefined ? { n: n.n } : {}), ...(n.m ? { m: n.m } : {}) });
  }

  // ---------------------------------------------------------------- the second book
  private gymRuns(stars: number) { const b = this.s.tale!.book!; b.gym = stars; b.sent = 0; this.emit({ e: 'book', k: 'gym', stars }); this.emit({ e: 'save' }); }
  /** Once a minute: the next scene when its time has come, an open day, and what a chapter asks for. */
  private stepBook() {
    const s = this.s, tl = s.tale;
    if (!tl || !bookReady(s)) return;
    const b = (tl.book ??= newBook(s.time));
    if (b.open) {
      b.open.n++; if (doorsMess(s)) b.open.bad++;
      if (s.time >= b.open.until) {
        const n = Math.min(doorsVotes(s, b.open), VOTE_MAX.doors! - b.doors), bad = b.open.bad > b.open.n * 0.15;
        b.doors += n; b.open = null; this.emit({ e: 'book', k: 'doors', n, bad }); this.sfx('good'); this.emit({ e: 'save' });
      }
    }
    if (b.sent && s.time >= b.sent) this.gymRuns(1);
    if (b.ch > BOOK_CH) return;
    if (!b.told) {
      if (s.time < b.at || tl.wait.length) return;
      b.told = true; b.from = [s.finds.got.length, s.stats.built];
      // The machine that was repaired best counts fastest; the result is close, but it holds.
      if (b.ch === 5) b.yes = Math.max(51, Math.min(97, votes(s) + b.gym - 1));
      this.tell('b' + b.ch);
      return;
    }
    if (chapterOn(s) !== b.ch || b.open || !BOOK[b.ch - 1].goals.every((g) => bookProgress(s, g).done)) return;
    const pay = chapterPay(s, b.ch), ch = b.ch; s.money += pay;
    b.ch++; b.told = false; b.at = s.time + (BOOK[b.ch - 1]?.gap ?? 0);
    // The key to the closet, in a frame.
    if (b.ch > BOOK_CH) s.auction.free.keyframe = 1;
    this.emit({ e: 'book', k: 'done', ch, pay }); if (pay) this.sfx('good'); this.emit({ e: 'save' });
  }

  // ---------------------------------------------------------------- expeditions and Mars

  /** Once a game minute: launches that waited for their window, something on the way, and arrivals. */
  private stepSpace() {
    const s = this.s, sp = s.space;
    if (this.tick % 4 !== 0) return;
    const floor = PLUTO_REP * outpost(s, 'pluto');
    if (s.rep < floor) s.rep = floor;
    for (const m of [...sp.fly]) {
      if (!inFlight(s, m)) continue;
      if (m.card !== undefined && s.time >= m.card) { delete m.card; this.spaceCard(m); }
      if (s.time < m.eta) continue;
      sp.fly.splice(sp.fly.indexOf(m), 1);
      if (s.decision?.to === m.to) s.decision = null;
      const was = outpost(s, m.to), stars = starsFor(covered(m.to, arrived(m))), saved = !!m.broke && m.mods.includes('bot');
      sp.n++; if (saved) sp.saved++;
      let prize = 0;
      if (stars > was) {
        sp.out[m.to] = stars;
        if (!was) s.rep = Math.min(100, s.rep + SPACE_REP);
        prize = s.sandbox ? 0 : Math.round((PLANET[m.to].price * SPACE_PRIZE * (stars - was)) / 3000) * 1000;
        s.money += prize;
      }
      this.emit({ e: 'space', to: m.to, stars, was, broke: m.broke, saved, prize });
      this.sfx('good');
      this.emit({ e: 'save' });
    }
  }
  /** Something on the way: a card about this flight, if no other one lies on the table. */
  private spaceCard(m: Mission) {
    const s = this.s, can = DECISIONS.filter((d) => d.space && d.id !== this.lastDecision);
    if (!decisionsOpen(s) || s.decision || !can.length) return;
    const def = can[Math.floor(rnd(s) * can.length)];
    this.lastDecision = def.id;
    s.decision = makeDecision(s, this.nid('d'), def.id);
    s.decision.to = m.to;
    s.decision.until = Math.min(s.decision.until, m.eta - 5);
    this.sfx('ping');
  }
  /** Once a game minute: the colony grows while everything it needs runs, and asks for more on every level. */
  private stepMars() {
    const s = this.s, m = s.mars;
    if (this.tick % 4 !== 0 || !s.rooms[MARS].owned) return;
    if (!m.lvl) this.colonyLevel(1);
    const need = colonyNeeds(s);
    for (const n of need) if (!s.contracts[colonyId(n.id)]) s.contracts[colonyId(n.id)] = colonyContract(n, s);
    if (m.lvl >= COLONY_MAX || colonyUp(s) < need.length) return;
    m.prog++;
    if (m.prog >= COLONY[m.lvl].time) this.colonyLevel(m.lvl + 1);
  }
  private colonyLevel(lvl: number) {
    const s = this.s, prize = s.sandbox ? 0 : COLONY[lvl].prize;
    s.mars.lvl = lvl; s.mars.prog = 0; s.money += prize;
    // More people pay more for what is already there.
    for (const n of COLONY_NEEDS) { const c = s.contracts[colonyId(n.id)]; if (c) c.pay = colonyPay(n, lvl); }
    if (lvl > 1) { this.emit({ e: 'colony', lvl, prize }); this.sfx('good'); }
    this.emit({ e: 'save' });
  }

  // ---------------------------------------------------------------- the ship

  private setSail(port: string) {
    const s = this.s, sh = s.ship, t = sailTime(sh.port, port);
    sh.from = sh.port; sh.port = port; sh.at = s.time; sh.eta = s.time + t;
    // The engines take over: whoever sails out of a power cut has left it behind.
    for (const inc of Object.values(s.incidents)) if ((inc.k === 'outage' || inc.k === 'thief') && inc.target === SHIP) delete s.incidents[inc.id];
    // A burglar still on board jumps off empty-handed.
    if (s.intruder?.site === SHIP) s.intruder = null;
    s.power[SHIP].grid = true;
    // On a longer crossing something may happen; with the autopilot on nobody wants to be asked.
    delete sh.card;
    if (!sh.auto && t >= CARD_MIN && rnd(s) < CARD_CHANCE) sh.card = s.time + t * (0.25 + 0.35 * rnd(s));
    this.toast('t.shipOff', 'info', { port, t });
    this.sfx('horn');
    this.emit({ e: 'save' });
  }
  /** Once a game minute: arrival, a new wish of the port it lies in, and the autopilot once an hour. */
  private stepShip() {
    const s = this.s, sh = s.ship;
    if (this.tick % 4 !== 0 || !s.rooms[SHIP].owned) return;
    if (sh.from) {
      if (sh.card && s.time >= sh.card) { delete sh.card; if (!sh.auto) this.seaCard(); }
      if (s.time < sh.eta) return;
      // What waited for an answer at sea stays there.
      if (s.decision && DECISION_BY_ID[s.decision.k]?.sea) s.decision = null;
      sh.from = null; sh.trips++;
      if (!sh.seen.includes(sh.port)) sh.seen.push(sh.port);
      this.wish = '';
      this.sfx('horn');
    }
    const w = wishOf(s, sh.port), key = sh.port + w.until;
    if (this.wish === null) this.wish = key;
    if (this.wish !== key) { this.toast(this.wish === '' ? 't.shipIn' : 't.shipWish', 'info', { port: sh.port, svc: w.svc, p: Math.round(w.bonus * 100) }); this.wish = key; }
    // With a disaster night taken on it stays in port: at sea the satellite would cost the customers on board.
    if (sh.auto && !s.storm.cur?.yes && s.time % 60 < 1 && s.time - sh.eta >= PILOT_STAY) { const p = bestPort(s); if (p) this.setSail(p); }
  }
  /** Something on the way: one of the cards of the sea, if no other one lies on the table. */
  private seaCard() {
    const s = this.s, can = DECISIONS.filter((d) => d.sea && d.id !== this.lastDecision && (!d.ok || d.ok(s)));
    if (!decisionsOpen(s) || s.decision || !can.length) return;
    const def = can[Math.floor(rnd(s) * can.length)];
    this.lastDecision = def.id;
    s.decision = makeDecision(s, this.nid('d'), def.id);
    s.decision.until = Math.min(s.decision.until, s.ship.eta - 5);
    // The next card on land waits its turn.
    s.nextDecision = Math.max(s.nextDecision, s.time + DECISION_GAP / 2);
    this.toast('t.decNew', 'info', { k: def.id });
    this.sfx('horn');
  }
  /** The wish the player was last told about ('' after an arrival, null before anything was said). */
  private wish: string | null = null;

  // ---------------------------------------------------------------- team jobs

  private teamOffer(kind: TeamKind) {
    const s = this.s, n = Math.min(4, teamOnline(s).length);
    const j: TeamJob = { kind, on: false, at: s.time, until: s.time + TEAM_WAIT, n, alone: 0 };
    if (kind === 'heavy') { const g = heavyGoal(s)!; Object.assign(j, { x: HEAVY_START.x, z: HEAVY_START.z, gx: g.x, gz: g.z, hold: [] }); }
    else if (kind === 'sync') Object.assign(j, { spots: [], round: 0, held: 0 });
    else j.by = {};
    s.team.cur = j;
  }
  private teamStart() {
    const s = this.s, j = s.team.cur!;
    j.on = true; j.at = s.time; j.until = s.time + JOB_TIME[j.kind]; j.n = Math.min(4, teamOnline(s).length);
    if (j.kind === 'sync') j.spots = syncSpots(s, j.n, () => rnd(s));
    this.toast('t.teamStart', 'info', { k: j.kind });
    this.sfx('good');
  }
  /** Lets go of the heavy load; it stays where it is. */
  private letGo(pid: string) {
    const j = this.s.team.cur, p = this.s.players[pid];
    if (j?.hold) j.hold = j.hold.filter((x) => x !== pid);
    if (p?.hold?.k === 'load') p.hold = null;
    if (j?.hold) this.sfx('drop', { x: j.x!, y: 0, z: j.z! });
  }
  private teamEnd(ok: boolean, silent = false) {
    const s = this.s, tm = s.team, j = tm.cur!;
    for (const p of Object.values(s.players)) if (p.hold?.k === 'load') p.hold = null;
    tm.cur = null;
    tm.next = s.time + TEAM_GAP; tm.asked = s.time + TEAM_REST;
    if (silent) { this.toast('t.teamGone', 'info'); return; }
    const time = s.time - j.at, fast = ok && time <= JOB_TIME[j.kind] * TEAM_FAST, before = teamLevel(s), reward = ok ? teamReward(s, fast) : 0;
    if (ok) { tm.n++; tm.done[j.kind]++; s.money += reward; s.rep = Math.min(100, s.rep + TEAM_REP); }
    this.emit({ e: 'team', kind: j.kind, ok, reward, fast, time: Math.round(time), level: teamLevel(s), up: teamLevel(s) > before });
    this.sfx(ok ? 'good' : 'warn');
    if (ok) this.emit({ e: 'save' });
  }

  /** The offer, the clock, and what each kind needs to be done. */
  private stepTeam(dt: number) {
    const s = this.s, tm = s.team, j = tm.cur;
    if (!j) {
      if (this.tick % 4 !== 0 || !teamOpen(s)) return;
      if (!tm.next) { tm.next = s.time + TEAM_FIRST; return; }
      if (s.time < tm.next) return;
      const kinds = teamKinds(s);
      // The kinds take turns: the one done least often comes first, chance decides between equals.
      const least = Math.min(...kinds.map((k) => tm.done[k])), pool = kinds.filter((k) => tm.done[k] === least);
      this.teamOffer(pool[Math.floor(rnd(s) * pool.length)]);
      this.sfx('offer');
      return;
    }
    const on = teamOnline(s);
    if (!j.on) { if (s.time >= j.until || on.length < 2) { tm.cur = null; tm.next = s.time + TEAM_GAP; } return; }
    // A lost connection: wait a while for the other one, then end it without blame.
    if (on.length < 2) { j.alone = r2(j.alone + dt); j.until += dt; j.at += dt; if (j.alone >= TEAM_ALONE) this.teamEnd(false, true); return; }
    j.alone = 0;
    if (s.time >= j.until) { this.teamEnd(false); return; }
    if (j.kind === 'heavy') {
      const who = j.hold!.map((id) => s.players[id]).filter((p) => p?.on && p.hold?.k === 'load');
      if (who.length < j.hold!.length) j.hold = who.map((p) => p.id);
      if (who.length === 2) {
        const [a, b] = who;
        if (Math.hypot(a.x - b.x, a.z - b.z) > HEAVY_APART) { this.toast('t.teamSlip', 'warn'); this.letGo(a.id); this.letGo(b.id); return; }
        j.x = r2((a.x + b.x) / 2); j.z = r2((a.z + b.z) / 2);
        if (Math.hypot(j.x - j.gx!, j.z - j.gz!) <= HEAVY_GOAL) this.teamEnd(true);
      } else if (who.length === 1 && Math.hypot(who[0].x - j.x!, who[0].z - j.z!) > HEAVY_REACH + 0.4) this.letGo(who[0].id);
    } else if (j.kind === 'sync') {
      // Somebody left for good: the rest go on with fewer spots.
      if (on.length < j.spots!.length) j.spots = j.spots!.slice(0, on.length);
      const free = [...on], all = j.spots!.every((sp) => { const i = free.findIndex((p) => Math.hypot(p.x - sp.x, p.z - sp.z) <= SYNC_NEAR); if (i < 0) return false; free.splice(i, 1); return true; });
      j.held = all ? r2(j.held! + dt) : 0;
      if (j.held < SYNC_HOLD) return;
      j.round!++; j.held = 0;
      if (j.round! >= SYNC_ROUNDS) { this.teamEnd(true); return; }
      j.spots = syncSpots(s, Math.min(4, on.length), () => rnd(s), j.spots);
      this.sfx('beep');
    } else {
      for (const [id, v] of Object.entries(j.by!)) {
        if (!s.servers[id]) { delete j.by![id]; continue; }
        if (relayOk(v) && s.servers[id].pw === 'on') { this.teamEnd(true); return; }
      }
    }
  }
  /** The relay watches who does what with a server that was started since the job began. */
  private relay(step: 'b' | 'r' | 'c', server: string, pid: string) {
    const j = this.s.team.cur;
    if (!j?.on || j.kind !== 'relay') return;
    if (step === 'b') { (j.by![server] ??= {}).b = pid; return; }
    const v = j.by![server];
    if (v) v[step] = pid;
  }

  // ---------------------------------------------------------------- the disaster night

  /** Once a game minute: announce a night, start its waves one after the other, and count who stays online. */
  private stepStorm() {
    const s = this.s, st = s.storm;
    if (this.tick % 4 !== 0) return;
    const c = st.cur;
    if (!c) {
      if (!st.ask || !stormOpen(s)) return;
      if (!st.next) st.next = s.time + STORM_FIRST;
      const min = s.time % C.DAY;
      if (s.time < st.next || min < STORM_NOON || min >= STORM_NOON + 60) return;
      if (Object.values(s.contracts).filter((x) => x.up && !x.colony).length < STORM_CUST) return;
      st.cur = newNight(Math.floor(s.time / C.DAY) * C.DAY + STORM_START);
      st.next = st.cur.at + STORM_GAP + Math.round(rnd(s) * 3 * C.DAY);
      this.toast('t.stormWarn', 'info');
      this.sfx('warn');
      return;
    }
    if (s.time < c.at) return;
    // Nobody took it on: the storm passes by without a scratch.
    if (!c.yes) { st.cur = null; this.toast('t.stormPassed', 'info'); return; }
    if (!c.base) {
      // Everybody online now, and whoever was when the night was taken on and is still a customer (taking them off their
      // servers for a minute, or a failure just before eight, does not make them disappear from the count).
      c.base = Object.fromEntries(Object.values(s.contracts).filter((x) => !x.colony && (x.up || c.had?.includes(x.id))).map((x) => [x.id, x.end]));
      c.rate = s.rate;
      this.toast('t.stormStart', 'warn');
      this.sfx('thunder');
    }
    // Chance takes the night off: only the four waves happen.
    s.nextInc = Math.max(s.nextInc, c.at + STORM_LEN + 120);
    if (c.wave < STORM_WAVES.length && s.time >= c.at + STORM_WAVES[c.wave].at) this.stormWave(c, STORM_WAVES[c.wave++].id);
    if (c.wave > 0) { c.sum[c.wave - 1] += stormShare(s); c.cnt[c.wave - 1]++; }
    if (s.time < c.at + STORM_LEN) return;
    const res = stormResult(c), stars = stormStars(res.share), lvl = st.lvl, reward = stormReward(c.rate, stars, lvl);
    st.cur = null; st.n++; st.best = Math.max(st.best, stars);
    if (stars === 3) st.lvl = Math.min(STORM_LEVELS, lvl + 1);
    // A prize, not income from operations, like the awards.
    s.money += reward;
    s.rep = Math.min(100, s.rep + STORM_REP[stars]);
    this.emit({ e: 'storm', stars, share: res.share, reward, waves: res.waves, prep: c.prep.length, lvl });
    this.emit({ e: 'save' });
  }

  private stormWave(c: StormNight, k: (typeof STORM_WAVES)[number]['id']) {
    const s = this.s, gen = c.prep.includes('gen'), lvl = s.storm.lvl;
    const cut = (min: number) => {
      const site = this.targetsFor('outage').filter((x) => x !== MARS).sort((a, b) => upsLoad(s.power[b as SiteId]) - upsLoad(s.power[a as SiteId]))[0];
      const inc = site ? this.spawnIncident('outage', site, 10) : null;
      // With the storm the last cut is over as well, however strong it was.
      if (inc) inc.until = Math.min(inc.at + (gen ? STORM_CUT_GEN : min), c.at + STORM_LEN - 5);
    };
    if (k === 'power') { this.sfx('thunder'); cut(stormCut(lvl)); }
    else if (k === 'ddos') {
      for (const id of this.targetsFor('ddos').sort((a, b) => s.contracts[b].traffic - s.contracts[a].traffic).slice(0, stormVictims(lvl))) {
        const inc = this.spawnIncident('ddos', id, 10);
        if (inc) { inc.until = inc.at + STORM_DDOS; if (c.prep.includes('filter')) inc.scrub = true; }
      }
    } else if (k === 'cool') {
      // The storm is down here: neither the moon, nor Mars, nor a ship out at sea notices.
      for (const id of this.targetsFor('cooling').filter((x) => x !== MOON && x !== MARS && !(ROOM[x as RoomId].site === SHIP && atSea(s))).sort((a, b) => s.rooms[b].heat - s.rooms[a].heat).slice(0, stormUnits(lvl))) {
        // The hired crew is on site and has it running again before anybody notices.
        if (c.prep.includes('crew')) this.toast('t.stormCrew', 'good', { room: id });
        else this.spawnIncident('cooling', id, 30);
      }
    } else {
      // With a second site the line between the two goes, else the power once more.
      if (hasSite2(s) && this.targetsFor('fiber').length) { const inc = this.spawnIncident('fiber', 'fiber', 10); if (inc) inc.until = inc.at + stormCut(lvl, true); }
      else cut(stormCut(lvl, true));
      this.sfx('thunder');
    }
  }

  // ---------------------------------------------------------------- automatic restocking

  /** Every half game hour: order what is missing to reach each minimum, counting what is in store, on the way or still in a crate. */
  /** A customer's review when the contract ends: the stars follow how much of the allowed downtime it saw. */
  private review(c: Contract, lost: boolean) {
    const s = this.s;
    if (s.mode === 'tutorial') return;
    const w = c.worst ?? 0;
    const stars = lost ? 1 : c.breach || w > 1 ? 2 : w > 0.6 ? 3 : w > 0.2 ? 4 : 5;
    s.reviews.push({ cust: c.cust, svc: c.req.svc, stars, i: Math.floor(rnd(s) * REVIEW_LINES), t: s.time });
    if (s.reviews.length > REVIEWS_KEPT) s.reviews.shift();
    s.revN++; s.revSum += stars;
    if (c.req.svc === 'weather' && !lost) s.stats.weather = (s.stats.weather ?? 0) + 1;
    // Praise spreads: good reviews bring a little reputation (bad ones cost nothing more than the breach already did).
    if (stars >= 4) s.rep = Math.min(100, s.rep + (stars === 5 ? 1 : 0.5));
    if (stars >= 4) s.stats.goodRev = (s.stats.goodRev ?? 0) + 1;
    if (stars >= 5) s.stats.fiveRev = (s.stats.fiveRev ?? 0) + 1;
    if (s.revN % 10 === 0) this.toast('t.revAvg', 'info', { a: (s.revSum / s.revN).toFixed(1), k: s.revN });
  }

  /** The rival grows every game hour; now and then there is news about it, and the race changes leader. */
  private stepRival() {
    const s = this.s, hour = Math.floor(s.time / 60);
    if (hour === this.rivalAt) return;
    this.rivalAt = hour;
    if (!rivalOpen(s)) return;
    if (!s.rival) { s.rival = newRival(RIVAL_NAMES[Math.floor(rnd(s) * RIVAL_NAMES.length)], s.time); this.toast('t.rival.hello', 'info', { co: s.rival.name }); }
    const r = s.rival;
    if (!rivalOn(s)) return;
    growRival(s, r);
    // The lead changes only after a clear margin, so that it does not flicker.
    const ahead = r.ahead ? s.rate > r.rate * 0.95 : s.rate > r.rate * 1.05 && s.rate > 50;
    if (ahead !== r.ahead && s.time - (r.born ?? -1e9) >= RIVAL_WAIT) {
      r.ahead = ahead;
      if (s.time - r.flip > 12 * 60) {
        if (ahead) { s.rep = Math.min(100, s.rep + 3); this.toast('t.rival.passed', 'good', { co: r.name }); this.sfx('good'); }
        else this.toast('t.rival.behind', 'info', { co: r.name });
      }
      r.flip = s.time;
    }
    if (s.time < r.next) return;
    r.next = s.time + RIVAL_GAP + Math.floor(rnd(s) * RIVAL_SPREAD);
    const k = rnd(s);
    // It expands only while the race is open; far ahead it advertises instead.
    if (k < 0.3 && !rivalFar(s, r)) { r.servers = Math.round(r.servers + 3 + rnd(s) * 3); this.toast('t.rival.expand', 'info', { co: r.name }); }
    else if (k < 0.55) {
      // Its outage: two of its customers look for a new data center and pay more for the change.
      r.rep = Math.max(5, r.rep - 3);
      for (let i = 0; i < 2; i++) {
        const id = this.nid('o'), o = makeOffer(s, id);
        o.pay = Math.round(o.pay * RIVAL_SWITCH); o.switch = true; o.exp = s.time + 240;
        s.offers[id] = o;
      }
      this.toast('t.rival.outage', 'good', { co: r.name });
      this.sfx('offer');
    } else if (k < 0.8) {
      // A price war: customers who know the better name stay.
      if (s.rep >= r.rep) this.toast('t.rival.priceNo', 'good', { co: r.name });
      else { s.mods.push({ k: 'pay', v: 0.95, until: s.time + C.DAY }); this.toast('t.rival.price', 'warn', { co: r.name }); }
    } else { r.rep = Math.min(95, r.rep + 3); this.toast('t.rival.ad', 'info', { co: r.name }); }
  }

  /** Megaprojects: stages finish, and the satellite data center earns its fixed hourly income. */
  private stepMega(dt: number) {
    const s = this.s;
    for (const [id, m] of Object.entries(s.mega)) {
      if (m.until === null || s.time < m.until) continue;
      m.until = null;
      m.stage++;
      s.stats.megaDone = (s.stats.megaDone ?? 0) + 1;
      this.toast(m.stage >= MEGA_STAGES ? 't.megaDone' : 't.megaStage', 'good', { k: id, n: m.stage });
      this.emit({ e: 'mega', id, stage: m.stage });
      this.sfx('good');
      this.emit({ e: 'save' });
    }
    // The fixed income of the satellite and the radio tower, and what the customers of bought rivals bring.
    const fixed = megaPay(s), subs = (s.subs ?? []).reduce((a, x) => a + x.pay, 0);
    if (fixed || subs) {
      const hourly = fixed + subs, inc = (hourly * dt) / 60;
      s.money += inc; s.ledger.inc += inc; s.stats.earned += inc;
      s.rate = r1(s.rate + hourly);
    }
  }

  /** Decision cards: a new one now and then, the old one runs out unanswered, effects end and pay out. */
  private stepDecisions() {
    const s = this.s, min = Math.floor(s.time);
    if (min === this.decAt) return;
    this.decAt = min;
    for (let i = s.mods.length - 1; i >= 0; i--) {
      const m = s.mods[i];
      if (m.until > s.time) continue;
      s.mods.splice(i, 1);
      if (m.k === 'invest') {
        s.money += m.v;
        if (m.src === 'heatgrid') this.toast('t.decHeatPaid', 'good', { n: m.v });
        else this.toast(m.win ? 't.decInvestWin' : 't.decInvestLoss', m.win ? 'good' : 'info', { n: m.v });
      } else if (m.k === 'bet') {
        // Won when there was no SLA breach since the bet was made.
        if (s.stats.cleanAt <= (m.from ?? 0)) { s.money += m.v; this.toast('t.decBetWin', 'good', { n: m.v }); }
        else { const pen = Math.round(m.v / 2); this.spend(pen, 'pen'); this.toast('t.decBetLoss', 'bad', { n: pen }); }
      }
    }
    if (s.decision && s.time >= s.decision.until) {
      this.toast('t.decGone', 'info', { k: s.decision.k });
      s.decision = null;
      s.stats.decSkip = Math.min(DECISION_REST_MAX, (s.stats.decSkip ?? 0) + 1);
      s.nextDecision = Math.max(s.nextDecision, s.time + DECISION_GAP * DECISION_REST * s.stats.decSkip);
    }
    if (!decisionsOpen(s)) return;
    if (!s.nextDecision) s.nextDecision = s.time + DECISION_GAP;
    if (s.decision || s.time < s.nextDecision) return;
    s.nextDecision = s.time + DECISION_GAP + Math.floor(rnd(s) * DECISION_SPREAD);
    const can = DECISIONS.filter((d) => !d.sea && !d.space && d.id !== this.lastDecision && (!d.ok || d.ok(s)));
    if (!can.length) return;
    const def = can[Math.floor(rnd(s) * can.length)];
    this.lastDecision = def.id;
    s.decision = makeDecision(s, this.nid('d'), def.id);
    this.toast('t.decNew', 'info', { k: def.id });
    this.sfx('ping');
  }
  private stepRestock() {
    const s = this.s, r = s.restock;
    if (!r.on || s.mode === 'tutorial' || s.time < this.restockAt) return;
    this.restockAt = s.time + C.RESTOCK_EVERY;
    const have = (id: string) => (s.inv[id] ?? 0)
      + Object.values(s.orders).reduce((a, o) => a + (o.parts[id] ?? 0), 0)
      + Object.values(s.items).reduce((a, it) => a + (it.kind === 'crate' ? it.parts?.[id] ?? 0 : it.part === id ? 1 : 0), 0);
    const parts: Record<string, number> = {};
    let cost = 0;
    for (const [id, min] of Object.entries(r.min)) {
      const p = PARTS[id];
      if (!p || (p.research && !this.has(p.research))) continue;
      const n = min - have(id);
      if (n > 0) { parts[id] = n; cost += partPrice(s, id) * n; }
    }
    if (!cost) return;
    cost += shipping(s);
    // Never spend the last money on spare parts.
    if (s.money - cost < C.RESTOCK_RESERVE) { if (!this.warned.has('restock')) { this.warned.add('restock'); this.toast('t.restockMoney', 'warn'); } return; }
    this.warned.delete('restock');
    this.spend(cost, 'buy');
    const id = this.nid('d');
    s.orders[id] = { id, parts, eta: s.time + C.DELIVERY, auto: true };
  }

  // ---------------------------------------------------------------- automatic assignment

  /** Once a game minute: every contract still without a server gets the fullest running server of its service that still fits. */
  private stepAutoAssign() {
    const s = this.s;
    if (!s.autoAssign || s.mode === 'tutorial') return;
    const minute = Math.floor(s.time);
    if (minute === this.autoAt) return;
    this.autoAt = minute;
    for (const c of Object.values(s.contracts)) {
      if (!needsServer(c)) continue;
      const slots: ('server' | 'server2')[] = c.geo ? (['server', 'server2'] as const).filter((k) => !c[k]) : ['server'];
      for (const k of slots) {
        const best = Object.values(s.servers)
          .filter((v) => v.loc.t === 'rack' && v.pw === 'on' && !v.lost && !v.enc && v.svc === c.req.svc && v.id !== c.server && v.id !== c.server2
            && (!c.geo || siteOf(s, v.id) === (k === 'server2' ? 'dc2' : 'hq'))
            && !placeOk(s, v, c) && !unmetShared(v, c.req, this.reqsOn(v)).length)
          // Fill servers up before starting on empty ones: the one with the fewest free cores left wins.
          .map((v) => ({ v, free: specs(v).cores - this.reqsOn(v).reduce((a, r) => a + (r.cores ?? 0), 0) }))
          .sort((a, b) => a.free - b.free || (a.v.id < b.v.id ? -1 : 1))[0]?.v;
        if (!best) continue;
        c[k] = best.id;
        best.contracts.push(c.id);
        this.toast('t.autoAssigned', 'good', { s: best.name, c: c.cust });
      }
    }
  }

  // ---------------------------------------------------------------- customer stories

  private stepStories() {
    const s = this.s;
    if (s.mode === 'tutorial') return;
    // Stories with an offer or a contract out, found in one pass (this runs every step).
    const busy = new Set<string>();
    for (const o of Object.values(s.offers)) if (o.story) busy.add(o.story);
    for (const c of Object.values(s.contracts)) if (c.story) busy.add(c.story);
    let running = STORIES.filter((d) => busy.has(d.id)).length;
    for (const d of STORIES) {
      if (!storyOpen(s, d)) continue;
      const st = (s.stories[d.id] ??= { ch: 0, next: s.time + 30 + STORIES.indexOf(d) * 90, done: false });
      if (st.done || s.time < st.next || busy.has(d.id)) continue;
      // At most two stories at a time; a new one waits for a free place.
      if (st.ch === 0 && running >= C.STORIES_AT_ONCE) continue;
      if (!chapterReady(s, d, st.ch)) { st.next = s.time + 120; continue; }
      const chap = d.chapters[st.ch], id = this.nid('o');
      const o = makeOffer(s, id, { svc: chap.svc, tier: chap.tier });
      if (chap.sla && chap.sla > o.sla) { o.pay = Math.round((o.pay * (SLA_MULT[String(chap.sla)] ?? 1)) / (SLA_MULT[String(o.sla)] ?? 1)); o.sla = chap.sla; }
      // A regular customer pays a little more with every chapter.
      o.pay = Math.round(o.pay * (C.STORY_PAY + C.STORY_STEP * st.ch));
      Object.assign(o, { cust: d.cust, story: d.id, chap: st.ch, exp: s.time + C.DAY, days: Math.max(o.days, 3) });
      s.offers[id] = o;
      st.next = s.time + C.DAY;
      if (st.ch === 0) running++;
      this.toast(st.ch === 0 ? 't.storyNew' : 't.storyOffer', 'info', { c: d.cust });
      this.sfx('offer');
    }
  }

  /** A story chapter was finished within its SLA: on to the next, or the bonus at the end. */
  private storyNext(c: Contract) {
    const s = this.s, d = STORY_BY_ID[c.story!], st = s.stories[c.story!];
    if (!d || !st) return;
    st.ch = (c.chap ?? st.ch) + 1;
    st.next = s.time + C.STORY_GAP;
    s.stats.chapters = (s.stats.chapters ?? 0) + 1;
    if (st.ch >= d.chapters.length) {
      st.done = true;
      s.money += d.bonus;
      s.rep = Math.min(100, s.rep + 3);
      s.stats.stories++;
      this.toast('t.storyDone', 'good', { c: d.cust, n: d.bonus });
      this.sfx('good');
    }
  }

  /** A story chapter went wrong: it comes back later, nothing else is lost. */
  private storyAgain(c: Contract) {
    const st = c.story ? this.s.stories[c.story] : null;
    if (st && !st.done) st.next = this.s.time + C.DAY / 2;
  }

  // ---------------------------------------------------------------- daily tasks and the spot market

  /** Every few days an auction opens for some hours; whoever goes in starts it. */
  private callAuction() {
    const s = this.s, a = s.auction;
    if (a.cur && a.cur.ph !== 'live' && s.time >= a.cur.until) a.cur = null;
    if (a.cur || s.time < a.next || !auctionsOn(s)) return;
    // In the late morning, and only for a company that has started working.
    const h = (s.time % C.DAY) / 60; if (h < 10 || h > 16 || s.stats.built < 2) return;
    a.next = Math.round(s.time + AUCTION_GAP[0] + rnd(s) * (AUCTION_GAP[1] - AUCTION_GAP[0]));
    a.cur = openAuction(s);
    this.toast('t.auction', 'info', { t: Math.round(AUCTION_OPEN / 60) });
  }
  private runAuction(dt: number) {
    const s = this.s, a = s.auction.cur;
    if (!a || a.ph !== 'live') return;
    a.in = a.in.filter((id) => s.players[id]?.on);
    if (!a.in.length) { a.ph = 'done'; a.until = s.time; return; }
    for (const ev of stepAuction(s, dt, (id) => !!s.players[id], (n) => this.spend(n, 'buy'))) this.emit({ e: 'auction', ev });
  }

  /** The newspaper comes in the morning, every other day, as soon as there is something to write about. */
  private stepPaper() {
    const s = this.s, p = s.paper;
    if (!paperOn(s)) return;
    p.mark ??= paperMark(s);
    if (s.time < p.next) return;
    // After a long absence (or a leap in time) one issue is enough.
    while (p.next <= s.time) p.next += PAPER_DAYS * C.DAY;
    if (!s.stats.accepted) return;
    this.emit({ e: 'paper', no: printPaper(s).no });
  }

  private stepDaily() {
    const s = this.s;
    if (!dailyOpen(s)) return;
    const day = Math.floor(s.time / C.DAY);
    let d = s.daily;
    if (d && d.day !== day) {
      // Midnight: a clean day is decided now.
      for (const task of d.tasks) if (!task.done && task.k === 'clean' && cleanHolds(s, task)) this.dailyDone(d, task);
      d = null;
    }
    if (!d) { d = s.daily = makeDaily(s, day); return; }
    // Several tasks count over every server: checking every fourth step is soon enough and spares a large data center.
    if (this.tick % 4 !== 0) return;
    for (const task of d.tasks) if (!task.done && task.k !== 'clean' && dailyProgress(s, d, task).done) this.dailyDone(d, task);
  }

  private dailyDone(d: Daily, task: DailyTask) {
    const s = this.s;
    task.done = true;
    s.money += d.reward;
    const all = !d.all && d.tasks.every((x) => x.done);
    // The last of the three: one message for the task and the bonus together.
    if (!all) { this.toast('t.dailyDone', 'good', { n: d.reward }); this.sfx('cash'); }
    if (all) {
      d.all = true;
      s.money += d.reward;
      s.rep = Math.min(100, s.rep + 2);
      s.stats.dailies++;
      this.toast('t.dailyAll', 'good', { n: d.reward * 2 });
      this.sfx('good');
    }
  }

  private stepQuantum(dt: number) {
    const s = this.s, Q = s.quantum;
    const list = Object.values(s.qpus);
    if (!list.length) return;
    // Research institutes offer jobs now and then.
    Q.offers = Q.offers.filter((o) => o.exp > s.time);
    // More machines, more offers: institutes come about as often as a machine finishes a job, so a second computer
    // has work too (it used to share the same few jobs and earn nothing).
    if (s.time >= Q.next) {
      Q.next = s.time + Math.round((C.DAY / 6 + (rnd(s) * C.DAY) / 6) / list.length);
      if (Q.offers.length < 2 + list.length) { const j = makeQJob(s, this.nid('q')); Q.offers.push(j); this.toast('t.qOffer', 'info', { c: j.cust }); }
    }
    for (const q of list) {
      q.q = qpuQuality(s.rooms[rackDef(q.id)!.room].temp);
      if (q.draw > 0) {
        if (q.cold < 1) { q.cold = Math.min(1, Math.round((q.cold + dt / C.QPU_COOL) * 1e5) / 1e5); if (q.cold >= 1) { this.toast('t.qpuReady', 'good'); this.sfx('good'); } }
      } else if (q.cold > 0) {
        if (q.cold >= 1) { this.toast('t.qpuWarm', 'bad'); this.sfx('alarm'); }
        q.cold = Math.max(0, Math.round((q.cold - dt / C.QPU_WARM) * 1e5) / 1e5);
      }
    }
    // A power cut is announced where a quantum computer has no UPS behind it: say so in time.
    for (const inc of Object.values(s.incidents)) {
      if (inc.k !== 'outage' || inc.ph !== 0 || this.warned.has('qrisk:' + inc.id)) continue;
      if (list.some((q) => qpuSite(q) === inc.target && !qpuOnCampus(q)) && !s.power[inc.target as SiteId]?.ups) { this.warned.add('qrisk:' + inc.id); this.toast('t.qpuRisk', 'warn'); }
    }
    // Every cold machine works on one job, the earliest deadline first; a warm room makes it slower.
    const queue = [...Q.jobs].sort((a, b) => (a.due ?? 0) - (b.due ?? 0));
    let k = 0;
    for (const q of list) {
      q.job = null;
      if (q.cold < 1 || q.draw <= 0) continue;
      const j = queue[k++];
      if (!j) continue;
      q.job = j.id;
      j.done = Math.min(j.need, Math.round((j.done + dt * q.q) * 100) / 100);
    }
    for (const j of [...Q.jobs]) {
      if (j.done >= j.need) {
        Q.jobs.splice(Q.jobs.indexOf(j), 1);
        s.money += j.pay; s.ledger.inc += j.pay; s.stats.earned += j.pay; s.stats.qjobs++;
        this.toast('t.qDone', 'good', { c: j.cust, n: j.pay });
        this.sfx('cash');
        this.emit({ e: 'save' });
      } else if (s.time >= (j.due ?? Infinity)) {
        const pen = Math.round(j.pay * 0.25);
        Q.jobs.splice(Q.jobs.indexOf(j), 1);
        s.money -= pen; s.ledger.pen += pen; s.rep = Math.max(0, s.rep - 2);
        this.toast('t.qLate', 'bad', { c: j.cust, n: pen });
      }
    }
  }

  private stepSpot(dt: number) {
    const s = this.s, sp = s.spot;
    this.spotLoad.clear();
    sp.cores = 0; sp.gpus = 0; sp.inc = 0;
    if (!spotOpen(s)) return;
    // The price moves once a game minute towards where the time of day pulls it, with some noise.
    const minute = Math.floor(s.time);
    if (minute !== this.spotAt) {
      this.spotAt = minute;
      const noise = Math.abs(Math.sin(Math.floor(minute / 30) * 12.9898) * 43758.5453) % 1;
      const target = spotBase(s.time) * (0.7 + 0.6 * noise);
      sp.mult = r2(Math.max(0.3, Math.min(1.9, sp.mult + (target - sp.mult) * 0.05)));
    }
    if (!sp.on) return;
    const eff = this.has('eff') ? 0.88 : 1;
    let inc = 0;
    for (const sv of Object.values(s.servers)) {
      if (!spotEligible(sv)) continue;
      const o = spotOffer(s, sv, this.reqsOn(sv), eff);
      // Only what pays clearly more than the electricity it costs is rented out.
      if (o.inc <= 0 || o.inc < o.cost * C.SPOT_MARGIN) continue;
      sp.cores += o.cores; sp.gpus += o.gpus; inc += o.inc;
      this.spotLoad.set(sv.id, Math.min(1, (sv.contracts.length ? 1 : 0.2) + 0.8 * o.share));
    }
    sp.inc = r1(inc);
    if (inc > 0) {
      const m = (inc * dt) / 60;
      s.money = r2(s.money + m); s.ledger.inc += m; s.stats.earned += m;
      sp.total = r2(sp.total + m);
      s.rate = r1(s.rate + inc);
    }
  }

  // ---------------------------------------------------------------- offers, career, achievements

  private stepOffers() {
    const s = this.s;
    for (const o of Object.values(s.offers)) if (s.time >= o.exp) delete s.offers[o.id];
    if (s.mode === 'tutorial' || puzzleOn(s) || s.watch || s.call || s.time < s.nextOffer) return;
    const open = Object.values(s.offers).filter((o) => !o.renew).length;
    const max = Math.min(7, 3 + Math.floor(s.rep / 25)) + (s.staff.sales ? 1 : 0) + (hasPerk(s, 'sales', 2) ? 1 : 0);
    if (open < max) { const id = this.nid('o'); s.offers[id] = makeOffer(s, id); if (open === 0) this.sfx('offer'); }
    s.nextOffer = Math.round(s.time + (open === 0 ? 15 : (40 + rnd(s) * 50) * (hasPerk(s, 'sales', 2) ? PERK.hunterGap : 1)));
  }

  private stepProgress() {
    const s = this.s;
    // A build puzzle is solved the moment every customer is served: rated now, and the game may go on as a normal one.
    if (puzzleOn(s)) {
      const sv = puzzleServed(s), d = puzzleDefOf(s);
      if (d && sv.of > 0 && sv.n >= sv.of) {
        const val = puzzleValue(s), stars = puzzleStars(d, val);
        Object.assign(s.puzzle!, { done: true, stars, val });
        this.emit({ e: 'puzzle', id: d.id, stars, val });
      }
    }
    if (s.mode === 'career' && s.stage <= LAST_STAGE) {
      const st = STAGES[s.stage - 1];
      if (st.goals.every((g) => goalProgress(s, g).done)) {
        s.money += st.reward; s.ledger.inc += st.reward;
        const n = s.stage;
        s.stage++;
        if (n === 3) this.ach('stage-3');
        if (n === 6) this.ach('stage-6');
        if (n === 9) this.ach('stage-9');
        if (n === 12) this.ach('stage-12');
        if (n === LAST_STAGE) this.ach('career-done');
        if (s.stage === C.CHAL_STAGE) this.toast('t.chalOpen', 'info');
        if (s.stage === C.SPOT_STAGE) this.toast('t.spotOpen', 'info');
        if (s.stage === C.DAILY_STAGE) this.toast('t.dailyOpen', 'info');
        this.emit({ e: 'stage', n: s.stage });
        if (s.tale) this.tell(stageScene(s.stage, s.tale.f));
        this.sfx('good');
        this.emit({ e: 'save' });
      }
    }
    // A new title for the company when the reputation reaches the next step.
    const title = titleOf(s.rep);
    if (title > s.company.title) { s.company.title = title; if (title > 0) this.toast('t.newTitle', 'good', { k: title }); }
    // A scenario ends when its goal is reached, or at its deadline.
    const sc = s.scenario;
    // The daily challenge has no goal: at its end the points are kept and reported, and the game goes on.
    if (sc?.id === 'today') {
      if (!sc.done && s.time >= sc.until) { sc.done = true; sc.score = todayScore(s); this.emit({ e: 'today', date: sc.date ?? '', score: sc.score }); this.sfx('good'); this.emit({ e: 'save' }); }
    } else if (sc && !sc.done && !sc.failed) {
      if (scenarioProgress(s)?.done) { sc.done = true; this.toast('t.scDone', 'good', { k: sc.id }); this.sfx('good'); this.emit({ e: 'scenario', done: true, id: sc.id, time: sc.own ? scenTime(s) : Math.round(s.time - (sc.until - SCENARIO_BY_ID[sc.id].days * C.DAY)) }); this.emit({ e: 'save' }); }
      // With the strict rule the first customer let down ends it.
      else if (s.time >= sc.until || (scenRule(s, 'strict') && s.stats.cleanAt > sc.until - sc.own!.days * C.DAY)) { sc.failed = true; this.toast('t.scFail', 'bad', { k: sc.id }); this.emit({ e: 'scenario', done: false, id: sc.id, time: 0 }); this.emit({ e: 'save' }); }
    }
    if (s.rep >= 50) this.ach('rep-50');
    if (s.rep >= 90) this.ach('rep-90');
    if (ownMoney(s) >= 1e6) this.ach('millionaire');
    if (s.money < 0) this.tell('broke');
    const serving = Object.values(s.contracts).filter((c) => c.up);
    if (serving.length >= 10) this.ach('ten-contracts');
    if (serving.length >= 5 && s.time - s.stats.cleanAt >= 7 * C.DAY) this.ach('clean-week');
    if (!s.ach.includes('storage-100')) {
      if (servedTb(s, serving) >= 100) this.ach('storage-100');
    }
    if (!s.ach.includes('full-rack')) for (const r of Object.keys(s.racks)) if (this.occupied(r).slice(1).every(Boolean)) this.ach('full-rack');
    // Checked once a game minute: some of them look at every contract and server.
    if (challengesOpen(s) && Math.floor(s.time) !== this.chalAt) {
      this.chalAt = Math.floor(s.time);
      const facts = chalFacts(s);
      for (const ch of CHALLENGES) {
        if (s.chal.includes(ch.id) || !chalProgress(s, ch, facts).done) continue;
        s.chal.push(ch.id);
        // Rewards are not income from operations: they stay out of the daily profit (and so out of the leaderboard).
        s.money += ch.reward;
        s.rep = Math.min(100, s.rep + 2);
        this.toast('t.chalDone', 'good', { ch: ch.id, n: ch.reward });
        this.sfx('good');
        this.emit({ e: 'save' });
      }
    }
  }
}

/** Rooms a player may walk in, for clients and tests. */
export function ownedRooms(s: SimState): RoomId[] {
  return Object.values(s.rooms).filter((r) => r.owned).map((r) => r.id);
}
