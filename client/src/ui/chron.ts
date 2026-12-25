// The chronicle as a book: a page for every season, with a picture of the town as it was, the figures, and on the other
// side what happened, with notes in the margin by whoever was there.
import { C, chronSeason, type ChronEntry, type ChronSeason, type Contract, type SimState } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { CITY_H, Town, paintCity } from '../pix/city';
import { makeCanvas } from '../pix/draw';
import { calmNow } from '../pix/pal';
import { icon } from './icons';
import type { UI } from './ui';
import { copyText } from './workshop';

const ICON: Record<string, string> = { start: 'home', begin: 'book', built1: 'server', built: 'server', cust1: 'team', cust: 'team', money: 'money', rep: 'rep', stage: 'flag', site: 'map', office: 'home', staff: 'team', outage: 'power', ddos: 'net', cool: 'temp', lost: 'down', quiet: 'check', storm: 'power', storm3: 'power', robot: 'robot', research: 'research', researchAll: 'research', ai: 'chip', qpu: 'atom', gold: 'medal', goldYear: 'medal', sub: 'build', brand: 'rack', mega: 'build', space: 'moon', cat: 'heart', finds: 'book', feast: 'gift', career: 'career', book: 'door', app: 'team' };
/** Who has scribbled something next to it. */
const NOTE: Record<string, string> = { built1: 'mara', built: 'mara', cust1: 'luca', cust: 'luca', money: 'nina', rep: 'luca', site: 'toni', office: 'jonas', outage: 'mara', ddos: 'kim', cool: 'mara', lost: 'luca', quiet: 'mara', storm: 'jonas', robot: 'nina', research: 'jonas', researchAll: 'jonas', ai: 'jonas', qpu: 'jonas', gold: 'luca', sub: 'nina', brand: 'mara', space: 'jonas', cat: 'nina', finds: 'ruth', career: 'ruth', book: 'noa', app: 'mara' };
export const CHRON_KINDS = Object.keys(ICON), CHRON_NOTES = NOTE;
const PERSON: Record<string, string> = { tech: 'mara', sales: 'luca', buy: 'nina', res: 'jonas' };
/** The name that belongs to an entry, in the player's language. */
const nameOf = (e: ChronEntry) => (e.k === 'site' ? t('site.' + e.x) : e.k === 'staff' ? t('tale.who.' + PERSON[e.x ?? '']) : e.k === 'mega' ? t('mega.n.' + e.x) : e.k === 'feast' ? t('fe.t.' + e.x) : e.k === 'stage' ? t('stage.' + e.n) : e.x ?? '');
export const chronText = (e: ChronEntry) => t('ck.' + e.k, { n: fmtNum(e.n ?? 0), m: fmtMoney(e.n ?? 0), x: nameOf(e) });
/** What one calls them: the first name, without a title. */
const first = (w: string) => t('tale.who.' + w).split(' ').filter((x) => !/^Dr\.?$/.test(x))[0];
/** Only the first of its kind gets a note: a joke is told once. */
const noted = (l: ChronEntry[], e: ChronEntry) => (NOTE[e.k] && l.find((x) => x.k === e.k) === e ? NOTE[e.k] : null);
const seasonName = (i: number) => t('ck.season', { s: t('season.' + (i % 4)), y: Math.floor(i / 4) + 1 }), when = (m: number) => t('hud.day', { d: Math.floor(m / C.DAY) + 1 }) + ', ' + String(Math.floor((m % C.DAY) / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');

const pics = new Map<string, string>();
/** The town as it was: so many customers, that season, and the company as large as it had become by then. */
function picture(s: SimState, i: number, cust: number, srv: number): string {
  const n = Math.min(14, cust), stage = Math.max(1, Math.min(16, Math.round(Math.sqrt(srv) * 1.6))), key = [i % 4, n, stage, s.company.color, s.company.logo, s.company.name].join('|'), old = pics.get(key); if (old) return old;
  const [c, g] = makeCanvas(320, CITY_H), kinds = ['web', 'mail', 'db', 'storage', 'backup', 'game', 'stream', 'gpu', 'bank', 'weather'], contracts: Record<string, Contract> = {}; for (let k = 0; k < n; k++) contracts['p' + k] = { id: 'p' + k, cust: 'P' + (k * 7 + 3), req: { svc: kinds[(k * 3 + i) % 10] }, tier: 1 + ((k * 5) % Math.min(6, 1 + Math.floor(stage / 3))), start: k, traffic: 60, up: true, grace: 0 } as unknown as Contract;
  // Late afternoon, so that the windows are lit and one still sees the mountains.
  const past = { ...s, time: (i * C.SEASON_DAYS + 1) * C.DAY + 19.4 * 60, stage, contracts, rival: null, city: undefined, storm: { ...s.storm, cur: null }, watch: null } as SimState; paintCity(g, past, new Town(), { x: 0, w: 320, now: 5, calm: true, sel: null }); const u = c.toDataURL(); if (pics.size > 40) pics.clear(); pics.set(key, u); return u;
}

/** The line about it on the page of the company. */
export function chronCard(ui: UI, s: SimState, back: () => void): HTMLElement | null {
  const c = s.chron; if (!c) return null; const e = c.l.at(-1)!;
  return h('div', { class: 'item', 'data-id': 'chron-card' }, icon('book'), h('div', { class: 'grow' }, h('b', null, t('ck.title')), h('div', { class: 'small dim' }, c.l.length > 1 ? t('ck.last') + ' ' + chronText(e) : t('ck.card'))), btn(t('ck.open'), () => openChron(ui, back), { cls: 'small', id: 'chron-open' }));
}

interface Page { k: 'cover' | 'before' | 'season'; i: number; l: ChronEntry[]; sum: ChronSeason | null }
function pagesOf(s: SimState): Page[] {
  const c = s.chron!, now = chronSeason(s.time), dated = c.l.filter((e) => e.t >= 0), o: Page[] = [{ k: 'cover', i: 0, l: [], sum: null }], before = c.l.filter((e) => e.t < 0); if (before.length) o.push({ k: 'before', i: 0, l: before, sum: null });
  for (const i of [...new Set([...dated.map((e) => chronSeason(e.t)), ...c.s.map((p) => p.i), now])].sort((a, b) => a - b)) o.push({ k: 'season', i, l: dated.filter((e) => chronSeason(e.t) === i), sum: c.s.find((p) => p.i === i) ?? null }); return o;
}
/** The season that is still running, with what the books say so far. */
function running(s: SimState): ChronSeason { const i = chronSeason(s.time), d = s.hist.d.filter((x) => chronSeason(x.d * C.DAY) === i), top = d.reduce<{ d: number; profit: number } | null>((a, x) => (!a || x.profit > a.profit ? x : a), null), L = s.ledger; return { i, inc: Math.round(d.reduce((a, x) => a + x.inc, 0) + L.inc), profit: Math.round(d.reduce((a, x) => a + x.profit, 0) + L.inc - L.power - L.rent - L.fees - L.pen), cust: Object.values(s.contracts).filter((x) => !x.colony).length, srv: Object.keys(s.servers).length, rep: Math.round(s.rep), best: top?.profit ?? 0, bestDay: top?.d ?? 0 }; }
/** All of it as plain text, to keep or to pass on. */
export function chronPlain(s: SimState): string {
  const c = s.chron!, o = [t('ck.of', { c: s.company.name || t('co.defaultName') }), '']; for (const p of pagesOf(s)) { if (p.k === 'cover') continue; o.push(p.k === 'before' ? t('ck.before') : seasonName(p.i)); for (const e of p.l) { const w = noted(c.l, e); o.push('- ' + (e.t < 0 ? '' : when(e.t) + ': ') + chronText(e) + (w ? ' (' + first(w) + ': ' + t('ck.n.' + e.k) + ')' : '')); } if (p.sum) o.push('  ' + t('ck.line', { a: fmtMoney(p.sum.inc), b: p.sum.cust, c: p.sum.srv })); o.push(''); } return o.join('\n').trim();
}

export function openChron(ui: UI, back: () => void) {
  const ses = ui.game.session, s = ses?.state; if (!ses || !s?.chron) return; let at = pagesOf(s).length - 1, turned = '';
  const go = (d: number) => { const n = pagesOf(s).length, to = Math.max(0, Math.min(n - 1, at + d)); if (to === at) return; turned = d > 0 ? ' next' : ' prev'; at = to; audio.play('click', 0.35); ui.renderNow(); const b = document.querySelector<HTMLElement>('[data-id="ck-book"]'); if (b && !calmNow()) { b.classList.remove('next', 'prev'); void b.offsetWidth; b.classList.add(turned.trim()); } document.querySelector('[data-id="ck-right"]')?.scrollTo(0, 0); };
  const key = (e: KeyboardEvent) => { const d = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0; if (!d) return; e.preventDefault(); e.stopImmediatePropagation(); go(d); };
  const entry = (e: ChronEntry) => { const w = noted(s.chron!.l, e); return h('div', { class: 'ck-e' }, icon(ICON[e.k] ?? 'info'), h('div', { class: 'grow' }, e.t >= 0 ? h('span', { class: 'ck-when' }, when(e.t)) : null, h('div', null, chronText(e)), w ? h('div', { class: 'ck-note' }, t('ck.n.' + e.k) + ' – ' + first(w)) : null)); };
  ui.show({
    id: 'chron', title: t('ck.title'), icon: 'book', wide: true, cls: 'chron', back, onClose: () => removeEventListener('keydown', key, true),
    render: (body) => {
      const l = pagesOf(s), p = l[Math.min(at, l.length - 1)], name = s.company.name || t('co.defaultName'), sum = p.k === 'season' ? p.sum ?? running(s) : null, live = p.k === 'season' && !p.sum && p.i === chronSeason(s.time), row = (k: string, v: string, cls = '') => h('div', { class: 'ck-row' }, h('span', null, t('ck.r.' + k)), h('b', { class: cls }, v));
      const left = p.k === 'cover' ? [h('div', { class: 'ck-cover' }, h('span', { class: 'ck-big', 'data-id': 'ck-name' }, t('ck.of', { c: name })), h('p', null, t('ck.by')), h('p', { class: 'ck-when' }, t('ck.count', { n: s.chron!.l.filter((e) => e.k !== 'start' && e.k !== 'begin').length, m: s.chron!.s.length })))]
        : [h('div', { class: 'row spread' }, h('b', { class: 'ck-big', 'data-id': 'ck-title' }, p.k === 'before' ? t('ck.before') : seasonName(p.i)), live ? h('span', { class: 'ck-when' }, t('ck.running')) : null), ...(sum ? [h('img', { class: 'ck-pic', src: picture(s, p.i, sum.cust, sum.srv), alt: '' }), h('div', { class: 'ck-sum', 'data-id': 'ck-sum' }, row('inc', fmtMoney(sum.inc)), row('profit', fmtMoney(sum.profit), sum.profit < 0 ? 'red' : ''), row('cust', fmtNum(sum.cust)), row('srv', fmtNum(sum.srv)), row('rep', String(sum.rep)), sum.best > 0 ? row('best', fmtMoney(sum.best) + ' (' + t('hud.day', { d: sum.bestDay + 1 }) + ')') : '')] : [h('p', null, t('ck.beforeText'))])];
      const right = p.k === 'cover' ? [h('p', { class: 'ck-note big' }, t('ck.preface')), h('p', { class: 'ck-when' }, 'Ruth')] : p.l.length ? p.l.map(entry) : [h('p', { class: 'ck-when' }, t(live ? 'ck.emptyNow' : 'ck.empty'))];
      body.append(h('div', { class: 'ck-book', 'data-id': 'ck-book' }, h('div', { class: 'ck-page ck-l', 'data-id': 'ck-left' }, left), h('div', { class: 'ck-page ck-r', 'data-id': 'ck-right' }, right)),
        h('div', { class: 'row spread' }, btn(['◀ ', t('ck.prev')], () => go(-1), { cls: 'small', id: 'ck-prev', disabled: at <= 0 }), h('div', { class: 'row' }, h('span', { class: 'small dim', 'data-id': 'ck-page' }, `${at + 1} / ${l.length}`), btn([icon('news'), t('ck.copy')], () => copyText(ui, chronPlain(s), null), { cls: 'small ghost', id: 'ck-copy' })), btn([t('ck.nextPage'), ' ▶'], () => go(1), { cls: 'small', id: 'ck-next', disabled: at >= l.length - 1 })));
    },
  });
  addEventListener('keydown', key, true); ui.game.report.mark('chron');
}
