// Seeded random numbers and the generator for customer offers.
import { referenceBuild } from './build';
import { servicesUnlocked, stageOf } from './career';
import { C } from './catalog';
import type { CustSvc, Offer, Req, SimState } from './types';

/** Deterministic random number in [0, 1). The generator state is part of the game state. */
export function rnd(s: SimState): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: SimState, list: readonly T[]): T => list[Math.floor(rnd(s) * list.length)];

const NAME_A = ['Alpen', 'Nord', 'Rhein', 'Helvet', 'Quanta', 'Pixel', 'Limmat', 'Säntis', 'Nova', 'Delta', 'Kiwi', 'Orbit', 'Lumen', 'Vektor', 'Zephyr', 'Kobalt', 'Aare', 'Gotthard', 'Neon', 'Fjord', 'Mosaik', 'Echo', 'Tessin', 'Bernina'];
const NAME_B: Record<CustSvc, string[]> = {
  web: ['Shop', 'Media', 'Web', 'Travel', 'News', 'Design', 'Tickets'],
  db: ['Bank', 'Finanz', 'Analytics', 'Logistik', 'Versicherung', 'Labs'],
  storage: ['Archiv', 'Cloud', 'Foto', 'Studio', 'Research', 'Film'],
  backup: ['Treuhand', 'Praxis', 'Kanzlei', 'Backup', 'Verwaltung'],
  game: ['Games', 'Arena', 'Play', 'Esports', 'Craft', 'Quest'],
};

const T = {
  web: { cores: [4, 8, 12, 16, 32, 64], ram: [8, 16, 32, 64, 128, 256], traffic: [15, 40, 110, 320, 900, 2500] },
  db: { cores: [4, 4, 8, 16, 32, 64], ram: [16, 32, 64, 128, 256, 512], tb: [0.5, 1, 2, 4, 8, 12], tier: [1, 2, 2, 3, 3, 3], tol: [0, 1, 1, 1, 1, 1], traffic: [5, 10, 30, 80, 200, 500] },
  storage: { cores: [4, 4, 4, 8, 8, 16], ram: [8, 8, 16, 32, 64, 64], tb: [4, 10, 24, 60, 140, 320], tol: [0, 1, 1, 1, 1, 1], traffic: [10, 30, 80, 250, 700, 2000] },
  backup: { cores: [4, 4, 4, 4, 8, 8], ram: [8, 8, 8, 16, 16, 32], tb: [6, 14, 36, 90, 200, 340], tol: [0, 0, 1, 1, 1, 1], traffic: [8, 20, 60, 150, 400, 1000] },
  game: { cores: [4, 8, 8, 12, 16, 32], ghz: [3.4, 3.6, 4.0, 4.0, 4.2, 4.4], ram: [16, 16, 32, 64, 128, 256], traffic: [10, 25, 60, 150, 400, 1000] },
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
  const traffic = t.traffic[i];
  if (traffic > 800) req.nic = 10000;
  return { req, traffic };
}

/** Hourly pay for a requirement. */
export function payFor(req: Req, traffic: number, sla: number, rep: number, refPrice: number): number {
  const diskVal = req.tier === 3 ? 2.2 : req.tier === 2 ? 1.2 : 0.35;
  let v = (req.cores ?? 0) * 1.1 + (req.ram ?? 0) * 0.12 + (req.tb ?? 0) * diskVal + traffic * 0.02;
  if (req.tol) v += 3;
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
  const svc = force?.svc ?? pick(s, svcs.length ? svcs : (['web'] as CustSvc[]));
  const top = maxTier(s);
  let tier = force?.tier ?? Math.max(1, top - Math.floor(rnd(s) * rnd(s) * 3));
  let r = reqFor(svc, tier);
  let ref = referenceBuild(r.req, s.research.done);
  while (!ref && tier > 1) {
    tier--;
    r = reqFor(svc, tier);
    ref = referenceBuild(r.req, s.research.done);
  }
  const slas = svc === 'backup' ? [0.99] : SLA_BY_TIER[tier - 1];
  const sla = pick(s, slas);
  if (svc !== 'storage' && svc !== 'backup' && tier >= 2 && rnd(s) < 0.2) r.req.os = 'windows';
  const pay = payFor(r.req, r.traffic, sla, s.rep, ref?.price ?? 600) * (0.92 + rnd(s) * 0.2);
  const offer: Offer = {
    id,
    cust: pick(s, NAME_A) + ' ' + pick(s, NAME_B[svc]),
    req: r.req,
    sla,
    pay: Math.round(pay),
    days: 2 + Math.floor(rnd(s) * (3 + tier)),
    traffic: r.traffic,
    exp: s.time + 420 + Math.floor(rnd(s) * 240),
    tier,
  };
  // With a second data center, some larger customers want their service in both cities at once.
  if (!force && s.rooms.dc2?.owned && s.infra.fiber > 0 && tier >= 3 && svc !== 'backup' && rnd(s) < 0.3) {
    offer.geo = true;
    offer.sla = Math.max(sla, 0.999);
    offer.pay = Math.round(payFor(r.req, r.traffic, offer.sla, s.rep, ref?.price ?? 600) * GEO_PAY * (0.92 + rnd(s) * 0.2));
  }
  // From version 5 on, the own AI negotiates for the data center.
  if ((s.ai?.ver ?? 0) >= 5) offer.pay = Math.round(offer.pay * C.AI_PAY);
  // An efficient data center (green label from yesterday) wins customers that pay a little more.
  if (s.energy?.green) offer.pay = Math.round(offer.pay * C.GREEN_PAY);
  return offer;
}
