// Heads-up display: status bar, crosshair, context actions and touch buttons.
import { C, COOL_LEVELS, LAST_STAGE, STAGES, UPLINK_LEVELS, UPS_LEVELS, goalProgress, roomAt, upsRuntime } from '@dcs/shared';
import type { Action, Prompt } from '../actions';
import { clear, fmtClock, fmtDur, fmtMbps, fmtMoney, fmtWatts, h, isTouch } from '../dom';
import type { Game } from '../game';
import { t } from '../i18n';
import { goalText } from './mgmt';

export class Hud {
  el: HTMLElement;
  private bar: HTMLElement;
  private cross: HTMLElement;
  private promptEl: HTMLElement;
  private actionsEl: HTMLElement;
  private holdEl: HTMLElement;
  private alertsEl: HTMLElement;
  goalsEl: HTMLElement;
  private sideBtns: HTMLElement;
  private hint: HTMLElement;
  private fps: HTMLElement;
  private promptSig = '';
  private barSig = '';
  private alertSig = '';
  private goalSig = '';
  /** Box of the career goals; the tutorial puts its own box next to it. */
  private careerEl = h('div');

  constructor(private game: Game, root: HTMLElement) {
    this.bar = h('div', { class: 'hud-bar' });
    this.cross = h('div', { class: 'cross' });
    this.promptEl = h('div', { class: 'prompt' });
    this.actionsEl = h('div', { class: 'actions' });
    this.holdEl = h('div', { class: 'hold' });
    this.alertsEl = h('div', { class: 'alerts' });
    this.goalsEl = h('div', { class: 'goals' });
    this.hint = h('div', { class: 'lock-hint', style: 'display:none' });
    this.fps = h('div', { class: 'fps', style: 'display:none' });
    this.sideBtns = h('div', { class: 'side-btns' },
      h('button', { class: 'round', 'data-id': 'tablet', onclick: () => game.onAction('TAB'), title: 'Tab' }, '☰'),
      h('button', { class: 'round', 'data-id': 'ping', onclick: () => game.onAction('G'), title: 'G' }, '◎'),
      h('button', { class: 'round', 'data-id': 'pause', onclick: () => game.onAction('ESC'), title: 'Esc' }, 'Ⅱ'),
    );
    this.el = h('div', { class: 'hud', style: 'display:none' }, this.bar, this.alertsEl, this.goalsEl, this.cross, this.promptEl, this.actionsEl, this.holdEl, this.sideBtns, this.hint, this.fps);
    root.appendChild(this.el);
    this.hint.addEventListener('click', () => game.input.lock());
  }

  setVisible(v: boolean) {
    this.el.style.display = v ? 'block' : 'none';
  }

  setLockHint(show: boolean) {
    this.hint.style.display = show && !isTouch() ? 'flex' : 'none';
    if (show) this.hint.textContent = t('hud.clickToPlay');
  }

  setFps(v: number | null) {
    this.fps.style.display = v === null ? 'none' : 'block';
    if (v !== null) this.fps.textContent = v.toFixed(0) + ' fps';
  }

  /** Crosshair label and the context action buttons. */
  setPrompt(p: Prompt | null) {
    const sig = p ? p.title + '|' + (p.sub ?? '') + '|' + p.actions.map((a) => a.slot + a.label).join(',') : '';
    if (sig === this.promptSig) return;
    this.promptSig = sig;
    this.cross.classList.toggle('active', !!p && p.actions.length > 0 && !!p.title);
    clear(this.promptEl); clear(this.actionsEl);
    if (!p) return;
    if (p.title) this.promptEl.append(h('div', { class: 'prompt-title' }, p.title), p.sub ? h('div', { class: 'prompt-sub' }, p.sub) : null as never);
    for (const a of p.actions) this.actionsEl.appendChild(this.actionButton(a));
  }

  private actionButton(a: Action): HTMLElement {
    const b = h('button', { class: 'act' + (a.warn ? ' warn' : ''), 'data-slot': a.slot }, h('span', { class: 'key' }, a.slot), h('span', null, a.label));
    // Touch: act on touch start so the look finger is not needed; mouse: click.
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.game.runAction(a.slot); });
    return b;
  }

  /** Status bar and alerts. Called a few times per second. */
  update() {
    const ses = this.game.session;
    if (!ses) return;
    const s = ses.state;
    const clock = fmtClock(s.time);
    const pl = this.game.player;
    const room = roomAt(pl.x, pl.z);
    const rs = room ? s.rooms[room.id] : null;
    const up = UPLINK_LEVELS[s.infra.uplink];
    const stars = '★'.repeat(Math.round(s.rep / 20)).padEnd(5, '☆');
    const items: [string, string, string][] = [
      ['money', fmtMoney(s.money), s.money < 0 ? 'bad' : ''],
      ['rate', '+' + fmtMoney(s.rate).replace('CHF ', '') + '/h', 'dim'],
      ['time', t('hud.day', { d: clock.day }) + ' ' + clock.hm, ''],
      ['rep', stars + ' ' + Math.floor(s.rep), ''],
      ['temp', rs ? rs.temp.toFixed(1) + ' °C' : '–', rs && rs.temp >= C.T_THROTTLE ? 'bad' : rs && rs.temp >= 30 ? 'warn' : ''],
      ['power', fmtWatts(s.infra.load), ''],
      ['net', fmtMbps(s.infra.wan) + ' / ' + fmtMbps(up.mbps), s.infra.wan > up.mbps ? 'bad' : s.infra.wan > up.mbps * 0.85 ? 'warn' : ''],
    ];
    if (ses.code) items.push(['room', '⌂ ' + ses.code + ' · ' + Object.values(s.players).filter((p) => p.on).length + '/4', ses.status === 'online' ? '' : 'warn']);
    const sig = JSON.stringify(items);
    if (sig !== this.barSig) {
      this.barSig = sig;
      clear(this.bar);
      const icons: Record<string, string> = { money: '', rate: '', time: '🕒', rep: '', temp: '🌡', power: '⚡', net: '🌐', room: '' };
      for (const [id, text, cls] of items) this.bar.appendChild(h('div', { class: 'stat ' + cls, 'data-stat': id, title: t('hud.' + id) }, icons[id] ? h('span', { class: 'ico' }, icons[id]) : null, text));
    }
    // What the player carries.
    const me = s.players[ses.me];
    let hold = '';
    if (me?.hold) {
      if (me.hold.k === 'server') hold = s.servers[me.hold.id]?.name ?? '';
      else if (me.hold.k === 'cable') hold = t(s.cables[me.hold.id]?.k === 'pwr' ? 'hold.pwr' : 'hold.net');
      else { const it = s.items[me.hold.id]; hold = it?.kind === 'crate' ? t('o.crate') : this.game.partName(it?.part); }
    }
    this.holdEl.textContent = hold ? t('hud.carrying', { x: hold }) : '';
    this.holdEl.style.display = hold ? 'block' : 'none';
    this.updateAlerts();
    this.updateGoals();
  }

  /** The goals of the current career stage, top right. */
  private updateGoals() {
    const s = this.game.session!.state;
    if (!this.careerEl.parentNode) this.goalsEl.appendChild(this.careerEl);
    let sig = '';
    const rows: { text: string; n: string; done: boolean }[] = [];
    if (s.mode === 'career' && s.stage <= LAST_STAGE) {
      for (const g of STAGES[s.stage - 1].goals) { const p = goalProgress(s, g); rows.push({ text: goalText(g), n: p.cur + ' / ' + p.need, done: p.done }); }
      sig = s.stage + JSON.stringify(rows);
    }
    if (sig === this.goalSig) return;
    this.goalSig = sig;
    clear(this.careerEl);
    if (!rows.length) return;
    this.careerEl.appendChild(h('div', { class: 'goal-box' }, h('h4', null, t('car.stage', { n: s.stage }) + ' · ' + t('stage.' + s.stage)),
      rows.map((r) => h('div', { class: 'goal' + (r.done ? ' done' : '') }, h('span', null, (r.done ? '✓ ' : '○ ') + r.text), h('span', { class: 'n' }, r.n)))));
  }

  private updateAlerts() {
    const s = this.game.session!.state;
    const list: { text: string; lvl: string }[] = [];
    if (this.game.session!.status === 'reconnecting') list.push({ text: t('al.reconnect'), lvl: 'bad' });
    for (const inc of Object.values(s.incidents)) {
      const left = fmtDur((inc.ph === 0 ? inc.at : inc.until) - s.time);
      const sv = s.servers[inc.target];
      if (inc.ph === 0) {
        const key = 'al.warn.' + inc.k;
        list.push({ text: t(key, { s: sv?.name ?? '', room: t('room.' + inc.target), c: s.contracts[inc.target]?.cust ?? '', t: left }), lvl: 'warn' });
      } else if (inc.k === 'outage') {
        const run = s.infra.ups > 0 && !s.infra.upsTrip ? fmtDur(upsRuntime(s)) : '0 s';
        list.push({ text: t('al.outage', { t: left, r: run, p: Math.round((s.infra.upsWm / Math.max(1, UPS_LEVELS[s.infra.ups].wm)) * 100) }), lvl: 'bad' });
      } else if (inc.k === 'ddos') list.push({ text: t('al.ddos', { c: s.contracts[inc.target]?.cust ?? '', t: left }) + (inc.scrub || s.infra.ddosSub ? ' ' + t('al.filtered') : ''), lvl: inc.scrub || s.infra.ddosSub ? 'warn' : 'bad' });
    }
    for (const r of Object.values(s.rooms)) {
      if (!r.owned) continue;
      if (r.coolBad === 2) list.push({ text: t('al.coolFail', { room: t('room.' + r.id) }), lvl: 'bad' });
      if (r.coolBad === 3) list.push({ text: t('al.coolRepair', { room: t('room.' + r.id), t: fmtDur(r.fix) }), lvl: 'warn' });
      if (r.temp >= 30) list.push({ text: t('al.hot', { room: t('room.' + r.id), t: r.temp.toFixed(1) }), lvl: r.temp >= C.T_THROTTLE ? 'bad' : 'warn' });
      else if (r.heat > COOL_LEVELS[r.cool].cap && r.coolBad === 0) list.push({ text: t('al.coolWeak', { room: t('room.' + r.id) }), lvl: 'warn' });
    }
    for (const r of Object.values(s.racks)) {
      if (r.trip) list.push({ text: t('al.trip', { r: this.game.rackLabel(r.id) }), lvl: 'bad' });
      else if (r.ov > 0) list.push({ text: t('al.over', { r: this.game.rackLabel(r.id), t: fmtDur(C.PDU_TRIP_AFTER - r.ov) }), lvl: 'bad' });
    }
    let bad = 0;
    for (const sv of Object.values(s.servers)) {
      if (sv.loc.t !== 'rack') continue;
      if (sv.lost) list.push({ text: t('al.lost', { s: sv.name }), lvl: 'bad' });
      else if (sv.disks.some((d) => d.h === 2)) list.push({ text: t('al.disk', { s: sv.name }), lvl: 'bad' });
      if (sv.fanBad) list.push({ text: t('al.fan', { s: sv.name }), lvl: 'bad' });
      if (sv.psuBad > 0) list.push({ text: t('al.psu', { s: sv.name }), lvl: 'bad' });
      if (sv.pw === 'fail') list.push({ text: t('al.post', { s: sv.name }), lvl: 'warn' });
      if (sv.contract && sv.pw === 'off') bad++;
    }
    if (bad) list.push({ text: t('al.down', { n: bad }), lvl: 'bad' });
    // A congested link hurts every contract behind it, so it gets a line of its own.
    const slow = Object.values(s.servers).filter((v) => v.contract && v.online && v.nf < 0.9).length;
    if (slow) list.push({ text: t(s.infra.wan > UPLINK_LEVELS[s.infra.uplink].mbps ? 'al.wanFull' : 'al.netSlow', { n: slow }), lvl: 'bad' });
    for (const c of Object.values(s.contracts)) {
      if (c.breach) list.push({ text: t('al.breach', { c: c.cust }), lvl: 'bad' });
      else if (!c.server) list.push({ text: t('al.unassigned', { c: c.cust, t: s.time < c.grace ? fmtDur(c.grace - s.time) : '0 s' }), lvl: s.time < c.grace ? 'info' : 'bad' });
    }
    const shown = list.slice(0, 7);
    const sig = JSON.stringify(shown) + list.length;
    if (sig === this.alertSig) return;
    this.alertSig = sig;
    clear(this.alertsEl);
    for (const a of shown) this.alertsEl.appendChild(h('div', { class: 'alert ' + a.lvl }, a.text));
    if (list.length > shown.length) this.alertsEl.appendChild(h('div', { class: 'alert info' }, '+' + (list.length - shown.length)));
  }
}
