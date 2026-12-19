// The spot market: idle cores and graphics cards are rented out by the hour at a price that moves during the day.
import { serverDraw, specs } from './build';
import { calmOpen } from './calm';
import { C } from './catalog';
import type { Req, Server, SimState } from './types';

/** The spot market is open in endless mode and in the career from stage 6. */
export function spotOpen(s: SimState): boolean {
  return (s.mode === 'endless' && calmOpen(s, 'late')) || (s.mode === 'career' && s.stage >= C.SPOT_STAGE);
}

/** Where the price tends to at a time of day: cheap at night, dear in the afternoon. */
export function spotBase(time: number): number {
  const h = (time / 60) % 24;
  return 1 + 0.35 * Math.sin(((h - 8) / 24) * 2 * Math.PI);
}

/** A server that may rent out its idle capacity: running, reachable, set up, and not busy with the own AI. */
export function spotEligible(sv: Server): boolean {
  return sv.pw === 'on' && sv.online && sv.hasPw && !sv.lost && !sv.enc && !!sv.os && !sv.job && sv.svc !== 'train' && sv.svc !== 'infer';
}

/** Idle capacity of a server next to its contracts, and what renting it out pays and costs per hour. */
export function spotOffer(s: SimState, sv: Server, reqs: Req[], eff: number): { cores: number; gpus: number; inc: number; cost: number; share: number } {
  const sp = specs(sv);
  const cores = Math.max(0, sp.cores - reqs.reduce((a, r) => a + (r.cores ?? 0), 0));
  const gpus = Math.max(0, sp.gpus - reqs.reduce((a, r) => a + (r.gpus ?? 0), 0));
  const vram = sp.gpus ? (sp.vram / sp.gpus) * gpus : 0;
  const inc = (cores * C.SPOT_CORE + vram * C.SPOT_VRAM) * s.spot.mult;
  // Renting out makes the server work: the extra electricity is what it costs.
  const share = sp.cores + sp.gpus ? (cores + gpus * 4) / (sp.cores + sp.gpus * 4) : 0;
  const busy = reqs.length ? 1 : 0.2;
  const extraW = Math.max(0, serverDraw(sv, Math.min(1, busy + 0.8 * share), eff) - serverDraw(sv, busy, eff));
  const cost = (extraW / 1000) * s.energy.price;
  return { cores, gpus, inc, cost, share };
}
