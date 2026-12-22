// The tutorial: a guided first server. It only watches the game state and tells the player what to do
// next, so every step can also be done out of order, and it can be skipped at any time.
import { postCheck, type Contract, type Server, type SimState } from '@dcs/shared';
import { btn, clear, h, isTouch } from './dom';
import type { Game, TutorialApi } from './game';
import { hasKey, t } from './i18n';
import { icon } from './ui/icons';
import type { Target } from './interact';
import type { Session } from './session';
import { saveSettings, settings } from './settings';
import { listSlots } from './storage';

interface Ctx {
  s: SimState;
  /** The server the tutorial follows. */
  sv: Server | undefined;
  ct: Contract | undefined;
  holdK: string;
  moved: number;
}
interface Step {
  id: string;
  done: (c: Ctx) => boolean;
  /** Variant of the text for the situation, e.g. "wait" while a delivery is on its way. */
  sub?: (c: Ctx) => string;
  /** What the arrow points at. */
  at?: (c: Ctx) => ((t: Target) => boolean) | null;
}

const cableOn = (s: SimState, k: 'pwr' | 'net', a: string, b: (d: string) => boolean) =>
  Object.values(s.cables).some((c) => c.k === k && !!c.b && ((c.a.d === a && b(c.b.d)) || (c.b.d === a && b(c.a.d))));
const isServer = (c: Ctx) => (x: Target) => x.k === 'server' && x.id === c.sv?.id;
const hasParts = (s: SimState) => Object.values(s.inv).some((n) => n > 0);
const crates = (s: SimState) => Object.values(s.items).filter((i) => i.kind === 'crate');

const STEPS: Step[] = [
  { id: 'move', done: (c) => c.moved > 3 },
  { id: 'accept', done: (c) => !!c.ct },
  {
    id: 'order', at: () => (x) => x.k === 'terminal',
    done: (c) => Object.keys(c.s.orders).length > 0 || crates(c.s).length > 0 || hasParts(c.s) || !!c.sv,
  },
  {
    id: 'crate',
    done: (c) => hasParts(c.s) || !!c.sv,
    sub: (c) => (crates(c.s).length === 0 ? 'wait' : c.holdK === 'item' ? 'unpack' : 'grab'),
    at: (c) => (crates(c.s).length === 0 ? null : c.holdK === 'item' ? (x) => x.k === 'bench' : (x) => x.k === 'item'),
  },
  { id: 'build', at: () => (x) => x.k === 'bench', done: (c) => !!c.sv && postCheck(c.sv).errors.length === 0 },
  {
    id: 'rack',
    done: (c) => c.sv?.loc.t === 'rack',
    sub: (c) => (c.holdK === 'server' ? 'insert' : 'take'),
    at: (c) => (c.holdK === 'server' ? (x) => x.k === 'rack' : c.sv?.loc.t === 'bench' ? (x) => x.k === 'bench' : isServer(c)),
  },
  {
    id: 'power',
    done: (c) => !!c.sv && cableOn(c.s, 'pwr', c.sv.id, (d) => d.startsWith('pdu:')),
    sub: (c) => (c.holdK === 'cable' ? 'end' : 'start'),
    at: (c) => (c.holdK === 'cable' ? (x) => x.k === 'pdu' : isServer(c)),
  },
  {
    id: 'net',
    done: (c) => !!c.sv && cableOn(c.s, 'net', c.sv.id, (d) => !!c.s.switches[d]),
    sub: (c) => (c.holdK === 'cable' ? 'end' : 'start'),
    at: (c) => (c.holdK === 'cable' ? (x) => x.k === 'switch' : isServer(c)),
  },
  {
    id: 'uplink',
    done: (c) => Object.values(c.s.switches).some((w) => cableOn(c.s, 'net', w.id, (d) => d === 'router')),
    sub: (c) => (c.holdK === 'cable' ? 'end' : 'start'),
    at: (c) => (c.holdK === 'cable' ? (x) => x.k === 'router' : (x) => x.k === 'switch'),
  },
  { id: 'boot', at: isServer, done: (c) => c.sv?.pw === 'on', sub: (c) => (c.sv?.pw === 'boot' ? 'wait' : c.sv?.pw === 'fail' ? 'fail' : 'start') },
  { id: 'raid', at: isServer, done: (c) => !!c.sv?.raid, sub: (c) => (c.sv?.job ? 'wait' : 'start') },
  { id: 'os', at: isServer, done: (c) => !!c.sv?.os, sub: (c) => (c.sv?.job ? 'wait' : 'start') },
  { id: 'svc', at: isServer, done: (c) => !!c.sv?.svc, sub: (c) => (c.sv?.job ? 'wait' : 'start') },
  { id: 'assign', at: isServer, done: (c) => !!c.ct?.server },
  { id: 'earn', done: (c) => (c.ct?.earned ?? 0) > 0.5 },
];

export class Tutorial implements TutorialApi {
  active = false;
  private ses: Session | null = null;
  private box = h('div', { class: 'goal-box tut-box', style: 'display:none' });
  private sig = '';
  private timer = 0;
  private moved = 0;
  private lastX = 0;
  private lastZ = 0;
  step = 0;
  /** Game to go back to when the tutorial ends (it was started from a fresh career). */
  private returnSlot = -1;
  private finished = false;

  constructor(private game: Game) {
    game.onFrame.push((dt) => this.frame(dt));
  }

  /** Before the very first game: ask whether to learn the ropes first. */
  offer() {
    const game = this.game, ui = game.ui;
    ui.show({
      id: 'tutoffer', title: t('tut.offer.title'), icon: 'book', sticky: true,
      render: (body) => {
        body.appendChild(h('p', null, t('tut.offer.text')));
        body.appendChild(h('p', { class: 'dim small' }, t('tut.offer.later')));
        body.appendChild(h('div', { class: 'row right' },
          btn(t('tut.offer.no'), () => { settings.tutorialSeen = true; saveSettings(); ui.close(); }, { cls: 'big', id: 'tut-no' }),
          btn(t('tut.offer.yes'), () => { const slot = game.app.slot; game.app.save(); game.app.startTutorial(); this.returnSlot = slot; }, { cls: 'big primary', id: 'tut-yes' })));
      },
    });
  }

  skip() {
    if (!this.active) return;
    if (this.game.report.r.marks.tutDone === undefined) this.game.report.mark('tutSkip');
    this.end();
  }

  private frame(dt: number) {
    const ses = this.game.session;
    const on = !!ses && ses.state.mode === 'tutorial';
    if (!on) {
      if (this.active) this.hide();
      return;
    }
    if (ses !== this.ses) {
      // A new tutorial run.
      this.ses = ses; this.active = true; this.finished = false;
      this.moved = 0; this.step = 0; this.sig = ''; this.timer = 0;
      this.lastX = this.game.player.x; this.lastZ = this.game.player.z;
      if (!this.box.parentNode) this.game.ui.hud.goalsEl.appendChild(this.box);
      this.box.style.display = '';
    }
    const p = this.game.player;
    this.moved += Math.hypot(p.x - this.lastX, p.z - this.lastZ);
    this.lastX = p.x; this.lastZ = p.z;
    this.timer -= dt;
    if (this.timer > 0 || this.finished) return;
    this.timer = 0.2;
    this.update(ses);
  }

  private update(ses: Session) {
    const s = ses.state;
    const servers = Object.values(s.servers);
    const ok = (v: Server) => postCheck(v).errors.length === 0;
    const sv = servers.find((v) => ok(v) && v.loc.t === 'rack') ?? servers.find(ok) ?? servers[0];
    const c: Ctx = { s, sv, ct: Object.values(s.contracts)[0], holdK: s.players[ses.me]?.hold?.k ?? '', moved: this.moved };
    // The current step is the first one that is not done; earlier ones never come back.
    let i = this.step;
    while (i < STEPS.length && STEPS[i].done(c)) i++;
    if (i > this.step) this.game.ui.toast('✓ ' + t('tut.' + STEPS[this.step].id + '.t'), 'good');
    for (let k = this.step; k < i; k++) this.game.report.mark('tut:' + STEPS[k].id);
    this.step = i;
    if (i >= STEPS.length) return this.complete();
    const st = STEPS[i];
    const sub = st.sub?.(c) ?? '';
    const touch = isTouch();
    // Texts: tut.<step>[.<situation>], with a .m variant for touch screens where the keys differ.
    const base = 'tut.' + st.id + (sub && hasKey('tut.' + st.id + '.' + sub) ? '.' + sub : '.d');
    const key = touch && hasKey(base + '.m') ? base + '.m' : base;
    const sig = i + key + settings.lang + touch;
    if (sig !== this.sig) {
      this.sig = sig;
      clear(this.box);
      this.box.append(
        h('h4', null, icon('book'), t('tut.step', { n: i + 1, m: STEPS.length }) + ' · ' + t('tut.' + st.id + '.t')),
        h('p', null, t(key)),
        touch ? h('div', { class: 'row' }, h('button', { class: 'btn small ghost', 'data-id': 'tut-skip', onclick: () => this.skip() }, t('tut.skip'))) : h('div', { class: 'small dim' }, t('tut.skipHint')),
      );
    }
    // The arrow in the hall points at the thing (or at the rack it sits in); the open rack then marks it itself.
    const pred = st.at?.(c) ?? null;
    const b = pred && !this.game.ui.blocking && !this.game.rack ? this.game.interact.find(pred) : null;
    this.game.guide = pred;
    this.game.gfx.view.guide = b ? { x: b.x + b.w / 2, y: b.y } : null;
  }

  private hide() {
    this.active = false;
    this.ses = null;
    this.box.style.display = 'none';
    this.game.guide = null;
    this.game.gfx.view.guide = null;
  }

  private complete() {
    this.finished = true;
    this.game.report.mark('tutDone');
    this.game.guide = null;
    this.game.gfx.view.guide = null;
    settings.tutorialSeen = true;
    saveSettings();
    this.game.achievement('tutorial-done');
    const ui = this.game.ui;
    ui.show({
      id: 'tutdone', title: t('tut.done.title'), icon: 'check', sticky: true,
      render: (body) => {
        body.appendChild(h('p', null, t('tut.done.text')));
        body.appendChild(h('ul', { class: 'small' }, ['a', 'b', 'c', 'd', 'e'].map((k) => h('li', null, t('tut.done.' + k)))));
        body.appendChild(h('div', { class: 'row right' }, btn(t(this.canReturn() ? 'tut.done.career' : 'tut.done.menu'), () => this.end(), { cls: 'big primary', id: 'tut-end' })));
      },
    });
  }

  private canReturn() { return this.returnSlot >= 0 && !!listSlots()[this.returnSlot]; }

  /** Leaves the tutorial: back into the game it was started from, else to the main menu. */
  private end() {
    settings.tutorialSeen = true;
    saveSettings();
    const slot = this.canReturn() ? this.returnSlot : -1;
    this.returnSlot = -1;
    this.hide();
    this.game.app.quit();
    if (slot >= 0) this.game.app.load(slot);
  }
}
