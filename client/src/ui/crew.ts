// The people in the office on the screen: a card for each in the tablet, and a window with their face, what they are
// like, how they feel and why, what they have learned, and what one can do for them.
import { tasterCard } from './taster';
import { DUO_SCENES, C, CREW_LEVELS, CREW_MAX, GIFT_MOOD, MOOD_GOOD, MOOD_LOW, PERK_CHANGE, PERK_LEVEL, RESEARCH, STAFF, buyOff, crewProgress, crewWage, crewWages, crewWho, crewWish, hasPerk, resFast, salesPay, techFast, type Mood, type SimState, type StaffRole } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtGameDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { FACE, face } from '../pix/faces';
import type { UI } from './ui';

const allDone = (s: SimState) => s.research.done.length >= RESEARCH.length;
export const moodFace = (m: number): Mood => (m >= 85 ? 'l' : m >= MOOD_GOOD ? 's' : m < MOOD_LOW ? 'w' : 'n');
/** Somebody's portrait with the face of the moment. */
function portrait(s: SimState, r: StaffRole, cls: string): HTMLElement {
  const c = h('canvas', { width: FACE, height: FACE, class: cls }) as HTMLCanvasElement;
  face(c.getContext('2d')!, crewWho(r), s.staff[r] ? moodFace(s.crew.m[r].mood) : 'n', 1);
  return c;
}
/** What somebody does for the company right now, in numbers. */
function effect(s: SimState, r: StaffRole): string {
  const on = s.staff[r], p = (n: number) => String(Math.round(n * 1000) / 10).replace('.', t('cw.point'));
  // (Whole percent where they are many, a decimal where every one counts.)
  if (r === 'tech') return t('cw.fx.tech', { n: Math.round(((on ? techFast(s) : C.TECH_FAST) - 1) * 100) });
  if (r === 'sales') return t('cw.fx.sales', { n: p((on ? salesPay(s) : C.SALES_PAY) - 1), m: hasPerk(s, 'sales', 2) ? 2 : 1 });
  if (r === 'buy') return t('cw.fx.buy', { n: p(on ? buyOff(s) : C.BUY_OFF) });
  return on && allDone(s) ? t('cw.fx.teach') : t('cw.fx.res', { n: Math.round(((on ? resFast(s) : C.RES_FAST) - 1) * 100) });
}
const pips = (n: number) => h('span', { class: 'stars', 'data-n': n, title: t('cw.level', { n }) }, h('span', { class: 'on' }, '★'.repeat(n)), h('span', { class: 'off' }, '★'.repeat(CREW_MAX - n)));
const moodBar = (m: number) => h('div', { class: 'cw-mood' }, h('span', { class: 'small' }, t('cw.mood')), h('div', { class: 'bar ' + (m >= MOOD_GOOD ? 'good' : m < MOOD_LOW ? 'bad' : 'acc') }, h('i', { style: `width:${Math.round(m)}%` })), h('span', { class: 'small ' + (m >= MOOD_GOOD ? 'good' : m < MOOD_LOW ? 'bad' : '') }, t(m >= 85 ? 'cw.m4' : m >= MOOD_GOOD ? 'cw.m3' : m < MOOD_LOW ? 'cw.m1' : 'cw.m2')));

/** The team's page in the tablet. */
export function crewTab(ui: UI, body: HTMLElement, s: SimState) {
  body.append(h('p', { class: 'small dim' }, t('staff.help', { n: fmtMoney(crewWages(s)) })),
    h('div', { class: 'cards' }, STAFF.map(({ id: r }) => {
      const on = s.staff[r], m = s.crew.m[r], open = () => openCrew(ui, r, () => ui.openMgmt('staff'));
      return h('div', { class: 'card cw-card' + (on ? ' sel' : ''), 'data-id': 'staff-' + r },
        h('div', { class: 'cw-row' }, portrait(s, r, 'cw-face' + (on ? '' : ' off')), h('div', { class: 'grow col' }, h('div', { class: 'row spread' }, h('h4', null, t('staff.name.' + r)), on ? pips(m.lvl) : null), h('span', { class: 'small dim' }, t('staff.' + r)), h('span', { class: 'small' }, effect(s, r)))),
        on ? moodBar(m.mood) : h('div', { class: 'kv' }, h('span', null, t('staff.wage')), h('span', null, t('staff.perDay', { n: fmtMoney(crewWage(s, r)) }))),
        h('div', { class: 'row right' }, on && m.lvl >= PERK_LEVEL && !m.perk ? h('span', { class: 'tag good cw-tag' }, t('cw.choose')) : null, btn(t('cw.open'), open, { cls: 'small' + (on ? ' primary' : ''), id: 'crew-open-' + r }),
          on ? null : btn(t('staff.hire'), () => ui.game.session?.send({ c: 'hire', role: r, on: true }), { cls: 'small primary', id: 'hire-' + r })));
    })),
    h('p', { class: 'small dim' }, t('staff.coffee', { m: Math.round((C.COFFEE_SPEED - 1) * 100), t: Math.round(C.COFFEE_TIME / 60) })));
  if (s.taster) body.appendChild(tasterCard(ui, s));
}

/** What somebody says when spoken to: first about what weighs on them, then their sayings, another one every time. */
let turn = 0, first = 0;
function saying(s: SimState, r: StaffRole): string {
  const m = s.crew.m[r], hour = Math.floor(s.time / 60) % 24, faults = Object.values(s.incidents).some((i) => i.ph === 1), k: string[] = [];
  if (r === 'tech' ? faults : r === 'sales' ? s.rep < 30 : r === 'buy' ? s.money < 0 : !s.research.cur && !allDone(s)) k.push('work');
  if (m.mood < MOOD_LOW) k.push('low'); else if (m.mood >= 85) k.push('good');
  if (hour >= 22 || hour < 5) k.push('night');
  if (turn < k.length) return t(`cw.say.${r}.${k[turn++]}`);
  return t(`cw.say.${r}.${1 + (first++ % 4)}`);
}

/** Somebody's own window: at the desk with E, or from the tablet. */
export function openCrew(ui: UI, r: StaffRole, back?: () => void) {
  const s0 = ui.game.session?.state; if (!s0) return;
  // A greeting that belongs to the moment comes first.
  turn = 0;
  let words = s0.staff[r] ? saying(s0, r) : t('cw.say.' + r + '.new'), change = false;
  ui.show({
    id: 'crew', title: t('staff.' + r), icon: 'badge', cls: 'crew', back,
    render: (body) => {
      const ses = ui.game.session; if (!ses) return;
      const s = ses.state, on = s.staff[r], m = s.crew.m[r], today = Math.floor(s.time / C.DAY), wish = crewWish(s, r, allDone(s)), wage = crewWage(s, r), who = crewWho(r);
      const line = (label: string, text: string | Node, cls = '') => [h('span', null, label), h('span', { class: cls }, text)];
      body.append(h('div', { class: 'tale-row' }, portrait(s, r, 'tale-face' + (on ? '' : ' off')),
        h('div', { class: 'grow col cw-info' }, h('div', { class: 'row spread' }, h('b', { class: 'tale-who', 'data-id': 'crew-name' }, t('tale.who.' + who)), on ? pips(m.lvl) : null), h('p', { class: 'cw-say', 'data-id': 'crew-say' }, '«' + words + '»'), on ? moodBar(m.mood) : null)));
      if (on) body.append(h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, m.lvl >= CREW_MAX ? t('cw.top') : t('cw.next', { n: m.lvl + 1, d: fmtGameDur(Math.max(1, Math.ceil(CREW_LEVELS[m.lvl] * C.DAY - m.xp))) }))), h('div', { class: 'bar acc cw-bar' }, h('i', { style: `width:${Math.round(crewProgress(m) * 100)}%` })));
      body.append(h('div', { class: 'kv' }, ...line(t('cw.helps'), effect(s, r)), ...(on ? line(t('cw.feels'), t('cw.why.' + wish.why), wish.to >= MOOD_GOOD ? 'good' : wish.to < MOOD_LOW ? 'warn' : '') : []), ...line(t('cw.likes'), t('cw.like.' + r)), ...line(t('staff.wage'), t('staff.perDay', { n: fmtMoney(wage) }))));
      // What they specialise in: open from level 3, and for some wages one can think again.
      if (on) {
        const choice = (n: 1 | 2) => h('div', { class: 'card grow' + (m.perk === n ? ' sel' : '') }, h('b', null, t(`cw.perk.${r}.${n}`)), h('span', { class: 'small' }, t(`cw.perkd.${r}.${n}`)),
          m.perk === n ? h('span', { class: 'tag good cw-tag' }, t('cw.picked')) : m.lvl < PERK_LEVEL ? null : m.perk && !change ? null : h('div', { class: 'row right' }, btn(m.perk ? t('cw.switch', { n: fmtMoney(wage * PERK_CHANGE) }) : t('cw.pick'), () => { ses.send({ c: 'crew', a: 'perk', role: r, perk: n }); change = false; ui.renderNow(); }, { cls: 'small primary', id: 'crew-perk-' + n, disabled: !!m.perk && s.money < wage * PERK_CHANGE })));
        body.append(h('div', { class: 'row spread' }, h('h3', null, t('cw.perks')), m.lvl < PERK_LEVEL ? h('span', { class: 'small dim' }, t('cw.perkFrom', { n: PERK_LEVEL })) : m.perk && !change ? btn(t('cw.rethink'), () => { change = true; ui.renderNow(); }, { cls: 'small ghost', id: 'crew-rethink' }) : null), h('div', { class: 'cw-perks' }, choice(1), choice(2)));
      }
      const seen = s.crew.tale.done.filter((id) => id.startsWith(who));
      if (seen.length) body.append(h('div', { class: 'row chips', 'data-id': 'crew-scenes' }, h('span', { class: 'small dim' }, t('cw.scenes')), seen.map((id) => h('button', { class: 'chip', 'data-id': 'crew-again-' + id, onclick: () => ui.openTale(id, () => openCrew(ui, r, back)) }, t('tale.t.' + id)))));
      const both = DUO_SCENES.filter((d) => d.with.includes(r) && s.crew.tale.done.includes(d.id)).map((d) => d.id);
      if (both.length) body.append(h('div', { class: 'row chips', 'data-id': 'crew-duos' }, h('span', { class: 'small dim' }, t('cw.together')), both.map((id) => h('button', { class: 'chip', 'data-id': 'crew-again-' + id, onclick: () => ui.openTale(id, () => openCrew(ui, r)) }, t('tale.t.' + id)))));
      const chat = () => { ses.send({ c: 'crew', a: 'chat', role: r }); words = saying(s, r); audio.play('ui', 0.5); ui.renderNow(); };
      body.append(h('div', { class: 'row right wrap' }, on ? [btn(t('staff.fire'), () => { ses.send({ c: 'hire', role: r, on: false }); words = t('cw.say.' + r + '.bye'); ui.renderNow(); }, { cls: 'small ghost', id: 'fire-' + r }), h('span', { class: 'grow' }),
        btn(m.gift === today ? t('cw.gifted') : t('cw.gift', { n: fmtMoney(wage) }), () => { ses.send({ c: 'crew', a: 'gift', role: r }); words = t('cw.say.' + r + '.gift'); ui.renderNow(); }, { cls: 'small', id: 'crew-gift', disabled: m.gift === today || s.money < wage, title: t('cw.giftTip', { n: GIFT_MOOD }) }),
        btn(t('cw.chat'), chat, { cls: 'small primary', id: 'crew-chat' })] : btn(t('staff.hire'), () => { ses.send({ c: 'hire', role: r, on: true }); words = saying(s, r); }, { cls: 'primary', id: 'hire-' + r })));
    },
  });
}
