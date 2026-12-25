// The taster day on the screen: the talk with somebody from school (at the door, over a question, at the goodbye), the card
// on the team page with the album of everybody who has been here, and the news about it.
import { APP_DAYS, C, TASTER_MAX, appHere, cityHash, tasterAge, tasterMark, tasterName, type SimEvent, type SimState, type TasterPast } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { FACE } from '../pix/faces';
import { stranger } from '../pix/stranger';
import { starRow } from '../puzzlebest';
import type { Two } from '../quizbank';
import { settings } from '../settings';
import { ASKS } from '../tasterbank';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]);
export const FATES = 12;
/** A portrait; `talk` lets it move while the window is open. */
function face(seed: number, cls: string, mood: 'n' | 's' | 'l' = 's'): HTMLCanvasElement { const c = h('canvas', { width: FACE, height: FACE, class: cls }) as HTMLCanvasElement; stranger(c.getContext('2d')!, seed, mood, 1, false, true); return c; }
/** What became of somebody, told a few days later; nothing before that. */
function fate(s: SimState, x: TasterPast): string { return s.taster?.app?.seed === x.seed ? t(appHere(s) ? 'sd.f.app' : 'sd.f.soon') : s.time / C.DAY - x.day >= 3 ? t('sd.f.' + (cityHash('fate' + x.seed) % FATES)) : ''; }
/** Their letter: by what they learned; whoever mostly heard jokes writes about those. */
const letter = (seed: number, mark: number, fun: number) => t(mark < 3 && fun >= 4 ? 'sd.l.fun' : `sd.l.${mark}.${seed % 2}`);

export function openTaster(ui: UI) {
  const ses = ui.game.session; if (!ses?.state.taster) return;
  let answered: { id: string; i: number } | null = null, gone: { seed: number; mark: number; fun: number } | null = null; const send = (c: Parameters<typeof ses.send>[0]) => ses.send(c);
  ui.show({
    id: 'taster', title: t('sd.title'), icon: 'team', cls: 'taster',
    render: (body) => {
      const s = ses.state, tt = s.taster, d = tt?.cur, who = gone?.seed ?? d?.seed ?? tt?.ask?.seed; if (!tt || who === undefined) { body.append(h('p', null, t('sd.nobody')), h('div', { class: 'row right' }, btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'sd-ok' }))); return; }
      const name = tasterName(who), talk = (text: string, mood: 'n' | 's' | 'l', ...more: (HTMLElement | null)[]) => h('div', { class: 'sd-talk' }, face(who, 'sd-face', mood), h('div', { class: 'grow col' }, h('b', { 'data-id': 'sd-name' }, name + ', ' + tasterAge(who)), h('p', { class: 'sd-say', 'data-id': 'sd-say' }, text), ...more));
      if (gone) { body.append(talk(letter(who, gone.mark, gone.fun), 'l', h('p', null, starRow(gone.mark), ' ', t('sd.mark.' + gone.mark)), h('p', { class: 'small good', 'data-id': 'sd-gift' }, t('sd.gift'))), h('div', { class: 'row right' }, btn(t('sd.where'), () => ui.openFurn('wall'), { id: 'sd-hang' }), btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'sd-ok' }))); return; }
      if (!d) { body.append(talk(t('sd.hello.' + (who % 3), { n: name }), 's', h('p', { class: 'small dim' }, t('sd.what'))), h('div', { class: 'row right wrap' }, btn(t('sd.never'), () => { send({ c: 'taster', a: 'off', on: true }); ui.close(); }, { cls: 'small ghost', id: 'sd-never' }), btn(t('sd.no'), () => { send({ c: 'taster', a: 'no' }); ui.close(); }, { id: 'sd-no' }), btn(t('sd.yes'), () => { send({ c: 'taster', a: 'yes' }); audio.play('good', 0.5); ui.close(); }, { cls: 'primary', id: 'sd-yes' }))); return; }
      if (answered) { const a = ASKS[answered.id].a[answered.i]; body.append(talk(say(a.out), answered.i === 1 ? 'n' : 'l', h('p', { class: 'small dim' }, '«' + say(a.say) + '»'), h('p', { class: 'small ' + (answered.i === 0 ? 'good' : 'dim'), 'data-id': 'sd-got' }, t('sd.got.' + answered.i))), h('div', { class: 'row right' }, btn(t('sd.on'), () => ui.close(), { cls: 'primary', id: 'sd-on' }))); return; }
      if (d.end) { body.append(talk(t('sd.end.' + (who % 2)), 's', h('p', { class: 'small dim' }, t('sd.asked', { n: d.said.filter((x) => x[1] >= 0).length }))), h('div', { class: 'row right' }, btn(t('sd.bye'), () => { gone = { seed: d.seed, mark: tasterMark(d.know), fun: d.fun }; send({ c: 'taster', a: 'bye' }); ui.renderNow(); }, { cls: 'primary', id: 'sd-bye' }))); return; }
      if (d.q) {
        // The three answers in an order of their own for every question.
        const id = d.q, a = ASKS[id], o = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][cityHash(id + d.seed) % 6]; body.append(talk(say(a.q), 'n'), h('div', { class: 'pn-opts', 'data-id': 'sd-opts' }, o.map((i, n) => h('button', { class: 'ho-f', 'data-id': 'sd-a-' + i, onclick: () => { answered = { id, i }; send({ c: 'taster', a: 'say', i }); audio.play(i === 0 ? 'good' : 'click', 0.4); ui.renderNow(); } }, h('span', { class: 'qz-key' }, String(n + 1)), h('span', null, say(a.a[i].say)))))); return;
      }
      body.append(talk(t('sd.idle.' + (Math.floor(s.time / 60) % 4)), 's', h('p', { class: 'small dim' }, t('sd.left', { m: Math.max(1, Math.round(d.until - s.time)) }))), notes(s), h('div', { class: 'row right' }, btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'sd-ok' })));
    },
  });
  ui.game.report.mark('taster');
}
/** The questions so far, with how well they were explained. */
const notes = (s: SimState) => { const l = s.taster?.cur?.said.filter((x) => x[1] >= 0) ?? []; return h('ul', { class: 'small sd-notes', 'data-id': 'sd-notes' }, l.length ? l.map(([id, i]) => h('li', { class: i === 0 ? 'good' : 'dim' }, (i === 0 ? '✔ ' : i === 1 ? '· ' : '♪ ') + say(ASKS[id].q))) : h('li', { class: 'dim' }, t('sd.noNotes'))); };

/** On the team page: who is here now, and everybody who was. */
export function tasterCard(ui: UI, s: SimState): HTMLElement {
  const tt = s.taster!, who = tt.cur ?? tt.ask, top = tt.l.filter((x) => x.mark === 3).length;
  return h('div', { 'data-id': 'sd-card' }, h('h3', null, t('sd.title')), h('div', { class: 'card' }, h('div', { class: 'sd-talk' }, who ? face(who.seed, 'sd-face small') : tt.app ? face(tt.app.seed, 'sd-face small') : null, h('div', { class: 'grow col' },
    h('span', null, tt.cur ? t(tt.cur.end ? 'sd.c.end' : tt.cur.q ? 'sd.c.q' : 'sd.c.day', { n: tasterName(tt.cur.seed) }) : tt.ask ? t('sd.c.ask', { n: tasterName(tt.ask.seed), a: tasterAge(tt.ask.seed) }) : t(tt.off ? 'sd.c.off' : 'sd.c.none')),
    h('span', { class: 'small ' + (tt.app ? 'good' : 'dim'), 'data-id': 'sd-app' }, tt.app ? t(appHere(s) ? 'sd.c.app' : 'sd.c.soon', { n: tasterName(tt.app.seed) }) : t('sd.c.need', { n: Math.min(top, APP_DAYS), m: APP_DAYS })))),
    h('div', { class: 'row right' }, tt.off || !who ? btn(t(tt.off ? 'sd.again' : 'sd.never'), () => ui.game.session?.send({ c: 'taster', a: 'off', on: !tt.off }), { cls: 'small ghost', id: 'sd-off' }) : null, who ? btn(t(!tt.cur ? 'sd.a.talk' : tt.cur.end ? 'sd.a.bye' : tt.cur.q ? 'sd.a.answer' : 'sd.a.chat'), () => openTaster(ui), { cls: 'small primary', id: 'sd-open' }) : null)),
    tt.l.length ? h('div', { class: 'cards sd-album', 'data-id': 'sd-album' }, tt.l.map((x) => { const f = fate(s, x); return h('div', { class: 'card sd-past' }, face(x.seed, 'sd-face small', x.mark === 3 ? 'l' : 's'), h('div', { class: 'grow col' }, h('div', { class: 'row spread' }, h('b', null, tasterName(x.seed)), h('span', { class: 'small' }, starRow(x.mark))), h('span', { class: 'small dim' }, t('sd.was', { d: x.day + 1, n: x.n, m: TASTER_MAX })), f ? h('span', { class: 'small' }, f) : null)); })) : null);
}

export function tasterNews(ui: UI, ev: Extract<SimEvent, { e: 'taster' }>) {
  const s = ui.game.session?.state, name = tasterName(ev.seed), me = ui.game.session?.me; if (!s) return;
  if (ev.k === 'come') { ui.toast(t('sd.t.come', { n: name, a: tasterAge(ev.seed) }), 'info', true, 'taster'); audio.play('ui', 0.6); }
  else if (ev.k === 'ask') { const d = s.taster?.cur; if (d && d.pid === me) { audio.play('ui', 0.6); if (d.said.length <= 1) ui.toast(t('sd.t.ask', { n: name }), 'info', true, 'taster'); } }
  else if (ev.k === 'end') ui.toast(t('sd.t.end', { n: name }), 'info', true, 'taster');
  else if (ev.k === 'home') { ui.toast(t('sd.t.home.' + ev.mark, { n: name }), 'good', true, 'taster'); earn(ui, 'taster1', s); }
  else { ui.toast(t('sd.t.app', { n: name }), 'good', true, 'taster'); audio.play('good', 0.7); earn(ui, 'taster-app', s); }
}
