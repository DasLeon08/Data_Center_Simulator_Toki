// A scene of the story: somebody's portrait, their name and what they say, a line at a time. A tap anywhere, Enter, the
// space bar or E goes on; a choice waits for an answer. Scenes already seen can be watched again without deciding anew.
import { ENDINGS, HOUSE_SHARE, CREW_BY_ID, TALE_BY_ID, linesOf, taleMoney, type TaleLine } from '@dcs/shared';
import { btn, fmtMoney, h } from '../dom';
import { earn } from '../badges';
import { t } from '../i18n';
import { FACE, face } from '../pix/faces';
import { calmNow } from '../pix/pal';
import { audio } from '../audio';
import type { UI } from './ui';

/** Letters a second, as in an old adventure. */
const SPEED = 55;

export function openTale(ui: UI, id: string, again?: () => void) {
  // The scenes of the people in the office are kept apart from the story of the career.
  const crew = CREW_BY_ID[id], sc = crew ?? TALE_BY_ID[id], ses = ui.game.session, tl = crew ? ses?.state.crew.tale : ses?.state.tale;
  if (!sc || !ses || !tl) return;
  const s = ses.state, f = { ...tl.f }, told = f['o_' + id];
  // What has been decided already (before, or by somebody else in the room) is not asked again.
  let opt: number | undefined = again && told ? told - 1 : undefined, i = 0, since = performance.now(), over = false;
  const vars = { r: s.rival?.name ?? 'NordCloud AG', n: s.company.name || t('tale.firm'), v: s.tale?.book?.yes ?? 0, w: 100 - (s.tale?.book?.yes ?? 0), p: fmtMoney(HOUSE_SHARE), m: fmtMoney(sc.choice ? Math.max(...sc.choice.map((o) => taleMoney(s, o.fx) + (o.fx.cost ?? 0))) : 0) };
  const lines = (): TaleLine[] => linesOf(sc, f, opt), line = () => lines()[i], text = () => t('tale.' + id + '.' + line().k, vars);
  const letters = () => (calmNow() ? 1e9 : Math.floor(((performance.now() - since) / 1000) * SPEED)), ready = () => letters() >= text().length;
  const asking = () => !!sc.choice && opt === undefined && i === lines().length - 1;
  const go = (n: number) => { i = n; since = performance.now(); ui.renderNow(); };
  const finish = () => {
    if (over) return;
    over = true;
    if (!again) { ses.send({ c: 'tale', id, opt }); if (id === 'warm' || id === 'good' || id === 'cold') earn(ui, 'tale-' + id, s); }
    if (again) again(); else ui.close();
    // After an ending the credits roll.
    const end = (ENDINGS as readonly string[]).includes(id); if (!again && (end || id === 'b7')) ui.openCredits(!end);
  };
  // The first tap shows the whole line, the second goes on.
  const next = () => {
    if (over) return;
    if (!ready()) { since = -1e9; ui.renderNow(); return; }
    if (asking()) return;
    audio.play('click', 0.3);
    if (i < lines().length - 1) go(i + 1); else finish();
  };
  const choose = (k: number) => { const now = (crew ? ses.state.crew.tale : ses.state.tale!).f['o_' + id]; opt = now && !again ? now - 1 : k; audio.play('good', 0.4); go(i + 1); };
  const skip = () => { if (sc.choice && opt === undefined) { since = -1e9; i = lines().length - 1; ui.renderNow(); } else finish(); };
  const key = (e: KeyboardEvent) => {
    if (ui.open !== 'tale') return;
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) next(); }
    else if (asking() && (e.code === 'Digit1' || e.code === 'Digit2')) choose(e.code === 'Digit1' ? 0 : 1);
  };
  ui.show({
    // (The way back stands for a tap beside the window and for Escape.)
    id: 'tale', title: t('tale.t.' + id), cls: 'tale', back: next, onClose: () => { over = true; removeEventListener('keydown', key, true); },
    render: (body) => {
      const l = line(), all = text(), n = Math.min(all.length, letters());
      const say = h('div', { class: 'tale-say', 'data-id': 'tale-say', onclick: next }, h('b', { class: 'tale-who', 'data-id': 'tale-who' }, l.who ? t('tale.who.' + l.who) : ''), h('p', { 'data-id': 'tale-text' }, h('span', null, all.slice(0, n)), h('span', { class: 'rest' }, all.slice(n))));
      const cv = h('canvas', { width: FACE, height: FACE, class: 'tale-face', 'data-id': 'tale-face' }) as HTMLCanvasElement;
      face(cv.getContext('2d')!, l.who, l.mood, performance.now() / 1000, !ready());
      body.append(h('div', { class: 'tale-row' }, cv, say),
        h('div', { class: 'row wrap' + (asking() ? '' : ' right') }, asking() ? sc.choice!.map((o, k) => btn(t('tale.' + id + '.' + o.k, vars), () => choose(k), { cls: 'tale-opt', id: 'tale-' + o.k }))
          : [h('span', { class: 'small dim grow' }, i + 1 + ' / ' + lines().length), btn(t(again ? 'ui.back' : 'tale.skip'), () => (again ? again() : skip()), { cls: 'small ghost', id: 'tale-skip' }), btn(t(i < lines().length - 1 ? 'tale.next' : 'tale.end'), next, { cls: 'primary', id: 'tale-next' })]));
    },
  });
  addEventListener('keydown', key, true);
  animate();

  /** Between two refreshes of the window: the letters appear, the mouth moves, the eyes blink. */
  function animate() {
    let last = 0;
    const step = () => {
      if (over || ui.open !== 'tale') return;
      const now = performance.now(), cv = document.querySelector<HTMLCanvasElement>('[data-id="tale-face"]'), p = document.querySelector('[data-id="tale-text"]');
      if (now - last > 45 && cv && p) {
        last = now;
        const l = line(), all = text(), n = Math.min(all.length, letters());
        face(cv.getContext('2d')!, l.who, l.mood, now / 1000, n < all.length);
        const [a, b] = p.children;
        if (a && b && a.textContent!.length !== n) { a.textContent = all.slice(0, n); b.textContent = all.slice(n); }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
