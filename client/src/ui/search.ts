// The quick search: everything there is in this game, in one list that answers while one types. Choosing something opens
// the real page, scrolled to the right place.
import { cargoOpen, museumReady, CHALLENGES, FURN, PART_LIST, RESEARCH, SHIP, STAFF, brandOpen, moonOpen, paperOn, shipOpen, spaceOpen, stormOpen, type PartKind, type SimState } from '@dcs/shared';
import { partName, rackLabel } from '../actions';
import { audio } from '../audio';
import { btn, h, isTouch } from '../dom';
import { t } from '../i18n';
import { find, recent, remember, type Hit } from '../search';
import { showGroup } from './furn';
import { openTopics, setHelpFocus } from './help';
import { icon } from './icons';
import { openSettings } from './menu';
import { TAB_ICON, groupName, mgmtGroups, shopAt } from './mgmt';
import { openRetro } from './retro';
import type { UI } from './ui';

export interface Found extends Hit { run: () => void }
/** Windows people like and easily miss: shown before anything is typed. */
const NICE = ['city', 'chron', 'cat', 'photo', 'rest', 'deco', 'paper', 'retro', 'brand'];
const SETS = ['music', 'sound', 'lang', 'zoom', 'life', 'tale', 'decisions', 'quiet', 'name', 'fps'];
const KIND_ICON: Partial<Record<PartKind, string>> = { cpu: 'chip', gpu: 'chip', case: 'rack', psu: 'power', nic: 'net' };

/** Brings something into view that has just been opened, and lets it light up once. `click`: it opens on a click. */
function spot(sel: string, click = false, tries = 14) {
  const el = document.querySelector<HTMLElement>(sel); if (!el) { if (tries > 0) setTimeout(() => spot(sel, click, tries - 1), 40); return; }
  if (click) { el.click(); setTimeout(() => spot(sel, false, 4), 60); return; } el.scrollIntoView({ block: 'center' }); el.animate?.([{ boxShadow: 'inset 0 0 0 0.25rem #facc15' }, { boxShadow: 'inset 0 0 0 0.25rem #facc15', offset: 0.6 }, { boxShadow: 'inset 0 0 0 0.25rem rgba(250,204,21,0)' }], { duration: 1600 });
}

/** Everything one can get to at this moment. */
export function searchIndex(ui: UI, s: SimState, coop: boolean): Found[] {
  const o: Found[] = [], tablet = t('mg.title'), add = (id: string, text: string, path: string, ic: string, run: () => void, words = '', w = 0) => { o.push({ id, text, path, icon: ic, run, words, w }); }, win = (id: string, ic: string, run: () => void, on: unknown = true, text = t('se.w.' + id), path = t('se.window')) => { if (on) add(id, text, path, ic, run, t('se.k.' + id), 9); };
  const pages = new Set<string>(); for (const g of mgmtGroups(s, coop)) for (const id of g) { pages.add(id); add(id, t('mg.tab.' + id), tablet + (g.length > 1 ? ' → ' + groupName(id) : ''), TAB_ICON[id], () => ui.openMgmt(id), t('se.k.' + id), 12); }
  const free = paperOn(s), again = () => ui.close();
  win('map', 'map', () => ui.openTravel(), s.mode !== 'tutorial'); win('city', 'home', () => ui.openCity(again), free); win('museum', 'home', () => ui.openMuseum(again), !!s.museum || museumReady(s)); win('cargo', 'map', () => ui.openCargo(again), !!s.cargo || cargoOpen(s)); win('night', 'light', () => ui.openNight(), free); win('chron', 'book', () => ui.openChron(again), !!s.chron); win('cat', 'heart', () => ui.openCat(), free); win('brand', 'rack', () => ui.openBrand(), brandOpen(s)); win('auction', 'medal', () => ui.openAuction(), s.auction?.cur && s.auction.cur.ph !== 'done');
  win('ship', 'map', () => ui.openShip(again), s.rooms[SHIP]?.owned || shipOpen(s)); win('moon', 'moon', () => ui.openMoon(again), moonOpen(s)); win('space', 'moon', () => ui.openSpace(again), spaceOpen(s)); win('storm', 'warn', () => ui.openStorm(), stormOpen(s)); win('photo', 'camera', () => ui.openPhoto(), s.mode !== 'tutorial'); win('rest', 'moon', () => ui.openRest(), s.mode !== 'tutorial'); win('retro', 'time', () => openRetro(ui, again), s.mode !== 'tutorial'); win('pause', 'pause', () => ui.openPause()); win('news', 'news', () => ui.openNews(again), true, t('nw.title')); win('settings', 'gear', () => openSettings(ui, again), true, t('menu.settings'));
  for (const r of STAFF) if (s.staff[r.id]) add('crew-' + r.id, t('tale.who.' + { tech: 'mara', sales: 'luca', buy: 'nina', res: 'jonas' }[r.id]), t('staff.' + r.id), 'badge', () => ui.openCrew(r.id, again), t('staff.' + r.id), 6);
  for (const c of Object.values(s.contracts)) add('ct-' + c.id, c.cust, t('mg.tab.cust') + ' · ' + t('svc.' + c.req.svc), 'team', () => { ui.openMgmt('cust'); spot(`[data-id="ct-${c.id}"]`, true); }, t('svc.' + c.req.svc), 4);
  for (const v of Object.values(s.servers)) add('sv-' + v.id, v.name, t('mg.tab.srv') + (v.loc.t === 'rack' ? ' · ' + rackLabel(v.loc.rack) : ''), 'server', () => ui.openServer(v.id), t('mg.tab.srv'), 3);
  for (const p of PART_LIST) add('pt-' + p.id, partName(p.id), t('mg.tab.shop') + ' → ' + t('kind.' + p.kind), KIND_ICON[p.kind] ?? 'shop', () => { shopAt(p.kind); ui.openMgmt('shop'); spot(`[data-id="shop-${p.id}"]`); }, t('kind.' + p.kind), 1);
  if (pages.has('research')) for (const n of RESEARCH) add('rs-' + n.id, t('res.' + n.id), t('mg.tab.research'), 'research', () => { ui.openMgmt('research'); spot(`[data-id="rn-${n.id}"]`); }, '', 2);
  if (pages.has('deco')) for (const f of FURN) if (!f.gift || s.auction.free[f.id]) add('fu-' + f.id, t('fu.' + f.id), t('mg.tab.deco') + ' → ' + t('fu.g.' + f.group), 'home', () => { showGroup(f.group); ui.openMgmt('deco'); spot(`[data-id="fu-${f.id}"]`); }, t('fu.g.' + f.group), 1);
  if (pages.has('chal')) for (const c of CHALLENGES) add('ch-' + c.id, t('ch.' + c.id), t('mg.tab.chal'), 'flag', () => { ui.openMgmt('chal'); spot(`[data-id="ch-${c.id}"]`); }, '', 0);
  for (const id of openTopics(s)) add('hl-' + id, t('hl.' + id), t('mg.tab.help'), 'info', () => { setHelpFocus(id); ui.openMgmt('help'); }, t('hld.' + id), 0);
  for (const x of SETS) add('st-' + x, t('set.' + x), t('menu.settings'), 'gear', () => openSettings(ui, again), t('menu.settings'), 0);
  return o;
}

export function openSearch(ui: UI) {
  const ses = ui.game.session; if (!ses) return; const all = searchIndex(ui, ses.state, !!ses.code), by = new Map(all.map((x) => [x.id, x])); let q = '', at = 0;
  const day = Math.floor(Date.now() / 864e5), nice = NICE.filter((id) => by.has(id)), last = recent().map((id) => by.get(id)).filter((x): x is Found => !!x), ideas = nice.map((id, i) => ({ id, k: (i * 7 + day * 3) % 11 })).sort((a, b) => a.k - b.k).map((x) => by.get(x.id)!).filter((x) => !last.includes(x)).slice(0, 4);
  const list = () => (q.trim() ? find(all, q) : [...last, ...ideas]);
  const pick = (x: Found | undefined) => { if (!x) return; remember(x.id); audio.play('click', 0.4); ui.close(); x.run(); };
  const row = (x: Found, i: number) => h('button', { class: 'se-row' + (i === at ? ' on' : ''), 'data-id': 'se-' + i, 'data-hit': x.id, onclick: () => pick(list()[i]) }, icon(x.icon), h('b', { class: 'grow' }, x.text), h('span', { class: 'small dim' }, x.path));
  const key = (e: KeyboardEvent) => {
    if (ui.open !== 'search') return; const n = list().length; if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); if (n) at = (at + (e.code === 'ArrowDown' ? 1 : n - 1)) % n; ui.renderNow(); document.querySelector(`[data-id="se-${at}"]`)?.scrollIntoView({ block: 'nearest' }); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); pick(list()[at]); } else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ui.close(); }
  };
  ui.show({
    id: 'search', title: t('se.title'), icon: 'lens', cls: 'search', onClose: () => removeEventListener('keydown', key, true),
    render: (body) => {
      const l = list(); at = Math.max(0, Math.min(at, l.length - 1));
      body.append(h('div', { class: 'row se-in' }, h('input', { type: 'text', class: 'se-q', 'data-id': 'se-q', value: q, maxLength: 40, placeholder: t('se.hint'), autocomplete: 'off', spellcheck: false, oninput: (e: Event) => { q = (e.target as HTMLInputElement).value; at = 0; ui.renderNow(); } }), q ? btn(icon('x'), () => { q = ''; const f = document.querySelector<HTMLInputElement>('[data-id="se-q"]'); if (f) { f.value = ''; f.focus(); } ui.renderNow(); }, { cls: 'small ghost', id: 'se-clear', title: t('se.clear') }) : null));
      if (q.trim()) body.append(l.length ? h('div', { class: 'se-list', 'data-id': 'se-list' }, l.map(row)) : h('p', { class: 'dim', 'data-id': 'se-none' }, t('se.none')));
      else { if (last.length) body.append(h('h3', null, t('se.last')), h('div', { class: 'se-list' }, last.map(row))); if (ideas.length) body.append(h('h3', null, t('se.ideas')), h('div', { class: 'se-list', 'data-id': 'se-ideas' }, ideas.map((x, i) => row(x, last.length + i)))); }
      if (!isTouch()) body.append(h('p', { class: 'small dim' }, t('se.keys')));
    },
  });
  addEventListener('keydown', key, true); document.querySelector<HTMLInputElement>('[data-id="se-q"]')?.focus(); ui.game.report.mark('search');
}
