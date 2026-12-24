// The workshop for service calls: whose room, how big, which fault in which server or rack, and what the customer says.
// Before a call can be passed on, whoever made it has to repair it once; their time travels with it, to be beaten.
import { CALL_SIZE, CALL_THEMES, FAULT, FAULTS, OWN_MAX, OWN_NAME, OWN_TEXT, checkOwn, ownCode, ownFromCode, ownKey, ownLevel, ownPlaces, ownRack, type CallTheme, type OwnCall, type SimState } from '@dcs/shared';
import { earn } from '../badges';
import { btn, fmtDur, h } from '../dom';
import { t } from '../i18n';
import { CALL_BOX, callProp } from '../pix/callroom';
import { wx, wy } from '../pix/geo';
import { toki, tokiError } from '../toki';
import { icon } from './icons';
import type { UI } from './ui';
import { copyText } from './workshop';

const DRAFT = 'dcs.owncall', SOLVED = 'dcs.ownsolved', KEEP = 40;
const fresh = (): OwnCall => ({ theme: 'bakery', name: '', text: '', size: 2, faults: [] });
function draft(): OwnCall {
  try { const v = JSON.parse(localStorage.getItem(DRAFT) ?? 'null'); if (v && (CALL_THEMES as readonly string[]).includes(v.theme) && Array.isArray(v.faults)) { const o = v.faults.length ? checkOwn(v) : checkOwn({ ...v, faults: [{ k: 'off', at: 0 }] }); if (o) return v.faults.length ? o : { ...o, faults: [] }; } } catch { /* a new one */ }
  return fresh();
}
const keep = (o: OwnCall) => { try { localStorage.setItem(DRAFT, JSON.stringify(o)); } catch { /* not kept then */ } };
/** The best time on this device for calls people have made, by what is in them. */
function solved(): [string, number][] { try { const v = JSON.parse(localStorage.getItem(SOLVED) ?? '[]'); return Array.isArray(v) ? v.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && Number.isFinite(x[1])) : []; } catch { return []; } }
export const ownTime = (o: OwnCall): number | null => solved().find((x) => x[0] === ownKey(o))?.[1] ?? null;
/** Writes down that a call was repaired in so many seconds; the fastest stays. */
export function ownDone(o: OwnCall, time: number) {
  const k = ownKey(o), old = ownTime(o), l = solved().filter((x) => x[0] !== k); l.unshift([k, old === null ? time : Math.min(old, time)]);
  try { localStorage.setItem(SOLVED, JSON.stringify(l.slice(0, KEEP))); } catch { /* not kept then */ }
}
export const ownTitle = (o: OwnCall) => t('call.biz.' + o.theme, { n: o.name || t('ow.noName') });
const dots = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n);

/** The thing from upstairs that belongs to a house, as a small picture. */
const props = new Map<string, string>();
function propPic(theme: CallTheme): string {
  let src = props.get(theme);
  if (!src) { const c = h('canvas', { width: 44, height: 46 }) as HTMLCanvasElement, g = c.getContext('2d')!; g.translate(4 - (wx(CALL_BOX.x) - 18), 43 - wy(CALL_BOX.z + CALL_BOX.hz)); callProp(g, { call: { theme } } as unknown as SimState, 1); props.set(theme, (src = c.toDataURL())); }
  return src;
}

/** Tools on the page of the service calls: make one, or enter a code. */
export const ownTools = (ui: UI, back: () => void) => h('div', { class: 'row pz-tools' }, btn([icon('build'), t('ow.title')], () => openOwnShop(ui, back), { cls: 'small', id: 'ow-open' }), btn([icon('folder'), t('ow.enter')], () => openOwnCode(ui, back), { cls: 'small', id: 'ow-code' }));

/** The plan of the room: racks with their servers; what is chosen gets a fault from the list below it. */
export function openOwnShop(ui: UI, back: () => void) {
  const o = draft(); let sel: { on: 'srv' | 'rack' | 'room'; at: number } = { on: 'srv', at: 0 };
  const change = () => { keep(o); ui.renderNow(); }, at = (on: string, n: number) => o.faults.findIndex((f) => FAULT[f.k].on === on && f.at === n);
  const spot = (on: 'srv' | 'rack' | 'room', n: number, label: string) => {
    const i = at(on, n), f = i >= 0 ? o.faults[i] : null, cur = sel.on === on && sel.at === n;
    return h('button', { class: 'ow-spot ' + on + (cur ? ' sel' : '') + (f ? ' bad' : ''), 'data-id': `ow-${on}-${n}`, onclick: () => { sel = { on, at: n }; ui.renderNow(); } }, h('b', null, label), h('span', null, f ? t('ow.f.' + f.k) : t('ow.fine')));
  };
  ui.show({
    id: 'own-shop', title: t('ow.title'), icon: 'phone', back, cls: 'menu wide-list',
    render: (body) => {
      const size = ownPlaces(o.size), full = o.faults.length >= OWN_MAX, i = at(sel.on, sel.at), now = i >= 0 ? o.faults[i].k : null, ok = checkOwn(o), best = ok ? ownTime(ok) : null;
      body.append(h('p', { class: 'small dim' }, t('ow.intro')),
        h('div', { class: 'ow-themes', 'data-id': 'ow-themes' }, CALL_THEMES.map((x) => h('button', { class: 'ow-theme' + (o.theme === x ? ' on' : ''), 'data-id': 'ow-theme-' + x, title: t('call.biz.' + x, { n: '' }).trim(), onclick: () => { o.theme = x; change(); } }, h('img', { src: propPic(x), alt: t('call.biz.' + x, { n: '' }).trim() })))),
        h('div', { class: 'field' }, h('label', null, t('ow.name', { b: t('call.biz.' + o.theme, { n: '…' }) })), h('input', { type: 'text', value: o.name, maxLength: OWN_NAME, placeholder: t('ow.nameEx'), 'data-id': 'ow-name', oninput: (e: Event) => { o.name = (e.target as HTMLInputElement).value; keep(o); } })),
        h('div', { class: 'field' }, h('label', null, t('ow.text')), h('input', { type: 'text', value: o.text, maxLength: OWN_TEXT, placeholder: t('ow.textEx'), 'data-id': 'ow-text', oninput: (e: Event) => { o.text = (e.target as HTMLInputElement).value; keep(o); } })),
        h('div', { class: 'row wrap' }, h('span', { class: 'grow' }, t('ow.size')), h('div', { class: 'seg' }, CALL_SIZE.map((s, n) => h('button', { class: o.size === n + 1 ? 'on' : '', 'data-id': 'ow-size-' + (n + 1), onclick: () => { o.size = n + 1; const p = ownPlaces(o.size); o.faults = o.faults.filter((f) => FAULT[f.k].on === 'room' || f.at < (FAULT[f.k].on === 'srv' ? p.servers : p.racks)); if (at(sel.on, sel.at) < 0) sel = { on: 'srv', at: 0 }; change(); } }, t('ow.servers', { n: s.s }))))));
      body.append(h('div', { class: 'ow-plan', 'data-id': 'ow-plan' }, Array.from({ length: size.racks }, (_, r) => h('div', { class: 'ow-rack' }, spot('rack', r, t('ow.rack', { n: r + 1 })), Array.from({ length: size.servers }, (_, n) => n).filter((n) => ownRack(o.size, n) === r).map((n) => spot('srv', n, t('ow.server', { n: n + 1 }))))), h('div', { class: 'ow-rack' }, spot('room', 0, t('ow.room')))));
      body.append(h('div', { class: 'card', 'data-id': 'ow-faults' }, h('div', { class: 'row spread' }, h('b', null, t('ow.what.' + sel.on, { n: sel.at + 1 })), h('span', { class: 'small' + (full ? ' warn' : ' dim') }, t('ow.count', { n: o.faults.length, m: OWN_MAX }))),
        h('div', { class: 'row chips' }, h('button', { class: 'chip' + (now ? '' : ' on'), 'data-id': 'ow-f-none', onclick: () => { if (i >= 0) { o.faults.splice(i, 1); change(); } } }, t('ow.fine')),
          FAULTS.filter((f) => f.on === sel.on).map((f) => h('button', { class: 'chip' + (now === f.id ? ' on' : ''), 'data-id': 'ow-f-' + f.id, disabled: !now && full, onclick: () => { if (i >= 0) o.faults[i].k = f.id; else o.faults.push({ k: f.id, at: sel.at }); change(); } }, t('ow.f.' + f.id)))),
        now ? h('span', { class: 'small dim' }, t('ow.says') + ' «' + t('call.sym.' + now) + '»') : null));
      body.append(h('p', { class: 'small', 'data-id': 'ow-state' }, !ok ? h('span', { class: 'warn' }, t('ow.empty')) : [t('call.level') + ': ' + dots(ownLevel(ok)) + ' · ', best === null ? h('span', { class: 'dim' }, t('ow.first')) : h('span', { class: 'good' }, t('ow.best', { t: fmtDur(best) }))]),
        h('div', { class: 'row right wrap' }, btn(t('ui.back'), back, { id: 'back' }), btn(t('ow.clear'), () => { Object.assign(o, fresh()); sel = { on: 'srv', at: 0 }; change(); }, { cls: 'ghost', id: 'ow-clear' }),
          btn([icon('folder'), t('pz.share')], () => { const x = checkOwn(o); if (x) openOwnCode(ui, () => openOwnShop(ui, back), x); }, { id: 'ow-share', disabled: best === null }), btn([icon('play'), t('pz.wsTry')], () => { const x = checkOwn(o); if (x) ui.game.app.startCall({ own: x }); }, { cls: 'primary', id: 'ow-try', disabled: !ok })));
    },
  });
}

/** What a call is about, without giving the faults away. */
const card = (o: OwnCall) => h('div', { class: 'row' }, h('img', { class: 'ow-pic', src: propPic(o.theme), alt: '' }), h('div', { class: 'grow col' }, h('b', { 'data-id': 'ow-title' }, ownTitle(o)), o.text ? h('span', { class: 'small' }, '«' + o.text + '»') : null,
  h('span', { class: 'small dim' }, t('ow.line', { s: ownPlaces(o.size).servers, f: o.faults.length }) + ' · ' + dots(ownLevel(o))), o.best ? h('span', { class: 'small good', 'data-id': 'ow-beat' }, t('ow.beat', { t: fmtDur(o.best), n: o.by || t('ow.someone') })) : null));

/** One window for codes: with a call it shows its code and ways to pass it on, without one a field to paste into. */
export function openOwnCode(ui: UI, back: () => void, o?: OwnCall, opened = false) {
  let pasted = '', got: OwnCall | null = null, busy = false, shared = false, err = '';
  ui.show({
    id: 'own-code', title: t(opened || !o ? 'ow.enter' : 'ow.shareTitle'), icon: 'folder', back, cls: 'menu',
    render: (body) => {
      if (!o || opened) {
        const x = o ?? got;
        if (!o) { body.append(h('p', { class: 'small dim' }, t('ow.pasteHelp')), h('textarea', { class: 'pz-codefield', rows: 3, 'data-id': 'ow-paste', placeholder: 'DCS-E1.…', oninput: (e: Event) => { pasted = (e.target as HTMLTextAreaElement).value; got = ownFromCode(pasted); ui.renderNow(); } }, pasted)); if (pasted.trim() && !got) body.append(h('p', { class: 'bad', 'data-id': 'ow-paste-bad' }, t('ow.codeBad'))); }
        if (x) body.append(h('div', { class: 'card', 'data-id': 'ow-paste-ok' }, card(x)));
        body.append(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }), btn([icon('phone'), t('menu.start')], () => { if (x) ui.game.app.startCall({ own: x }); }, { cls: 'primary', id: 'ow-paste-start', disabled: !x })));
        return;
      }
      // One's own best time goes along, with one's name.
      const best = ownTime(o), mine: OwnCall = best === null ? o : { ...o, best, by: ui.game.app.playerName() }, code = ownCode(mine), text = t('ow.dare', { b: ownTitle(o), t: fmtDur(best ?? 0) }) + '\n' + code, field = h('textarea', { class: 'pz-codefield', rows: 4, readOnly: true, 'data-id': 'ow-text-code' }, text) as HTMLTextAreaElement;
      body.append(h('div', { class: 'card' }, card(mine)), h('p', { class: 'small dim' }, t('ow.shareHelp')), field);
      if (err) body.append(h('p', { class: 'bad' }, err)); if (shared) body.append(h('p', { class: 'good', 'data-id': 'ow-shared' }, t('ow.shared')));
      body.append(h('div', { class: 'row right wrap' }, btn(t('ui.back'), back, { id: 'back' }), btn(t('pz.copy'), () => { copyText(ui, text, field); earn(ui, 'own-call'); }, { id: 'ow-copy', cls: toki.shareState === 'ready' ? '' : 'primary' }),
        toki.shareState === 'ready' && !shared ? btn(busy ? t('sh.busy') : t('pz.toToki'), () => {
          busy = true; err = ''; ui.renderNow();
          toki.share({ name: ownTitle(o).slice(0, 40), data: JSON.stringify({ kind: 'call', code }), picture: picture(mine), remixOf: null }).then(() => { shared = true; earn(ui, 'own-call'); }).catch((e) => { err = t('sh.err.' + tokiError(e)); }).finally(() => { busy = false; ui.renderNow(); });
        }, { cls: 'primary', id: 'ow-toki', disabled: busy }) : null));
    },
  });
}
/** A shared creation that holds a call (null for anything else). */
export function callFromCreation(data: string): OwnCall | null { try { const o = JSON.parse(data); return o && o.kind === 'call' && typeof o.code === 'string' ? ownFromCode(o.code) : null; } catch { return null; } }

/** The picture of a shared call: the thing from upstairs, who rings, and the time to beat. */
function picture(o: OwnCall): string {
  const c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d')!, px = document.createElement('canvas'); px.width = 44; px.height = 46;
  const q = px.getContext('2d')!; q.translate(4 - (wx(CALL_BOX.x) - 18), 43 - wy(CALL_BOX.z + CALL_BOX.hz)); callProp(q, { call: { theme: o.theme } } as unknown as SimState, 1);
  g.fillStyle = '#1b1e23'; g.fillRect(0, 0, 480, 270); g.fillStyle = '#e3b505'; g.fillRect(0, 0, 480, 44); g.imageSmoothingEnabled = false; g.drawImage(px, 14, 62, 176, 184); g.textBaseline = 'top';
  g.font = '20px "DCS Pixel", monospace'; g.fillStyle = '#16181b'; g.fillText(t('call.title').toUpperCase(), 16, 12); g.fillStyle = '#ffb400'; g.font = '26px "DCS Pixel", monospace'; g.fillText(ownTitle(o).slice(0, 20), 206, 70); g.font = '18px "DCS Pixel", monospace'; g.fillStyle = '#c9d0d8';
  let line = '', y = 112; for (const w of ('«' + (o.text || t('call.open.0')) + '»').split(' ')) { if ((line + ' ' + w).length > 25) { g.fillText(line, 206, y); y += 24; line = w; if (y > 190) break; } else line = line ? line + ' ' + w : w; } if (y <= 190) g.fillText(line, 206, y);
  g.fillStyle = '#4ade80'; g.fillText(dots(ownLevel(o)), 206, 226); if (o.best) g.fillText(fmtDur(o.best), 380, 226); return c.toDataURL('image/jpeg', 0.85);
}
