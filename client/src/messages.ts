// Which messages of the simulation pop up and which only go to the log. The rule: a message has to ask for something or
// be worth a smile. What the player can see anyway, what looks after itself, and what is routine in a big data center
// stays in the log on the tablet.
import type { SimState } from '@dcs/shared';

/** Warnings that do not stop the time-lapse: the robots swap worn parts by themselves, and some are only news. */
const HW_WARN = new Set(['i.diskWarn', 'i.psuWarn', 'i.fanWarn', 'i.gpuWarn']);
const NEWS_WARN = new Set(['t.greenOff', 't.restockMoney', 't.cancelled', 't.tenderLate', 't.rival.price']);
/** Messages that tell nothing new or ask for nothing. The decision card shows itself, a card that runs out unanswered
 *  costs nothing, a part swapped in time needs no applause, a storm the shield will catch is no news, and so on. */
export const LOG_ONLY = new Set(['t.decNew', 't.decGone', 'i.avoided', 't.revAvg', 't.mailRenewed', 't.rival.expand', 't.rival.ad', 't.restocked', 't.arrived', 't.stormPassed', 't.coolServiced', 't.jobNew', 't.qOffer', 't.rival.priceNo',
  'i.flareWarn2', 'i.meteorWarn2',
  // The storm has a card of its own; what is new comes with a note (or is announced twice otherwise); maintenance done in time.
  't.stormWarn', 't.rival.hello', 't.dailyOpen', 't.chalOpen', 't.spotOpen', 'i.coolAvoided']);
/** Good news. Several within a few seconds share one message, a line each: a new level often brings a badge, a prize and
 *  a title at the same moment. */
export const CHEER = new Set(['ach', 'badge', 'stage', 'record', 't.dailyDone', 't.dailyAll', 't.chalDone', 't.newTitle', 't.storyDone', 't.rival.passed', 't.greenOn', 't.crewUp', 't.cosy', 't.completed', 't.researchDone']);
/** What pops up on a service call. */
const CALL_POP = new Set(['t.swapped', 't.rebuilt', 't.restored', 't.wiped', 't.pduOver', 't.pduTrip', 't.coolRepair', 't.coolFixed']);
/** From this many customers on the everyday things look after themselves. */
const BIG = 8;

/** Routine at this point of the game: a finished contract among many, a worn part that robots will swap with spares the
 *  automatic restock keeps in store, a danger that the own protection catches, the daily rhythm of the moon base. */
export function routine(key: string, s?: SimState): boolean {
  if (!s) return false;
  // At a customer's the room does not say what is wrong with it; only what follows from one's own work does.
  // (And why something did not work.)
  if (s.call) return !CALL_POP.has(key) && !key.startsWith('r.');
  // In a storm watch the fault itself comes seconds after its warning.
  if (s.watch && (HW_WARN.has(key) || ['i.outageOver', 'i.outageOverHurt', 'i.upsSmall', 'i.upsNone', 't.upsEmpty'].includes(key))) return true;
  const big = () => Object.values(s.contracts).filter((c) => c.up).length >= BIG;
  switch (key) {
    case 't.completed': case 't.autoAssigned': case 't.robotSwapped': case 't.dailyDone': case 't.rebuilt': case 't.greenOn': return big();
    // One waits for the first parcel; with others still on the ramp there is nothing new to do.
    case 't.delivered': return big() || Object.values(s.items).filter((i) => i.kind === 'crate' && i.loc.t === 'ramp').length > 1;
    // Whoever has just chosen knows it; in a room the others want to know.
    case 't.decYes': case 't.decNo': return Object.keys(s.players).length < 2;
    case 'i.ransomWarn': return s.security.sub;
    case 'i.ddosWarn': return s.infra.ddosSub;
    case 't.moonSleep': case 't.moonNight': return s.moon.step >= 4;
    case 't.moonLaunch': case 't.moonCargo': return s.moon.auto;
    case 't.shipOff': case 't.shipIn': case 't.shipWish': return s.ship.auto;
    default: return HW_WARN.has(key) && Object.keys(s.robots ?? {}).length > 0 && !!s.restock?.on;
  }
}
/** Confirmations of what one just did in the tablet: with the tablet open, the list shows it already. */
const TABLET_DONE = new Set(['t.accepted', 't.assigned', 't.ordered', 't.spaceGo', 't.spaceWait']);

/** Does this message pop up? (All of them are in the log.) */
export const popsUp = (key: string, s: SimState | undefined, tablet: boolean) => !LOG_ONLY.has(key) && !routine(key, s) && !(TABLET_DONE.has(key) && tablet);
/** Warnings that are no reason to stop the time-lapse. */
export const calmWarn = (key: string, s?: SimState) => NEWS_WARN.has(key) || LOG_ONLY.has(key) || routine(key, s) || (HW_WARN.has(key) && !!s && Object.keys(s.robots ?? {}).length > 0);
