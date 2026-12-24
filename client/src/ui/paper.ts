// The Serverpost in the tablet: the latest issue as a printed page with a photo of the player's own rooms, the choice of
// the front page while it is open, and the earlier issues.
import { C, MARS, MOON, PAPER_KINDS, PAPER_LEADS, ROOMS, SHIP, crewWho, paperRun, seasonOf, type PaperIssue, type PaperStory, type SimState, type SiteId, type StaffRole } from '@dcs/shared';
import { earn } from '../badges';
import { btn, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { wx, wy } from '../pix/geo';
import { groupOf, shoot, type PhotoSet } from '../pix/photo';
import type { UI } from './ui';

/** What a story mentions, in the reader's language. */
function words(x: PaperStory): Record<string, string | number> {
  const p: Record<string, string | number> = { ...x.p };
  if (p.r !== undefined) p.r = t('room.' + p.r);
  if (p.s !== undefined) p.s = t('site.' + p.s);
  if (p.w !== undefined) p.w = t('tale.who.' + crewWho(p.w as StaffRole));
  if (p.f !== undefined) p.f = t('fu.' + p.f);
  if (x.k === 'rich') p.n = fmtMoney(Number(p.n));
  return p;
}
export const paperHead = (x?: PaperStory) => (x ? t(`np.h.${x.k}${x.k === 'award' ? '.' + x.p?.m : x.v === undefined ? '' : '.' + x.v}`, words(x)) : t('np.name'));
const story = (x: PaperStory) => t(`np.b.${x.k}${x.v === undefined ? '' : '.' + x.v}`, words(x));

/** A photo for the front page, taken where the story happened: black and white, as newspapers were. */
const pics = new Map<string, string>();
function picture(ui: UI, s: SimState, is: PaperIssue, x: PaperStory): string {
  const key = [s.nid && ui.game.session?.meta.gid, is.no, x.k].join('/'); let url = pics.get(key); if (url) return url;
  const owned = ROOMS.filter((r) => s.rooms[r.id]?.owned), at = x.k === 'moon' ? MOON : x.k === 'ship' ? SHIP : x.k === 'mars' ? MARS : x.k === 'site' ? (x.p!.s as SiteId) : 'hq';
  // Unless the story names a room: where most racks stand.
  const racks = (r: (typeof ROOMS)[number]) => Object.values(s.racks).filter((x) => x.room === r.id).length;
  const office = ['staff', 'cosy', 'furn', 'coffee', 'award', 'stage', 'rich'].includes(x.k), rooms = owned.filter((r) => r.site === at), room = rooms.find((r) => r.id === x.p?.r) ?? (office ? rooms.find((r) => r.office) : undefined) ?? [...rooms].sort((a, b) => racks(b) - racks(a))[0] ?? ROOMS[0];
  const cx = (room.x0 + room.x1) / 2, cz = (room.z0 + room.z1) / 2, me = s.players[ui.game.session!.me], people = office || x.k === 'five' || x.k === 'ahead', o: PhotoSet = { site: room.site, shape: 'wide', zoom: x.k === 'cat' ? 0 : 2, cat: x.k === 'cat', cx: wx(cx), cy: wy(cz) - 8, light: 'day', filter: 'mono', frame: 'none', title: '', group: people && at === 'hq' && groupOf(s).length > 0, me: { x: cx, z: cz + (x.k === 'cat' ? -0.3 : 0.4), facing: 'down', pose: x.k === 'award' || x.k === 'ahead' || x.k === 'rich' ? 'cheer' : 'wave', bubble: '', on: people } };
  try { url = shoot(ui.game.gfx, s, { col: me?.col ?? 0, look: me?.look }, o, 1, { title: '', greet: '', date: '' }).toDataURL('image/png'); } catch { return ''; }
  if (pics.size > 24) pics.clear();
  pics.set(key, url); return url;
}

let open = 0;
const KEY = 'dcs.paper';
export function paperTab(ui: UI, body: HTMLElement, s: SimState) {
  const p = s.paper, is = p.issues.find((x) => x.no === open) ?? p.issues[0], send = ui.game.session!.send.bind(ui.game.session);
  if (!is) { body.append(h('p', { class: 'dim' }, t('np.none'))); return; }
  if (p.read < p.no && is.no === p.no) send({ c: 'paper', a: 'read' });
  const lead = is.st[is.lead ?? 0], rest = is.st.filter((x) => x !== lead), pick = is.lead === null && is.no === p.no;
  const choose = (i: number) => { send({ c: 'paper', a: 'lead', i }); let n = 1; try { n = (Number(localStorage.getItem(KEY)) || 0) + 1; localStorage.setItem(KEY, String(n)); } catch { /* not counted then */ } if (n >= 5) earn(ui, 'paper', s); ui.renderNow(); };
  if (pick) body.append(h('div', { class: 'card', 'data-id': 'np-choose' }, h('b', null, t('np.choose')), h('div', { class: 'row wrap' }, is.st.slice(0, PAPER_LEADS).map((x, i) => btn([paperHead(x), h('span', { class: 'small np-fx' }, t('np.fx.' + PAPER_KINDS[x.k].tone))], () => choose(i), { cls: 'np-pick', id: 'np-lead-' + i })))));
  const src = picture(ui, s, is, lead), item = (title: string, ...kids: (Node | string)[]) => h('div', { class: 'np-item' }, h('h5', null, title), ...kids.map((k) => (typeof k === 'string' ? h('p', null, k) : k)));
  body.append(h('article', { class: 'np', 'data-id': 'np' },
    h('header', null, h('div', { class: 'np-name' }, t('np.name')), h('div', { class: 'np-sub' }, t('np.sub')), h('div', { class: 'np-line' }, t('np.line', { n: is.no, d: Math.floor(is.t / C.DAY) + 1, s: t('season.' + seasonOf(is.t)), a: paperRun(s, is.no) }))),
    h('section', { class: 'np-lead' }, h('h4', { 'data-id': 'np-head' }, paperHead(lead)), h('div', { class: 'np-cols' }, src ? h('figure', null, h('img', { src, alt: '' }), h('figcaption', null, t('np.pic'))) : null, h('p', null, story(lead)))),
    h('section', { class: 'np-more' }, rest.map((x) => item(paperHead(x), story(x)))),
    h('section', { class: 'np-more' }, item(t('np.wx'), t('np.wx.' + is.wx, { t: Math.round(is.temp) })), item(t('np.num'), t('np.num.' + is.num)), item(t('np.hor'), t('np.hor.' + is.hor))),
    h('section', { class: 'np-more' }, item(t('np.ads'), ...is.ad.map((i) => h('p', { class: 'np-ad' }, t('np.ad.' + i)))), item(t('np.let'), t('np.let.' + is.let)))));
  if (p.issues.length > 1) body.append(h('div', { class: 'row chips', 'data-id': 'np-old' }, h('span', { class: 'small dim' }, t('np.old')), p.issues.map((x) => h('button', { class: 'chip' + (x === is ? ' on' : ''), onclick: () => { open = x.no; ui.renderNow(); } }, t('np.issue', { n: x.no })))));
}
/** A new issue lies on top. */
export const freshPaper = () => { open = 0; };
