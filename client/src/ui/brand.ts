// The own server brand: the models on sale with what they bring in and who buys them, large orders with their wishes,
// and the drawing board on which a model gets its insides, its front, its name and its price.
import { BAYS, BRAND_FEE, BRAND_LAUNCH, BRAND_MAX, BRAND_NAME, BUYERS, CARES, DISK_COUNTS, FORMS, FRONTS, GRADES, LEDS, ORDER_BONUS, PAINTS, PARTS, WORKS, brandOpen, checkDesign, cpusFor, demand, disksFor, dualOk, facts, fashion, fitsOrder, markName, partOf, ramsFor, test, wishOk, type BigOrder, type Design, type Model, type SimState, type Wish } from '@dcs/shared';
import { btn, fmtDur, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { frontPic, LED, PAINT } from '../pix/brand';
import { calmNow, CO_COLORS } from '../pix/pal';
import { icon } from './icons';
import type { UI } from './ui';

const KEY = 'dcs.brand';
/** The card on the page of the company. */
export function brandCard(ui: UI, s: SimState): HTMLElement | null {
  if (!brandOpen(s)) return null; const b = s.brand;
  return h('div', { class: 'card', 'data-id': 'brand-card' }, h('div', { class: 'row spread' }, h('h4', null, t('br.title')), b?.order && !b.order.model ? h('span', { class: 'tag warn' }, t('br.orderShort', { n: b.order.n })) : null),
    b ? h('div', { class: 'row' }, h('span', { class: 'grow small' }, b.models.length ? b.models.map(markName).join(' · ') : t('br.none')), h('span', { class: 'small good' }, t('br.sold', { n: fmtNum(b.sold) })), btn(t('br.open'), () => ui.openBrand(), { cls: 'primary small', id: 'brand-open' }))
      : h('div', { class: 'row' }, h('span', { class: 'grow small dim' }, t('br.pitch')), btn(t('br.found', { n: fmtMoney(BRAND_FEE) }), () => { ui.game.session?.send({ c: 'brand', a: 'found' }); ui.openBrand(); }, { cls: 'primary small', id: 'brand-found', disabled: s.money < BRAND_FEE })));
}

const wishText = (w: Wish) => t('br.w.' + w.k, { n: w.k === 'form' ? w.v + 'U' : w.k === 'price' ? fmtMoney(w.v) : w.k === 'col' ? t('br.paint.' + w.v) : 'v' in w ? w.v : '' });
const gradeRow = (g: number[]) => h('div', { class: 'br-grades' }, GRADES.map((k, i) => h('span', { title: t('br.g.' + k), class: g[i] >= 5 ? 'good' : g[i] < 4 ? 'bad' : '' }, h('small', null, t('br.g.' + k)), h('b', null, g[i].toFixed(1)))));
/** Who buys it, as a bar for each kind; the longest possible is what this kind buys in a day. */
const buyerRow = (d: number[]) => { const top = Math.max(4, ...d); return h('div', { class: 'br-buyers' }, BUYERS.map((b, i) => h('div', null, h('span', null, t('br.b.' + b)), h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((d[i] / top) * 100)}%` })), h('b', null, d[i] < 0.05 ? '–' : d[i].toFixed(1))))); };

/** The picture moves: lights blink as long as the window is there. */
function living(d: () => Design, s: SimState, cls: string): HTMLElement {
  const box = h('div', { class: 'br-pic ' + cls }), draw = () => { const c = frontPic(d(), s.company.logo, CO_COLORS[s.company.color] ?? CO_COLORS[0], calmNow() ? 0 : performance.now() / 1000); box.replaceChildren(c); }; draw();
  if (!calmNow()) { const id = setInterval(() => { if (!box.isConnected) { clearInterval(id); return; } draw(); }, 180); }
  return box;
}

export function openBrand(ui: UI) {
  const ses = ui.game.session; if (!ses) return;
  const back = () => ui.openMgmt('company');
  ui.show({
    id: 'brand', title: t('br.title'), icon: 'shop', back, cls: 'menu wide-list',
    render: (body) => {
      const s = ses.state, b = s.brand; if (!b) { body.append(h('p', { class: 'dim' }, t('br.wait'))); return; }
      const next = WORKS[b.lines + 1], all = demand(s, b.models), sum = all.flat().reduce((a, x) => a + x, 0), room = WORKS[b.lines].n;
      body.append(h('div', { class: 'row wrap br-head' }, h('div', { class: 'grow col' }, h('span', null, t('br.fame') + ' ', h('b', { 'data-id': 'br-fame' }, Math.round(b.fame) + ' %')), h('div', { class: 'meter' }, h('i', { style: `width:${Math.round(b.fame)}%` }))),
        h('div', { class: 'grow col' }, h('span', null, t('br.works') + ' ', h('b', { class: sum > room ? 'warn' : '' }, t('br.perDay', { n: Math.min(room, Math.round(sum * 10) / 10), m: room }))), h('div', { class: 'meter' }, h('i', { style: `width:${Math.round(Math.min(1, sum / room) * 100)}%` }))),
        next ? btn(t('br.grow', { n: next.n, c: fmtMoney(next.cost) }), () => { ses.send({ c: 'brand', a: 'lines' }); ui.renderNow(); }, { cls: 'small' + (sum > room * 0.9 ? ' primary' : ''), id: 'br-lines', disabled: s.money < next.cost }) : null));
      if (sum > room * 1.02) body.append(h('p', { class: 'small warn' }, t('br.full')));
      if (b.order) body.append(orderCard(ui, s, b.order));
      for (const [i, m] of b.models.entries()) body.append(modelCard(ui, s, m, all[i]));
      const mode = fashion(s.time);
      body.append(b.models.length < BRAND_MAX ? btn([icon('plus'), t('br.new', { n: fmtMoney(BRAND_LAUNCH) })], () => openDesign(ui), { cls: b.models.length ? '' : 'primary', id: 'br-new' }) : h('p', { class: 'small dim' }, t('br.max', { n: BRAND_MAX })),
        h('p', { class: 'small dim' }, t('br.mode', { f: t('br.front.' + mode.front), c: t('br.paint.' + mode.col) }) + ' ' + t('br.total', { n: fmtNum(b.sold), m: fmtMoney(b.earned) })), h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' })));
    },
  });
}

function orderCard(ui: UI, s: SimState, o: BigOrder): HTMLElement {
  const b = s.brand!, m = b.models.find((x) => x.id === o.model), fit = b.models.filter((x) => fitsOrder(o, x)), send = ui.game.session!.send.bind(ui.game.session), days = o.n / WORKS[b.lines].n;
  return h('div', { class: 'card sel', 'data-id': 'br-order' }, h('div', { class: 'row spread' }, h('h4', null, t('br.order', { n: o.n, w: t('br.who.' + o.who) })), h('span', { class: 'small dim' }, t('br.until', { t: fmtDur(Math.max(0, o.until - s.time)) }))),
    h('div', { class: 'row wrap chips' }, o.want.map((w) => h('span', { class: 'tag' + (b.models.some((x) => wishOk(x, w)) ? ' good' : '') }, wishText(w)))),
    m ? h('div', { class: 'goal', 'data-id': 'br-order-run' }, h('span', { class: 'led' }), h('span', null, t('br.building', { m: markName(m) })), h('span', { class: 'n' }, o.n - o.left + ' / ' + o.n), h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((1 - o.left / o.n) * 100)}%` })))
      : h('div', { class: 'col' }, h('span', { class: 'small' }, t(days <= 1 ? 'br.orderHelp1' : 'br.orderHelp', { p: Math.round((ORDER_BONUS - 1) * 100), d: days.toFixed(1) })),
        h('div', { class: 'row right wrap' }, btn(t('br.decline'), () => { send({ c: 'brand', a: 'order' }); ui.renderNow(); }, { cls: 'small ghost', id: 'br-decline' }), fit.length ? fit.map((x) => btn(t('br.take', { m: markName(x) }), () => { send({ c: 'brand', a: 'order', id: x.id }); ui.renderNow(); }, { cls: 'small primary', id: 'br-take-' + x.id })) : h('span', { class: 'small warn' }, t('br.noFit')))));
}

function modelCard(ui: UI, s: SimState, m: Model, d: number[]): HTMLElement {
  const send = ui.game.session!.send.bind(ui.game.session), f = facts(m), busy = s.brand!.order?.model === m.id, set = (k: number) => { send({ c: 'brand', a: 'price', id: m.id, price: Math.round((m.price * k) / 10) * 10 }); ui.renderNow(); };
  return h('div', { class: 'card br-model', 'data-id': 'br-m-' + m.id }, living(() => m, s, ''), h('div', { class: 'grow col' },
    h('div', { class: 'row spread' }, h('h4', null, markName(m)), h('span', { class: 'small dim' }, t('br.age', { n: Math.floor((s.time - m.at) / 1440) + 1 }))),
    h('div', { class: 'row wrap' }, h('div', { class: 'stepper' }, btn('−', () => set(0.95), { cls: 'small', id: 'br-less-' + m.id, disabled: busy }), h('span', { class: 'val', 'data-id': 'br-price-' + m.id }, fmtMoney(m.price)), btn('+', () => set(1.05), { cls: 'small', id: 'br-more-' + m.id, disabled: busy })),
      h('span', { class: 'small grow' }, t('br.margin', { n: fmtMoney(m.price - f.cost) })), h('span', { class: 'small' }, t('br.today', { n: m.day[0] ?? 0, y: m.day[1] ?? 0 }))),
    gradeRow(m.grades), buyerRow(d), h('div', { class: 'row wrap' }, h('span', { class: 'small dim grow' }, t('br.made', { n: fmtNum(m.sold), m: fmtMoney(m.made), b: m.back })),
      btn(t('br.stop'), () => { send({ c: 'brand', a: 'stop', id: m.id }); ui.renderNow(); }, { cls: 'small ghost', id: 'br-stop-' + m.id, disabled: busy }), btn(t('br.edit'), () => openDesign(ui, m), { cls: 'small', id: 'br-edit-' + m.id }))));
}

// --------------------------------------------------------------------------------------------------- the drawing board

const first = (s: SimState): Design => { const c = cpusFor(s), cpu = c.find((x) => x.id === 'cpu_v8') ?? c[0], d: Design = { name: '', form: 1, cpu: cpu.id, dual: false, ram: 32, disk: (disksFor(s) as string[]).includes('ssd1') ? 'ssd1' : 'hdd2', disks: 2, psu2: false, care: 1, front: 0, col: 0, led: 0, price: 0 }; d.price = Math.round(facts(d).fair / 10) * 10; return d; };
function draft(s: SimState): Design { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'), d = v && checkDesign(s, { ...v, name: v.name || 'x' }); if (d) return { ...d, name: String(v.name ?? '') }; } catch { /* a new one */ } return first(s); }

export function openDesign(ui: UI, old?: Model) {
  const ses = ui.game.session; if (!ses?.state.brand) return; const d: Design = old ? { ...old } : draft(ses.state), back = () => ui.openBrand();
  const keep = () => { if (!old) try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* not kept then */ } }, change = () => { fit(); keep(); ui.renderNow(); };
  /** Whatever no longer goes together is put right. */
  const fit = () => { const s = ses.state; if (d.disks > BAYS[d.form]) d.disks = BAYS[d.form] as number; if (d.dual && !dualOk(s, d)) d.dual = false; };
  const step = <T,>(id: string, list: readonly T[], cur: T, show: (x: T) => string, set: (x: T) => void) => { const i = Math.max(0, list.indexOf(cur)); return h('div', { class: 'stepper', 'data-id': 'bd-' + id }, btn('−', () => { set(list[i - 1]); change(); }, { cls: 'small', id: `bd-${id}-down`, disabled: i === 0 }), h('span', { class: 'val' }, show(list[i])), btn('+', () => { set(list[i + 1]); change(); }, { cls: 'small', id: `bd-${id}-up`, disabled: i >= list.length - 1 })); };
  const row = (k: string, el: HTMLElement) => h('label', { class: 'bd-row' }, h('span', null, t('br.d.' + k)), el), seg = (id: string, n: number, cur: number, label: (i: number) => string, set: (i: number) => void) => h('div', { class: 'seg' }, Array.from({ length: n }, (_, i) => h('button', { class: cur === i ? 'on' : '', 'data-id': `bd-${id}-${i}`, onclick: () => { set(i); change(); } }, label(i))));
  ui.show({
    id: 'brand-design', title: old ? t('br.editTitle', { m: markName(old) }) : t('br.newTitle'), icon: 'build', back, wide: true,
    render: (body) => {
      const s = ses.state, b = s.brand!, f = facts(d), g = test(d), cpus = cpusFor(s), others = b.models.filter((m) => m.id !== old?.id), want = demand(s, [...others, d]).at(-1)!, sum = want.reduce((a, x) => a + x, 0), ok = checkDesign(s, d), mode = fashion(s.time), dual = dualOk(s, d);
      const price = (n: number) => { d.price = Math.max(100, Math.round(n / 10) * 10); change(); };
      body.append(h('div', { class: 'bd' },
        h('div', { class: 'bd-left col' }, living(() => d, s, 'big'), h('input', { type: 'text', value: d.name, maxLength: BRAND_NAME, placeholder: t('br.nameEx'), 'data-id': 'bd-name', oninput: (e: Event) => { d.name = (e.target as HTMLInputElement).value; keep(); ui.renderNow(); } }),
          h('div', { class: 'row chips' }, Array.from({ length: FRONTS }, (_, i) => h('button', { class: 'chip bd-front' + (d.front === i ? ' on' : ''), 'data-id': 'bd-front-' + i, onclick: () => { d.front = i; change(); } }, t('br.front.' + i) + (i === mode.front ? ' ★' : '')))),
          h('div', { class: 'row' }, Array.from({ length: PAINTS }, (_, i) => h('button', { class: 'swatch' + (d.col === i ? ' on' : ''), style: 'background:' + PAINT[i][0], title: t('br.paint.' + i) + (i === mode.col ? ' ★' : ''), 'data-id': 'bd-col-' + i, onclick: () => { d.col = i; change(); } }))),
          h('div', { class: 'row' }, Array.from({ length: LEDS }, (_, i) => h('button', { class: 'swatch led' + (d.led === i ? ' on' : ''), style: 'background:' + (LED[i].length > 1 ? `linear-gradient(90deg,${LED[i].join(',')})` : LED[i][0]), title: t('br.led.' + i), 'data-id': 'bd-led-' + i, onclick: () => { d.led = i; change(); } }))), h('span', { class: 'small dim' }, t('br.star'))),
        h('div', { class: 'bd-mid col' }, row('form', seg('form', 3, FORMS.indexOf(d.form), (i) => FORMS[i] + 'U', (i) => { d.form = FORMS[i]; })), row('cpu', step('cpu', cpus.map((c) => c.id), d.cpu, (x) => partOf(x, 'cpu')!.name, (x) => { d.cpu = x; })),
          dual || d.dual ? row('dual', seg('dual', 2, d.dual ? 1 : 0, (i) => String(i + 1), (i) => { d.dual = i === 1; })) : null, row('ram', step('ram', ramsFor(s), d.ram, (x) => x + ' GB', (x) => { d.ram = x; })), row('disk', step('disk', disksFor(s) as readonly string[], d.disk, (x) => PARTS[x].name, (x) => { d.disk = x; })),
          row('disks', step('disks', DISK_COUNTS.filter((n) => n <= BAYS[d.form]), d.disks, (x) => '× ' + x, (x) => { d.disks = x; })), s.research.done.includes('psuR') ? row('psu', seg('psu', 2, d.psu2 ? 1 : 0, (i) => t('br.psu.' + i), (i) => { d.psu2 = i === 1; })) : null, row('care', seg('care', CARES.length, d.care, (i) => t('br.care.' + i), (i) => { d.care = i as 0 | 1 | 2; }))),
        h('div', { class: 'bd-right col' }, h('b', null, t('br.testTitle')), gradeRow(g), h('b', null, t('br.whoBuys')), buyerRow(want),
          h('div', { class: 'row' }, h('div', { class: 'stepper' }, btn('−', () => price(d.price * 0.95), { cls: 'small', id: 'bd-less' }), h('span', { class: 'val', 'data-id': 'bd-price' }, fmtMoney(d.price)), btn('+', () => price(d.price * 1.05), { cls: 'small', id: 'bd-more' })), btn(t('br.fair', { n: fmtMoney(Math.round(f.fair / 10) * 10) }), () => price(f.fair), { cls: 'small ghost', id: 'bd-fair' })),
          h('span', { class: 'small' + (d.price <= f.cost ? ' bad' : '') }, t('br.costs', { c: fmtMoney(f.cost), m: fmtMoney(d.price - f.cost) })), h('span', { class: 'small good', 'data-id': 'bd-sum' }, t('br.expect', { n: sum.toFixed(1), m: fmtMoney(Math.round((sum * (d.price - f.cost)) / 100) * 100) })))));
      body.append(h('div', { class: 'row right wrap' }, !ok ? h('span', { class: 'small warn grow' }, t('br.needName')) : h('span', { class: 'small dim grow' }, t(old ? 'br.editHelp' : 'br.newHelp')), btn(t('ui.back'), back, { id: 'back' }),
        btn(t('br.launch', { n: fmtMoney(BRAND_LAUNCH) }), () => { const x = checkDesign(ses.state, d); if (!x) return; ses.send({ c: 'brand', a: 'launch', d: x, ...(old ? { id: old.id } : {}) }); if (!old) try { localStorage.removeItem(KEY); } catch { /* fine */ } ui.openBrand(); }, { cls: 'primary', id: 'bd-launch', disabled: !ok || s.money < BRAND_LAUNCH })));
    },
  });
}
