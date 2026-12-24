// The workshop for scenarios: a start, a goal, a deadline and up to three rules. What one makes, plays or gets as a code
// lies on a shelf on this device. Passing on is always possible: a scenario says honestly whether anybody has done it yet.
import { C, MONEY_GOAL, SCEN_CAPS, SCEN_DAYS, SCEN_FOCUS, SCEN_GOAL, SCEN_GOALS, SCEN_NAME, SCEN_RULES, SCEN_RULES_MAX, SCEN_TEXT, checkScen, randomScen, scenCode, scenFromCode, scenKey, scenLevel, scenOpposite, scenReach, type CustSvc, type OwnScen } from '@dcs/shared';
import { earn } from '../badges';
import { btn, fmtGameDur, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { SC_H, SC_W, ruleUrl, scenPoster, scenUrl } from '../pix/scenpic';
import { listSlots } from '../storage';
import { toki, tokiError } from '../toki';
import { icon } from './icons';
import { seg } from './menu';
import type { UI } from './ui';
import { copyText } from './workshop';

const DRAFT = 'dcs.ownscen', SHELF = 'dcs.scens', SOLVED = 'dcs.scensolved', KEEP = 12, KEEP_TIMES = 60;
const fresh = (): OwnScen => ({ name: '', text: '', cap: 4, know: 1, diff: 1, days: 4, season: 0, focus: '', goal: 'contracts', need: 12, rules: [] });
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* not kept then */ } };
/** What lies on the shelf, the latest first. */
export const scenShelf = (): OwnScen[] => { const v = read(SHELF); return Array.isArray(v) ? v.map(checkScen).filter((o): o is OwnScen => !!o).slice(0, KEEP) : []; };
export const onShelf = (o: OwnScen) => write(SHELF, [o, ...scenShelf().filter((x) => scenKey(x) !== scenKey(o))].slice(0, KEEP));
const offShelf = (o: OwnScen) => write(SHELF, scenShelf().filter((x) => scenKey(x) !== scenKey(o)));
const times = (): [string, number][] => { const v = read(SOLVED); return Array.isArray(v) ? v.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && Number.isFinite(x[1])) : []; };
/** The best time on this device in game minutes, or null. */
export const scenBest = (o: OwnScen): number | null => times().find((x) => x[0] === scenKey(o))?.[1] ?? null;
/** Writes a time down; true when it is the best so far on this device. */
export function scenDone(o: OwnScen, minutes: number): boolean { const k = scenKey(o), old = scenBest(o), l = times().filter((x) => x[0] !== k); l.unshift([k, old === null ? minutes : Math.min(old, minutes)]); write(SOLVED, l.slice(0, KEEP_TIMES)); return old === null || minutes < old; }

/** Without a name it is called after its first rule, or its season. */
export const scenTitle = (o: OwnScen) => o.name || t('sn.auto.' + (o.rules[0] ?? 's' + o.season));
const amount = (o: Pick<OwnScen, 'goal'>, n: number) => (MONEY_GOAL.has(o.goal) || o.goal === 'recordday' || o.goal === 'rush' ? fmtMoney(n) : fmtNum(n));
export const scenGoalText = (o: OwnScen, n = o.need) => (o.goal === 'svc' ? t('sn.goal.svc', { n: fmtNum(n), svc: t('svc.' + (o.focus || 'web')) }) : t('sc.goal.' + o.goal, { n: amount(o, n) }));
export const scenRulesText = (o: OwnScen) => o.rules.map((r) => t('sn.r.' + r)).join(' · ');
const dots = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n);

/** Starts one in a free slot; it stays on the shelf. */
export function startScen(ui: UI, o: OwnScen, noSlot: () => void) { onShelf(o); const free = listSlots().findIndex((x) => !x); if (free < 0) { noSlot(); return; } ui.game.app.newGame(free, { mode: 'endless', own: o }, scenTitle(o).slice(0, 24)); }

const record = (o: OwnScen) => { const mine = scenBest(o); return [o.by ? h('span', { class: 'small' + (o.best ? ' good' : ' dim'), 'data-id': 'sn-by' }, o.best ? t('sn.beat', { t: fmtGameDur(o.best), n: o.by }) : t('sn.by', { n: o.by })) : null, mine !== null ? h('span', { class: 'small good', 'data-id': 'sn-mine' }, t('sn.mine', { t: fmtGameDur(mine) })) : null]; };
/** All there is to know before one starts. */
const card = (o: OwnScen) => h('div', { class: 'sn-card' }, h('img', { class: 'sn-pic', src: scenUrl(o), alt: '', width: SC_W, height: SC_H }), h('div', { class: 'grow col' }, h('b', { 'data-id': 'sn-title' }, scenTitle(o)), o.text ? h('span', { class: 'small' }, '«' + o.text + '»') : null,
  h('span', { class: 'small' }, t('sc.line', { goal: scenGoalText(o), days: t(o.days === 1 ? 'sn.day' : 'sc.days', { n: o.days }), cap: fmtMoney(SCEN_CAPS[o.cap]) })), o.rules.length ? h('span', { class: 'small warn' }, t('sn.rules') + ': ' + scenRulesText(o)) : null, h('span', { class: 'small dim' }, t('sn.level') + ' ' + dots(scenLevel(o))), record(o)));

/** On the page of the scenarios: the two tools, and the shelf when something lies on it. */
export function scenTools(ui: UI, back: () => void, noSlot: () => void): HTMLElement {
  const l = scenShelf(), box = h('div', { 'data-id': 'sn-tools' }, h('div', { class: 'row pz-tools' }, btn([icon('build'), t('sn.title')], () => openScenShop(ui, back, noSlot), { cls: 'small', id: 'sn-open' }), btn([icon('folder'), t('sn.enter')], () => openScenCode(ui, back, noSlot), { cls: 'small', id: 'sn-code' })));
  if (l.length) box.append(h('h3', null, t('sn.shelf')), h('div', { class: 'list', 'data-id': 'sn-shelf' }, l.map((o, i) => h('div', { class: 'item sc-row' + (scenBest(o) !== null ? ' won' : ''), 'data-id': 'sn-row-' + i }, h('img', { class: 'sn-mini', src: scenUrl(o), alt: '', width: SC_W, height: SC_H }), h('div', { class: 'grow' }, h('b', null, scenTitle(o)), h('span', { class: 'small' }, t('sc.line', { goal: scenGoalText(o), days: t(o.days === 1 ? 'sn.day' : 'sc.days', { n: o.days }), cap: fmtMoney(SCEN_CAPS[o.cap]) })), record(o)),
    btn(icon('folder'), () => openScenCode(ui, back, noSlot, o), { cls: 'small ghost', id: 'sn-pass-' + i, title: t('pz.share') }), btn('✕', () => { offShelf(o); ui.toast(t('sn.gone', { n: scenTitle(o) }), 'info'); back(); }, { cls: 'small ghost', id: 'sn-off-' + i, title: t('sn.off') }), btn([icon('play'), t('menu.start')], () => startScen(ui, o, noSlot), { cls: 'good small', id: 'sn-start-' + i })))), h('h3', null, t('sn.house')));
  return box;
}

export function openScenShop(ui: UI, back: () => void, noSlot: () => void) {
  let o = checkScen(read(DRAFT)) ?? fresh();
  const again = () => openScenShop(ui, back, noSlot);
  /** After every change the draft is a sound one again: the amount and the days fit the goal, and rules never contradict each other. */
  const change = (c: Partial<OwnScen> = {}) => {
    const x = { ...o, ...c }, g = SCEN_GOAL[x.goal]; if (x.goal === 'svc' && !x.focus) x.focus = 'web'; x.days = Math.max(SCEN_DAYS[0], g.min ?? 0, Math.min(SCEN_DAYS[1], x.days)); if (c.goal && c.goal !== o.goal) x.need = g.steps.reduce((a, n) => (Math.abs(n - scenReach(x) * 0.7) < Math.abs(a - scenReach(x) * 0.7) ? n : a), g.steps[0]);
    o = x; write(DRAFT, o); ui.renderNow();
  };
  const step = (id: string, less: () => void, more: () => void, a: boolean, b: boolean, val: string) => h('div', { class: 'stepper', 'data-id': 'sn-' + id }, btn('−', less, { cls: 'small', id: 'sn-' + id + '-less', disabled: !a }), h('span', { class: 'val' }, val), btn('+', more, { cls: 'small', id: 'sn-' + id + '-more', disabled: !b }));
  const chips = <T extends string>(id: string, l: readonly T[], on: (x: T) => boolean, label: (x: T) => string, set: (x: T) => void, pic?: (x: T) => string, off?: (x: T) => boolean) => h('div', { class: 'row chips', 'data-id': 'sn-' + id }, l.map((x) => h('button', { class: 'chip' + (on(x) ? ' on' : ''), 'data-id': `sn-${id}-${x || 'all'}`, disabled: off?.(x) ?? false, onclick: () => set(x) }, pic ? h('img', { src: pic(x), alt: '', class: 'sn-sign' }) : null, label(x))));
  ui.show({
    id: 'own-scen', title: t('sn.title'), icon: 'build', sticky: true, back, cls: 'menu wide-list',
    render: (body) => {
      const g = SCEN_GOAL[o.goal], i = g.steps.findIndex((n) => n >= o.need), x = checkScen(o), best = x && scenBest(x), reach = scenReach(o);
      body.append(h('p', { class: 'small dim' }, t('sn.intro')), h('div', { class: 'sn-card' }, h('img', { class: 'sn-pic', 'data-id': 'sn-pic', src: scenUrl(o), alt: '', width: SC_W, height: SC_H }), h('div', { class: 'grow col' },
        h('input', { type: 'text', value: o.name, maxLength: SCEN_NAME, placeholder: t('sn.name', { n: t('sn.auto.' + (o.rules[0] ?? 's' + o.season)) }), 'aria-label': t('sn.nameL'), 'data-id': 'sn-name', oninput: (e: Event) => { o.name = (e.target as HTMLInputElement).value; write(DRAFT, o); } }),
        h('input', { type: 'text', value: o.text, maxLength: SCEN_TEXT, placeholder: t('sn.text'), 'aria-label': t('sn.textL'), 'data-id': 'sn-text', oninput: (e: Event) => { o.text = (e.target as HTMLInputElement).value; write(DRAFT, o); } }),
        h('span', { class: 'small', 'data-id': 'sn-level' }, t('sn.level') + ' ' + dots(scenLevel(o))), h('span', { class: 'small dim', 'data-id': 'sn-reach' }, t('sn.reach', { n: amount(o, reach) })))));
      body.append(h('h3', null, t('sn.goalH')), chips('goal', SCEN_GOALS.map((q) => q.id), (q) => q === o.goal, (q) => t('sn.g.' + q), (q) => change({ goal: q })),
        h('div', { class: 'row wrap sn-line' }, step('need', () => change({ need: g.steps[Math.max(0, (i < 0 ? g.steps.length : i) - 1)] }), () => change({ need: g.steps[Math.min(g.steps.length - 1, g.steps.findIndex((n) => n > o.need))] }), o.need > g.steps[0], o.need < g.steps[g.steps.length - 1], amount(o, o.need)), h('b', { class: 'grow', 'data-id': 'sn-goaltext' }, scenGoalText(o))),
        h('div', { class: 'row wrap sn-line' }, step('days', () => change({ days: o.days - 1 }), () => change({ days: o.days + 1 }), o.days > Math.max(SCEN_DAYS[0], g.min ?? 0), o.days < SCEN_DAYS[1], t(o.days === 1 ? 'sn.day' : 'sc.days', { n: o.days })), h('span', { class: 'small dim grow' }, t('sn.dayHelp', { t: String(Math.round((o.days * C.DAY) / 60)) }))));
      body.append(h('h3', null, t('sn.startH')), h('div', { class: 'row wrap sn-line' }, step('cap', () => change({ cap: o.cap - 1 }), () => change({ cap: o.cap + 1 }), o.cap > 0, o.cap < SCEN_CAPS.length - 1, fmtMoney(SCEN_CAPS[o.cap])), h('span', { class: 'small dim grow' }, t('sn.capHelp'))),
        h('div', { class: 'row wrap sn-line', 'data-id': 'sn-know' }, h('span', { class: 'sn-l' }, t('sn.know')), seg(o.know, [0, 1, 2].map((n) => [n, t('sn.know.' + n)] as [number, string]), (n) => change({ know: n }))),
        h('div', { class: 'row wrap sn-line', 'data-id': 'sn-season' }, h('span', { class: 'sn-l' }, t('sn.season')), seg(o.season, [0, 1, 2, 3].map((n) => [n, t('season.' + n)] as [number, string]), (n) => change({ season: n }))),
        h('div', { class: 'row wrap sn-line', 'data-id': 'sn-diff' }, h('span', { class: 'sn-l' }, t('sn.diff')), seg(o.diff, [0, 1, 2, 3].map((n) => [n, t('sn.diff.' + n)] as [number, string]), (n) => change({ diff: n }))));
      body.append(h('h3', null, t('sn.focusH')), chips<CustSvc | ''>('focus', o.goal === 'svc' ? SCEN_FOCUS : ['', ...SCEN_FOCUS], (q) => q === o.focus, (q) => (q ? t('svc.' + q) : t('sn.all')), (q) => change({ focus: q })));
      body.append(h('h3', null, t('sn.rulesH', { n: o.rules.length, m: SCEN_RULES_MAX })), chips('rule', SCEN_RULES, (r) => o.rules.includes(r), (r) => t('sn.r.' + r), (r) => { const not = scenOpposite(r); change({ rules: o.rules.includes(r) ? o.rules.filter((q) => q !== r) : SCEN_RULES.filter((q) => q === r || (o.rules.includes(q) && q !== not)) }); }, ruleUrl, (r) => !o.rules.includes(r) && o.rules.filter((q) => q !== scenOpposite(r)).length >= SCEN_RULES_MAX),
        h('div', { class: 'col', 'data-id': 'sn-ruletext' }, o.rules.length ? o.rules.map((r) => h('span', { class: 'small' }, h('b', null, t('sn.r.' + r) + ': '), t('sn.rd.' + r))) : h('span', { class: 'small dim' }, t('sn.noRules'))));
      body.append(h('p', { class: 'small ' + (best ? 'good' : 'dim'), 'data-id': 'sn-state' }, best ? t('sn.mine', { t: fmtGameDur(best) }) : t('sn.untried')),
        h('div', { class: 'row right wrap' }, btn(t('ui.back'), back, { id: 'back' }), btn(t('ow.clear'), () => { o = fresh(); change(); }, { cls: 'ghost', id: 'sn-clear' }), btn([icon('swap'), t('sn.random')], () => { o = { ...randomScen((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0) }; change(); }, { id: 'sn-random' }),
          btn([icon('folder'), t('pz.share')], () => { const q = checkScen(o); if (q) { onShelf(q); openScenCode(ui, again, noSlot, q); } }, { id: 'sn-share', disabled: !x }), btn([icon('play'), t('menu.start')], () => { const q = checkScen(o); if (q) startScen(ui, q, noSlot); }, { cls: 'primary', id: 'sn-try', disabled: !x })));
    },
  });
}

/** With a scenario: its code and ways to pass it on. Without one: a field to paste into. `opened`: it came from Toki. */
export function openScenCode(ui: UI, back: () => void, noSlot: () => void, o?: OwnScen, opened = false) {
  let pasted = '', got: OwnScen | null = null, busy = false, shared = false, err = '';
  ui.show({
    id: 'scen-code', title: t(opened || !o ? 'sn.enter' : 'sn.shareTitle'), icon: 'folder', back, cls: 'menu wide-list',
    render: (body) => {
      if (!o || opened) {
        const x = o ?? got;
        if (!o) { body.append(h('p', { class: 'small dim' }, t('sn.pasteHelp')), h('textarea', { class: 'pz-codefield', rows: 3, 'data-id': 'sn-paste', placeholder: 'DCS-S1.…', oninput: (e: Event) => { pasted = (e.target as HTMLTextAreaElement).value; got = scenFromCode(pasted); ui.renderNow(); } }, pasted)); if (pasted.trim() && !got) body.append(h('p', { class: 'bad', 'data-id': 'sn-paste-bad' }, t('sn.codeBad'))); }
        if (x) body.append(h('div', { class: 'card', 'data-id': 'sn-paste-ok' }, card(x)));
        body.append(h('div', { class: 'row right wrap' }, btn(t('ui.back'), back, { id: 'back' }), x ? btn(t('sn.keep'), () => { onShelf(x); ui.toast(t('sn.kept'), 'good'); back(); }, { id: 'sn-keep' }) : null, btn([icon('play'), t('menu.start')], () => { if (x) { if (ui.game.session) ui.game.app.quit(); startScen(ui, x, noSlot); } }, { cls: 'primary', id: 'sn-paste-start', disabled: !x })));
        return;
      }
      // The best time known goes along with whose it is: one's own when it is better, or when nobody has done it yet.
      const mine = scenBest(o), me = ui.game.app.playerName(), x: OwnScen = mine !== null && (!o.best || mine <= o.best) ? { ...o, best: mine, by: me } : o.by ? o : { ...o, by: me }, code = scenCode(x), text = (x.best ? t('sn.dare', { b: scenTitle(o), t: fmtGameDur(x.best) }) : t('sn.dare0', { b: scenTitle(o) })) + '\n' + code, field = h('textarea', { class: 'pz-codefield', rows: 4, readOnly: true, 'data-id': 'sn-text-code' }, text) as HTMLTextAreaElement;
      body.append(h('div', { class: 'card' }, card(x)), h('p', { class: 'small dim' }, t('sn.shareHelp')), field);
      if (err) body.append(h('p', { class: 'bad' }, err)); if (shared) body.append(h('p', { class: 'good', 'data-id': 'sn-shared' }, t('sn.shared')));
      body.append(h('div', { class: 'row right wrap' }, btn(t('ui.back'), back, { id: 'back' }), btn(t('pz.copy'), () => { copyText(ui, text, field); earn(ui, 'scen-made'); }, { id: 'sn-copy', cls: toki.shareState === 'ready' ? '' : 'primary' }),
        toki.shareState === 'ready' && !shared ? btn(busy ? t('sh.busy') : t('pz.toToki'), () => {
          busy = true; err = ''; ui.renderNow();
          toki.share({ name: scenTitle(o).slice(0, 40), data: JSON.stringify({ kind: 'scenario', code }), picture: picture(x), remixOf: null }).then(() => { shared = true; earn(ui, 'scen-made'); }).catch((e) => { err = t('sh.err.' + tokiError(e)); }).finally(() => { busy = false; ui.renderNow(); });
        }, { cls: 'primary', id: 'sn-toki', disabled: busy }) : null));
    },
  });
}
/** A shared creation that holds a scenario (null for anything else). */
export function scenFromCreation(data: string): OwnScen | null { try { const o = JSON.parse(data); return o && o.kind === 'scenario' && typeof o.code === 'string' ? scenFromCode(o.code) : null; } catch { return null; } }

/** The picture of a shared scenario: its poster, with name and goal below. */
function picture(o: OwnScen): string {
  const c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d')!, p = document.createElement('canvas'); p.width = SC_W; p.height = SC_H; scenPoster(p.getContext('2d')!, o); g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0, 480, 270);
  g.fillStyle = 'rgba(11,15,20,0.82)'; g.fillRect(0, 0, 480, 62); g.textBaseline = 'top'; g.fillStyle = '#ffb400'; g.font = '26px "DCS Pixel", monospace'; g.fillText(scenTitle(o), 14, 8); g.fillStyle = '#e5e7eb'; g.font = '16px "DCS Pixel", monospace'; g.fillText((scenGoalText(o) + ' · ' + t(o.days === 1 ? 'sn.day' : 'sc.days', { n: o.days })).slice(0, 52), 14, 39); return c.toDataURL('image/jpeg', 0.88);
}

/** The end of one: reached or not, against the time to beat, and what next. */
export function openScenEnd(ui: UI, o: OwnScen, done: boolean, minutes: number, best: boolean, early: boolean) {
  const again = () => openScenEnd(ui, o, done, minutes, best, early), beaten = done && !!o.best && minutes < o.best;
  ui.show({
    id: 'scenario-end', title: t(done ? 'sc.won' : early ? 'sn.lostEarly' : 'sc.lost'), icon: done ? 'medal' : 'warn', cls: 'menu',
    render: (body) => {
      body.append(h('div', { class: 'sn-card' }, h('img', { class: 'sn-pic', src: scenUrl(o), alt: '', width: SC_W, height: SC_H }), h('div', { class: 'grow col' }, h('h3', null, scenTitle(o)), h('p', { 'data-id': 'sn-end' }, done ? t('sc.wonText', { t: fmtGameDur(minutes) }) + (best ? ' ' + t('sc.best') : '') : t(early ? 'sn.strictText' : 'sn.lostText')),
        done && o.by ? h('p', { class: beaten || !o.best ? 'good' : 'dim' }, !o.best ? t('sn.firstEver', { n: o.by }) : beaten ? t('sn.beaten', { n: o.by, t: fmtGameDur(o.best - minutes) }) : t('sn.notBeaten', { n: o.by, t: fmtGameDur(minutes - o.best) })) : null)),
        h('div', { class: 'row right wrap' }, btn(t('sc.goOn'), () => ui.close(), { id: 'sc-go-on' }), btn([icon('folder'), t('pz.share')], () => openScenCode(ui, again, () => {}, o), { id: 'sn-end-share' }), btn(t('sc.menu'), () => { ui.close(); if (ui.game.net) ui.game.net.leave(); else ui.game.app.quit(); }, { cls: 'primary', id: 'sc-menu' })));
    },
  });
}
