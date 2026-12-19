// Quantum computers: a machine on a rack place that has to be cooled to near absolute zero, then works through
// research institutes' jobs on its own. It needs steady power (a cut without UPS warms it up) and a cool room.
import { C } from './catalog';
import { pick, rnd } from './gen';
import { ROOM, rackDef, rackSite } from './world';
import type { QJob, Qpu, SimState, SiteId } from './types';

/** Is a rack place free: no rack and no quantum computer on it? */
export const slotFree = (s: SimState, id: string) => !s.racks[id] && !s.qpus?.[id];

/** How well a quantum computer computes in a room of this temperature: fully up to 25 °C, a third at 32 °C. */
export function qpuQuality(temp: number): number {
  if (temp <= C.QPU_TEMP_OK) return 1;
  if (temp >= C.QPU_TEMP_BAD) return 0.3;
  return Math.round((1 - (0.7 * (temp - C.QPU_TEMP_OK)) / (C.QPU_TEMP_BAD - C.QPU_TEMP_OK)) * 100) / 100;
}

export const qpuSite = (q: Qpu): SiteId => rackSite(q.id);
export const qpuOnCampus = (q: Qpu) => !!ROOM[rackDef(q.id)?.room ?? '']?.campus;

const INSTITUTES = ['Quantenlabor', 'Materialforschung', 'Pharma-Forschung', 'Kryptografie-Zentrum', 'Klimamodell-Gruppe', 'Logistik-Optimierung', 'Finanzmathematik', 'Teilchenphysik',
  'Batterieforschung', 'Verkehrsplanung', 'Astrophysik', 'Proteinfaltung'];
const CITIES = ['Zürich', 'Basel', 'Bern', 'Lausanne', 'Genf', 'Lugano', 'St. Gallen', 'Luzern', 'Winterthur', 'Chur', 'Neuenburg', 'Thun', 'Freiburg', 'Sitten'];

/** A job offer from a research institute: minutes of computing at full quality, and what it pays. */
export function makeQJob(s: SimState, id: string): QJob {
  const need = Math.round(180 + rnd(s) * 360);
  const pay = Math.round((need * C.QPU_PAY * (0.9 + rnd(s) * 0.3)) / 100) * 100;
  return { id, cust: pick(s, INSTITUTES) + ' ' + pick(s, CITIES), need, done: 0, pay, exp: s.time + C.DAY / 2 };
}

/** Minutes of work still waiting in the queue. */
export const qQueued = (s: SimState) => s.quantum.jobs.reduce((a, j) => a + j.need - j.done, 0);
