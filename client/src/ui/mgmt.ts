// The management tablet (Tab) and the shop terminal: overview, contracts, shop, research, expansion, finances, career.
import { cargoCard } from './cargo';
import { trekOf } from '../trek';
import { followContract } from './trek';
import { castPanel } from './forecast';
import { JUNK_PAY, bookDone, roomRent, findsOn, paperOn,
  ringOpen, upsShare, MARS, MARS_PAY, marsOpen, SHIP, shipPay, portFee, TEAM_KINDS, TEAM_LEVELS, TEAM_PAY, teamKinds, teamLevel, teamOpen, siteAt, type RoomId, STORM_LEN, stormOpen, MOON, moonShown, sitePrice, AI_VERSIONS, awardsOpen, megaOpen, uplinkMbps, BATTERY_LEVELS, C, COOL_LEVELS, SOLAR_LEVELS, seasonOf, FIBER2, FIBER_LEVELS, LAST_STAGE, aiVersion, PARTS, PART_LIST, RESEARCH, ROOM, ROOMS, STAGES, UPLINK_LEVELS, UPS_LEVELS, availability, goalProgress, maxLoan, rackId, raidState,
  AI_SERVICES, CHALLENGES, isSpare, HYDRO_LEVELS, REMOTE, SERVICES, SITE_CLIMATE, osSupports, STAFF, STORIES, TITLES, WIND_LEVELS, titleOf, windNow, STORY_BY_ID, storyBusy, storyOpen, modMul, resFast, megaRes, siteOwned, chalFacts, chalProgress, chalNext, chalSteps, challengesOpen, rackDef, shipping, slotFree, qQueued, cleanHolds, dailyOpen, dailyProgress, spotOpen, fairNow, partPrice, needsServer, referenceBuild, roomUnlocked, siteKind, siteOf, slaBudget, totalLoad, unmetShared, SITE_IDS, SITES, type Cmd, type Contract, type Goal, type PartKind, type Req, type Server, type SimState, type SiteId, ROLES, rolesOn, type PlayerRole,
} from '@dcs/shared';
import { qpuStatus, rackLabel } from '../actions';
import { awardCard, reviewCard, rivalCard } from './award';
import { megaCards } from './mega';
import { btn, fmtClock, fmtDur, fmtMbps, fmtMoney, fmtNum, fmtWatts, h, isTouch } from '../dom';
import { t } from '../i18n';
import { dayProfit, scores } from '../scores';
import { ddosBox, upgradeButton } from './device';
import { invoice } from './offline';
import { lineChart } from './chart';
import { CO_COLORS, PLAYER_COLORS } from '../pix/pal';
import { logoMark } from '../pix/draw';
import { helpTab } from './help';
import { openRetro } from './retro';
import { icon } from './icons';
import { crewTab } from './crew';
import { chronCard } from './chron';
import { cityCard } from './city';
import { furnCatalog } from './furn';
import { paperTab } from './paper';
import { findsTab } from './finds';
import { auctionCard } from './auction';
import { faultList, faultRows } from './incidents';
import { partInfo, partName, specLine } from './parts';
import { reqTags } from './server';
import { bookCard } from './book';
import { brandCard } from './brand';
import type { UI } from './ui';
import { saveSettings, settings } from '../settings';

export type MgmtTab = 'over' | 'jobs' | 'shop' | 'research' | 'build' | 'energy' | 'robots' | 'ai' | 'quantum' | 'staff' | 'money' | 'stats' | 'career' | 'chal' | 'company' | 'log' | 'help' | 'team'
  | 'srv' | 'cust' | 'cal' | 'mega' | 'deco' | 'paper' | 'finds';
/** Colours of the finance chart: checked as a pair for colour-blind readers and for contrast on the dark display. */
const FIN_INCOME = '#338ced', FIN_COST = '#e76624';
const SHOP_KINDS: PartKind[] = ['case', 'mb', 'cpu', 'ram', 'disk', 'psu', 'nic', 'gpu', 'switch', 'fan'];
/** Shop and challenge filters: kept while the game runs, so the tablet opens where it was left. */
/** The next look into the shop begins with this kind of part, those still locked included. */
export const shopAt = (k: PartKind) => { shopKind = k; shopHideLocked = false; };
let shopKind: PartKind | '' = '', shopHideLocked = false, restockOpen = false, chalView: 'open' | 'done' | 'all' = 'open', storyAll = false;
/** The site whose rooms, power, robots and decorations are shown ('new': the ones still to buy); '' follows the player. */
let siteSel: SiteId | 'new' | '' = '';
/** Where that choice was made: in another place, or another game, the tablet follows the player again. */
let siteSelAt = '';
/** Challenges shown at first, and how many more each «show more» adds. */
const CH_PAGE = 12;
/** Up to this many customers are shown as cards, more as a table. */
const CT_CARDS = 9;
/** A row of filter buttons (the selected one lit). */
function chips<T extends string>(id: string, value: T, opts: [T, string][], set: (v: T) => void): HTMLElement {
  return h('div', { class: 'seg', 'data-id': id }, opts.map(([v, label]) => h('button', { class: value === v ? 'on' : '', 'data-id': id + '-' + (v || 'all'), onclick: () => set(v) }, label)));
}

/** Text of a career goal. */
export function goalText(g: Goal): string {
  if (g.k === 'room') return t('goal.room', { room: t('room.' + g.id) });
  if (g.k === 'clean') return t('goal.clean', { n: g.n });
  return t('goal.' + g.k);
}
/** Icon of each page of the tablet. */
export const TAB_ICON: Record<MgmtTab, string> = { over: 'over', jobs: 'jobs', shop: 'shop', research: 'research', build: 'build', energy: 'power', robots: 'robot', ai: 'chip', quantum: 'atom', staff: 'badge', money: 'chart', stats: 'stats', career: 'career', chal: 'medal', company: 'flag', log: 'bell', help: 'info', team: 'team',
  srv: 'server', cust: 'team', cal: 'time', mega: 'build', deco: 'rep', paper: 'news', finds: 'book' };

/** The buttons of the tablet, in the order of their number keys, and the pages behind each: never more than ten buttons,
 *  however much of the game is open. */
export const GROUPS: MgmtTab[][] = [['over', 'srv', 'log'], ['jobs', 'cust', 'cal'], ['shop'], ['research'], ['build', 'energy', 'robots'], ['ai', 'quantum'],
  ['career', 'chal', 'finds'], ['company', 'mega', 'deco', 'staff', 'paper', 'team'], ['money', 'stats'], ['help']];

/** A group with a name of its own; the others are called like their first page. */
const GROUP_NAME: Partial<Record<MgmtTab, string>> = { career: 'mg.grp.goals' };
const groupOf = (id: MgmtTab) => GROUPS.find((g) => g.includes(id))![0];
export const groupName = (id: MgmtTab) => t(GROUP_NAME[groupOf(id)] ?? 'mg.tab.' + id);

/** Is this page there in this game yet? */
function pageOpen(s: SimState, id: MgmtTab, coop: boolean): boolean {
  switch (id) {
    case 'srv': return Object.values(s.servers).some((v) => v.loc.t === 'rack');
    case 'cust': return Object.keys(s.contracts).length > 0;
    case 'cal': return s.mode !== 'tutorial' && (!s.sandbox || s.events.length > 0);
    // Electricity and weather matter once the data center has grown out of the closet.
    case 'energy': return s.mode === 'endless' || (s.mode === 'career' && s.stage >= 4);
    case 'robots': return s.research.done.includes('robots') || Object.keys(s.robots).length > 0;
    case 'ai': return s.research.done.includes('gpu') || s.ai.ver > 0;
    case 'quantum': return s.research.done.includes('quantum') || Object.keys(s.qpus).length > 0;
    case 'staff': return !!s.rooms.office?.owned;
    case 'stats': case 'company': case 'deco': return s.mode !== 'tutorial';
    case 'career': return s.mode === 'career';
    case 'chal': return challengesOpen(s);
    case 'mega': return megaOpen(s);
    case 'finds': return findsOn(s) && (s.finds.got.length > 0 || !!s.finds.cur);
    case 'paper': return paperOn(s) && (s.paper.no > 0 || s.stats.accepted > 0);
    case 'team': return coop;
    default: return true;
  }
}
/** The groups this game has, each with its open pages; the first page names the button. */
export const mgmtGroups = (s: SimState, coop: boolean): MgmtTab[][] => GROUPS.map((g) => g.filter((id) => pageOpen(s, id, coop))).filter((g) => g.length > 0);
/** The page last seen in each group: its button leads back there. */
const lastPage = new Map<MgmtTab, MgmtTab>();
/** Where a group's button leads: to the page with a number on it, else to the one seen last, else to the first. */
export function groupPage(s: SimState, pages: MgmtTab[]): MgmtTab {
  const last = lastPage.get(groupOf(pages[0]));
  const seen = last && pages.includes(last) ? last : pages[0];
  return tabBadge(s, seen).n ? seen : pages.find((id) => tabBadge(s, id).n > 0) ?? seen;
}
/** The number on a group's button: everything that waits on its pages. */
export function groupBadge(s: SimState, pages: MgmtTab[]): { n: number; bad: boolean } {
  const all = pages.map((id) => tabBadge(s, id));
  return { n: all.reduce((a, b) => a + b.n, 0), bad: all.some((b) => b.n > 0 && b.bad) };
}

/** Pages that have a shorter or clearer name inside their group than on the button. */
const SUB_NAME: Partial<Record<MgmtTab, string>> = { jobs: 'mg.sub.jobs', build: 'mg.sub.build' };

/** The number on a page's button: what waits for the player there. */
export function tabBadge(s: SimState, id: MgmtTab): { n: number; bad: boolean } {
  if (id === 'over') return { n: faultRows(s, () => {}).length, bad: true };
  if (id === 'paper') return { n: paperOn(s) && s.paper.no > s.paper.read ? 1 : 0, bad: false };
  if (id === 'jobs') { const open = Object.values(s.contracts).filter((c) => needsServer(c) && !c.colony).length; return { n: Object.keys(s.offers).length + Object.values(s.tenders).filter((x) => !x.contracts).length + open, bad: open > 0 }; }
  if (id === 'shop') return { n: Object.keys(s.orders).length + (s.auction.cur && s.auction.cur.ph !== 'done' ? 1 : 0), bad: false };
  if (id === 'quantum') return { n: s.quantum.offers.length, bad: false };
  if (id === 'ai') return { n: s.ai.offers.length, bad: false };
  return { n: 0, bad: false };
}

/** Reference builds of the offers, kept while the research stays the same: an offer's needs never change. */
const refCache = new Map<string, { n: number; ref: ReturnType<typeof referenceBuild> }>();
function refFor(id: string, req: Req, done: string[]) {
  const hit = refCache.get(id);
  if (hit && hit.n === done.length) return hit.ref;
  if (refCache.size > 400) refCache.clear();
  const ref = referenceBuild(req, done);
  refCache.set(id, { n: done.length, ref });
  return ref;
}

export const slaText = (sla: number) => (sla * 100).toFixed(sla >= 0.9999 ? 2 : sla >= 0.995 ? 1 : 0) + ' %';

export function openMgmt(ui: UI, start: MgmtTab = 'over', atTerminal = false) {
  const game = ui.game;
  let tab: MgmtTab = start;
  const cart: Record<string, number> = {};
  let express = false;
  let assignFor = '';
  let cancelAsk = '';
  let loanAmt = 1000;
  let statTable = false;
  // Filters, sorting and the selection for bulk actions; they live as long as the tablet is open.
  let jobSvc = 'all', offerSort: 'exp' | 'pay' | 'svc' = 'exp', ctProblems = false;
  let srvFilter = 'all', srvSort: 'rack' | 'name' | 'q' = 'rack', bulkSvc = '';
  const srvSel = new Set<string>();
  const helpOpen = new Set<string>();
  let logBad = false;
  // Long lists show a page at a time: building hundreds of rows several times a second would make the game stutter.
  let srvLimit = 40, ctLimit = 40, chLimit = CH_PAGE;
  /** The customer whose card is open in the table. */
  let ctOpen = '';
  const chip = (label: string, on: boolean, run: () => void, id?: string) => h('button', { class: 'chip' + (on ? ' on' : ''), 'data-id': id, onclick: () => { run(); ui.renderNow(); } }, label);

  ui.show({
    id: 'mgmt', page: () => tab, title: atTerminal ? t('o.terminal') : t('mg.title'), icon: atTerminal ? 'shop' : 'tablet', wide: true, tool: atTerminal ? undefined : { icon: 'lens', title: t('se.title') + (isTouch() ? '' : ' (L)'), id: 'search', run: () => ui.openSearch() },
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state;
      const send = (c: Cmd) => { ses.send(c); ui.renderNow(); };
      const groups = mgmtGroups(s, !!ses.code), group = groups.find((g) => g.includes(tab)) ?? groups[0];
      if (!group.includes(tab)) tab = group[0];
      lastPage.set(groupOf(tab), tab);
      const badge = (b: { n: number; bad: boolean }) => (b.n ? h('span', { class: 'badge' + (b.bad ? ' bad' : '') }, b.n) : null);
      body.classList.toggle('fill', tab === 'shop');
      body.appendChild(h('div', { class: 'tabs main' }, groups.map((g) => h('button', { class: 'tab' + (g === group ? ' on' : ''), 'data-id': 'tab-' + g[0], onclick: () => { if (g !== group) tab = groupPage(s, g); ui.renderNow(); } },
        icon(TAB_ICON[g[0]]), h('span', { class: 'lbl' }, groupName(g[0])), badge(groupBadge(s, g))))));
      if (group.length > 1) body.appendChild(h('div', { class: 'seg subtabs', 'data-id': 'subtabs' }, group.map((id) => h('button', { class: id === tab ? 'on' : '', 'data-id': 'sub-' + id, onclick: () => { tab = id; ui.renderNow(); } },
        t(SUB_NAME[id] ?? 'mg.tab.' + id), badge(tabBadge(s, id))))));
      if (tab === 'over') overview(body, s, send);
      else if (tab === 'srv') serversPage(body, s, send);
      else if (tab === 'jobs') jobs(body, s, send);
      else if (tab === 'cust') customers(body, s, send);
      else if (tab === 'cal') { calendar(body, s); stories(body, s); }
      else if (tab === 'mega') body.appendChild(megaCards(s, send));
      else if (tab === 'deco') decoTab(body, s, send);
      else if (tab === 'paper') paperTab(ui, body, s);
      else if (tab === 'finds') findsTab(ui, body, s);
      else if (tab === 'shop') shop(body, s, send);
      else if (tab === 'research') research(body, s, send);
      else if (tab === 'build') build(body, s, send);
      else if (tab === 'robots') robots(body, s, send);
      else if (tab === 'energy') energyTab(body, s, send);
      else if (tab === 'stats') stats(body, s);
      else if (tab === 'ai') aiTab(body, s, send);
      else if (tab === 'quantum') quantumTab(body, s, send);
      else if (tab === 'staff') crewTab(ui, body, s);
      else if (tab === 'money') money(body, s, send);
      else if (tab === 'career') career(body, s);
      else if (tab === 'chal') challenges(body, s);
      else if (tab === 'company') companyTab(body, s, send);
      else if (tab === 'help') helpTab(body, s, helpOpen, () => ui.renderNow());
      else if (tab === 'log') logTab(body);
      else team(body, s);
    },
  });

  // ------------------------------------------------------------------ overview

  function overview(body: HTMLElement, s: SimState, sendCmd: (c: Cmd) => void) {
    const servers = Object.values(s.servers).filter((v) => v.loc.t === 'rack');
    const on = servers.filter((v) => v.pw === 'on').length;
    const up = UPLINK_LEVELS[s.infra.uplink];
    const gauge = (ic: string, label: string, value: string, cls = '', fill = -1) => h('div', { class: 'gauge' }, h('span', { class: 'lbl' }, icon(ic), label), h('b', { class: cls }, value),
      // Every tile has the slot of the bar, so the displays stand in one line whether or not a label wraps.
      h('div', { class: 'bar ' + (cls === 'bad' ? 'bad' : 'acc'), style: fill >= 0 ? '' : 'visibility:hidden' }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, fill)) * 100)}%` })));
    body.appendChild(h('div', { class: 'gauges' },
      gauge('money', t('hud.money'), fmtMoney(s.money), s.money < 0 ? 'bad' : 'good'), gauge('chart', t('mg.perHour'), '+' + fmtNum(s.rate) + '/h', 'good'), gauge('rep', t('hud.rep'), Math.floor(s.rep) + ' %', '', s.rep / 100),
      gauge('server', t('mg.serversOn'), on + ' / ' + servers.length, '', servers.length ? on / servers.length : 0), gauge('power', t('hud.s.power'), fmtWatts(totalLoad(s))),
      gauge('net', t('hud.s.net'), fmtMbps(s.infra.wan), s.infra.wan > uplinkMbps(s) ? 'bad' : '', s.infra.wan / uplinkMbps(s)),
    ));
    const daily = dailyCard(s);
    if (daily) body.append(daily);
    const faults = faultList(s, sendCmd);
    if (faults) body.append(h('h3', null, t('mg.faults')), faults);
    body.appendChild(h('h3', null, t('mg.rooms')));
    const rt = h('table', { class: 't' }, h('tr', null, h('th', null, t('mg.room')), h('th', { class: 'num' }, t('hud.temp')), h('th', { class: 'num' }, t('dev.heat')), h('th', { class: 'num' }, t('mg.cooling')), h('th', { class: 'num' }, 'Racks')));
    // With many sites only the rooms where something stands or something is wrong; the rest are counted.
    const mine = ROOMS.filter((r) => s.rooms[r.id].owned), used = new Set(Object.values(s.racks).map((k) => k.room));
    const busy = mine.length > 6 ? mine.filter((r) => used.has(r.id) || s.rooms[r.id].coolBad > 0 || s.rooms[r.id].temp >= 30) : mine;
    for (const r of busy) {
      const rs = s.rooms[r.id];
      const cap = COOL_LEVELS[rs.cool].cap * (s.research.done.includes('contain') ? 1.3 : 1);
      rt.appendChild(h('tr', null, h('td', null, t('room.' + r.id)), h('td', { class: 'num ' + (rs.temp >= C.T_THROTTLE ? 'bad' : rs.temp >= 30 ? 'warn' : '') }, rs.temp.toFixed(1) + ' °C'),
        h('td', { class: 'num ' + (rs.heat > cap ? 'bad' : '') }, fmtWatts(rs.heat)), h('td', { class: 'num ' + (rs.coolBad >= 2 ? 'bad' : rs.coolBad === 1 ? 'warn' : '') }, rs.coolBad === 2 ? t('o.failed') : rs.coolBad === 3 ? t('o.repairing') : fmtWatts(cap)),
        h('td', { class: 'num' }, Object.values(s.racks).filter((k) => k.room === r.id).length + ' / ' + r.slots.length)));
    }
    body.appendChild(rt);
    if (busy.length < mine.length) body.appendChild(h('p', { class: 'dim small' }, t('mg.emptyRooms', { n: mine.length - busy.length })));
    if (!servers.length) body.appendChild(h('p', { class: 'dim' }, t('mg.noServers')));
  }

  // ------------------------------------------------------------------ servers

  function serversPage(body: HTMLElement, s: SimState, sendCmd: (c: Cmd) => void) {
    const servers = Object.values(s.servers).filter((v) => v.loc.t === 'rack');
    const ipmi = s.research.done.includes('ipmi');
    const isBad = (v: Server) => { const rs = raidState(v); return v.pw === 'fail' || v.lost || rs === 'degraded' || !!v.fanBad || v.psuBad > 0 || !!v.enc || (v.contracts.length > 0 && v.q < 0.9); };
    // Filter and sort; services only as they occur.
    const svcs = [...new Set(servers.map((v) => v.svc).filter(Boolean))] as string[];
    body.appendChild(h('div', { class: 'row chips', 'data-id': 'srv-filter' },
      h('span', { class: 'small dim' }, t('flt.show')), chip(t('flt.all'), srvFilter === 'all', () => { srvFilter = 'all'; }),
      chip(t('flt.problems', { n: servers.filter(isBad).length }), srvFilter === 'bad', () => { srvFilter = 'bad'; }, 'srv-bad'),
      chip(t('flt.off'), srvFilter === 'off', () => { srvFilter = 'off'; }),
      svcs.map((v) => chip(t('svc.' + v), srvFilter === v, () => { srvFilter = v; })),
      h('span', { class: 'small dim', style: 'margin-left:.6rem' }, t('flt.sort')),
      chip('Rack', srvSort === 'rack', () => { srvSort = 'rack'; }), chip(t('flt.name'), srvSort === 'name', () => { srvSort = 'name'; }), chip(t('ct.quality'), srvSort === 'q', () => { srvSort = 'q'; })));
    const shown = servers.filter((v) => srvFilter === 'all' || (srvFilter === 'bad' ? isBad(v) : srvFilter === 'off' ? v.pw !== 'on' : v.svc === srvFilter));
    for (const id of [...srvSel]) if (!shown.some((v) => v.id === id)) srvSel.delete(id);
    // Bulk actions on the selected servers (with remote management).
    if (ipmi && srvSel.size) {
      const sel = shown.filter((v) => srvSel.has(v.id));
      const each = (ok: (v: Server) => boolean, cmd: (v: Server) => Cmd) => { const list = sel.filter(ok); for (const v of list) sendCmd(cmd(v)); ui.toast(t('bulk.done', { n: list.length }), list.length ? 'good' : 'info'); };
      const allSvc = [...SERVICES, ...(s.research.done.includes('ai') ? AI_SERVICES : [])] as string[];
      body.appendChild(h('div', { class: 'card sel', 'data-id': 'bulk' }, h('b', null, t('bulk.title', { n: sel.length })),
        h('div', { class: 'row', style: 'flex-wrap:wrap;gap:.3rem' },
          btn(t('srv.on'), () => each((v) => v.pw === 'off', (v) => ({ c: 'power', server: v.id, on: true })), { cls: 'small good', id: 'bulk-on' }),
          btn(t('srv.shutdown'), () => each((v) => v.pw === 'on', (v) => ({ c: 'power', server: v.id, on: false })), { cls: 'small', id: 'bulk-off' }),
          btn(t('bulk.thrOn'), () => each((v) => v.pw === 'on' && !v.thr, (v) => ({ c: 'throttle', server: v.id, on: true })), { cls: 'small' }),
          btn(t('bulk.thrOff'), () => each((v) => v.pw === 'on' && !!v.thr, (v) => ({ c: 'throttle', server: v.id, on: false })), { cls: 'small' }),
          h('select', { onchange: (e: Event) => { bulkSvc = (e.target as HTMLSelectElement).value; } }, h('option', { value: '' }, t('bulk.pickSvc')), allSvc.map((x) => h('option', { value: x, selected: bulkSvc === x }, t('svc.' + x)))),
          btn(t('bulk.install'), () => { if (bulkSvc) each((v) => v.pw === 'on' && !!v.os && osSupports(v.os, bulkSvc) && !v.job && v.svc !== bulkSvc && !v.contracts.length, (v) => ({ c: 'installSvc', server: v.id, svc: bulkSvc as never })); }, { cls: 'small', id: 'bulk-svc' }),
          btn(t('bulk.clear'), () => { srvSel.clear(); ui.renderNow(); }, { cls: 'small ghost' })),
        h('span', { class: 'small dim' }, t('bulk.help'))));
    }
    const allOn = shown.length > 0 && shown.every((v) => srvSel.has(v.id));
    const st = h('table', { class: 't' }, h('tr', null,
      ipmi ? h('th', null, h('input', { type: 'checkbox', checked: allOn, title: t('bulk.all'), 'data-id': 'sel-all', onchange: () => { if (allOn) srvSel.clear(); else for (const v of shown) srvSel.add(v.id); ui.renderNow(); } })) : null,
      h('th', null, 'Server'), h('th', null, 'Rack'), h('th', null, t('mg.state')), h('th', null, t('mg.hw')), h('th', null, t('srv.contract')), h('th', { class: 'num' }, t('ct.quality')), h('th', null, '')));
    shown.sort((a, b) => srvSort === 'name' ? a.name.localeCompare(b.name) : srvSort === 'q' ? (a.contracts.length ? a.q : 2) - (b.contracts.length ? b.q : 2)
      : (a.loc.t === 'rack' && b.loc.t === 'rack' ? a.loc.rack.localeCompare(b.loc.rack) || b.loc.u - a.loc.u : 0));
    for (const v of shown.slice(0, srvLimit)) {
      const rs = raidState(v);
      const state = v.pw === 'on' ? (v.lost ? t('st.lost') : v.job ? t('st.job') : v.svc ? t('svc.' + v.svc) : t('st.noSvc')) : t('st.' + v.pw);
      const bad = v.pw === 'fail' || v.lost || rs === 'degraded' || v.fanBad || v.psuBad > 0;
      const cs = v.contracts.map((id) => s.contracts[id]).filter(Boolean);
      st.appendChild(h('tr', { class: srvSel.has(v.id) ? 'picked' : '' },
        ipmi ? h('td', null, h('input', { type: 'checkbox', checked: srvSel.has(v.id), 'data-id': 'sel-' + v.id, onchange: () => { if (srvSel.has(v.id)) srvSel.delete(v.id); else srvSel.add(v.id); ui.renderNow(); } })) : null,
        h('td', null, h('b', null, v.name)), h('td', null, v.loc.t === 'rack' ? rackLabel(v.loc.rack) + ' · ' + v.loc.u : ''),
        h('td', { class: bad ? 'bad' : v.pw === 'on' ? '' : 'dim' }, state + (rs === 'degraded' || rs === 'rebuild' ? ' · ' + t('raid.' + rs) : '') + (v.fanBad ? ' · ' + t('al.fanShort') : '') + (v.psuBad ? ' · ' + t('al.psuShort') : '')),
        h('td', { class: 'small dim' }, specLine(v)), h('td', null, cs.length ? cs.map((c) => c.cust).join(', ') : '–'),
        h('td', { class: 'num ' + (cs.length ? (v.q >= 0.9 ? 'good' : v.q > 0 ? 'warn' : 'bad') : 'dim') }, cs.length ? Math.round(v.q * 100) + ' %' : '–'),
        h('td', { class: 'num nowrap' }, ipmi ? [btn(icon('power'), () => sendCmd({ c: 'power', server: v.id, on: v.pw === 'off' }), { cls: 'small ' + (v.pw === 'off' ? 'good' : ''), title: t(v.pw === 'off' ? 'srv.on' : 'srv.shutdown'), disabled: v.pw === 'down' }), ' ', btn(t('a.screen'), () => ui.openServer(v.id), { cls: 'small' })] : null)));
    }
    body.appendChild(st);
    if (shown.length > srvLimit) body.appendChild(h('div', { class: 'row center' }, btn(t('mg.showMore', { n: shown.length - srvLimit }), () => { srvLimit += 40; ui.renderNow(); }, { cls: 'small', id: 'srv-more' })));
    if (!ipmi) body.appendChild(h('p', { class: 'dim small' }, t('mg.ipmiHint')));
  }

  // ------------------------------------------------------------------ contracts

  function offerMeta(o: { sla: number; pay: number; days: number; traffic: number }) {
    return h('div', { class: 'kv' },
      h('span', null, t('ct.pay')), h('span', { class: 'good' }, fmtMoney(o.pay) + ' / h'),
      h('span', null, t('ct.sla')), h('span', null, slaText(o.sla) + ' · ' + t('ct.budget', { t: fmtDur(slaBudget(o.sla)) })),
      h('span', null, t('ct.days')), h('span', null, t(o.days === 1 ? 'ct.daysV1' : 'ct.daysV', { n: o.days })),
      h('span', null, t('ct.traffic')), h('span', null, fmtMbps(o.traffic)));
  }

  function jobs(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    tenders(body, s, send);
    // What was accepted and has no server yet comes first: it costs money until somebody deals with it.
    const waiting = Object.values(s.contracts).filter(needsServer).sort((a, b) => Number(!!a.colony) - Number(!!b.colony));
    if (waiting.length) body.append(h('h3', null, t('mg.waiting') + ' (' + waiting.length + ')'), h('div', { class: 'cards' }, waiting.slice(0, 30).map((c) => contractCard(s, c, send))));
    // Automatic assignment: one switch, explained right there.
    body.appendChild(h('div', { class: 'card' + (s.autoAssign ? ' sel' : ''), 'data-id': 'auto-assign', style: 'margin-bottom:.5rem' },
      h('div', { class: 'row spread' }, h('h4', null, t('aa.title')), btn(s.autoAssign ? t('ui.on') : t('ui.off'), () => send({ c: 'autoAssign', on: !s.autoAssign }), { cls: 'small ' + (s.autoAssign ? 'on' : ''), id: 'auto-assign-toggle' })),
      s.autoAssign ? null : h('span', { class: 'small dim' }, t('aa.help'))));
    jobFilter(body, s, Object.values(s.offers));
    // Story chapters first: they are the regular customers.
    const offers = Object.values(s.offers).filter(jobMatch).sort((a, b) => Number(!!b.story) - Number(!!a.story) || byOrder(a, b));
    body.appendChild(h('h3', null, t('mg.offers') + ' (' + offers.length + ')'));
    if (!offers.length) body.appendChild(h('p', { class: 'dim' }, t('mg.noOffers')));
    const oc = h('div', { class: 'cards' });
    for (const o of offers) {
      const ref = refFor(o.id, o.req, s.research.done);
      const sd = o.story ? STORY_BY_ID[o.story] : null;
      oc.appendChild(h('div', { class: 'card' + (sd ? ' sel' : ''), 'data-id': 'offer-' + o.id },
        sd ? h('div', { class: 'small story' }, '★ ' + t('st.chapter', { n: (o.chap ?? 0) + 1, m: sd.chapters.length }) + ' · ' + t('story.' + sd.id + '.' + (o.chap ?? 0))) : null,
        h('div', { class: 'row spread' }, h('h4', null, o.cust + (o.renew ? ' ↻' : ''), o.eco ? h('span', { class: 'tag eco', title: t('ct.ecoHelp') }, t('ct.eco')) : null, o.geo ? h('span', { class: 'tag geo', title: t('ct.geoHelp') }, t('ct.geo')) : null, o.switch ? h('span', { class: 'tag good', title: t('ct.switchHelp', { co: s.rival?.name ?? '' }) }, t('ct.switch')) : null), h('span', { class: 'small dim' }, o.exp > 1e8 ? '' : t('mg.expires', { t: fmtDur(o.exp - s.time) }))),
        h('div', { class: 'row' }, reqTags(o.req)),
        offerMeta(o),
        h('div', { class: 'small dim' }, o.renew ? t('mg.renewHint') : ref ? t('mg.refPrice', { n: fmtMoney(ref.price) }) : t('mg.refNone')),
        h('div', { class: 'row right' }, btn(t('mg.decline'), () => send({ c: 'decline', offer: o.id }), { cls: 'small ghost' }), btn(t('mg.accept'), () => send({ c: 'accept', offer: o.id }), { cls: 'small good', id: 'accept-' + o.id }))));
    }
    body.appendChild(oc);
  }

  /** The filter and the order of offers and customers: only the services that occur are offered. */
  function jobFilter(body: HTMLElement, s: SimState, list: { req: { svc: string } }[]) {
    const svcs = [...new Set(list.map((x) => x.req.svc))];
    if (jobSvc !== 'all' && !svcs.includes(jobSvc)) jobSvc = 'all';
    if (svcs.length < 2 && list.length <= 3) return;
    body.appendChild(h('div', { class: 'row chips', 'data-id': 'job-filter' },
      h('span', { class: 'small dim' }, t('flt.show')), chip(t('flt.all'), jobSvc === 'all', () => { jobSvc = 'all'; }, 'flt-all'),
      svcs.map((v) => chip(t('svc.' + v), jobSvc === v, () => { jobSvc = v; }, 'flt-' + v)),
      h('span', { class: 'small dim', style: 'margin-left:.6rem' }, t('flt.sort')),
      chip(t('flt.exp'), offerSort === 'exp', () => { offerSort = 'exp'; }), chip(t('flt.pay'), offerSort === 'pay', () => { offerSort = 'pay'; }, 'sort-pay'), chip(t('flt.svc'), offerSort === 'svc', () => { offerSort = 'svc'; })));
  }
  function jobMatch(x: { req: { svc: string } }) { return jobSvc === 'all' || x.req.svc === jobSvc; }
  function byOrder(a: { exp: number; pay: number; req: { svc: string } }, b: { exp: number; pay: number; req: { svc: string } }) {
    return offerSort === 'pay' ? b.pay - a.pay : offerSort === 'svc' ? a.req.svc.localeCompare(b.req.svc) || b.pay - a.pay : a.exp - b.exp;
  }

  /** The customers served now. */
  function customers(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    if (paperOn(s)) body.appendChild(cityCard(ui, s, () => openMgmt(ui, 'cust')));
    jobFilter(body, s, Object.values(s.contracts));
    const problem = (c: Contract) => needsServer(c) || c.breach || !c.up;
    const cs = Object.values(s.contracts).filter(jobMatch).filter((c) => !ctProblems || problem(c))
      // Contracts still waiting for a server first: with many contracts only the first 30 are shown.
      .sort((a, b) => Number(needsServer(b)) - Number(needsServer(a)) || (offerSort === 'pay' ? b.pay - a.pay : offerSort === 'svc' ? a.req.svc.localeCompare(b.req.svc) : a.end - b.end));
    body.appendChild(h('div', { class: 'row spread' }, h('h3', null, t('mg.contracts') + ' (' + cs.length + ')'),
      chip(t('flt.problems', { n: Object.values(s.contracts).filter(problem).length }), ctProblems, () => { ctProblems = !ctProblems; }, 'flt-problems')));
    if (!cs.length) body.appendChild(h('p', { class: 'dim' }, t('mg.noContracts')));
    const page = cs.slice(0, ctLimit);
    // A handful as cards; more of them as a table with one line each, and a click opens the card below its line.
    if (cs.length <= CT_CARDS) body.appendChild(h('div', { class: 'cards' }, page.map((c) => contractCard(s, c, send))));
    else {
      const tbl = h('table', { class: 't lines' }, h('tr', null, h('th', null, t('ct.cust')), h('th', null, t('flt.svc')), h('th', null, 'Server'), h('th', { class: 'num' }, t('ct.avail')), h('th', { class: 'num' }, t('ct.left')), h('th', { class: 'num' }, t('mg.perHour'))));
      for (const c of page) {
        const open = ctOpen === c.id, names = [c.server, c.server2].filter(Boolean).map((id) => s.servers[id!]?.name).filter(Boolean).join(' + ');
        tbl.appendChild(h('tr', { class: open ? 'picked' : '', 'data-id': 'ct-' + c.id, onclick: () => { ctOpen = open ? '' : c.id; ui.renderNow(); } },
          h('td', null, (open ? '▾ ' : '▸ '), h('b', null, (c.story ? '★ ' : '') + c.cust)), h('td', { class: 'dim' }, t('svc.' + c.req.svc)),
          h('td', { class: names ? (c.up ? '' : 'bad') : 'bad' }, names ? names + (c.up ? '' : ' ✗') : t('mg.noServerShort')),
          h('td', { class: 'num ' + (c.breach ? 'bad' : c.D > slaBudget(c.sla) * 0.6 ? 'warn' : '') }, (availability(c) * 100).toFixed(2) + ' %'),
          h('td', { class: 'num' }, fmtDur(c.end - s.time)), h('td', { class: 'num good' }, fmtMoney(c.pay))));
        if (open) tbl.appendChild(h('tr', null, h('td', { colSpan: 6 }, contractCard(s, c, send))));
      }
      body.appendChild(tbl);
    }
    if (cs.length > ctLimit) body.appendChild(h('div', { class: 'row center' }, btn(t('mg.showMore', { n: cs.length - ctLimit }), () => { ctLimit += 40; ui.renderNow(); }, { cls: 'small', id: 'ct-more' })));
  }

  /** Customer rushes ahead and running: when, for whom, and whether the network is ready for them. */
  function calendar(body: HTMLElement, s: SimState) {
    // Deadlines: accepted tenders, megaproject stages and the current research, the nearest first.
    const dl: { text: string; at: number }[] = [];
    for (const tn of Object.values(s.tenders)) if (tn.contracts && !tn.done && tn.due !== undefined && tn.due > s.time) dl.push({ text: t('ev.dl.tender', { c: tn.cust }), at: tn.due });
    for (const [id, m] of Object.entries(s.mega ?? {})) if (m.until !== null && m.until > s.time) dl.push({ text: t('ev.dl.mega', { k: t('mega.n.' + id), n: m.stage + 1 }), at: m.until });
    for (const m of s.space.fly) dl.push(s.time < m.at ? { text: t('ev.dl.launch', { p: t('sp.n.' + m.to) }), at: m.at } : { text: t('ev.dl.space', { p: t('sp.n.' + m.to) }), at: m.eta });
    if (s.research.cur) {
      // The research runs faster with the researcher, decision cards and megaprojects.
      const speed = resFast(s) * modMul(s, 'res') * megaRes(s);
      dl.push({ text: t('ev.dl.research', { r: t('res.' + s.research.cur.id) }), at: s.time + s.research.cur.left / Math.max(0.1, speed) });
    }
    const night = s.storm.cur;
    const phone = ringOpen(s) && !game.session?.code;
    if (!s.events.length && !s.fair && !dl.length && !night && !stormOpen(s) && !phone) return;
    body.appendChild(h('h3', null, t('ev.title')));
    const list = h('div', { class: 'col' });
    if (dl.length) list.appendChild(h('div', { class: 'card', 'data-id': 'deadlines' }, h('h4', null, t('ev.dl.title')),
      dl.sort((a, b) => a.at - b.at).map((d) => h('div', { class: 'row spread small' }, h('span', null, d.text), h('span', { class: 'dim nowrap' }, t('ev.in', { t: fmtDur(d.at - s.time) }))))));
    // The storm tonight; without one a small line that leads to the switch for the announcements.
    if (night) list.appendChild(h('div', { class: 'card' + (night.yes ? ' sel' : '') }, h('div', { class: 'row spread' }, h('h4', null, t('stn.title')), h('span', { class: 'dim' }, s.time < night.at ? t('ev.in', { t: fmtDur(night.at - s.time) }) : t('ev.running', { t: fmtDur(night.at + STORM_LEN - s.time) }))),
      h('div', { class: 'row right' }, btn(t('stn.look'), () => ui.openStorm(), { cls: 'small primary', id: 'ev-storm' }))));
    else if (stormOpen(s)) list.appendChild(h('div', { class: 'row spread small' }, h('span', { class: 'dim' }, t('stn.ask') + ': ' + t(s.storm.ask ? 'ui.on' : 'ui.off')), btn(t('stn.look'), () => ui.openStorm(), { cls: 'small ghost', id: 'ev-storm' })));
    // The phone: whether customers in need may ring.
    if (phone) list.appendChild(h('div', { class: 'row spread small' }, h('span', { class: 'dim' }, t('call.ask') + ': ' + t(s.ring.ask ? 'ui.on' : 'ui.off')), btn(t(s.ring.ask ? 'call.askOff' : 'call.askOn'), () => { game.session?.send({ c: 'ring', a: 'ask', on: !s.ring.ask }); ui.renderNow(); }, { cls: 'small ghost', id: 'ev-ring' })));
    if (s.fair) list.appendChild(fairCard(s));
    for (const e of [...s.events].sort((a, b) => a.at - b.at)) {
      const on = s.time >= e.at;
      // The traffic of this service today, times the rush: does the uplink have room for it?
      const now = Object.values(s.contracts).filter((c) => c.req.svc === e.svc && c.up).reduce((a, c) => a + c.traffic, 0);
      const extra = now * (on ? 1 - 1 / e.mult : e.mult - 1), room = UPLINK_LEVELS[s.infra.uplink].mbps - s.infra.wan;
      list.appendChild(h('div', { class: 'card' + (on ? ' sel' : '') },
        h('div', { class: 'row spread' }, h('h4', null, t('rush.' + e.k)), h('span', { class: on ? 'good' : 'dim' }, on ? t('ev.running', { t: fmtDur(e.until - s.time) }) : t('ev.in', { t: fmtDur(e.at - s.time) }))),
        h('span', { class: 'small' }, t('ev.what', { s: t('svc.' + e.svc), m: e.mult, b: Math.round((e.bonus - 1) * 100) })),
        on ? h('span', { class: 'small good' }, t('ev.earned', { n: fmtMoney(Math.round(e.earned)) }))
          : h('span', { class: 'small ' + (extra > room ? 'warn' : 'good') }, extra > room ? t('ev.short', { n: fmtMbps(extra - room) }) : t('ev.ready'))));
    }
    body.appendChild(list);
  }

  /** Regular customers and how far their stories have come. */
  function stories(body: HTMLElement, s: SimState) {
    if (s.mode === 'tutorial' || s.sandbox) return;
    const started = (id: string) => !!s.stories[id] && (s.stories[id].ch > 0 || s.stories[id].done || storyBusy(s, id));
    const running = (id: string) => started(id) && !s.stories[id].done;
    // Running first, then those that come soon, then the ones waiting for a career stage (in stage order), the finished last.
    const rank = (d: (typeof STORIES)[number]) => (running(d.id) ? 0 : !started(d.id) ? (storyOpen(s, d) ? 1 : 2) : 3);
    const list = (storyAll ? [...STORIES] : STORIES.filter((d) => running(d.id))).sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? a.stage - b.stage : 0));
    const fin = STORIES.filter((d) => s.stories[d.id]?.done).length;
    body.appendChild(h('div', { class: 'row spread' }, h('h3', null, t('st.title')),
      h('span', { class: 'row' }, h('span', { class: 'small dim' }, t('st.count', { n: fin, m: STORIES.length })),
        btn(t(storyAll ? 'st.showRunning' : 'st.showAll'), () => { storyAll = !storyAll; ui.renderNow(); }, { cls: 'small ghost', id: 'story-all' }))));
    if (!list.length) { body.appendChild(h('p', { class: 'small dim' }, t(fin ? 'st.noneRunning' : 'st.none'))); return; }
    const col = h('div', { class: 'list' });
    for (const d of list) {
      if (!started(d.id)) {
        // Not begun yet: one line with when it can come and what it brings.
        col.appendChild(h('div', { class: 'item st-row', 'data-id': 'story-' + d.id },
          h('span', { class: 'grow dim' }, '☆ ' + d.cust),
          h('span', { class: 'small dim' }, t('st.chapters', { m: d.chapters.length }) + ' · ' + t('st.bonus', { n: fmtMoney(d.bonus) }) + ' · ' + (storyOpen(s, d) ? t('st.soonShort') : t('st.fromStageShort', { n: d.stage })))));
        continue;
      }
      const st = s.stories[d.id], n = d.chapters.length;
      if (st.done) {
        col.appendChild(h('div', { class: 'item st-row', 'data-id': 'story-' + d.id }, h('span', { class: 'grow' }, '★ ' + d.cust), h('span', { class: 'tag good' }, t('res.done'))));
        continue;
      }
      col.appendChild(h('div', { class: 'card sel', 'data-id': 'story-' + d.id },
        h('div', { class: 'row spread' }, h('h4', null, '★ ' + d.cust), h('span', { class: 'small dim' }, t('st.chapter', { n: st.ch + 1, m: n }) + ' · ' + t('st.bonus', { n: fmtMoney(d.bonus) }))),
        h('div', { class: 'meter' }, h('i', { style: `width:${Math.round((st.ch / n) * 100)}%` })),
        h('span', { class: 'small' }, t('story.' + d.id + '.' + Math.min(st.ch, n - 1)))));
    }
    body.appendChild(col);
  }

  /** Tenders: big orders for several servers, with time to prepare and a bonus for being on time. */
  function tenders(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const list = Object.values(s.tenders);
    if (!list.length) return;
    body.appendChild(h('h3', null, t('tn.title')));
    const cards = h('div', { class: 'cards' });
    for (const tn of list) {
      const card = h('div', { class: 'card' + (tn.contracts ? ' sel' : '') },
        h('div', { class: 'row spread' }, h('h4', null, tn.cust), h('span', { class: 'tag acc' }, tn.n + ' × Server')),
        h('div', { class: 'row' }, reqTags(tn.req)),
        offerMeta(tn),
        h('div', { class: 'kv' },
          h('span', null, t('tn.bonus')), h('span', { class: 'good' }, fmtMoney(tn.bonus)),
          h('span', null, t('tn.prep')), h('span', null, fmtDur(tn.prep))));
      if (!tn.contracts) {
        const why = s.rep < tn.rep ? t('tn.needRep', { n: tn.rep }) : '';
        card.append(h('div', { class: 'small dim' }, t('tn.help') + ' ' + t('mg.expires', { t: fmtDur(tn.exp - s.time) })),
          h('div', { class: 'row right' }, why ? h('span', { class: 'small warn grow' }, why) : null,
            btn(t('mg.decline'), () => send({ c: 'tender', id: tn.id, accept: false }), { cls: 'small ghost' }),
            btn(t('tn.accept'), () => send({ c: 'tender', id: tn.id, accept: true }), { cls: 'small good', disabled: !!why, id: 'tender-' + tn.id })));
      } else {
        const cs = tn.contracts.map((id) => s.contracts[id]).filter(Boolean);
        const up = cs.filter((c) => c.up).length;
        card.append(h('div', { class: 'row' }, h('span', null, t('tn.ready', { a: up, b: tn.n })), h('div', { class: 'meter grow' }, h('i', { style: `width:${Math.round((up / tn.n) * 100)}%` }))),
          h('span', { class: 'small ' + (tn.done ? (up === tn.n ? 'good' : 'warn') : 'dim') },
            tn.done ? t(up === tn.n ? 'tn.doneOk' : 'tn.doneLate') : t('tn.due', { t: fmtDur((tn.due ?? 0) - s.time) })));
      }
      cards.appendChild(card);
    }
    body.appendChild(cards);
  }

  /** A bonus for where the contract runs: close to the customers in the city, safe in the bunker for strict SLAs. */
  function sitePayTag(s: SimState, c: Contract) {
    const site = c.server ? siteOf(s, c.server) : null;
    if (site && siteKind(site) === 'stadt') return h('span', { class: 'tag eco', title: t('ct.cityHelp') }, '+' + Math.round((C.CITY_PAY - 1) * 100) + ' %');
    if (site === MOON) return h('span', { class: 'tag eco', title: t('ct.moonHelp') }, '+' + Math.round((C.MOON_PAY - 1) * 100) + ' %');
    if (site === MARS && !c.colony) return h('span', { class: 'tag eco', title: t('ct.marsHelp') }, '+' + Math.round((MARS_PAY - 1) * 100) + ' %');
    if (site === SHIP && shipPay(s, c.req.svc) > 1) return h('span', { class: 'tag eco', title: t('ct.shipHelp') }, '+' + Math.round((shipPay(s, c.req.svc) - 1) * 100) + ' %');
    if (site && siteKind(site) === 'bunker' && c.sla >= 0.999) return h('span', { class: 'tag eco', title: t('ct.bunkerHelp') }, '+' + Math.round((C.BUNKER_PAY - 1) * 100) + ' %');
    return null;
  }

  function contractCard(s: SimState, c: Contract, send: (c: Cmd) => void): HTMLElement {
    const sv = c.server ? s.servers[c.server] : null, sv2 = c.server2 ? s.servers[c.server2] : null;
    const av = availability(c);
    const budget = slaBudget(c.sla);
    const none = () => (s.time < c.grace ? t('mg.noServerGrace', { t: fmtDur(c.grace - s.time) }) : t('mg.noServer'));
    // A geo-redundant contract has a place in each city; a normal one has one server.
    const places = c.geo
      ? [h('span', null, t('site.hq')), h('span', { class: sv ? '' : 'bad' }, sv ? sv.name + (sv.online ? ' ✓' : ' ✗') : none()),
        h('span', null, t('site.dc2')), h('span', { class: sv2 ? '' : 'bad' }, sv2 ? sv2.name + (sv2.online ? ' ✓' : ' ✗') : none())]
      : [h('span', null, 'Server'), h('span', { class: sv ? '' : 'bad' }, sv ? sv.name + (c.up ? ' ✓' : ' ✗') : none())];
    const el = h('div', { class: 'card' + (c.breach ? ' sel' : ''), style: c.breach ? 'border-color:var(--bad)' : '' },
      h('div', { class: 'row spread' }, h('h4', null, (c.story ? '★ ' : '') + c.cust, c.geo ? h('span', { class: 'tag geo', title: t('ct.geoHelp') }, t('ct.geo')) : null, c.eco ? h('span', { class: 'tag eco', title: t('ct.ecoHelp') }, t('ct.eco')) : null, sitePayTag(s, c)), h('span', { class: 'good' }, fmtMoney(c.pay) + '/h')),
      c.eco && s.energy.greenShare < C.ECO_SHARE ? h('span', { class: 'small warn' }, t('ct.ecoLow', { p: C.ECO_SHARE })) : null,
      h('div', { class: 'row' }, reqTags(c.req)),
      h('div', { class: 'kv' },
        places,
        h('span', null, t('ct.avail')), h('span', { class: c.breach ? 'bad' : c.D > budget * 0.6 ? 'warn' : '' }, (av * 100).toFixed(2) + ' % / ' + slaText(c.sla)),
        h('span', null, t('ct.downtime')), h('span', null, fmtDur(c.D) + ' / ' + fmtDur(budget)),
        h('span', null, t('ct.left')), h('span', null, fmtDur(c.end - s.time)),
        h('span', null, t('ct.earned')), h('span', null, fmtMoney(c.earned))),
      trekOf(s, c) ? h('div', { class: 'row' }, btn(t('dt.follow'), () => followContract(ui, c), { cls: 'small ghost', id: 'dt-f-' + c.id })) : null,
    );
    if (assignFor === c.id) {
      const list = h('div', { class: 'list' });
      // A server can take this contract next to others of the same service if their share of the hardware leaves enough.
      const others = (v: Server) => v.contracts.filter((id) => id !== c.id && s.contracts[id]).map((id) => s.contracts[id].req);
      const two = REMOTE.some((r) => siteOwned(s, r));
      const cand = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.id !== c.server && v.id !== c.server2)
        .map((v) => ({ v, n: others(v).length, miss: unmetShared(v, c.req, others(v)) }))
        .sort((a, b) => a.miss.length - b.miss.length || a.n - b.n);
      for (const { v, n, miss } of cand.slice(0, 8)) {
        list.appendChild(h('div', { class: 'item' }, h('div', { class: 'grow' }, h('b', null, v.name + (two ? ' · ' + t('site.' + siteOf(s, v.id)) : '')), h('span', { class: 'small ' + (miss.length ? 'bad' : 'dim') }, miss.length ? t('r.req_' + miss[0]) : specLine(v) + (n ? ' · ' + (n === 1 ? t('mg.shares1') : t('mg.sharesN', { n })) : ''))),
          btn(t('ct.assign'), () => { assignFor = ''; send({ c: 'assign', contract: c.id, server: v.id }); }, { cls: 'small primary', disabled: miss.length > 0 })));
      }
      if (!cand.length) list.appendChild(h('span', { class: 'dim small' }, t('mg.noFreeServer')));
      el.appendChild(list);
    }
    if (cancelAsk === c.id) {
      el.appendChild(h('div', { class: 'row right' }, h('span', { class: 'warn small grow' }, t('mg.cancelAsk', { n: fmtMoney(Math.round(c.pay * 12)) })),
        btn(t('ui.no'), () => { cancelAsk = ''; ui.renderNow(); }, { cls: 'small' }), btn(t('ui.yes'), () => { cancelAsk = ''; send({ c: 'cancel', contract: c.id }); }, { cls: 'small danger' })));
    } else {
      el.appendChild(h('div', { class: 'row right' },
        s.watch || c.colony ? null : btn(t('mg.cancel'), () => { cancelAsk = c.id; ui.renderNow(); }, { cls: 'small ghost' }),
        sv || sv2 ? btn(t('ct.unassign'), () => send({ c: 'assign', contract: c.id, server: null }), { cls: 'small' }) : null,
        btn(assignFor === c.id ? t('ui.close') : needsServer(c) ? t('ct.assign') : t('mg.reassign'), () => { assignFor = assignFor === c.id ? '' : c.id; ui.renderNow(); }, { cls: 'small ' + (needsServer(c) ? 'primary' : ''), id: 'pick-' + c.id })));
    }
    return el;
  }

  // ------------------------------------------------------------------ shop

  function addRef(req: Req, s: SimState) {
    const ref = referenceBuild(req, s.research.done);
    if (!ref) return;
    const add = (p: string, n: number) => { cart[p] = Math.min(99, (cart[p] ?? 0) + n); };
    add(ref.case, 1); add(ref.mb, 1); add(ref.cpu, ref.cpus); add(ref.ram, ref.rams); add(ref.disk, ref.disks); add(ref.psu, 1); add(ref.nic, 1);
    if (ref.gpu) add(ref.gpu, ref.gpuN ?? 1);
  }

  function shop(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const list = h('div', { class: 'shop-list', 'data-scroll': 'shop' });
    if (!atTerminal) list.appendChild(h('p', { class: 'warn' }, t('shop.onlyTerminal')));
    const au = auctionCard(ui, s); if (au) list.appendChild(au);
    if (s.fair) list.appendChild(fairCard(s));
    const cn = cargoCard(ui, s); if (cn) list.appendChild(cn);
    if (s.junk) list.appendChild(h('div', { class: 'card', 'data-id': 'as-junk' }, h('div', { class: 'row spread' }, h('b', null, t('as.junk')), h('span', { class: 'small dim' }, t('as.junkN', { n: s.junk }))), h('div', { class: 'row spread' }, h('span', { class: 'small dim grow' }, t('as.junkHelp', { m: fmtMoney(JUNK_PAY) })), btn(t('as.tab'), () => ui.openGadget(() => ui.openMgmt('shop')), { cls: 'small', id: 'as-junk-go' }))));
    if (s.mode !== 'tutorial') list.appendChild(restockCard(s, send));
    const need = Object.values(s.contracts).filter(needsServer);
    if (need.length) {
      list.appendChild(h('div', { class: 'card', style: 'margin-bottom:.5rem' }, h('b', null, t('shop.suggest')), h('span', { class: 'small dim' }, t('shop.suggestHelp')),
        h('div', { class: 'row' }, need.slice(0, 6).map((c) => btn(c.cust, () => { addRef(c.req, s); ui.renderNow(); }, { cls: 'small', id: 'suggest-' + c.id })))));
    }
    // Filters: one kind of part, and without the parts that still need research.
    list.appendChild(h('div', { class: 'row', style: 'margin:.4rem 0' },
      chips<PartKind | ''>('shop-kind', shopKind, [['', t('shop.all')], ...SHOP_KINDS.map((k): [PartKind, string] => [k, t('kind.' + k)])], (v) => { shopKind = v; ui.renderNow(); }),
      btn(t(shopHideLocked ? 'shop.showLocked' : 'shop.hideLocked'), () => { shopHideLocked = !shopHideLocked; ui.renderNow(); }, { cls: 'small ghost', id: 'shop-locked' })));
    let shown = 0;
    for (const kind of SHOP_KINDS) {
      if (shopKind && kind !== shopKind) continue;
      const parts = PART_LIST.filter((x) => x.kind === kind && !(shopHideLocked && x.research && !s.research.done.includes(x.research)));
      if (!parts.length) continue;
      shown += parts.length;
      list.appendChild(h('h3', null, t('kind.' + kind)));
      for (const p of parts) {
        const locked = !!p.research && !s.research.done.includes(p.research);
        const n = cart[p.id] ?? 0;
        list.appendChild(h('div', { class: 'shop-item' + (locked ? ' locked' : ''), 'data-id': 'shop-' + p.id },
          h('div', null, h('b', null, partName(p.id)), h('div', { class: 'small dim' }, locked ? t('shop.locked', { r: t('res.' + p.research) }) : partInfo(p) + (s.inv[p.id] ? ' · ' + t('shop.have', { n: s.inv[p.id] }) : ''))),
          partPrice(s, p.id) < p.price ? h('span', { class: 'nowrap' }, h('s', { class: 'dim small' }, fmtMoney(p.price)), ' ', h('b', { class: 'good' }, fmtMoney(partPrice(s, p.id)))) : h('span', { class: 'nowrap' }, fmtMoney(p.price)),
          locked ? h('span') : h('span', { class: 'qty' },
            btn('−', () => { if (cart[p.id] > 1) cart[p.id]--; else delete cart[p.id]; ui.renderNow(); }, { cls: 'small', disabled: !n }),
            h('b', null, n), btn('+', () => { cart[p.id] = Math.min(99, n + 1); ui.renderNow(); }, { cls: 'small', id: 'plus-' + p.id }))));
      }
    }
    if (!shown) list.appendChild(h('p', { class: 'dim', 'data-id': 'shop-none' }, t('shop.noneHere')));
    usedMarket(list, s, send);
    const lines = Object.entries(cart);
    const sum = lines.reduce((a, [p, n]) => a + partPrice(s, p) * n, 0);
    const ship = lines.length ? (express ? Math.max(60, Math.round(sum * 0.12)) : shipping(s)) : 0;
    const total = sum + ship;
    const cartEl = h('div', { class: 'shop-cart' },
      h('b', null, t('shop.cart')),
      h('div', { class: 'lines', 'data-scroll': 'cart' }, lines.length ? lines.map(([p, n]) => h('div', { class: 'row spread small' }, h('span', null, n + '× ' + partName(p)), h('span', null, fmtMoney(partPrice(s, p) * n)))) : h('span', { class: 'dim small' }, t('shop.empty'))),
      h('div', { class: 'seg' }, h('button', { class: express ? '' : 'on', onclick: () => { express = false; ui.renderNow(); } }, t('shop.standard', { t: C.DELIVERY })), h('button', { class: express ? 'on' : '', onclick: () => { express = true; ui.renderNow(); } }, t('shop.express', { t: C.DELIVERY_EXPRESS }))),
      h('div', { class: 'kv' }, h('span', null, t('shop.shipping')), h('span', null, fmtMoney(ship)), h('span', null, t('shop.total')), h('span', { class: total > s.money ? 'bad' : '' }, h('b', null, fmtMoney(total)))),
      h('div', { class: 'row' }, btn(t('shop.clear'), () => { for (const k of Object.keys(cart)) delete cart[k]; ui.renderNow(); }, { cls: 'small ghost', disabled: !lines.length }),
        h('span', { class: 'grow' }), btn(t('shop.order'), () => { send({ c: 'order', parts: { ...cart }, express }); if (total <= s.money) for (const k of Object.keys(cart)) delete cart[k]; ui.renderNow(); }, { cls: 'good', disabled: !atTerminal || !lines.length || total > s.money, id: 'order' })),
      Object.values(s.orders).length ? h('div', { class: 'small dim' }, t('shop.pending'), Object.values(s.orders).map((o) => h('div', null, '• ' + Object.values(o.parts).reduce((a, b) => a + b, 0) + ' ' + t('shop.parts') + ' – ' + fmtDur(o.eta - s.time)))) : null,
    );
    body.appendChild(h('div', { class: 'shop' }, list, cartEl));
  }

  /** Automatic restocking: a switch, a minimum per spare part, and a suggestion from what the servers use. */
  function restockCard(s: SimState, send: (c: Cmd) => void) {
    const r = s.restock;
    // How many of each spare part the servers hold: the base for the suggestion.
    const used: Record<string, number> = {};
    const add = (id: string | null | undefined) => { if (id) used[id] = (used[id] ?? 0) + 1; };
    for (const v of Object.values(s.servers)) {
      if (v.loc.t !== 'rack') continue;
      for (const d of v.disks) add(d.p);
      add(v.psu); add('fan');
      for (const g of v.gpus ?? []) add(g);
    }
    const ids = [...new Set([...Object.keys(used), ...Object.keys(r.min)])].filter((id) => PARTS[id] && isSpare(PARTS[id].kind))
      .sort((a, b) => PARTS[a].kind.localeCompare(PARTS[b].kind) || PARTS[a].price - PARTS[b].price);
    const suggest = () => { for (const id of ids) send({ c: 'restock', part: id, min: Math.max(1, Math.ceil((used[id] ?? 0) / 8)) }); send({ c: 'restock', on: true }); };
    const card = h('div', { class: 'card' + (r.on ? ' sel' : ''), 'data-id': 'restock', style: 'margin-bottom:.5rem' },
      h('div', { class: 'row spread' }, h('h4', null, t('rs.title')), btn(r.on ? t('ui.on') : t('ui.off'), () => send({ c: 'restock', on: !r.on }), { cls: 'small ' + (r.on ? 'on' : ''), id: 'restock-toggle' })),
      h('span', { class: 'small dim' }, restockOpen ? t('rs.help', { n: fmtMoney(C.RESTOCK_RESERVE) }) : t('rs.short')));
    if (!ids.length) { card.appendChild(h('span', { class: 'small dim' }, t('rs.none'))); return card; }
    // The list stays folded until asked for: the parts for sale come first.
    if (!restockOpen) {
      // The quick way stays one click away: the suggestion sets the amounts and switches it on.
      card.appendChild(h('div', { class: 'row right' }, btn(t('rs.set'), () => { restockOpen = true; ui.renderNow(); }, { cls: 'small', id: 'restock-open' }),
        r.on ? null : btn(t('rs.suggest'), suggest, { cls: 'small primary', id: 'restock-suggest' })));
      return card;
    }
    for (const id of ids) {
      const n = r.min[id] ?? 0;
      card.appendChild(h('div', { class: 'row', 'data-id': 'restock-' + id },
        h('span', { class: 'grow small' }, partName(id) + ' · ' + t('rs.have', { n: s.inv[id] ?? 0 }) + (used[id] ? ' · ' + t('rs.used', { n: used[id] }) : '')),
        h('span', { class: 'qty' },
          btn('−', () => send({ c: 'restock', part: id, min: n - 1 }), { cls: 'small', disabled: !n }),
          h('b', null, n), btn('+', () => send({ c: 'restock', part: id, min: n + 1 }), { cls: 'small', disabled: n >= C.RESTOCK_MAX, id: 'restock-plus-' + id }))));
    }
    card.appendChild(h('div', { class: 'row right' }, btn(t('rs.fold'), () => { restockOpen = false; ui.renderNow(); }, { cls: 'small ghost', id: 'restock-fold' }), btn(t('rs.suggest'), suggest, { cls: 'small', id: 'restock-suggest' })));
    return card;
  }

  /** The hardware fair: when, and what is cheaper. */
  function fairCard(s: SimState) {
    const f = s.fair!, on = !!fairNow(s);
    return h('div', { class: 'card' + (on ? ' sel' : ''), 'data-id': 'fair', style: 'margin-bottom:.5rem' },
      h('div', { class: 'row spread' }, h('h4', null, t('fair.title')), h('span', { class: on ? 'good' : 'dim' }, on ? t('ev.running', { t: fmtDur(f.until - s.time) }) : t('ev.in', { t: fmtDur(f.at - s.time) }))),
      h('span', { class: 'small' }, t('fair.what', { a: Math.round(C.FAIR_OFF * 100), b: Math.round(C.FAIR_OFF_KIND * 100), k: t('kind.' + f.kind) })),
      h('span', { class: 'small dim' }, t('fair.help')));
  }

  /** The used market: parts from the store are listed and sold to a buyer a few hours later, for more than at the bench. */
  function usedMarket(list: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    if (s.mode === 'tutorial') return;
    list.appendChild(h('h3', { 'data-id': 'market' }, t('mk.title')));
    list.appendChild(h('p', { class: 'small dim' }, t('mk.help')));
    for (const l of s.market) list.appendChild(h('div', { class: 'shop-item' },
      h('div', null, h('b', null, l.n + '× ' + partName(l.part)), h('div', { class: 'small dim' }, t('mk.sells', { n: fmtMoney(l.price), t: fmtDur(Math.max(0, l.sells - s.time)) }))),
      h('span', { class: 'tag acc' }, t('mk.listed')),
      btn(t('mk.unlist'), () => send({ c: 'unlist', id: l.id }), { cls: 'small ghost', id: 'unlist-' + l.id })));
    const full = s.market.length >= C.MARKET_MAX;
    if (full) list.appendChild(h('p', { class: 'small warn' }, t('mk.full', { n: C.MARKET_MAX })));
    const have = PART_LIST.filter((p) => (s.inv[p.id] ?? 0) > 0);
    if (!have.length) list.appendChild(h('p', { class: 'small dim' }, t('mk.empty')));
    for (const p of have) {
      const n = s.inv[p.id];
      list.appendChild(h('div', { class: 'shop-item' },
        h('div', null, h('b', null, partName(p.id) + '  ×' + n), h('div', { class: 'small dim' }, partInfo(p))),
        btn(t('mk.list', { n: fmtMoney(Math.round(p.price * (C.MARKET_SHARE + 0.05))) }), () => send({ c: 'list', part: p.id, n: 1 }), { cls: 'small', disabled: full, id: 'list-' + p.id }),
        n > 1 ? btn(t('mk.listAll', { n }), () => send({ c: 'list', part: p.id, n }), { cls: 'small ghost', disabled: full }) : h('span')));
    }
  }

  // ------------------------------------------------------------------ research

  function research(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const cur = s.research.cur;
    if (cur) {
      const n = RESEARCH.find((r) => r.id === cur.id)!;
      body.appendChild(h('div', { class: 'row', style: 'margin-bottom:.6rem' }, h('b', null, t('res.running', { r: t('res.' + cur.id) })), h('div', { class: 'meter grow' }, h('i', { style: `width:${Math.round((1 - cur.left / n.time) * 100)}%` })), h('span', { class: 'dim' }, fmtDur(cur.left))));
    } else body.appendChild(h('p', { class: 'dim small' }, t('res.help')));
    const tree = h('div', { class: 'tree' });
    for (const n of RESEARCH) {
      const done = s.research.done.includes(n.id);
      const running = cur?.id === n.id;
      const stageLock = s.mode === 'career' && s.stage < n.stage;
      const reqLock = n.req.filter((r) => !s.research.done.includes(r));
      const why = done || running ? '' : stageLock ? t('res.needStage', { n: n.stage }) : reqLock.length ? t('res.needs', { r: reqLock.map((r) => t('res.' + r)).join(', ') }) : cur ? t('r.research_busy') : n.cost > s.money ? t('r.no_money') : '';
      tree.appendChild(h('div', { class: 'card' + (done ? ' done' : running ? ' sel' : stageLock || reqLock.length ? ' off' : ''), 'data-id': 'rn-' + n.id },
        h('div', { class: 'row spread' }, h('h4', null, t('res.' + n.id)), done ? h('span', { class: 'tag good' }, t('res.done')) : running ? h('span', { class: 'tag acc' }, t('res.busy')) : h('span', { class: 'nowrap' }, fmtMoney(n.cost))),
        h('span', { class: 'small dim' }, t('resd.' + n.id)),
        done || running ? null : h('div', { class: 'row' }, h('span', { class: 'small grow ' + (why ? 'warn' : 'dim') }, why || fmtDur(n.time)),
          btn(t('res.start'), () => send({ c: 'research', id: n.id }), { cls: 'small primary', disabled: !!why, id: 'res-' + n.id }))));
    }
    body.appendChild(tree);
  }

  /** One site at a time: a row of buttons for the own ones (`tag` adds a word to each), and on request one for those still
   *  to buy. Returns the site to show. With only one site and nothing to choose the row stays away. */
  function pickSite(body: HTMLElement, s: SimState, tag?: (site: SiteId) => string, fresh?: { n: number; first: boolean }): SiteId | 'new' {
    const own = SITE_IDS.filter((id) => siteOwned(s, id)), here = siteAt(game.player.x, game.player.z), key = (game.session?.meta.gid ?? '') + here;
    if (siteSelAt !== key) { siteSelAt = key; siteSel = ''; }
    const at: SiteId | 'new' = siteSel === 'new' ? (fresh ? 'new' : own.includes(here) ? here : 'hq') : siteSel && own.includes(siteSel) ? siteSel : fresh?.first ? 'new' : own.includes(here) ? here : 'hq';
    if (own.length > 1 || fresh) body.appendChild(h('div', { class: 'row chips sites', 'data-id': 'site-pick' },
      own.map((id) => chip(t(id === 'hq' ? 'site.hq' : 'map.short.' + id) + (tag ? ' ' + tag(id) : ''), at === id, () => { siteSel = id; }, 'site-' + id)),
      fresh ? h('button', { class: 'chip new' + (at === 'new' ? ' on' : ''), 'data-id': 'site-new', onclick: () => { siteSel = 'new'; ui.renderNow(); } }, '+ ' + t('mg.newSites'), fresh.n ? h('span', { class: 'badge' }, fresh.n) : null) : null));
    return at;
  }

  // ------------------------------------------------------------------ expansion

  /** Which sites could be bought: the moon only shows once it is within sight. */
  function forSale(s: SimState) { return SITE_IDS.filter((id) => !siteOwned(s, id) && (id !== MOON || moonShown(s)) && (id !== MARS || marsOpen(s))); }

  function build(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const left = forSale(s), open = left.filter((id) => roomUnlocked(s, id as RoomId));
    // A career goal that asks for a room at a site not owned yet leads straight there.
    const goal = s.mode === 'career' && s.stage <= LAST_STAGE && STAGES[s.stage - 1].goals.some((g) => g.k === 'room' && (left as string[]).includes(String(g.id)));
    const at = pickSite(body, s, undefined, left.length ? { n: open.length, first: goal } : undefined);
    if (at === 'new') { newSites(body, s, send, left); return; }
    const cards = h('div', { class: 'cards' });
    if (at === MOON) body.appendChild(h('p', { class: 'dim small' }, t('mo.short')));
    if (at === MARS) body.appendChild(h('p', { class: 'dim small' }, t('ms.short')));
    else if (at !== 'hq' && at !== 'dc2') body.appendChild(h('p', { class: 'dim small' }, t('mg.climate.' + siteKind(at))));
    for (const def of ROOMS.filter((r) => r.site === at)) cards.appendChild(roomCard(s, def, send));
    // What protects this site: its battery against power cuts, and who may come in.
    if (at !== MOON) cards.append(upsCard(s, at, send), accessCard(s, at, send));
    body.appendChild(cards);

    body.appendChild(h('h3', null, t('mg.infraAll')));
    const away = SITE_IDS.some((id) => id !== 'hq' && siteOwned(s, id));
    const up = UPLINK_LEVELS[s.infra.uplink], upN = UPLINK_LEVELS[s.infra.uplink + 1];
    const fb = FIBER_LEVELS[s.infra.fiber], fbN = FIBER_LEVELS[s.infra.fiber + 1];
    body.appendChild(h('div', { class: 'col' },
      h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h4', null, t('o.router')), h('span', null, fmtMbps(uplinkMbps(s)) + ' · ' + up.ports + ' Ports')),
        upN ? upgradeButton(s, send, 'uplink', undefined, s.infra.uplink + 1, upN.price, t('dev.uplinkNext', { s: fmtMbps(upN.mbps), p: upN.ports, f: fmtMoney(upN.fee) })) : h('span', { class: 'dim small' }, t('r.max_level'))),
      away ? h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h4', null, t('o.fiber')), h('span', null, fmtMbps(fb.mbps) + ' · ' + fb.ports + ' Ports' + (s.infra.fiber2 ? ' · ' + t('dev.fiber2Short') : ''))),
        fbN ? upgradeButton(s, send, 'fiber', undefined, s.infra.fiber + 1, fbN.price, t('dev.fiberNext', { s: fmtMbps(fbN.mbps), p: fbN.ports, f: fmtMoney(fbN.fee) })) : null,
        s.infra.fiber2 || !s.rooms.dc2?.owned ? null : upgradeButton(s, send, 'fiber2', undefined, 1, FIBER2.price, t('dev.fiber2', { f: fmtMoney(FIBER2.fee) }))) : null,
      h('div', { class: 'card' }, h('h4', null, t('dev.ddos')), ddosBox(s, send)),
      securityCard(s, send),
      h('p', { class: 'dim small' }, t('mg.pduHint')),
    ));
  }

  /** The sites still to buy: what each is like and what it costs, those that are open first. */
  function newSites(body: HTMLElement, s: SimState, send: (c: Cmd) => void, left: SiteId[]) {
    body.appendChild(h('p', { class: 'dim small' }, t('mg.siteInfo', { f: fmtMoney(FIBER_LEVELS[1].fee) })));
    const cards = h('div', { class: 'cards' });
    for (const site of [...left].sort((a, b) => Number(roomUnlocked(s, b as RoomId)) - Number(roomUnlocked(s, a as RoomId)))) {
      const def = ROOM[site], ok = roomUnlocked(s, def.id);
      cards.appendChild(h('div', { class: 'card' + (ok ? '' : ' off'), 'data-id': 'new-' + site }, h('div', { class: 'row spread' }, h('h4', null, t('site.' + site)), h('span', { class: 'small dim nowrap' }, t('mg.rent', { n: fmtMoney(def.rent) }))),
        h('span', { class: 'small' }, def.moon ? t('mo.short') : def.mars ? t('ms.short') : site === 'dc2' ? t('mg.site2Info', { f: fmtMoney(FIBER_LEVELS[1].fee) }) : t('mg.climate.' + siteKind(site))),
        h('div', { class: 'row right' }, ok ? null : h('span', { class: 'small warn grow' }, t(def.moon ? 'mo.need' : 'r.need_stage')),
          def.mars ? btn(t('ms.open'), () => ui.openSpace(() => openMgmt(ui, 'build'), 'mars'), { cls: 'small', id: 'open-mars' })
            : def.moon ? btn(t('mo.open'), () => ui.openMoon(() => openMgmt(ui, 'build')), { cls: 'small', id: 'open-moon' })
            : site === SHIP ? btn(t('ship.open'), () => ui.openShip(() => openMgmt(ui, 'build')), { cls: 'small', id: 'open-ship' })
            : btn(t('mg.buyRoom', { n: fmtMoney(def.price) }), () => { siteSel = site; send({ c: 'buyRoom', room: def.id }); }, { cls: 'small primary', disabled: !ok || def.price > s.money, id: 'room-' + def.id }))));
    }
    body.appendChild(cards);
  }

  function roomCard(s: SimState, def: (typeof ROOMS)[number], send: (c: Cmd) => void): HTMLElement {
    const rs = s.rooms[def.id];
    const racks = Object.values(s.racks).filter((k) => k.room === def.id).length;
    const free = def.slots.findIndex((_, i) => slotFree(s, rackId(def.id, i)));
    const card = h('div', { class: 'card' + (rs.owned ? '' : ' off') }, h('div', { class: 'row spread' }, h('h4', null, t('room.' + def.id)), h('span', { class: 'small dim' }, t('mg.rent', { n: fmtMoney(roomRent(s, def.id)) }))));
    if (rs.owned && def.office) {
      const team = STAFF.filter((r) => s.staff[r.id]).length;
      card.append(h('div', { class: 'kv' }, h('span', null, t('mg.tab.staff')), h('span', null, team + ' / ' + STAFF.length)),
        h('div', { class: 'row right' }, btn(t('mg.tab.staff') + ' …', () => { tab = 'staff'; ui.renderNow(); }, { cls: 'small', id: 'office-team' })));
    } else if (rs.owned) {
      card.append(
        h('div', { class: 'kv' }, h('span', null, 'Racks'), h('span', null, racks + ' / ' + def.slots.length), h('span', null, t('mg.cooling')), h('span', null, t('dev.level') + ' ' + rs.cool + ' / ' + def.maxCool + ' · ' + fmtWatts(COOL_LEVELS[rs.cool].cap))),
        h('div', { class: 'row right' },
          def.mars ? btn(t('ms.open'), () => ui.openSpace(() => openMgmt(ui, 'build'), 'mars'), { cls: 'small primary', id: 'open-mars' }) : def.moon ? btn(t('mo.open'), () => ui.openMoon(() => openMgmt(ui, 'build')), { cls: 'small primary', id: 'open-moon' }) : def.id === SHIP ? btn(t('ship.open'), () => ui.openShip(() => openMgmt(ui, 'build')), { cls: 'small primary', id: 'open-ship' }) : null,
          btn(t('mg.buyRack', { n: fmtMoney(sitePrice(def.site, C.RACK_PRICE)) }), () => send({ c: 'buyRack', room: def.id, slot: free }), { cls: 'small', disabled: free < 0 || sitePrice(def.site, C.RACK_PRICE) > s.money, id: 'rack-' + def.id }),
          def.water ? null : btn(t('mg.coolBtn'), () => ui.openDevice({ k: 'cooler', id: def.id }), { cls: 'small' })));
    } else {
      const site2 = !def.campus || !!s.rooms.dc2?.owned, ok = roomUnlocked(s, def.id) && site2;
      if (def.campus) card.append(h('span', { class: 'small' }, t('mg.campusInfo')));
      card.append(h('span', { class: 'small dim' }, def.office ? t('mg.officeInfo') : t('mg.roomInfo', { n: def.slots.length })),
        h('div', { class: 'row right' }, ok ? null : h('span', { class: 'small warn grow' }, t(site2 ? 'r.need_stage' : 'r.need_site2')),
          btn(t('mg.buyRoom', { n: fmtMoney(def.price) }), () => send({ c: 'buyRoom', room: def.id }), { cls: 'small primary', disabled: !ok || def.price > s.money, id: 'room-' + def.id })));
    }
    return card;
  }

  function upsCard(s: SimState, site: SiteId, send: (c: Cmd) => void): HTMLElement {
    const pw = s.power[site], ups = UPS_LEVELS[pw.ups], upsN = UPS_LEVELS[pw.ups + 1];
    return h('div', { class: 'card stacked', 'data-id': 'ups-' + site }, h('div', { class: 'row spread' }, h('h4', null, t('o.ups')), h('span', null, pw.ups ? fmtWatts(ups.cap) + ' · ' + Math.round(upsShare(s, site) * 100) + ' %' : t('o.noUps'))),
      upsN ? upgradeButton(s, send, 'ups', site, pw.ups + 1, upsN.price, t(pw.ups === 0 ? 'dev.upsBuy' : 'dev.upsNext', { w: fmtWatts(upsN.cap), m: Math.round(upsN.wm / upsN.cap) })) : h('span', { class: 'dim small' }, t('r.max_level')));
  }

  /** Access control at a site: it keeps burglars out. */
  function accessCard(s: SimState, site: SiteId, send: (c: Cmd) => void): HTMLElement {
    const has = s.research.done.includes('security');
    return h('div', { class: 'card' }, h('h4', null, t('sec.access')), s.security.access[site] ? h('p', { class: 'good small' }, t('sec.accessOn'))
      : [h('span', { class: 'small ' + (has ? 'dim' : 'warn') }, has ? t('sec.accessHelp') : t('r.need_research')),
        h('div', { class: 'row right' }, btn(t('mg.buyRoom', { n: fmtMoney(C.ACCESS_PRICE) }), () => send({ c: 'security', what: 'access', site }), { cls: 'small primary', disabled: !has || C.ACCESS_PRICE > s.money, id: 'sec-access-' + site }))]);
  }

  /** Protection that works by itself: the subscription against ransomware. */
  function securityCard(s: SimState, send: (c: Cmd) => void): HTMLElement {
    const has = s.research.done.includes('security'), sec = s.security;
    const card = h('div', { class: 'card' }, h('h4', null, t('sec.title')),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('sec.sub')), h('div', { class: 'small ' + (has ? 'dim' : 'warn') }, has ? t('sec.subHelp', { n: fmtMoney(C.SEC_FEE) }) : t('r.need_research'))),
        btn(sec.sub ? t('ui.on') : t('ui.off'), () => send({ c: 'security', what: sec.sub ? 'unsub' : 'sub' }), { cls: sec.sub ? 'on' : '', disabled: !has && !sec.sub, id: 'sec-sub' })));
    return card;
  }

  // ------------------------------------------------------------------ statistics

  function stats(body: HTMLElement, s: SimState) {
    const H = s.hist.h, D = s.hist.d;
    const short = (v: number) => (Math.abs(v) >= 10000 ? Math.round(v / 1000) + "k" : fmtNum(Math.round(v)));
    const hourLabel = (x: number) => t('hud.day', { d: Math.floor(x / 24) + 1 }) + ' ' + String(x % 24).padStart(2, '0') + ':00';
    const dayLabel = (d: number) => t('hud.day', { d: d + 1 });
    body.appendChild(h('div', { class: 'row' }, h('p', { class: 'dim small grow' }, t('stat.help')),
      btn([icon('time'), t('rt.short')], () => openRetro(ui, () => openMgmt(ui, 'stats')), { cls: 'small', id: 'stat-retro' }),
      btn(statTable ? t('stat.charts') : t('stat.table'), () => { statTable = !statTable; ui.renderNow(); }, { cls: 'small', id: 'stat-table' })));
    if (!H.length) { body.appendChild(h('p', { class: 'dim' }, t('stat.none'))); return; }
    if (statTable) {
      const tbl = h('table', { class: 't' }, h('tr', null, h('th', null, t('stat.day')), h('th', { class: 'num' }, t('fin.inc')), h('th', { class: 'num' }, t('fin.costs')), h('th', { class: 'num' }, t('fin.op')), h('th', { class: 'num' }, t('hud.rep')), h('th', { class: 'num' }, 'PUE')));
      for (const d of [...D].reverse()) tbl.appendChild(h('tr', null, h('td', null, dayLabel(d.d)), h('td', { class: 'num' }, fmtNum(d.inc)), h('td', { class: 'num' }, fmtNum(d.cost)),
        h('td', { class: 'num ' + (d.profit < 0 ? 'bad' : '') }, fmtNum(d.profit)), h('td', { class: 'num' }, d.rep + ' %'), h('td', { class: 'num' }, d.pue ? d.pue.toFixed(2) : '–')));
      body.appendChild(D.length ? tbl : h('p', { class: 'dim' }, t('stat.noDays')));
      return;
    }
    if (D.length >= 2) body.appendChild(lineChart({ title: t('stat.days'), x: D.map((d) => dayLabel(d.d)), fmt: short,
      series: [{ name: t('fin.inc'), color: FIN_INCOME, values: D.map((d) => d.inc) }, { name: t('fin.costs'), color: FIN_COST, values: D.map((d) => d.cost) }] }));
    else body.appendChild(h('p', { class: 'dim small' }, t('stat.noDays')));
    const hx = H.map((x) => hourLabel(x.h));
    body.appendChild(lineChart({ title: t('stat.rate'), x: hx, fmt: short, series: [{ name: t('hud.rate'), color: FIN_INCOME, values: H.map((x) => x.inc) }] }));
    body.appendChild(lineChart({ title: t('stat.power'), x: hx, fmt: (v) => fmtNum(v) + ' kW', series: [{ name: t('hud.power'), color: FIN_COST, values: H.map((x) => x.kw) }] }));
    if (s.ai.ver > 0 || H.some((x) => x.users > 0)) body.appendChild(lineChart({ title: t('stat.users'), x: hx, fmt: short, series: [{ name: t('ai.users'), color: FIN_INCOME, values: H.map((x) => x.users) }] }));
    if (D.length >= 2) body.appendChild(lineChart({ title: t('stat.rep'), x: D.map((d) => dayLabel(d.d)), fmt: (v) => v + ' %', series: [{ name: t('hud.rep'), color: FIN_INCOME, values: D.map((d) => d.rep) }] }));
  }

  // ------------------------------------------------------------------ energy and weather

  function energyTab(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const e = s.energy, has = s.research.done.includes('energy'), sites = SITE_IDS.filter((id) => siteOwned(s, id)), two = sites.length > 1;
    const chf = (v: number) => 'CHF ' + v.toFixed(2);
    const buy = (label: string, sub: string, price: number, id: string, cmd: Cmd) => {
      const why = !has ? t('r.need_research') : price > s.money ? t('r.no_money') : '';
      return h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, label), h('div', { class: 'small ' + (why ? 'warn' : 'dim') }, why || sub)),
        btn(t('mg.buyRoom', { n: fmtMoney(price) }), () => send(cmd), { cls: 'small primary', disabled: !!why, id }));
    };
    body.append(castPanel(s), h('p', { class: 'dim small' }, t('en.help')));
    // Right now.
    body.appendChild(h('div', { class: 'kv' },
      h('span', null, t('en.price')), h('span', null, chf(e.price) + ' / kWh · ' + t(e.manager ? 'en.byManager' : e.tariff === 'dyn' ? 'en.dyn' : 'en.fix')),
      h('span', null, t('en.outside')), h('span', { class: e.heat ? 'bad' : '' }, e.out.toFixed(1) + ' °C · ' + t('season.' + seasonOf(s.time)) + (e.heat ? ' · ' + t('en.heatWave') : '')),
      h('span', null, t('en.sun')), h('span', null, Math.round(sites.reduce((a, id) => a + s.power[id].sun, 0) / 100) / 10 + ' kW · ' + t('en.clouds', { p: Math.round(e.clouds * 100) })),
      h('span', null, t('en.pue')), h('span', { class: e.pue <= C.GREEN_PUE ? 'good' : '' }, e.pue.toFixed(2) + (e.pueDay ? ' · ' + t('en.pueDay', { p: e.pueDay.toFixed(2) }) : '')),
      h('span', null, t('en.green')), h('span', { class: e.green ? 'good' : 'dim' }, e.green ? t('en.greenOn', { p: Math.round((C.GREEN_PAY - 1) * 100) }) : t('en.greenOff', { p: C.GREEN_PUE.toFixed(2) })),
      e.heatInc > 0 ? [h('span', null, t('en.heatInc')), h('span', { class: 'good' }, fmtMoney(e.heatInc) + ' / h')] : []));

    // The electricity contract and the manager that takes this decision off the player.
    body.appendChild(h('h3', null, t('en.contract')));
    const opt = (id: 'fix' | 'dyn', sub: string) => h('button', { class: 'opt' + (e.tariff === id && !e.manager ? ' on' : ''), 'data-id': 'tariff-' + id, disabled: e.manager, onclick: () => send({ c: 'tariff', tariff: id }) },
      h('b', null, t('en.' + id)), h('span', null, sub));
    body.appendChild(h('div', { class: 'opts' },
      opt('fix', t('en.fixSub', { p: chf(C.KWH) })),
      opt('dyn', t('en.dynSub', { a: chf(C.KWH * 0.55), b: chf(C.KWH), c: chf(C.KWH * 1.6) }))));
    body.appendChild(e.manager ? h('p', { class: 'good small' }, t('en.managerOn'))
      : buy(t('en.manager'), t('en.managerSub'), C.MANAGER_PRICE, 'buy-manager', { c: 'energy', what: 'manager' }));

    // Own power plants, CO2 and the share of green power.
    const pl = s.plant, wN = WIND_LEVELS[pl.wind + 1], hN = HYDRO_LEVELS[pl.hydro + 1], plantOk = s.mode !== 'career' || s.stage >= C.PLANT_STAGE;
    const plant = h('div', { class: 'card', 'data-id': 'plant' }, h('h4', null, t('en.plant')),
      h('span', { class: 'small dim' }, t('en.plantHelp', { f: Math.round(C.FEED_IN * 100), p: Math.round((C.ECO_PAY - 1) * 100), s: C.ECO_SHARE })),
      h('div', { class: 'kv' },
        h('span', null, t('en.wind')), h('span', null, WIND_LEVELS[pl.wind].kw + ' kW · ' + t('en.windNow', { p: Math.round(windNow(s.time) * 100) })),
        h('span', null, t('en.hydro')), h('span', null, HYDRO_LEVELS[pl.hydro].kw + ' kW'),
        h('span', null, t('en.plantNow')), h('span', { class: e.plantW > 0 ? 'good' : 'dim' }, fmtWatts(e.plantW) + (e.feedInc > 0 ? ' · ' + t('en.feed', { n: fmtMoney(e.feedInc) }) : '')),
        h('span', null, t('en.co2')), h('span', null, t('en.co2Now', { n: fmtNum(Math.round(e.co2)), y: fmtNum(e.co2Day) })),
        h('span', null, t('en.share')), h('span', { class: e.greenShare >= C.ECO_SHARE ? 'good' : '' }, t('en.shareDay', { p: e.greenShare }) + (e.greenShare >= C.ECO_SHARE ? ' · ' + t('en.ecoOn') : ''))));
    if (!plantOk) plant.appendChild(h('p', { class: 'small warn' }, t('r.need_stage')));
    else {
      if (wN) plant.appendChild(buy(t('en.windNext', { n: wN.kw }), t('en.windSub'), wN.price, 'buy-wind', { c: 'energy', what: 'wind' }));
      if (hN) plant.appendChild(buy(t('en.hydroNext', { n: hN.kw }), t('en.hydroSub'), hN.price, 'buy-hydro', { c: 'energy', what: 'hydro' }));
    }
    body.appendChild(h('h3', null, t('en.plant')));
    body.appendChild(plant);

    // Per site: solar roof, battery and waste heat, one site at a time.
    body.appendChild(h('h3', null, t('en.sites')));
    const site = pickSite(body, s, (id) => (s.power[id].solar || s.power[id].battery ? '☀' : ''));
    if (site === MOON) body.appendChild(h('div', { class: 'card' }, h('h4', null, t('site.mond')), h('span', { class: 'small dim' }, t('mo.short')),
      h('div', { class: 'row right' }, btn(t('mo.open'), () => ui.openMoon(() => openMgmt(ui, 'energy')), { cls: 'small primary', id: 'energy-moon' }))));
    else if (site !== 'new') {
      const p = s.power[site], sol = SOLAR_LEVELS[p.solar], solN = SOLAR_LEVELS[p.solar + 1], bat = BATTERY_LEVELS[p.battery], batN = BATTERY_LEVELS[p.battery + 1];
      const card = h('div', { class: 'card' }, h('h4', null, t('site.' + site)),
        h('div', { class: 'kv' },
          h('span', null, t('en.solar')), h('span', null, sol.kw ? sol.kw + ' kWp · ' + t('en.now', { n: (p.sun / 1000).toFixed(1) + ' kW' }) : t('en.none')),
          h('span', null, t('en.battery')), h('span', null, bat.kwh ? bat.kwh + ' kWh · ' + Math.round((p.bat / bat.kwh) * 100) + ' %' : t('en.none')),
          h('span', null, t('en.grid')), h('span', null, (p.grid2 / 1000).toFixed(1) + ' kW')));
      // No sun reaches the bottom of a lake.
      if (solN && SITE_CLIMATE[site].sun > 0) card.appendChild(buy(t('en.solarNext', { n: solN.kw }), t('en.solarSub'), solN.price, 'buy-solar-' + site, { c: 'energy', what: 'solar', site }));
      if (batN) card.appendChild(buy(t('en.batteryNext', { n: batN.kwh, k: batN.kw }), t('en.batterySub'), batN.price, 'buy-battery-' + site, { c: 'energy', what: 'battery', site }));
      card.appendChild(p.heatSale ? h('p', { class: 'good small' }, t('en.heatSaleOn'))
        : buy(t('en.heatSale'), t('en.heatSaleSub'), C.HEAT_SALE_PRICE, 'buy-heat-' + site, { c: 'energy', what: 'heatSale', site }));
      body.appendChild(card);
    }
  }

  // ------------------------------------------------------------------ robots

  function robots(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const has = s.research.done.includes('robots');
    body.appendChild(h('p', { class: 'dim small' }, t('rb.help')));
    if (!has) body.appendChild(h('p', { class: 'warn' }, t('r.need_research')));
    const count = (id: SiteId) => Object.values(s.robots).filter((r) => r.site === id).length;
    const site = pickSite(body, s, (id) => count(id) + '/' + C.ROBOTS_PER_SITE);
    if (site !== 'new') {
      const mine = Object.values(s.robots).filter((r) => r.site === site).sort((a, b) => a.bay - b.bay);
      body.appendChild(h('h3', null, t('rb.dock') + ' · ' + t('site.' + site) + ' (' + mine.length + ' / ' + C.ROBOTS_PER_SITE + ')'));
      const list = h('div', { class: 'cards' });
      for (const r of mine) {
        const tk = r.task, sv = tk?.server ? s.servers[tk.server] : null;
        const what = !r.on ? t('rb.off') : !tk ? t('rb.idle') : tk.ph === 'go' ? t('rb.go', { s: sv?.name ?? '', p: t('rk.' + tk.k) }) : tk.ph === 'work' ? t('rb.work', { s: sv?.name ?? '', p: t('rk.' + tk.k) }) : t('rb.back');
        list.appendChild(h('div', { class: 'card' + (tk && r.on ? ' sel' : '') },
          h('div', { class: 'row spread' }, h('h4', null, icon('robot'), ' ' + r.name), h('span', { class: 'tag ' + (r.on ? 'good' : '') }, r.on ? t('ui.on') : t('ui.off'))),
          h('span', { class: 'small ' + (tk && r.on ? '' : 'dim') }, what),
          r.part ? h('span', { class: 'small dim' }, t('rb.carries', { p: partName(r.part) })) : null,
          h('div', { class: 'row right' }, btn(r.on ? t('rb.stop') : t('rb.start'), () => send({ c: 'robot', id: r.id, on: !r.on }), { cls: 'small', id: 'robot-' + r.id }))));
      }
      if (!mine.length) list.appendChild(h('p', { class: 'dim small' }, t('rb.none')));
      body.appendChild(list);
      const why = !has ? t('r.need_research') : mine.length >= C.ROBOTS_PER_SITE ? t('rb.full') : C.ROBOT_PRICE > s.money ? t('r.no_money') : '';
      body.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('rb.buy')), h('div', { class: 'small ' + (why ? 'warn' : 'dim') }, why || t('rb.fee', { f: fmtMoney(C.ROBOT_FEE) }))),
        btn(t('mg.buyRoom', { n: fmtMoney(C.ROBOT_PRICE) }), () => send({ c: 'buyRobot', site }), { cls: 'primary', disabled: !!why, id: 'buy-robot-' + site })));
    }
  }

  // ------------------------------------------------------------------ the own AI

  function aiTab(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const ai = s.ai, has = s.research.done.includes('ai');
    const meter = (v: number, max: number, cls = '') => h('div', { class: 'meter grow ' + cls }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, max > 0 ? v / max : 0)) * 100)}%` }));
    const nodes = (k: 'train' | 'infer') => Object.values(s.servers).filter((v) => v.svc === k).map((v) => ({ v, n: ai.nodes[v.id] }));
    // Name and version.
    const inp = h('input', { type: 'text', value: ai.name, maxLength: 16, style: 'width:9rem' });
    body.appendChild(h('div', { class: 'row' }, icon('chip'), h('b', null, ai.name), h('span', { class: 'tag ' + (ai.ver ? 'good' : '') }, ai.ver ? 'v' + ai.ver : t('ai.none')),
      h('span', { class: 'grow' }), h('span', { class: 'dim small' }, t('ai.name')), inp, btn(t('ui.ok'), () => send({ c: 'aiName', name: inp.value }), { cls: 'small' })));
    body.appendChild(h('p', { class: 'dim small' }, t('ai.help')));
    if (!has) body.appendChild(h('p', { class: 'warn' }, t('ai.needResearch')));

    // ----- training -----
    body.appendChild(h('h3', null, t('ai.training')));
    const run = ai.run, next = aiVersion(run ? run.v : ai.ver + 1);
    const train = nodes('train');
    if (run && next) {
      const left = ai.tf > 0 ? (next.need - run.done) / ai.tf : Infinity;
      body.appendChild(h('div', { class: 'card sel' },
        h('div', { class: 'row spread' }, h('h4', null, t('ai.runTitle', { n: ai.name, v: run.v })), h('b', null, Math.floor((run.done / next.need) * 100) + ' %')),
        h('div', { class: 'row' }, meter(run.done, next.need, 'good')),
        h('div', { class: 'kv' },
          h('span', null, t('ai.speed')), h('span', { class: ai.tf ? '' : 'bad' }, fmtNum(ai.tf) + ' TFLOPS'),
          h('span', null, t('ai.eta')), h('span', null, Number.isFinite(left) ? fmtDur(left) : t('ai.stalled')),
          h('span', null, t('ai.ckpt')), h('span', null, Math.floor((run.ckpt / next.need) * 100) + ' % · ' + t('ai.ckptNext', { t: fmtDur(Math.max(0, run.next - s.time)) }))),
        h('p', { class: 'dim small' }, t('ai.ckptHelp')),
        h('div', { class: 'row right' }, btn(t('ai.stop'), () => send({ c: 'aiStop' }), { cls: 'small ghost', id: 'ai-stop' }))));
    } else if (next) {
      const tf = train.reduce((a, x) => a + (x.v.gpus ?? []).reduce((b, g) => { const p = PARTS[g]; return b + (p?.kind === 'gpu' && p.vram >= next.vram ? p.tf : 0); }, 0), 0);
      const why = !has ? t('r.need_research') : next.cost > s.money ? t('r.no_money') : '';
      body.appendChild(h('div', { class: 'card' },
        h('div', { class: 'row spread' }, h('h4', null, t('ai.next', { n: ai.name, v: next.v })), h('span', { class: 'nowrap' }, fmtMoney(next.cost))),
        h('div', { class: 'kv' },
          h('span', null, t('ai.work')), h('span', null, fmtNum(next.need) + ' TFLOPS·min'),
          h('span', null, t('ai.cards')), h('span', null, t('ai.cardsV', { g: next.vram })),
          h('span', null, t('ai.etaNow')), h('span', { class: tf ? '' : 'warn' }, tf ? fmtDur(next.need / tf) + ' · ' + fmtNum(tf) + ' TFLOPS' : t('ai.noTrainers'))),
        h('div', { class: 'row right' }, why ? h('span', { class: 'small warn grow' }, why) : null, btn(t('ai.start'), () => send({ c: 'aiTrain' }), { cls: 'small primary', disabled: !!why, id: 'ai-train' }))));
    } else body.appendChild(h('p', { class: 'good' }, t('ai.allDone', { n: ai.name })));
    body.appendChild(serverTable(train, 'train'));

    // ----- customers' training jobs: they come first on every card that can hold them -----
    if (ai.offers.length || ai.jobs.length) {
      body.append(h('h3', null, t('tj.title')), h('p', { class: 'dim small' }, t('tj.help')));
      const cards = h('div', { class: 'cards' });
      for (const j of ai.jobs) {
        const left = (j.tf ?? 0) > 0 ? (j.need - j.done) / (j.tf ?? 1) : Infinity, due = (j.due ?? 0) - s.time;
        cards.appendChild(h('div', { class: 'card sel' },
          h('div', { class: 'row spread' }, h('h4', null, j.cust), h('b', null, Math.floor((j.done / j.need) * 100) + ' %')),
          h('div', { class: 'row' }, meter(j.done, j.need, 'good')),
          h('div', { class: 'kv' },
            h('span', null, t('ai.speed')), h('span', { class: j.tf ? '' : 'bad' }, fmtNum(j.tf ?? 0) + ' TFLOPS'),
            h('span', null, t('tj.due')), h('span', { class: left > due ? 'warn' : '' }, fmtDur(due)),
            h('span', null, t('tj.pay')), h('span', { class: 'good' }, fmtMoney(j.pay)))));
      }
      for (const o of ai.offers) {
        cards.appendChild(h('div', { class: 'card' },
          h('div', { class: 'row spread' }, h('h4', null, o.cust), h('span', { class: 'small dim' }, t('mg.expires', { t: fmtDur(o.exp - s.time) }))),
          h('div', { class: 'kv' },
            h('span', null, t('ai.work')), h('span', null, fmtNum(o.need) + ' TFLOPS·min'),
            h('span', null, t('ai.cards')), h('span', null, t('ai.cardsV', { g: o.vram })),
            h('span', null, t('tj.time')), h('span', null, fmtDur(o.dur)),
            h('span', null, t('tj.pay')), h('span', { class: 'good' }, fmtMoney(o.pay))),
          h('div', { class: 'row right' }, btn(t('mg.decline'), () => send({ c: 'trainJob', id: o.id, accept: false }), { cls: 'small ghost' }),
            btn(t('mg.accept'), () => send({ c: 'trainJob', id: o.id, accept: true }), { cls: 'small good', disabled: !has, id: 'job-' + o.id }))));
      }
      body.appendChild(cards);
    }

    // ----- running it -----
    body.appendChild(h('h3', null, t('ai.running')));
    if (ai.ver) {
      body.appendChild(h('div', { class: 'row' }, h('span', { class: 'dim' }, t('ai.live')),
        btn(t('ui.off'), () => send({ c: 'aiDeploy', v: 0 }), { cls: 'small' + (ai.live === 0 ? ' on' : '') }),
        AI_VERSIONS.filter((x) => x.v <= ai.ver).map((x) => btn('v' + x.v, () => send({ c: 'aiDeploy', v: x.v }), { cls: 'small' + (ai.live === x.v ? ' on' : ''), id: 'ai-live-' + x.v }))));
      const L = aiVersion(ai.live);
      const target = L ? Math.round(L.demand * (0.4 + (0.6 * s.rep) / 100)) : 0;
      body.appendChild(h('div', { class: 'kv', style: 'margin:.5rem 0' },
        h('span', null, t('ai.users')), h('span', { class: 'row' }, meter(ai.users, target), h('b', null, fmtNum(ai.users) + ' / ' + fmtNum(target))),
        h('span', null, t('ai.cap')), h('span', { class: ai.cap < target ? 'warn' : 'good' }, fmtNum(ai.cap) + ' · ' + t('ai.instN', { n: ai.inst })),
        h('span', null, t('ai.income')), h('span', { class: 'good' }, fmtMoney(ai.inc) + ' / h')));
      if (L && ai.cap < target) body.appendChild(h('p', { class: 'small warn' }, t('ai.moreCap', { n: Math.ceil((target - ai.cap) / L.users) })));
    } else body.appendChild(h('p', { class: 'dim small' }, t('ai.notYet')));
    body.appendChild(serverTable(nodes('infer'), 'infer'));

    // ----- versions and what the AI does for the data center -----
    body.appendChild(h('h3', null, t('ai.versions')));
    const tbl = h('table', { class: 't' }, h('tr', null, h('th', null, ''), h('th', { class: 'num' }, t('ai.colSize')), h('th', { class: 'num' }, t('ai.colUsers')), h('th', { class: 'num' }, t('ai.colDemand')), h('th', { class: 'num' }, t('ai.colPrice')), h('th', null, t('ai.colPerk'))));
    for (const x of AI_VERSIONS) {
      tbl.appendChild(h('tr', { class: x.v <= ai.ver ? '' : 'dim' }, h('td', { class: 'nowrap' }, h('b', null, 'v' + x.v), x.v <= ai.ver ? ' ✓' : ''), h('td', { class: 'num' }, x.vram + ' GB'), h('td', { class: 'num' }, String(x.users)),
        h('td', { class: 'num' }, fmtNum(x.demand)), h('td', { class: 'num' }, x.price.toFixed(2)), h('td', { class: 'small' }, x.v >= 2 ? t('ai.perk' + x.v) : '–')));
    }
    body.appendChild(tbl);
  }

  /** The servers that train or run the AI, with what they do or why they do nothing. */
  function serverTable(list: { v: Server; n: SimState['ai']['nodes'][string] | undefined }[], k: 'train' | 'infer'): HTMLElement {
    if (!list.length) return h('p', { class: 'dim small' }, t(k === 'train' ? 'ai.noTrainServers' : 'ai.noInferServers'));
    const tbl = h('table', { class: 't' }, h('tr', null, h('th', null, 'Server'), h('th', null, 'GPU'), h('th', { class: 'num' }, k === 'train' ? 'TFLOPS' : t('ai.instances')), k === 'infer' ? h('th', { class: 'num' }, t('ai.users')) : null, h('th', null, '')));
    for (const { v, n } of list) {
      tbl.appendChild(h('tr', null, h('td', null, h('b', null, v.name)), h('td', { class: 'small dim' }, v.gpus.length ? v.gpus.length + '× ' + partName(v.gpus[0]).replace('Vektor ', '') : '–'),
        h('td', { class: 'num' }, n ? String(k === 'train' ? n.tf : n.i) : '–'), k === 'infer' ? h('td', { class: 'num' }, n ? String(n.u) : '–') : null,
        h('td', { class: 'small ' + (n?.why ? 'warn' : 'good') }, n?.why ? t('ai.why.' + n.why) : n ? t('ai.ok') : '–'),
        h('td', { class: 'num' }, btn(t('a.screen'), () => ui.openServer(v.id), { cls: 'small' }))));
    }
    return tbl;
  }

  // ------------------------------------------------------------------ finances

  /** Every message of this session, newest first; optionally only the warnings. */
  function logTab(body: HTMLElement) {
    const all = ui.log, bad = all.filter((x) => x.lvl === 'warn' || x.lvl === 'bad');
    body.appendChild(h('div', { class: 'row chips' }, chip(t('flt.all') + ' (' + all.length + ')', !logBad, () => { logBad = false; }), chip(t('log.bad', { n: bad.length }), logBad, () => { logBad = true; }, 'log-bad')));
    const list = (logBad ? bad : all).slice().reverse();
    if (!list.length) { body.appendChild(h('p', { class: 'dim' }, t('log.none'))); return; }
    const tb = h('table', { class: 't log' });
    for (const x of list) {
      const c = x.at === null ? null : fmtClock(x.at);
      tb.appendChild(h('tr', null, h('td', { class: 'small dim nowrap' }, c ? t('hud.day', { d: c.day }) + ' ' + c.hm : ''), h('td', { class: x.lvl === 'bad' ? 'bad' : x.lvl === 'warn' ? 'warn' : x.lvl === 'good' ? 'good' : '' }, x.text)));
    }
    body.appendChild(tb);
  }

  /** The company: name, colour and logo, the title the reputation has earned, and decoration for the rooms. */
  function companyTab(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const co = s.company, col = CO_COLORS[co.color] ?? CO_COLORS[0], name = co.name || t('co.defaultName'), title = titleOf(s.rep);
    const logo = (shape: number, color: string, px = 16) => {
      const cv = h('canvas', { width: 16, height: 16, style: `width:${px * 2}px;height:${px * 2}px;image-rendering:pixelated` }) as HTMLCanvasElement;
      logoMark(cv.getContext('2d')!, 0, 0, 16, shape, color);
      return cv;
    };
    body.appendChild(h('div', { class: 'card sel', 'data-id': 'co-badge' }, h('div', { class: 'row' }, logo(co.logo, col, 20),
      h('div', { class: 'grow' }, h('h4', null, name), h('span', { class: 'small', style: 'color:' + col }, t('title.' + title)),
        h('div', { class: 'small dim' }, TITLES[title + 1] !== undefined ? t('co.nextTitle', { t: t('title.' + (title + 1)), n: TITLES[title + 1] }) : t('co.topTitle'))))));
    // Name, colour and logo right under the badge: short, and the megaprojects below would push them far down.
    const inp = h('input', { type: 'text', value: co.name, maxLength: 24, placeholder: t('co.defaultName'), style: 'width:14rem' }) as HTMLInputElement;
    body.appendChild(h('div', { class: 'row', style: 'margin:.5rem 0' }, h('b', null, t('co.name')), inp, btn(t('ui.ok'), () => send({ c: 'company', name: inp.value }), { cls: 'small primary', id: 'co-save' })));
    body.appendChild(h('div', { class: 'row', style: 'margin-bottom:.4rem' }, h('b', null, t('co.color')),
      CO_COLORS.map((c, i) => h('button', { class: 'swatch' + (i === co.color ? ' on' : ''), style: 'background:' + c, title: c, 'data-id': 'co-color-' + i, onclick: () => send({ c: 'company', color: i }) }))));
    body.appendChild(h('div', { class: 'row', style: 'margin-bottom:.6rem' }, h('b', null, t('co.logo')),
      [0, 1, 2, 3].map((i) => h('button', { class: 'tab' + (i === co.logo ? ' on' : ''), 'data-id': 'co-logo-' + i, onclick: () => send({ c: 'company', logo: i }) }, logo(i, col, 8)))));
    const ck = chronCard(ui, s, () => openMgmt(ui, 'company')); if (ck) body.appendChild(ck);
    const br = brandCard(ui, s); if (br) body.appendChild(br);
    const rv = reviewCard(s);
    if (rv) body.appendChild(rv);
    const rc = rivalCard(s, send);
    if (rc) body.appendChild(rc);
    if (awardsOpen(s)) body.appendChild(awardCard(s));
    body.appendChild(h('h3', null, t('co.titles')));
    body.appendChild(h('div', { class: 'col' }, TITLES.map((n, i) => h('div', { class: 'goal' + (s.rep >= n ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, t('title.' + i)), h('span', { class: 'n' }, n + ' %')))));
  }

  /** Decorations, room by room at the chosen site. */
  function decoTab(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    furnCatalog(ui, body, s);
    body.appendChild(h('h3', null, t('co.deco')));
    const co = s.company, site = pickSite(body, s);
    body.appendChild(h('p', { class: 'small dim' }, t('co.decoHelp')));
    const kinds = ['sign', 'plants', 'logo', 'lights'] as const;
    for (const r of ROOMS) {
      if (!s.rooms[r.id]?.owned || r.site !== site) continue;
      const have = co.deco[r.id] ?? [];
      body.appendChild(h('div', { class: 'item', 'data-id': 'deco-' + r.id }, h('b', { class: 'grow' }, t('room.' + r.id)),
        kinds.map((k) => have.includes(k) ? h('span', { class: 'tag good' }, '✓ ' + t('deco.' + k))
          : btn(t('deco.' + k) + ' · ' + fmtMoney(C.DECO_PRICE[k]), () => send({ c: 'deco', room: r.id, k }), { cls: 'small', disabled: C.DECO_PRICE[k] > s.money, id: 'deco-' + r.id + '-' + k }))));
    }
  }

  /** Quantum computers: buy, watch them cool down, take on the institutes' jobs. */
  function quantumTab(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    body.appendChild(h('p', { class: 'small dim' }, t('q.help', { a: C.QPU_TEMP_OK })));
    const list = Object.values(s.qpus);
    const cards = h('div', { class: 'cards' });
    for (const q of list) {
      const d = rackDef(q.id)!, room = s.rooms[d.room];
      cards.appendChild(h('div', { class: 'card' + (q.job ? ' sel' : ''), 'data-id': 'qpu-' + q.id },
        h('div', { class: 'row spread' }, h('h4', null, t('q.name') + ' · ' + t('room.' + d.room)), h('span', { class: 'small ' + (q.draw <= 0 ? 'bad' : q.cold < 1 ? 'warn' : 'good') }, qpuStatus(s, q))),
        h('div', { class: 'meter' }, h('i', { style: `width:${Math.round(Math.min(1, q.cold) * 100)}%` })),
        h('div', { class: 'kv' },
          h('span', null, t('q.cold')), h('span', null, q.cold >= 1 ? '0.015 K' : Math.round(300 - 299.985 * q.cold) + ' K'),
          h('span', null, t('hud.temp')), h('span', { class: q.q < 1 ? 'warn' : '' }, room.temp.toFixed(1) + ' °C · ' + t('q.quality', { p: Math.round(q.q * 100) })),
          h('span', null, t('hud.power')), h('span', null, fmtWatts(q.draw)))));
    }
    if (list.length) body.appendChild(cards);
    // Buying: one button per room with a free place, as long as fewer than the maximum stand.
    if (list.length < C.QPU_MAX) {
      const rooms = ROOMS.filter((r) => !r.moon && s.rooms[r.id]?.owned && r.slots.some((_, i) => slotFree(s, rackId(r.id, i))));
      body.appendChild(h('h3', null, t('q.buy', { n: fmtMoney(C.QPU_PRICE) })));
      body.appendChild(h('p', { class: 'small dim' }, t('q.buyHelp', { m: C.QPU_MAX, w: fmtWatts(C.QPU_W), h: fmtDur(C.QPU_COOL) })));
      body.appendChild(h('div', { class: 'row' }, rooms.map((r) => btn(t('room.' + r.id), () => send({ c: 'buyQpu', room: r.id, slot: r.slots.findIndex((_, i) => slotFree(s, rackId(r.id, i))) }),
        { cls: 'small', disabled: C.QPU_PRICE > s.money || !s.research.done.includes('quantum'), id: 'qbuy-' + r.id }))));
    }
    const Q = s.quantum;
    body.appendChild(h('h3', null, t('q.offers') + ' (' + Q.offers.length + ')'));
    if (!Q.offers.length) body.appendChild(h('p', { class: 'small dim' }, list.length ? t('q.noOffers') : t('q.needQpu')));
    const queued = qQueued(s);
    for (const o of Q.offers) body.appendChild(h('div', { class: 'card', 'data-id': 'qoffer-' + o.id },
      h('div', { class: 'row spread' }, h('h4', null, o.cust), h('span', { class: 'small dim' }, t('q.exp', { t: fmtDur(Math.max(0, o.exp - s.time)) }))),
      h('div', { class: 'kv' }, h('span', null, t('q.work')), h('span', null, fmtDur(o.need)), h('span', null, t('q.pay')), h('span', { class: 'good' }, fmtMoney(o.pay)),
        h('span', null, t('q.wait')), h('span', null, fmtDur(queued / Math.max(1, list.length)))),
      h('div', { class: 'row right' }, btn(t('mg.decline'), () => send({ c: 'qDecline', id: o.id }), { cls: 'small ghost' }), btn(t('mg.accept'), () => send({ c: 'qAccept', id: o.id }), { cls: 'small good', disabled: !list.length, id: 'qaccept-' + o.id }))));
    body.appendChild(h('h3', null, t('q.jobs') + ' (' + Q.jobs.length + ')'));
    for (const j of [...Q.jobs].sort((a, b) => (a.due ?? 0) - (b.due ?? 0))) {
      const on = list.some((q) => q.job === j.id);
      body.appendChild(h('div', { class: 'card' + (on ? ' sel' : '') },
        h('div', { class: 'row spread' }, h('h4', null, j.cust), h('span', { class: 'small ' + ((j.due ?? 0) - s.time < 120 ? 'warn' : 'dim') }, t('q.due', { t: fmtDur(Math.max(0, (j.due ?? 0) - s.time)) }))),
        h('div', { class: 'meter' }, h('i', { style: `width:${Math.round((j.done / j.need) * 100)}%` })),
        h('span', { class: 'small dim' }, (on ? t('q.computing') : t('q.queued')) + ' · ' + fmtDur(Math.max(0, j.need - j.done)) + ' · ' + fmtMoney(j.pay))));
    }
  }

  /** Today's three small tasks. */
  function dailyCard(s: SimState) {
    const d = s.daily;
    if (!d || !dailyOpen(s) || !d.tasks.length) return null;
    const card = h('div', { class: 'card', 'data-id': 'daily', style: 'margin-top:.5rem' },
      h('div', { class: 'row spread' }, h('h4', null, t('dly.title')), h('span', { class: 'small dim' }, t('dly.reward', { n: fmtMoney(d.reward) }))));
    for (const task of d.tasks) {
      const p = dailyProgress(s, d, task);
      const fmt = (n: number) => (task.k === 'earn' || task.k === 'rate' || task.k === 'spot' ? fmtMoney(n) : task.k === 'green' ? fmtNum(n) + ' %' : fmtNum(n));
      const right = task.k === 'clean' ? (task.done ? '✓' : cleanHolds(s, task) ? t('dly.holds') : t('dly.failed')) : fmt(p.cur) + ' / ' + fmt(p.need);
      card.appendChild(h('div', { class: 'goal' + (p.done ? ' done' : ''), 'data-id': 'daily-' + task.k }, h('span', { class: 'led' }), h('span', null, t('dly.' + task.k, { n: fmt(task.need) })), h('span', { class: 'n' }, right),
        task.k === 'clean' ? h('span') : h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(Math.min(1, p.cur / Math.max(1, p.need)) * 100)}%` }))));
    }
    const left = (d.day + 1) * C.DAY - s.time;
    card.appendChild(h('span', { class: 'small dim' }, (d.all ? t('dly.allDone') : t('dly.bonus', { n: fmtMoney(d.reward) })) + ' · ' + t('dly.left', { t: fmtDur(Math.max(0, left)) })));
    return card;
  }

  /** The spot market: one switch, the rest happens on its own. */
  function spotCard(s: SimState, send: (c: Cmd) => void) {
    const sp = s.spot, lvl = sp.mult >= 1.2 ? 'high' : sp.mult <= 0.8 ? 'low' : 'mid';
    return h('div', { class: 'card' + (sp.on ? ' sel' : ''), 'data-id': 'spot', style: 'margin-bottom:.6rem' },
      h('div', { class: 'row spread' }, h('h4', null, t('spot.title')),
        btn(t(sp.on ? 'spot.off' : 'spot.on'), () => send({ c: 'spot', on: !sp.on }), { cls: 'small' + (sp.on ? '' : ' primary'), id: 'spot-toggle' })),
      h('span', { class: 'small dim' }, t('spot.help')),
      h('div', { class: 'kv' },
        h('span', null, t('spot.price')), h('span', { class: lvl === 'high' ? 'good' : lvl === 'low' ? 'warn' : '' }, sp.mult.toFixed(2) + '× · ' + t('spot.' + lvl)),
        h('span', null, t('spot.rented')), h('span', null, sp.on ? t('spot.what', { c: sp.cores, g: sp.gpus }) : '–'),
        h('span', null, t('spot.inc')), h('span', { class: sp.inc > 0 ? 'good' : 'dim' }, '+' + fmtMoney(sp.inc) + '/h'),
        h('span', null, t('spot.total')), h('span', null, fmtMoney(sp.total))));
  }

  function money(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    if (spotOpen(s)) body.appendChild(spotCard(s, send));
    const row = (label: string, a: number, b: number, sign = -1) => h('tr', null, h('td', null, label), h('td', { class: 'num ' + (sign > 0 ? 'good' : '') }, (sign > 0 ? '+' : '−') + fmtNum(Math.abs(a))), h('td', { class: 'num dim' }, (sign > 0 ? '+' : '−') + fmtNum(Math.abs(b))));
    const L = s.ledger, P = s.ledgerPrev;
    const net = (l: typeof L) => l.inc - l.power - l.rent - l.fees - l.pen - (l.wage ?? 0) - l.buy;
    // Today's income and costs as bars on one scale; the white mark is yesterday's value. The table below has the exact figures.
    const cats: [string, number, number, boolean][] = [[t('fin.inc'), L.inc, P.inc, true], [t('fin.power'), L.power, P.power, false], [t('fin.rent'), L.rent, P.rent, false], [t('fin.fees'), L.fees, P.fees, false], ...(L.wage || P.wage ? [[t('fin.wage'), L.wage, P.wage ?? 0, false] as [string, number, number, boolean]] : []), [t('fin.pen'), L.pen, P.pen, false], [t('fin.buy'), L.buy, P.buy, false]];
    const top = Math.max(1, ...cats.flatMap((c) => [c[1], c[2]]));
    const pct = (v: number) => Math.round((Math.max(0, v) / top) * 1000) / 10;
    body.appendChild(h('h3', null, t('fin.chart')));
    body.appendChild(h('div', { class: 'fin-chart' }, cats.map(([name, a, b, inc]) => [
      h('span', { class: 'name' }, name),
      h('div', { class: 'track', title: name + ': ' + t('fin.today') + ' ' + fmtMoney(a) + ' · ' + t('fin.yesterday') + ' ' + fmtMoney(b) },
        h('i', { style: `width:${pct(a)}%;background:${inc ? FIN_INCOME : FIN_COST}` }), b > 0 ? h('u', { style: `left:calc(${pct(b)}% - .1rem)` }) : null),
      h('span', { class: 'val' }, fmtNum(a)),
    ])));
    body.appendChild(h('div', { class: 'legend' }, h('span', null, h('i', { style: 'background:' + FIN_INCOME }), t('fin.inc')), h('span', null, h('i', { style: 'background:' + FIN_COST }), t('fin.costs')), h('span', null, h('u'), t('fin.yesterday'))));
    body.appendChild(h('div', { class: 'gap' }));
    body.appendChild(h('table', { class: 't' },
      h('tr', null, h('th', null, ''), h('th', { class: 'num' }, t('fin.today')), h('th', { class: 'num' }, t('fin.yesterday'))),
      row(t('fin.inc'), L.inc, P.inc, 1), row(t('fin.power'), L.power, P.power), row(t('fin.rent'), L.rent, P.rent), row(t('fin.fees'), L.fees, P.fees), ...(L.wage || P.wage ? [row(t('fin.wage'), L.wage, P.wage ?? 0)] : []), row(t('fin.pen'), L.pen, P.pen),
      h('tr', { class: 'sub' }, h('td', null, t('fin.op')), h('td', { class: 'num' }, fmtNum(dayProfit(L))), h('td', { class: 'num dim', 'data-id': 'op-prev' }, fmtNum(dayProfit(P)))),
      row(t('fin.buy'), L.buy, P.buy),
      h('tr', null, h('td', null, h('b', null, t('fin.net'))), h('td', { class: 'num ' + (net(L) < 0 ? 'bad' : 'good') }, h('b', null, fmtNum(net(L)))), h('td', { class: 'num dim' }, fmtNum(net(P))))));
    const day = ROOMS.reduce((a, r) => a + (s.rooms[r.id].owned ? roomRent(s, r.id) : 0), portFee(s));
    body.appendChild(h('p', { class: 'dim small' }, t('fin.fixed', { rent: fmtMoney(day), kwh: fmtMoney(C.KWH), load: fmtWatts(totalLoad(s)), fee: fmtMoney(UPLINK_LEVELS[s.infra.uplink].fee + (s.infra.ddosSub ? C.DDOS_SUB_FEE : 0) + (REMOTE.filter((r) => siteOwned(s, r)).length * FIBER_LEVELS[s.infra.fiber].fee + (s.rooms.dc2?.owned && s.infra.fiber2 ? FIBER2.fee : 0)) + Object.keys(s.robots).length * C.ROBOT_FEE + (s.security.sub ? C.SEC_FEE : 0)) })));
    // The last bill for time away.
    if (s.offline) body.append(h('h3', null, t('off.last')), invoice(s.offline));
    // High scores: what counts, and the player's own records.
    if (s.mode !== 'tutorial') {
      const rec = scores.records(), best = s.mode === 'endless' ? rec.endless : rec.career;
      body.appendChild(h('h3', null, t('fin.board')));
      body.appendChild(h('div', { class: 'card', 'data-id': 'board' },
        h('div', { class: 'kv' },
          h('span', null, t('fin.boardBest')), h('span', { class: best ? 'good' : 'dim' }, best ? fmtMoney(best.n) + ' · ' + t('hud.day', { d: best.day }) : t('fin.boardNone')),
          s.mode === 'career' ? [h('span', null, t('fin.boardDays')), h('span', { class: rec.days ? 'good' : 'dim' }, rec.days ? t('fin.boardDaysN', { n: rec.days }) : t('fin.boardNone'))] : null),
        h('span', { class: 'small dim' }, t(s.mode === 'endless' ? 'fin.boardHelp.endless' : 'fin.boardHelp.career'))));
    }
    body.appendChild(h('h3', null, t('fin.loan')));
    const max = maxLoan(s), steps = max >= 400000 ? [10000, 50000, 200000, 1000000] : max >= 60000 ? [1000, 5000, 20000, 100000] : [500, 1000, 5000, 20000];
    if (!steps.includes(loanAmt)) loanAmt = steps[1];
    body.appendChild(h('div', { class: 'card' },
      h('div', { class: 'kv' }, h('span', null, t('fin.loanNow')), h('span', { class: s.loan > 0 ? 'warn' : '' }, fmtMoney(s.loan)), h('span', null, t('fin.loanMax')), h('span', null, fmtMoney(max))),
      h('span', { class: 'small dim' }, t('fin.loanHelp')),
      h('div', { class: 'row' }, h('div', { class: 'seg' }, steps.map((n) => h('button', { class: loanAmt === n ? 'on' : '', onclick: () => { loanAmt = n; ui.renderNow(); } }, fmtNum(n)))), h('span', { class: 'grow' }),
        btn(t('fin.repay'), () => send({ c: 'loan', a: 'repay', n: loanAmt }), { cls: 'small', disabled: s.loan <= 0 || s.money <= 0 }),
        btn(t('fin.take'), () => send({ c: 'loan', a: 'take', n: loanAmt }), { cls: 'small primary', disabled: s.loan + loanAmt > max, id: 'loan-take' }))));
    body.appendChild(h('h3', null, t('fin.stats')));
    const c = fmtClock(s.time);
    body.appendChild(h('div', { class: 'kv' },
      h('span', null, t('hud.time')), h('span', null, t('hud.day', { d: c.day }) + ' ' + c.hm),
      h('span', null, t('fin.earned')), h('span', null, fmtMoney(s.stats.earned)),
      h('span', null, t('fin.built')), h('span', null, s.stats.built),
      h('span', null, t('fin.done')), h('span', null, s.stats.done),
      h('span', null, t('fin.lost')), h('span', null, s.stats.lost),
      h('span', null, t('fin.swaps')), h('span', null, s.stats.swaps)));
  }

  // ------------------------------------------------------------------ career

  function career(body: HTMLElement, s: SimState) {
    const cur = Math.min(s.stage, LAST_STAGE + 1), seen = s.tale?.done ?? [];
    if (seen.length) body.appendChild(h('div', { class: 'card', 'data-id': 'tale-list', style: 'margin-bottom:.5rem' }, h('h4', null, t('tale.sofar')), h('div', { class: 'row chips' }, seen.map((id) => h('button', { class: 'chip', 'data-id': 'tale-again-' + id, onclick: () => ui.openTale(id, () => openMgmt(ui, 'career')) }, t('tale.t.' + id))))));
    const bk = bookCard(ui, s); if (bk) body.appendChild(bk);
    if (cur > LAST_STAGE) body.appendChild(h('div', { class: 'card' + (bk ? '' : ' sel') }, h('h4', null, t('stage.17')), h('div', { class: 'row' }, h('span', { class: 'grow' }, t('car.done')), btn(t('bk.credits'), () => { ui.close(); ui.openCredits(bookDone(s), () => openMgmt(ui, 'career')); }, { cls: 'small', id: 'car-credits' }))));
    const list = h('div', { class: 'col' });
    STAGES.forEach((st, i) => {
      const n = i + 1;
      if (n > cur + 1 && n !== LAST_STAGE) return;
      const state = n < cur ? 'done' : n === cur ? 'now' : 'next';
      const card = h('div', { class: 'card' + (state === 'now' ? ' sel' : state === 'next' ? ' off' : '') },
        h('div', { class: 'row spread' }, h('h4', null, t('car.stage', { n }) + ' · ' + t('stage.' + n)), state === 'done' ? h('span', { class: 'tag good' }, t('res.done')) : h('span', { class: 'small dim' }, t('car.reward', { n: fmtMoney(st.reward) }))));
      if (state !== 'done') {
        for (const g of st.goals) {
          const p = state === 'now' ? goalProgress(s, g) : { cur: 0, need: 'n' in g ? g.n : 1, done: false };
          card.appendChild(h('div', { class: 'goal' + (p.done ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, goalText(g)), h('span', { class: 'n' }, state === 'now' ? fmtNum(p.cur) + ' / ' + fmtNum(p.need) : fmtNum(p.need)),
            state === 'now' ? h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((p.done ? 1 : Math.min(1, p.cur / Math.max(1, p.need))) * 100)}%` })) : null));
          // An attack or a power cut for the goal is sure to come: say when, or that it is under way.
          if (state === 'now' && !p.done && (g.k === 'ddosOk' || g.k === 'outOk')) {
            const k = g.k === 'ddosOk' ? 'ddos' : 'outage', inc = Object.values(s.incidents).find((x) => x.k === k);
            card.appendChild(h('div', { class: 'small ' + (inc ? 'warn' : 'dim') }, inc ? t('goal.faultNow.' + k) : s.goalAt !== undefined ? t('goal.faultSoon.' + k, { t: fmtDur(Math.max(0, s.goalAt - s.time)) }) : t('goal.faultWait')));
          }
        }
        const news: string[] = [];
        if (st.room) news.push(t('room.' + st.room));
        if (n === C.CAMPUS_STAGE) news.push(t('room.campus'));
        if (st.svc) news.push(...st.svc.map((x) => t('svc.' + x)));
        if (st.fault) news.push(t('car.fault', { f: t('fault.' + st.fault) }));
        const res = RESEARCH.filter((r) => r.stage === n).map((r) => t('res.' + r.id));
        if (res.length) news.push(t('car.research', { r: res.join(', ') }));
        if (news.length) card.appendChild(h('div', { class: 'small dim' }, t('car.new') + ' ' + news.join(' · ')));
      }
      list.appendChild(card);
    });
    body.appendChild(list);
  }

  // ------------------------------------------------------------------ challenges

  function challenges(body: HTMLElement, s: SimState) {
    const done = CHALLENGES.filter((c) => s.chal.includes(c.id)).length;
    body.appendChild(h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h4', null, t('mg.tab.chal')), h('span', { class: 'tag' + (done === CHALLENGES.length ? ' good' : '') }, t('ch.count', { n: done, m: CHALLENGES.length }))),
      h('span', { class: 'small dim' }, t('ch.intro') + (chalView === 'open' ? ' ' + t('ch.nextHint') : '')),
      chips('ch-view', chalView, [['open', t('ch.open')], ['done', t('ch.done')], ['all', t('ch.all')]], (v) => { chalView = v; chLimit = CH_PAGE; ui.renderNow(); })));
    const list = h('div', { class: 'list' });
    // Open: of each series only the next step (and the pinned one), the closest to done at the top.
    const pick = chalView === 'open' ? chalNext(s) : CHALLENGES.filter((c) => chalView === 'all' || s.chal.includes(c.id));
    const pinned = CHALLENGES.find((c) => c.id === settings.pin && !s.chal.includes(c.id));
    if (chalView === 'open' && pinned && !pick.includes(pinned)) pick.push(pinned);
    const facts = chalFacts(s);
    const rows = pick.map((ch) => ({ ch, p: chalProgress(s, ch, facts), ok: s.chal.includes(ch.id) }))
      .sort((a, b) => Number(b.ch.id === settings.pin) - Number(a.ch.id === settings.pin) || Number(a.ok) - Number(b.ok) || b.p.cur / b.p.need - a.p.cur / a.p.need);
    for (const { ch, p, ok } of rows.slice(0, chLimit)) {
      const num = (n: number) => (ch.id.startsWith('money') ? fmtMoney(n) : fmtNum(n));
      const steps = chalSteps(ch.id), step = steps.findIndex((c) => c.id === ch.id) + 1;
      list.appendChild(h('div', { class: 'item ch-row' + (ok ? ' done' : ''), 'data-id': 'ch-' + ch.id },
        h('div', { class: 'grow' },
          h('b', null, (settings.pin === ch.id && !ok ? '📌 ' : '') + t('ch.' + ch.id), steps.length > 1 ? h('span', { class: 'small dim' }, ' · ' + t('ch.step', { n: step, m: steps.length })) : null),
          h('span', { class: 'small dim' }, t('chd.' + ch.id))),
        ok ? h('span', { class: 'tag good' }, t('res.done')) : h('div', { class: 'ch-side' },
          h('span', { class: 'small' }, num(p.cur) + ' / ' + num(p.need)),
          h('div', { class: 'bar acc' }, h('i', { style: `width:${Math.round(Math.min(1, p.cur / Math.max(1, p.need)) * 100)}%` })),
          h('span', { class: 'small dim' }, t('car.reward', { n: fmtMoney(ch.reward) }))),
        ok ? null : btn(t(settings.pin === ch.id ? 'ch.unpin' : 'ch.pin'), () => { settings.pin = settings.pin === ch.id ? '' : ch.id; saveSettings(); ui.renderNow(); }, { cls: 'small ghost', id: 'pin-' + ch.id })));
    }
    if (!rows.length) list.appendChild(h('p', { class: 'dim' }, t(chalView === 'done' ? 'ch.noneDone' : 'ch.noneOpen')));
    body.appendChild(list);
    if (rows.length > chLimit) body.appendChild(h('div', { class: 'row center' }, btn(t('mg.showMore', { n: rows.length - chLimit }), () => { chLimit += CH_PAGE; ui.renderNow(); }, { cls: 'small', id: 'ch-more' })));
  }

  // ------------------------------------------------------------------ team (co-op)

  /** The team jobs: how well attuned the team is, and one button per kind to start one right away. */
  function teamJobs(body: HTMLElement, s: SimState) {
    const ses = game.session!, tm = s.team, lvl = teamLevel(s), next = TEAM_LEVELS[lvl], prev = TEAM_LEVELS[lvl - 1] ?? 0, kinds = teamKinds(s);
    body.append(h('h3', null, t('tm.title')), h('p', { class: 'dim small' }, t('tm.help')),
      h('div', { class: 'card', 'data-id': 'team-level' }, h('div', { class: 'row spread' }, h('h4', null, t('tm.level', { n: lvl, m: TEAM_LEVELS.length })), h('span', { class: lvl ? 'good' : 'dim' }, t('tm.pay', { p: Math.round(lvl * TEAM_PAY * 100) }))),
        next ? [h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round(((tm.n - prev) / (next - prev)) * 100)}%` })), h('span', { class: 'small dim' }, t('tm.toNext', { n: next - tm.n }))] : h('span', { class: 'small good' }, t('tm.top'))));
    const why = tm.cur ? t('r.team_busy') : !teamOpen(s) ? t('r.team_two') : s.time < tm.asked ? t('tm.rest', { t: fmtDur(tm.asked - s.time) }) : '';
    if (why) body.appendChild(h('p', { class: 'small warn' }, why));
    body.appendChild(h('div', { class: 'cards' }, TEAM_KINDS.map((k) => h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h4', null, t('tm.k.' + k)), h('span', { class: 'small dim' }, tm.done[k] ? tm.done[k] + ' ×' : '')),
      h('span', { class: 'small' }, t('tm.d.' + k)), kinds.includes(k) ? null : h('span', { class: 'small warn' }, t('tm.needRoom')),
      h('div', { class: 'row right' }, btn(t('tm.go'), () => { ses.send({ c: 'team', a: 'ask', kind: k }); ui.close(); }, { cls: 'small primary', disabled: !!why || !kinds.includes(k), id: 'team-ask-' + k }))))));
  }

  function team(body: HTMLElement, s: SimState) {
    const ses = game.session!;
    const link = location.origin + location.pathname + '?room=' + (ses.code ?? '');
    body.appendChild(h('div', { class: 'card', style: 'align-items:center' }, h('span', { class: 'dim' }, t('team.code')), h('div', { class: 'code-big' }, ses.code ?? ''), h('span', { class: 'small dim' }, t('team.codeHelp')),
      btn(t('team.copy'), () => { void navigator.clipboard?.writeText(link).then(() => ui.toast(t('team.copied'), 'good'), () => ui.toast(link)); }, { cls: 'small', id: 'copy-link' })));
    // The own role: one of four, or none; what each does, and that it counts with two or more online.
    const mine = s.players[ses.me]?.role ?? null;
    body.appendChild(h('h3', null, t('team.role')));
    body.appendChild(h('div', { class: 'row wrap' }, chips<string>('role', mine ?? 'none', [['none', t('role.none')], ...ROLES.map((r) => [r, t('role.' + r)] as [string, string])], (v) => { ses.send({ c: 'role', role: v === 'none' ? null : (v as PlayerRole) }); ui.renderNow(); })));
    body.appendChild(h('p', { class: 'small', 'data-id': 'role-help' }, mine ? t('role.d.' + mine) : t('role.d.none')));
    body.appendChild(h('p', { class: 'dim small' }, t(rolesOn(s) ? 'team.roleOn' : 'team.roleOff')));
    body.appendChild(h('h3', null, t('team.players') + ' (' + Object.values(s.players).filter((p) => p.on).length + ' / 4)'));
    const list = h('div', { class: 'list' });
    for (const p of Object.values(s.players)) {
      list.appendChild(h('div', { class: 'item', 'data-id': 'player-' + p.id }, h('span', { class: 'swatch', style: `background:${PLAYER_COLORS[p.col % PLAYER_COLORS.length]}` }),
        h('div', { class: 'grow' }, h('b', null, p.name + (p.id === ses.me ? ' (' + t('team.you') + ')' : '')), h('span', { class: 'small dim' }, p.on ? (p.hold ? t('team.carrying') : t('team.online')) : t('team.offline'))),
        p.role ? h('span', { class: 'tag' + (rolesOn(s) ? ' good' : ''), 'data-id': 'role-of-' + p.id }, t('role.' + p.role)) : null));
    }
    body.appendChild(list);
    teamJobs(body, s);
    body.appendChild(h('p', { class: 'dim small' }, t(ses.status === 'online' ? 'team.ping' : 'al.reconnect', { n: ses.latency ?? 0 })));
    body.appendChild(h('p', { class: 'dim small' }, t('team.help')));
  }
}

