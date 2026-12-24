// Heads-up display: instrument bar, tool buttons, context actions, the open rack, alerts, goals and touch buttons.
import { scenGoalText, scenRulesText, scenTitle } from './ownscen';
import { ruleUrl } from '../pix/scenpic';
import { stormGen, upsShare, HEAVY_START, SYNC_HOLD, SYNC_ROUNDS, relayBest, teamReward, STORM_LEN, stormResult, stormReward, C, COOL_LEVELS, LAST_STAGE, REMOTE, aiVersion, seasonOf, PDU_LEVELS, STAGES, UPLINK_LEVELS, fiberMbps, goalProgress, roomAt, scenarioProgress, SCENARIO_BY_ID, MONEY_GOAL, CHALLENGES, chalProgress, challengesOpen, totalLoad, upsRuntime, uplinkMbps, lossIn, todayScore, TODAY_DAYS, puzzleDefOf, puzzleMarks, puzzleServed, puzzleValue, type SimState, type SiteId } from '@dcs/shared';
import type { Action, Prompt } from '../actions';
import { btn, clear, fmtClock, fmtDur, fmtGameDur, fmtMbps, fmtMoney, fmtNum, fmtWatts, h, isTouch, uiPx } from '../dom';
import { puzzleTitle } from '../puzzlebest';
import type { Game } from '../game';
import { t } from '../i18n';
import { settings } from '../settings';
import { icon } from './icons';
import { watchBox } from './watch';
import { bookRows } from './book';
import { callBox, ringCard } from './calls';
import { openTopics, setHelpFocus } from './help';
import { TAB_ICON, goalText, groupBadge, groupName, mgmtGroups, type MgmtTab } from './mgmt';

/** Game minutes before a customer leaves at which its warning moves to the top of the list. */
const URGENT_LEAVE = 30;

/** One read-out of the bar at the top. Built once, then only its texts change. */
interface Stat { el: HTMLElement; val: HTMLElement; sub: HTMLElement; bar: HTMLElement | null; fill: HTMLElement | null; sig: string }
interface Tool { el: HTMLElement; badge: HTMLElement; sig: string }

const STAT_ICON: Record<string, string> = { money: 'money', time: 'time', rep: 'rep', temp: 'temp', power: 'power', net: 'net', room: 'team' };
const BARS = ['rep', 'temp', 'power', 'net'];

export class Hud {
  el: HTMLElement;
  private statsEl: HTMLElement;
  private toolsEl: HTMLElement;
  private promptEl: HTMLElement;
  private actionsEl: HTMLElement;
  private holdEl: HTMLElement;
  private alertsEl: HTMLElement;
  goalsEl: HTMLElement;
  private sideBtns: HTMLElement;
  private speedBtn: HTMLButtonElement;
  private speedSig = '-';
  private focus: HTMLElement;
  private rackEl: HTMLElement;
  private rackTitle = h('b');
  private rackSub = h('span');
  private rackSide: HTMLElement;
  private rackHint = h('div', { class: 'rack-hint' });
  private rackSig = '';
  private fps: HTMLElement;
  private promptSig = '';
  private topSig = '';
  private alertSig = '';
  private goalSig = '';
  private badgeTick = 0;
  private stats: Record<string, Stat> = {};
  private tools: Partial<Record<MgmtTab, Tool>> = {};
  /** Box of the career goals; the tutorial puts its own box next to it. */
  private careerEl = h('div');
  /** How much of the screen the goals at the top right take: the share of its width and of its height. */
  goalBox(): { w: number; h: number } {
    const r = this.goalsEl.getBoundingClientRect();
    return r.height > 0 ? { w: (innerWidth - r.left) / innerWidth, h: r.bottom / innerHeight } : { w: 0, h: 0 };
  }

  constructor(private game: Game, root: HTMLElement) {
    this.statsEl = h('div', { class: 'stats' });
    this.toolsEl = h('div', { class: 'tools' });
    this.promptEl = h('div', { class: 'prompt' });
    this.actionsEl = h('div', { class: 'actions' });
    this.holdEl = h('div', { class: 'hold' });
    this.alertsEl = h('div', { class: 'alerts' });
    this.goalsEl = h('div', { class: 'goals' });
    this.fps = h('div', { class: 'fps', style: 'display:none' });
    this.speedBtn = h('button', { class: 'round speed', 'data-id': 'speed', onclick: () => game.onAction('FAST'), title: 'T' }, icon('fast'), h('span', { class: 'spd' }, '1×'));
    this.sideBtns = h('div', { class: 'side-btns' },
      h('button', { class: 'round', 'data-id': 'tablet', onclick: () => game.onAction('TAB'), title: 'Tab' }, icon('tablet')),
      this.speedBtn,
      h('button', { class: 'round', 'data-id': 'map', onclick: () => game.onAction('MAP'), title: 'M' }, icon('map')),
      h('button', { class: 'round', 'data-id': 'ping', onclick: () => game.onAction('G'), title: 'G' }, icon('ping')),
      h('button', { class: 'round', 'data-id': 'pause', onclick: () => game.onAction('ESC'), title: 'Esc' }, icon('pause')),
    );
    this.focus = h('div', { class: 'focus' }, this.promptEl, this.actionsEl);
    // The open rack: the rack itself on the left, what the cursor is on and what can be done with it on the right.
    this.rackSide = h('div', { class: 'rack-side' });
    this.rackEl = h('div', { class: 'rack-host', style: 'display:none' },
      h('div', { class: 'rack-win' },
        h('div', { class: 'panel-head' }, icon('rack'), h('div', { class: 'panel-title' }, this.rackTitle, this.rackSub),
          h('button', { class: 'btn close', 'data-id': 'rack-close', title: 'Esc', onclick: (e: Event) => { e.stopPropagation(); game.closeRack(); } }, icon('x'))),
        h('div', { class: 'rack-body' }, game.rackView.canvas, h('div', { class: 'rack-col' }, this.rackSide, this.rackHint))));
    this.rackEl.addEventListener('pointerdown', (e) => { if (e.target === this.rackEl) game.closeRack(); });
    this.el = h('div', { class: 'hud', style: 'display:none' },
      h('div', { class: 'hud-top' }, this.statsEl, this.toolsEl), this.alertsEl, this.goalsEl,
      this.focus, this.holdEl, this.sideBtns, this.fps, this.rackEl, this.leftCards);
    root.appendChild(this.el);
  }

  /** "New: ..." notices: what became available since the game was loaded, one at a time. */
  private newsEl = h('div', { class: 'news', style: 'display:none' });
  /** The open decision card, above the notices. */
  private decEl = h('div', { class: 'news dec', 'data-id': 'decision', style: 'display:none' });
  private decSig = '';
  /** The decision the player has got to see, and whether one of the urgent cards is on the screen. */
  private decShown = '';
  private urgent = false;
  /** The storm warning of the day, until somebody answers it or the night begins. */
  private stormEl = h('div', { class: 'news dec storm', 'data-id': 'storm-card', style: 'display:none' });
  private stormSig = '';
  /** A team job: offered, or running with what to do next, how far it is and how much time is left. */
  private teamEl = h('div', { class: 'news dec team', 'data-id': 'team-card', style: 'display:none' });
  private teamSig = '';
  /** The phone rings: somebody needs help. */
  private ringEl = h('div', { class: 'news dec ring', 'data-id': 'ring-card', style: 'display:none' });
  private ringSig = '';
  private leftCards = h('div', { class: 'left-cards' }, this.decEl, this.stormEl, this.teamEl, this.ringEl, this.newsEl);
  private newsFor: unknown = null;
  private known = new Set<string>();
  private newsQueue: string[] = [];
  private newsUntil = 0;
  private news(s: Parameters<typeof openTopics>[0]) {
    const ses = this.game.session;
    // A new or loaded game: what is open already needs no notice.
    if (this.newsFor !== ses) { this.newsFor = ses; this.known = new Set(openTopics(s)); this.newsQueue = []; this.hideNews(); return; }
    for (const id of openTopics(s)) if (!this.known.has(id)) { this.known.add(id); this.newsQueue.push(id); }
    const now = performance.now();
    if (this.newsEl.style.display !== 'none' && now < this.newsUntil) return;
    // Everything that opened since the last note comes in one: a stage-up opens several topics at once, and one note
    // with all their names interrupts once instead of three times in a row.
    // It keeps its distance from other things that ask for attention, and collects what opens in the meantime.
    if (!this.newsQueue.length || !this.game.mayAsk()) { this.hideNews(); return; }
    const ids = this.newsQueue.splice(0);
    this.game.pace.touch(this.game.now);
    const id = ids[0];
    clear(this.newsEl);
    this.newsEl.append(h('b', null, '★ ' + t('news.new')), h('span', null, ids.slice(0, 4).map((x) => t('hl.' + x)).join(' · ') + (ids.length > 4 ? ' ' + t('news.more', { n: ids.length - 4 }) : '')),
      h('div', { class: 'row' }, btn(t('news.explain'), () => { setHelpFocus(id); this.hideNews(); this.game.ui.openMgmt('help'); }, { cls: 'small primary', id: 'news-open' }),
        btn(t('news.later'), () => this.hideNews(), { cls: 'small ghost' })));
    this.newsEl.style.display = '';
    this.newsUntil = now + 25000;
  }
  private storm(s: SimState): boolean {
    const ses = this.game.session!, c = s.storm.cur, show = !!c && !c.yes && s.time < c.at && !this.rackSig;
    const sig = show && c ? c.at + settings.lang + Math.ceil((c.at - s.time) / 15) : '';
    if (sig === this.stormSig) return show;
    this.stormSig = sig;
    if (!show || !c) { this.stormEl.style.display = 'none'; return false; }
    clear(this.stormEl);
    this.stormEl.append(h('b', null, icon('warn'), ' ' + t('stn.title')), h('span', { class: 'small' }, t('stn.cardText', { t: fmtDur(c.at - s.time), n: fmtMoney(stormReward(s.rate, 3, s.storm.lvl)) })),
      h('div', { class: 'row' }, btn(t('stn.look'), () => this.game.ui.openStorm(), { cls: 'small primary', id: 'storm-look' }), btn(t('stn.no'), () => ses.send({ c: 'storm', a: 'no' }), { cls: 'small ghost', id: 'storm-skip' })));
    this.stormEl.style.display = '';
    return true;
  }
  private team(s: SimState): boolean {
    const ses = this.game.session!, j = s.team?.cur ?? null, show = !!j && !this.rackSig;
    const name = (id?: string) => s.players[id ?? '']?.name ?? '';
    let line = '', bar = 0;
    if (j?.on) {
      if (j.kind === 'heavy') {
        const n = j.hold!.length, start = Math.hypot(j.gx! - HEAVY_START.x, j.gz! - HEAVY_START.z), left = Math.hypot(j.gx! - j.x!, j.gz! - j.z!);
        line = n === 2 ? t('tm.h.carry') : n === 1 ? (j.hold![0] === ses.me ? t('tm.h.waitMe') : t('tm.h.wait', { n: name(j.hold![0]) })) : t('tm.h.start');
        bar = 1 - Math.min(1, left / Math.max(1, start));
      } else if (j.kind === 'sync') { line = t('tm.s.do', { r: j.round! + 1, m: SYNC_ROUNDS }); bar = (j.round! + (j.held ?? 0) / SYNC_HOLD) / SYNC_ROUNDS; }
      else {
        const v = relayBest(j);
        line = !v ? t('tm.r.build') : !v.r ? t('tm.r.rack', { n: name(v.b) }) : v.r === v.b ? t('tm.r.same') : !v.c ? t('tm.r.cable', { n: name(v.r) }) : v.c === v.r ? t('tm.r.sameC', { n: name(v.r) }) : t('tm.r.on');
        bar = !v ? 0 : v.c && v.c !== v.r ? 0.9 : v.r && v.r !== v.b ? 0.6 : 0.3;
      }
    }
    const sig = show && j ? [j.kind, j.on, settings.lang, Math.ceil((j.until - s.time) / (j.on ? 1 : 10)), line, Math.round(bar * 40)].join('|') : '';
    if (sig === this.teamSig) return show;
    this.teamSig = sig;
    if (!show || !j) { this.teamEl.style.display = 'none'; return false; }
    clear(this.teamEl);
    this.teamEl.append(h('div', { class: 'row spread' }, h('b', null, icon('team'), ' ' + t('tm.k.' + j.kind)), h('span', { class: 'small dim' }, fmtDur(j.until - s.time))));
    if (j.on) this.teamEl.append(h('span', { class: 'small', 'data-id': 'team-line' }, line), h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round(bar * 100)}%` })),
      h('div', { class: 'row right' }, btn(t('tm.stop'), () => ses.send({ c: 'team', a: 'stop' }), { cls: 'small ghost', id: 'team-stop' })));
    else this.teamEl.append(h('span', { class: 'small' }, t('tm.d.' + j.kind)), h('span', { class: 'small good' }, t('tm.reward', { n: fmtMoney(teamReward(s)) })),
      h('div', { class: 'row' }, btn(t('stn.yes'), () => ses.send({ c: 'team', a: 'yes' }), { cls: 'small primary', id: 'team-yes' }), btn(t('stn.no'), () => ses.send({ c: 'team', a: 'no' }), { cls: 'small ghost', id: 'team-no' })));
    this.teamEl.style.display = '';
    return true;
  }
  private ring(s: SimState): boolean {
    const card = this.rackSig ? null : ringCard(this.game.ui, s), sig = card ? card.sig + settings.lang : '';
    if (sig === this.ringSig) return !!card;
    this.ringSig = sig;
    clear(this.ringEl);
    this.ringEl.style.display = card ? '' : 'none';
    if (card) this.ringEl.append(...card.draw().filter((x): x is HTMLElement => !!x));
    return !!card;
  }
  /** A decision: what it is about, what option A costs or brings, and how long it waits. */
  private decision(s: SimState) {
    const ses = this.game.session!, d = s.decision;
    // One card at a time: the storm warning comes first.
    // (Those cannot wait: they come at once, and everything else keeps its distance from them. A new decision waits
    // for a quiet moment; once it is there, it stays until it is answered.)
    const storm = [this.storm(s), this.team(s), this.ring(s)].some(Boolean), now = this.game.now;
    if (storm !== this.urgent) { this.urgent = storm; this.game.pace.touch(now); }
    if (this.decShown && this.decShown !== d?.id) { this.decShown = ''; this.game.pace.touch(now); }
    if (d && !this.decShown && settings.decisions && !this.rackSig && !storm && this.game.mayAsk()) { this.decShown = d.id; this.game.pace.touch(now); }
    const show = !!d && d.id === this.decShown && settings.decisions && !this.rackSig && !storm;
    const sig = storm ? 'storm' : show && d ? d.id + settings.lang + Math.ceil((d.until - s.time) / 15) + (d.cost > s.money) : '';
    if (sig === this.decSig) return;
    this.decSig = sig;
    this.leftCards.classList.toggle('has-dec', show || storm);
    if (!show || !d) { this.decEl.style.display = 'none'; return; }
    const p = { c: fmtMoney(d.cost), g: fmtMoney(d.gain ?? 0), n: d.n ?? 0, p: d.part ? this.game.partName(d.part) : '', o: d.to ? t('sp.n.' + d.to) : '' };
    clear(this.decEl);
    this.decEl.append(
      h('div', { class: 'row spread' }, h('b', null, '? ' + t('dec.head')), h('span', { class: 'small dim' }, fmtDur(d.until - s.time))),
      h('span', { class: 'dec-title' }, t('dec.t.' + d.k)),
      h('span', { class: 'small' }, t('dec.d.' + d.k, p)),
      h('div', { class: 'row' },
        btn(t('dec.a.' + d.k, p), () => ses.send({ c: 'decide', id: d.id, opt: 0 }), { cls: 'small primary', id: 'dec-a', disabled: d.cost > s.money }),
        btn(t('dec.b.' + d.k, p), () => ses.send({ c: 'decide', id: d.id, opt: 1 }), { cls: 'small ghost', id: 'dec-b' })));
    this.decEl.style.display = '';
  }
  private hideNews() { if (this.newsEl.style.display === 'none') return; this.newsEl.style.display = 'none'; this.newsUntil = 0; this.game.pace.touch(this.game.now); }

  setVisible(v: boolean) {
    this.el.style.display = v ? 'block' : 'none';
  }

  /** Shows the open rack with its head line, or puts it away. */
  setRack(info: { title: string; sub: string } | null) {
    const sig = info ? info.title + '|' + info.sub + '|' + settings.lang + '|' + innerWidth + 'x' + innerHeight + '|' + uiPx() : '';
    if (sig === this.rackSig) return;
    const was = !!this.rackSig;
    this.rackSig = sig;
    this.rackEl.style.display = info ? 'flex' : 'none';
    this.el.classList.toggle('in-rack', !!info);
    // The tutorial's box would lie hidden behind the rack, so it moves into the column beside it for the time.
    const tut = this.el.querySelector('.tut-box');
    if (!info) {
      this.el.insertBefore(this.focus, this.holdEl);
      if (tut) this.goalsEl.appendChild(tut);
      return;
    }
    if (!was) {
      this.rackSide.appendChild(this.focus);
      if (tut) this.rackSide.appendChild(tut);
    }
    this.rackTitle.textContent = info.title;
    this.rackSub.textContent = info.sub;
    this.rackHint.textContent = t(isTouch() ? 'rack.hint.m' : 'rack.hint');
    // The picture takes the room that the bar at the top, the head line and the column of actions leave free.
    // Measures of the interface are in its own pixels; `k` turns them into those of the window.
    const k = uiPx() / (window.devicePixelRatio || 1);
    const side = document.documentElement.classList.contains('compact') ? 150 : 190;
    this.game.rackView.layout(innerWidth - (side + 24) * k, innerHeight - 66 * k);
  }

  setFps(v: number | null) {
    this.fps.style.display = v === null ? 'none' : 'block';
    if (v !== null) this.fps.textContent = v.toFixed(0) + ' fps';
  }

  /** What the player can use right now, and the context action buttons. */
  setPrompt(p: Prompt | null, _inRack = false) {
    const sig = p ? p.title + '|' + (p.sub ?? '') + '|' + p.actions.map((a) => a.slot + a.label).join(',') : '';
    if (sig === this.promptSig) return;
    this.promptSig = sig;
    clear(this.promptEl); clear(this.actionsEl);
    if (!p) return;
    if (p.title) this.promptEl.appendChild(h('div', { class: 'prompt-title' }, p.title));
    if (p.title && p.sub) this.promptEl.appendChild(h('div', { class: 'prompt-sub' }, p.sub));
    for (const a of p.actions) this.actionsEl.appendChild(this.actionButton(a));
  }

  private actionButton(a: Action): HTMLElement {
    const b = h('button', { class: 'act' + (a.warn ? ' warn' : ''), 'data-slot': a.slot }, h('span', { class: 'key' }, a.slot), h('span', null, a.label));
    // Acts when the finger or the mouse goes down, so nothing is lost while the other thumb steers.
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.game.runAction(a.slot); });
    return b;
  }

  /** Builds the read-outs and tool buttons. Only needed when the set of them or the language changes. */
  private buildTop(statIds: string[], tabs: MgmtTab[]) {
    clear(this.statsEl); clear(this.toolsEl);
    this.stats = {}; this.tools = {};
    for (const id of statIds) {
      const val = h('b');
      const sub = h('span', { class: 'sub' });
      const fill = BARS.includes(id) ? h('i') : null;
      const bar = fill ? h('div', { class: 'bar' }, fill) : null;
      const el = h('div', { class: 'stat', 'data-stat': id, title: t('hud.' + id) }, icon(STAT_ICON[id]),
        h('div', { class: 'txt' }, h('span', { class: 'lbl' }, t('hud.s.' + id), sub), val), bar);
      this.stats[id] = { el, val, sub, bar, fill, sig: '' };
      this.statsEl.appendChild(el);
    }
    tabs.forEach((id, i) => {
      const badge = h('span', { class: 'badge', style: 'display:none' });
      const el = h('button', { class: 'tool', 'data-id': 'tool-' + id, title: groupName(id) + ' (' + ((i + 1) % 10) + ')', onclick: () => this.game.openTab(i + 1) },
        h('span', { class: 'hot' }, (i + 1) % 10), icon(TAB_ICON[id]), badge);
      this.tools[id] = { el, badge, sig: '' };
      this.toolsEl.appendChild(el);
    });
  }

  private setStat(id: string, value: string, cls = '', sub = '', fill = -1) {
    const st = this.stats[id];
    if (!st) return;
    const sig = value + '|' + cls + '|' + sub + '|' + Math.round(fill * 50);
    if (sig === st.sig) return;
    st.sig = sig;
    st.val.textContent = value;
    st.sub.textContent = sub;
    st.el.className = 'stat ' + cls;
    if (st.bar && st.fill) {
      st.bar.className = 'bar ' + (cls || (id === 'rep' || id === 'net' ? 'acc' : ''));
      st.fill.style.width = Math.round(Math.max(0, Math.min(1, fill)) * 100) + '%';
    }
  }

  /** Status bar and alerts. Called a few times per second. */
  update() {
    const ses = this.game.session;
    if (!ses) return;
    const s = ses.state;
    // In a customer's server room only what the room itself shows.
    const statIds = s.call ? ['temp', 'power', 'net'] : ['money', 'time', 'rep', 'temp', 'power', 'net'];
    if (ses.code) statIds.push('room');
    const groups = s.call ? [] : mgmtGroups(s, !!ses.code), tabs = groups.map((g) => g[0]);
    const topSig = settings.lang + statIds.join() + tabs.join();
    if (topSig !== this.topSig) { this.topSig = topSig; this.buildTop(statIds, tabs); }
    // Layout is read before anything below writes to the page, so the browser does not have to lay it out twice.
    const fits = this.statsEl.offsetWidth + this.toolsEl.offsetWidth + this.statsEl.offsetHeight <= this.el.clientWidth;
    // (The decision first: it runs out, a note can wait.)
    this.decision(s);
    this.news(s);

    const clock = fmtClock(s.time);
    const pl = this.game.player;
    const room = roomAt(pl.x, pl.z);
    const rs = room ? s.rooms[room.id] : null;
    const up = UPLINK_LEVELS[s.infra.uplink];
    this.setStat('money', fmtMoney(s.money), s.money < 0 ? 'bad' : '', '+' + fmtNum(s.rate) + '/h');
    this.setStat('time', t('hud.day', { d: clock.day }) + ' ' + clock.hm, s.energy.heat ? 'bad' : '', t('season.' + seasonOf(s.time)) + ' · ' + Math.round(s.energy.out) + ' °C');
    this.setStat('rep', Math.floor(s.rep) + ' %', s.rep < 25 ? 'warn' : '', '', s.rep / 100);
    this.setStat('temp', rs ? rs.temp.toFixed(1) + ' °C' : '–', rs && rs.temp >= C.T_THROTTLE ? 'bad' : rs && rs.temp >= 30 ? 'warn' : '', '', rs ? (rs.temp - 16) / (C.T_SHUTDOWN - 16) : 0);
    // The bar under the power draw shows the fullest rack: that one trips first.
    let full = 0;
    for (const r of Object.values(s.racks)) full = Math.max(full, r.load / PDU_LEVELS[r.pdu].cap);
    this.setStat('power', fmtWatts(totalLoad(s)), full > 1 ? 'bad' : full > 0.85 ? 'warn' : '', '', full);
    const upMbps = uplinkMbps(s);
    this.setStat('net', fmtMbps(s.infra.wan), s.infra.wan > upMbps ? 'bad' : s.infra.wan > upMbps * 0.85 ? 'warn' : '', fmtMbps(upMbps), s.infra.wan / upMbps);
    if (ses.code) this.setStat('room', ses.code + ' · ' + Object.values(s.players).filter((p) => p.on).length + '/4', ses.status === 'online' ? '' : 'warn');
    // The overview's badge builds the whole fault list: once a second is enough for a number.
    const slow = (this.badgeTick = (this.badgeTick + 1) % 4) === 0;
    for (const g of groups) {
      const id = g[0], tool = this.tools[id]!;
      if (id === 'over' && !slow && tool.sig) continue;
      const b = groupBadge(s, g);
      const sig = b.n + '|' + b.bad;
      if (sig === tool.sig) continue;
      tool.sig = sig;
      tool.el.className = 'tool' + (b.n ? ' lit' : '') + (b.n && b.bad ? ' bad' : '');
      tool.badge.textContent = String(b.n);
      tool.badge.className = 'badge' + (b.bad ? ' bad' : '');
      tool.badge.style.display = b.n ? '' : 'none';
    }

    // The tool buttons only show when they fit beside the read-outs; the tablet button opens the same pages.
    const vis = fits ? '' : 'hidden';
    if (this.toolsEl.style.visibility !== vis) this.toolsEl.style.visibility = vis;

    // What the player carries.
    const me = s.players[ses.me];
    let hold = '';
    if (me?.hold) {
      if (me.hold.k === 'server') hold = s.servers[me.hold.id]?.name ?? '';
      else if (me.hold.k === 'load') hold = t('tm.load');
      else if (me.hold.k === 'cable') hold = t(s.cables[me.hold.id]?.k === 'pwr' ? 'hold.pwr' : 'hold.net');
      else { const it = s.items[me.hold.id]; hold = it?.kind === 'crate' ? t('o.crate') : this.game.partName(it?.part); }
    }
    // The time-lapse button: only in solo games.
    const can = this.game.canSpeed(), sp = ses.speed ?? 1, spSig = can ? sp + settings.lang : '';
    if (spSig !== this.speedSig) {
      this.speedSig = spSig;
      this.speedBtn.style.display = can ? '' : 'none';
      this.speedBtn.classList.toggle('on', sp > 1);
      this.speedBtn.lastChild!.textContent = sp + '×';
      this.speedBtn.title = t('spd.title') + ' (T)';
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
    const rows: { text: string; n: string; done: boolean; p: number }[] = [];
    if (s.mode === 'career' && s.stage <= LAST_STAGE) {
      for (const g of STAGES[s.stage - 1].goals) {
        const p = goalProgress(s, g);
        rows.push({ text: goalText(g), n: fmtNum(p.cur) + ' / ' + fmtNum(p.need), done: p.done, p: p.done ? 1 : Math.max(0, Math.min(1, p.cur / Math.max(1, p.need))) });
      }
      sig = settings.lang + s.stage + JSON.stringify(rows);
    }
    // The second book, once the career is over.
    const bk = settings.tale && !rows.length && !s.scenario ? bookRows(s) : [];
    if (bk.length) { rows.push(...bk); sig = settings.lang + 'bk' + JSON.stringify(rows); }
    // A scenario: its one goal, with the time that is left.
    const sc = s.scenario, sp = sc ? scenarioProgress(s) : null;
    let left = '';
    if (sc?.id === 'today') {
      const n = sc.done ? sc.score ?? 0 : todayScore(s);
      rows.push({ text: t('td.hud'), n: fmtNum(n), done: sc.done, p: sc.done ? 1 : Math.max(0, Math.min(1, 1 - (sc.until - s.time) / (TODAY_DAYS * C.DAY))) });
      left = sc.done ? t('td.over') : t('sc.left', { t: fmtGameDur(sc.until - s.time) });
      sig = settings.lang + sc.id + JSON.stringify(rows) + left;
    } else if (sc && sp) {
      const own = sc.own, f = MONEY_GOAL.has(own?.goal ?? sc.id) ? fmtMoney : fmtNum;
      rows.push({ text: own ? scenGoalText(own) : t('sc.goal.' + sc.id, { n: f(SCENARIO_BY_ID[sc.id].need) }), n: f(sp.cur) + ' / ' + f(sp.need), done: sc.done, p: sc.done ? 1 : Math.max(0, Math.min(1, sp.cur / Math.max(1, sp.need))) });
      left = sc.done ? t('sc.reached') : sc.failed ? t('sc.over') : t('sc.left', { t: fmtGameDur(sc.until - s.time) });
      sig = settings.lang + sc.id + JSON.stringify(rows) + left;
    }
    // A service call: the customer's services, the faults and the time.
    if (s.call) {
      const box = callBox(this.game.ui, s), csig = settings.lang + box.sig;
      if (csig !== this.goalSig) { this.goalSig = csig; clear(this.careerEl); this.careerEl.appendChild(box.draw()); }
      return;
    }
    // A storm watch: trust, customers and points instead of goals.
    if (s.watch) {
      const box = watchBox(this.game.ui, s), wsig = settings.lang + box.sig;
      if (wsig !== this.goalSig) { this.goalSig = wsig; clear(this.careerEl); this.careerEl.appendChild(box.draw()); }
      return;
    }
    // A build puzzle: customers served, and what the stars count with their marks.
    const pz = s.puzzle, pd = puzzleDefOf(s);
    if (pz && pd && !pz.done) {
      const served = puzzleServed(s), val = puzzleValue(s), [three, two] = puzzleMarks(pd);
      const f = pd.metric === 'watts' ? fmtWatts : fmtMoney;
      const psig = settings.lang + 'pz' + pz.id + served.n + '/' + served.of + '|' + val;
      if (psig === this.goalSig) return;
      this.goalSig = psig;
      clear(this.careerEl);
      this.careerEl.appendChild(h('div', { class: 'goal-box', 'data-id': 'puzzle-goals' }, h('h4', null, icon('build'), puzzleTitle(pd)),
        h('div', { class: 'goal' }, h('span', { class: 'led' }), h('span', null, t('pz.served')), h('span', { class: 'n' }, served.n + ' / ' + served.of),
          h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((served.of ? served.n / served.of : 0) * 100)}%` }))),
        h('div', { class: 'goal' }, h('span', { class: 'led' }), h('span', null, t(pd.metric === 'watts' ? 'pz.watts' : 'pz.spent')), h('span', { class: 'n', 'data-id': 'pz-val' }, f(val))),
        h('div', { class: 'reward' }, t('pz.marks', { a: f(three), b: f(two) }))));
      return;
    }
    // A new endless game: three first steps until the first customer pays, then the box goes away.
    if (!rows.length && !sc && s.mode === 'endless' && !s.sandbox && (s.stats.earned ?? 0) <= 0) {
      const any = (f: (v: SimState['servers'][string]) => boolean) => Object.values(s.servers).some(f);
      const first = [
        { text: t('fs.accept'), done: Object.keys(s.contracts).length > 0 },
        { text: t('fs.build'), done: any((v) => v.loc.t === 'rack') },
        { text: t('fs.assign'), done: Object.values(s.contracts).some((c) => c.up) },
      ];
      const fsig = settings.lang + 'fs' + first.map((r) => +r.done).join('');
      if (fsig !== this.goalSig) {
        this.goalSig = fsig;
        clear(this.careerEl);
        this.careerEl.appendChild(h('div', { class: 'goal-box', 'data-id': 'first-steps' }, h('h4', null, icon('career'), t('fs.title')),
          first.map((r) => h('div', { class: 'goal' + (r.done ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, r.text))),
          h('div', { class: 'reward' }, t('fs.help'))));
      }
      return;
    }
    // A pinned challenge, when nothing else is shown here.
    const pin = !rows.length && !sc && settings.pin && challengesOpen(s) && !s.chal.includes(settings.pin) ? CHALLENGES.find((c) => c.id === settings.pin) : undefined;
    let pinRow: { text: string; n: string; p: number } | null = null;
    if (pin) {
      const p = chalProgress(s, pin), f = pin.id.startsWith('money') ? fmtMoney : fmtNum;
      pinRow = { text: t('chd.' + pin.id), n: f(p.cur) + ' / ' + f(p.need), p: Math.max(0, Math.min(1, p.cur / Math.max(1, p.need))) };
      sig = settings.lang + 'pin' + pin.id + JSON.stringify(pinRow);
    }
    if (sig === this.goalSig) return;
    this.goalSig = sig;
    clear(this.careerEl);
    if (pin && pinRow) {
      this.careerEl.appendChild(h('div', { class: 'goal-box', 'data-id': 'pinned' }, h('h4', null, icon('medal'), t('ch.' + pin.id)),
        h('div', { class: 'goal' }, h('span', { class: 'led' }), h('span', null, pinRow.text), h('span', { class: 'n' }, pinRow.n),
          h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(pinRow.p * 100)}%` }))),
        h('div', { class: 'reward' }, t('car.rewardL') + ' ', h('b', null, fmtMoney(pin.reward)))));
      return;
    }
    if (!rows.length) return;
    if (sc) {
      this.careerEl.appendChild(h('div', { class: 'goal-box' }, h('h4', null, icon('medal'), sc.own ? scenTitle(sc.own) : t('sc.name.' + sc.id)),
        rows.map((r) => h('div', { class: 'goal' + (r.done ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, r.text), h('span', { class: 'n' }, r.n),
          h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(r.p * 100)}%` })))),
        sc.own?.rules.length && !sc.done && !sc.failed ? h('div', { class: 'reward sn-hud', 'data-id': 'sn-hud' }, sc.own.rules.map((r) => h('img', { src: ruleUrl(r), alt: '', class: 'sn-sign' })), h('span', null, scenRulesText(sc.own))) : null,
        h('div', { class: 'reward' + (sc.failed ? ' bad' : '') }, left)));
      return;
    }
    this.careerEl.appendChild(h('div', { class: 'goal-box', ...(bk.length ? { 'data-id': 'book-goals' } : {}) }, h('h4', null, icon('career'), bk.length ? t('tale.t.b' + s.tale!.book!.ch) : t('car.stage', { n: s.stage }) + ' · ' + t('stage.' + s.stage)),
      rows.map((r) => h('div', { class: 'goal' + (r.done ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, r.text), h('span', { class: 'n' }, r.n),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(r.p * 100)}%` })))),
      h('div', { class: 'reward' }, bk.length ? t('bk.more') : [t('car.rewardL') + ' ', h('b', null, fmtMoney(STAGES[s.stage - 1].reward))])));
  }

  private updateAlerts() {
    const s = this.game.session!.state;
    const list: { text: string; lvl: string }[] = [];
    const two = REMOTE.some((r) => s.rooms[r]?.owned);
    if (this.game.session!.status === 'reconnecting') list.push({ text: t('al.reconnect'), lvl: 'bad' });
    // At a customer's nothing says what is wrong: finding out is the job.
    if (s.call) { this.showAlerts(list); return; }
    const night = s.storm.cur;
    if (night?.yes) list.push(s.time < night.at ? { text: t('al.stormSoon', { t: fmtDur(night.at - s.time) }), lvl: 'info' }
      : { text: t('al.storm', { p: Math.round(stormResult(night).share * 100) + ' %', t: fmtDur(night.at + STORM_LEN - s.time) }), lvl: 'warn' });
    for (const inc of Object.values(s.incidents)) {
      const left = fmtDur((inc.ph === 0 ? inc.at : inc.until) - s.time);
      const sv = s.servers[inc.target];
      if (inc.ph === 0) {
        const key = 'al.warn.' + inc.k;
        list.push({ text: (two && inc.k === 'outage' ? t('site.' + inc.target) + ': ' : '') + t(inc.k === 'outage' && inc.target === 'mars' ? 'al.warn.dust' : key, { s: sv?.name ?? '', room: t('room.' + inc.target), c: s.contracts[inc.target]?.cust ?? '', t: left }), lvl: 'warn' });
      } else if (inc.k === 'outage') {
        const site = inc.target as SiteId, pw = s.power[site];
        if (!pw) continue;
        const run = pw.ups > 0 && !pw.upsTrip ? fmtDur(upsRuntime(s, site)) : '0 s';
        if (stormGen(s)) list.push({ text: (two ? t('site.' + site) + ': ' : '') + t('al.outageGen', { t: left }), lvl: 'warn' });
        else list.push({ text: (two ? t('site.' + site) + ': ' : '') + t('al.outage', { t: left, r: run, p: Math.round(upsShare(s, site) * 100) }), lvl: 'bad' });
      } else if (inc.k === 'flare') {
        list.push({ text: t('al.flare', { t: left }), lvl: s.moon.shield ? 'info' : 'bad' });
      } else if (inc.k === 'heat') {
        list.push({ text: t('al.heat', { t: left }), lvl: 'warn' });
      } else if (inc.k === 'thief') {
        list.push({ text: (two ? t('site.' + inc.target) + ': ' : '') + t('al.thief'), lvl: 'bad' });
      } else if (inc.k === 'fiber') {
        list.push({ text: t(s.infra.fiber2 ? 'al.fiberHalf' : 'al.fiberCut', { t: left, m: Math.round(fiberMbps(s)) }), lvl: s.infra.fiber2 ? 'warn' : 'bad' });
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
    let bad = 0, naps = 0;
    for (const sv of Object.values(s.servers)) {
      if (sv.loc.t !== 'rack') continue;
      if (sv.lost) list.push({ text: t('al.lost', { s: sv.name }), lvl: 'bad' });
      else if (sv.disks.some((d) => d.h === 2)) list.push({ text: t('al.disk', { s: sv.name }), lvl: 'bad' });
      if (sv.fanBad) list.push({ text: t('al.fan', { s: sv.name }), lvl: 'bad' });
      if (sv.gpuH?.some((x) => x === 2)) list.push({ text: t('al.gpu', { s: sv.name }), lvl: 'bad' });
      if (sv.enc) list.push({ text: t('al.enc', { s: sv.name }), lvl: 'bad' });
      if (sv.psuBad > 0) list.push({ text: t('al.psu', { s: sv.name }), lvl: 'bad' });
      if (sv.pw === 'fail') list.push({ text: t('al.post', { s: sv.name }), lvl: 'warn' });
      if (sv.nap) naps++;
      else if (sv.contracts.length && sv.pw === 'off') bad++;
    }
    if (bad) list.push({ text: t('al.down', { n: bad }), lvl: 'bad' });
    // Asleep on the moon: only worth a warning when customers wait for them.
    if (naps) list.push({ text: t('al.nap', { n: naps }), lvl: Object.values(s.servers).some((v) => v.nap && v.contracts.length) ? 'warn' : 'info' });
    // A congested link hurts every contract behind it, so it gets a line of its own.
    const slow = Object.values(s.servers).filter((v) => v.contracts.length && v.online && v.nf < 0.9).length;
    if (slow) list.push({ text: t(s.infra.wan > uplinkMbps(s) ? 'al.wanFull' : 'al.netSlow', { n: slow }), lvl: 'bad' });
    // A customer rush that is running.
    for (const e of s.events) if (s.time >= e.at && s.time < e.until) list.push({ text: t('al.rush', { k: t('rush.' + e.k), t: fmtDur(e.until - s.time) }), lvl: 'info' });
    // The training run of the own AI: progress, or that it stands still.
    const run = s.ai.run, ver = run ? aiVersion(run.v) : null;
    // Waiting job offers: one quiet line each instead of a message per offer.
    if (s.ai.offers.length) list.push({ text: t('al.jobs', { n: s.ai.offers.length }), lvl: 'info' });
    if (s.quantum.offers.length && Object.keys(s.qpus).length) list.push({ text: t('al.qjobs', { n: s.quantum.offers.length }), lvl: 'info' });
    if (run && ver) list.push(s.ai.tf > 0 ? { text: t('al.aiTrain', { n: s.ai.name, v: run.v, p: Math.floor((run.done / ver.need) * 100) }), lvl: 'info' } : { text: t('al.aiStalled', { n: s.ai.name, v: run.v }), lvl: 'warn' });
    // Customers on their way out say how long they still wait; the ones closest to leaving go to the top, so they are
    // seen first (on a phone only three lines show).
    const urgent: { text: string; lvl: string; left: number }[] = [];
    // The colony on Mars waits without complaint: one quiet line for everything it still misses.
    let colony = 0;
    for (const c of Object.values(s.contracts)) {
      if (c.colony) { if (!c.server) colony++; continue; }
      const left = lossIn(c);
      const leave = left != null ? ' ' + t('al.leaves', { t: fmtDur(left) }) : '';
      let a: { text: string; lvl: string } | null = null;
      if (c.breach) a = { text: t('al.breach', { c: c.cust }) + leave, lvl: 'bad' };
      else if (!c.server && !c.server2) a = s.time < c.grace ? { text: t('al.unassigned', { c: c.cust, t: fmtDur(c.grace - s.time) }), lvl: 'info' } : { text: t('al.noServer', { c: c.cust }) + leave, lvl: 'bad' };
      else if (c.geo && (!c.server || !c.server2)) a = { text: t('al.geoHalf', { c: c.cust, site: t('site.' + (c.server ? 'dc2' : 'hq')) }) + leave, lvl: 'warn' };
      if (!a) continue;
      if (left != null && left < URGENT_LEAVE) urgent.push({ ...a, lvl: 'bad', left });
      else list.push(a);
    }
    if (colony) list.push({ text: t(colony === 1 ? 'al.colony1' : 'al.colony', { n: colony }), lvl: 'info' });
    list.unshift(...urgent.sort((x, y) => x.left - y.left).map(({ text, lvl }) => ({ text, lvl })));
    this.showAlerts(list);
  }
  private showAlerts(list: { text: string; lvl: string }[]) {
    // On a small screen three lines, so the cards below stay free.
    const shown = list.slice(0, document.documentElement.classList.contains('compact') ? 3 : 7);
    const sig = JSON.stringify(shown) + list.length;
    if (sig === this.alertSig) return;
    this.alertSig = sig;
    clear(this.alertsEl);
    for (const a of shown) this.alertsEl.appendChild(h('div', { class: 'alert ' + a.lvl }, icon(a.lvl === 'info' ? 'info' : a.lvl === 'bad' ? 'stop' : 'warn'), h('span', null, a.text)));
    if (list.length > shown.length) this.alertsEl.appendChild(h('div', { class: 'alert info' }, h('span', null, '+' + (list.length - shown.length))));
  }
}
