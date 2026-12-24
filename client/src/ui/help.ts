// The handbook in the tablet: every system of the game in a few sentences, shown once it is available.
// A short notice tells the player when something new opens up, with a link to its entry.
import { brandOpen, marsOpen, spaceOpen, C, calmOpen, RESEARCH_BY_ID, REMOTE, awardsOpen, megaOpen, moonOpen, ringOpen, shipOpen, stormOpen, teamOnline, servicesUnlocked, challengesOpen, dailyOpen, decisionsOpen, roomUnlocked, siteOwned, spotOpen, storyOpen, STORIES, SITE_IDS, type SimState } from '@dcs/shared';
import { toki } from '../toki';
import { h } from '../dom';
import { t } from '../i18n';

const career = (s: SimState) => s.mode === 'career';
/** A calm endless game opens the handbook like the game: early entries at once, the rest with the calm steps. */
const calmEndless = (s: SimState) => s.mode === 'endless' && !!s.calm;
const stageAt = (s: SimState, n: number) => (s.mode === 'endless' && (!s.calm || n <= 2 || calmOpen(s, n <= 6 ? 'events' : 'late'))) || (career(s) && s.stage >= n);
const research = (s: SimState, id: string) => s.research.done.includes(id) || (s.mode === 'endless' && !s.calm) || (career(s) && (RESEARCH_BY_ID[id]?.stage ?? 99) <= s.stage);
/** Far sites and the special rooms: in a calm endless game with the last step. */
const lateOk = (s: SimState) => !calmEndless(s) || calmOpen(s, 'late');
const notTutorial = (s: SimState) => s.mode !== 'tutorial';

/** Entries in the order of a growing data center; `open` says when an entry becomes interesting. */
export const TOPICS: { id: string; open: (s: SimState) => boolean }[] = [
  { id: 'build', open: () => true },
  { id: 'rack', open: () => true },
  { id: 'raid', open: () => true },
  { id: 'contracts', open: () => true },
  { id: 'cooling', open: () => true },
  { id: 'power', open: () => true },
  { id: 'network', open: () => true },
  { id: 'research', open: () => true },
  { id: 'search', open: (s) => s.mode !== 'tutorial' },
  { id: 'speed', open: (s) => s.mode !== 'tutorial' },
  { id: 'log', open: (s) => s.mode !== 'tutorial' },
  { id: 'calm', open: (s) => s.mode === 'endless' && !!s.calm },
  { id: 'decisions', open: (s) => decisionsOpen(s) },
  { id: 'award', open: (s) => awardsOpen(s) },
  { id: 'mega', open: (s) => megaOpen(s) && s.rate >= 2000 },
  { id: 'rival', open: (s) => !!s.rival },
  { id: 'bank', open: (s) => servicesUnlocked(s).includes('bank') },
  { id: 'weather', open: (s) => servicesUnlocked(s).includes('weather') },
  { id: 'reviews', open: (s) => s.revN > 0 },
  { id: 'share', open: (s) => s.mode !== 'tutorial' && toki.inToki() },
  { id: 'faults', open: (s) => stageAt(s, 2) },
  { id: 'rooms', open: (s) => roomUnlocked(s, 'roomA') },
  { id: 'market', open: notTutorial },
  { id: 'company', open: notTutorial },
  { id: 'offline', open: notTutorial },
  { id: 'auto', open: notTutorial },
  { id: 'restock', open: (s) => notTutorial(s) && Object.keys(s.servers).length > 2 },
  { id: 'daily', open: (s) => dailyOpen(s) },
  { id: 'stories', open: (s) => notTutorial(s) && STORIES.some((d) => storyOpen(s, d)) },
  { id: 'fair', open: (s) => stageAt(s, C.FAIR_STAGE) },
  { id: 'energy', open: (s) => research(s, 'energy') },
  { id: 'furn', open: (s) => s.mode !== 'tutorial' },
  { id: 'photo', open: (s) => s.mode !== 'tutorial' },
  { id: 'auction', open: (s) => s.auction.won > 0 || !!s.auction.cur },
  { id: 'brand', open: brandOpen },
  { id: 'book', open: (s) => !!s.tale?.done.includes('b2') },
  { id: 'cat', open: (s) => s.cat.all > 0 },
  { id: 'finds', open: (s) => s.finds.got.length > 0 || !!s.finds.cur },
  { id: 'paper', open: (s) => s.paper.no > 0 },
  { id: 'office', open: (s) => lateOk(s) && roomUnlocked(s, 'office') },
  { id: 'events', open: (s) => (s.mode === 'endless' ? calmOpen(s, 'events') : stageAt(s, C.EVENT_STAGE)) },
  { id: 'spot', open: (s) => spotOpen(s) },
  { id: 'tenders', open: (s) => (s.mode === 'endless' ? calmOpen(s, 'events') : stageAt(s, C.TENDER_STAGE)) },
  { id: 'plant', open: (s) => stageAt(s, C.PLANT_STAGE) },
  { id: 'security', open: (s) => stageAt(s, 8) },
  { id: 'sites', open: (s) => lateOk(s) && REMOTE.some((r) => roomUnlocked(s, r as never)) },
  { id: 'ai', open: (s) => research(s, 'gpu') },
  { id: 'gpucloud', open: (s) => research(s, 'gpu') },
  { id: 'robots', open: (s) => research(s, 'robots') },
  { id: 'challenges', open: (s) => challengesOpen(s) },
  { id: 'airack', open: (s) => research(s, 'liquid') },
  { id: 'quantum', open: (s) => research(s, 'quantum') },
  { id: 'water', open: (s) => lateOk(s) && roomUnlocked(s, 'see') },
  { id: 'campus', open: (s) => lateOk(s) && roomUnlocked(s, 'campus') },
  { id: 'watch', open: (s) => !!s.watch },
  { id: 'calls', open: (s) => !!s.call || ringOpen(s) },
  { id: 'ship', open: (s) => lateOk(s) && shipOpen(s) },
  { id: 'teamjobs', open: (s) => teamOnline(s).length >= 2 || s.team.n > 0 },
  { id: 'storm', open: (s) => stormOpen(s) },
  { id: 'moon', open: (s) => lateOk(s) && moonOpen(s) },
  { id: 'space', open: (s) => lateOk(s) && spaceOpen(s) },
  { id: 'mars', open: (s) => !!s.rooms.mars.owned || (lateOk(s) && marsOpen(s)) },
  { id: 'map', open: (s) => SITE_IDS.filter((id) => siteOwned(s, id)).length > 1 },
];

export const openTopics = (s: SimState) => TOPICS.filter((x) => x.open(s)).map((x) => x.id);

/** Which entry the handbook should open at (set by a notice), read once. */
let focus = '';
export const setHelpFocus = (id: string) => { focus = id; };

/** The handbook page of the tablet. */
export function helpTab(body: HTMLElement, s: SimState, expanded: Set<string>, rerender: () => void) {
  body.appendChild(h('p', { class: 'small dim' }, t('hl.intro')));
  const open = new Set(openTopics(s));
  if (focus) { expanded.add(focus); }
  let target: HTMLElement | null = null;
  for (const x of TOPICS) {
    const ok = open.has(x.id), on = ok && expanded.has(x.id);
    const card = h('div', { class: 'card help' + (on ? ' sel' : '') + (ok ? '' : ' off'), 'data-id': 'help-' + x.id },
      h('div', { class: 'row spread', style: ok ? 'cursor:pointer' : '', onclick: ok ? () => { if (expanded.has(x.id)) expanded.delete(x.id); else expanded.add(x.id); rerender(); } : null },
        h('h4', null, (on ? '▾ ' : '▸ ') + t('hl.' + x.id)), ok ? null : h('span', { class: 'small dim' }, t('hl.later'))),
      on ? h('p', { class: 'small' }, t('hld.' + x.id)) : null);
    if (x.id === focus) target = card;
    body.appendChild(card);
  }
  if (target) { const el = target; setTimeout(() => el.scrollIntoView({ block: 'center' }), 0); }
  focus = '';
}
