// The duel in the time travel: who against whom (somebody from the story, a friend with a code, or two at one
// keyboard), the lobby, and the round itself with both rooms side by side. The rules are in shared/duel.ts.
import { type Ghost, DUEL_FOES, DUEL_STEP, DuelBot, DuelRun, ERAS, ERA_BY_ID, ERA_H, ERA_W, Millennium, hearDuel, type DuelFoe, type DuelNews, type EraId, type Mood } from '@dcs/shared';
import { audio } from '../audio';
import { music } from '../music';
import { earn } from '../badges';
import { btn, fmtNum, h, isTouch } from '../dom';
import { DuelLink } from '../duelnet';
import { duelBook, duelResult, type DuelWho } from '../duelbest';
import { eraRecord } from '../erabest';
import { keepGhost } from '../ghosts';
import { t } from '../i18n';
import { paintEra, type EraFloat } from '../pix/era';
import { FACE, face } from '../pix/faces';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import { ERA_SOUND, eraHit, eraLine, eraNames, eraSaid, eraScore, eraStats, eraVars } from './eraparts';
import { ghostCard } from './ghost';
import { icon } from './icons';
import { openMainMenu, seg } from './menu';
import type { UI } from './ui';

/** The clothes of the second one. */
const COLOR = '#db2777', GHOST = '#94a3b8';
let chapter: EraId = 'y1970';
const chapters = (set: (id: EraId) => void) => h('div', { class: 'row wrap', 'data-id': 'du-chapter' }, seg(chapter, ERAS.map((e) => [e.id, e.year + ' · ' + t('er.t.' + e.id)] as [EraId, string]), set));

/** The window where a duel begins. With a code from an invite link it goes straight to that person. */
export function openDuel(ui: UI, code?: string, back: () => void = () => openMainMenu(ui), race?: Ghost) {
  let link: DuelLink | null = null, typed = '', tally: [number, number] = [0, 0], round: { over: () => void } | null = null;
  const leave = () => { link?.close(); link = null; };
  const online = (want: { code?: string; id?: EraId }) => {
    leave(); tally = [0, 0];
    const l = (link = new DuelLink(ui.game.app.playerName(), want));
    l.onState = () => { if (link === l && !round) { if (l.state) chapter = l.state.id; lobby(); } };
    l.onGo = () => { if (link !== l || !l.state) return; round?.over(); const s = l.state; chapter = s.id; const r = (round = playDuel(ui, { id: s.id, seed: s.seed, names: [s.names[s.you], s.names[l.other]], link: l, tally }, () => { if (round === r) round = null; if (link === l) lobby(); }, () => { round = null; leave(); setup(); })); };
    lobby();
  };
  const local = (foe: DuelFoe | null) => {
    let score: [number, number] = [0, 0];
    const go = () => { playDuel(ui, { id: chapter, seed: 1 + Math.floor(Math.random() * 1e6), names: foe ? [ui.game.app.playerName(), t('du.f.' + foe)] : [t('du.left'), t('du.right')], foe: foe ?? undefined, tally: score }, go, setup); };
    ui.close(); go();
  };
  /** Against a round that has been played before: the same evening, step by step. */
  const haunt = (g: Ghost, own: boolean) => { const score: [number, number] = [0, 0]; chapter = g.id; const go = () => { playDuel(ui, { id: g.id, seed: g.seed, names: [ui.game.app.playerName(), own ? t('gh.own') : g.name || t('gh.someone')], ghost: { g, own }, tally: score }, go, setup); }; ui.close(); go(); };
  // ------------------------------------------------------------------------------------------------ choosing
  const setup = () => ui.show({
    id: 'duel', title: t('du.title'), icon: 'team', sticky: true, cls: 'menu wide-list', back: () => { leave(); back(); },
    render: (body) => {
      const b = duelBook();
      body.append(h('p', { class: 'dim' }, t('du.intro')), chapters((v) => { chapter = v; ui.renderNow(); }), h('h3', null, t('du.vsFoe')),
        h('div', { class: 'cards du-foes' }, DUEL_FOES.map((f) => { const c = h('canvas', { width: FACE, height: FACE, class: 'tale-face du-face' }) as HTMLCanvasElement; face(c.getContext('2d')!, f.id, 'n', 1); return h('div', { class: 'card', 'data-id': 'du-foe-' + f.id }, h('div', { class: 'cw-row' }, c, h('div', { class: 'grow col' }, h('h4', null, t('du.f.' + f.id)), h('span', { class: 'small dim' }, t('du.fd.' + f.id)))),
          h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, b.won[f.id] + b.lost[f.id] ? t('du.record', { a: b.won[f.id], b: b.lost[f.id] }) : ''), btn(t('du.go'), () => local(f.id), { cls: 'small good', id: 'du-go-' + f.id }))); })),
        h('h3', null, t('gh.title')), ghostCard(ui, chapter, haunt, setup),
        h('h3', null, t('du.vsHuman')));
      const field = h('input', { type: 'text', class: 'code-input', maxLength: 8, placeholder: 'DU-…', value: typed, 'data-id': 'du-code', oninput: (e: Event) => { typed = (e.target as HTMLInputElement).value.toUpperCase(); } }), can = DuelLink.available;
      body.append(can ? '' : h('p', { class: 'warn small' }, t('menu.noServer')),
        h('div', { class: 'row wrap' }, btn([icon('team'), t('du.open')], () => online({ id: chapter }), { cls: 'good', id: 'du-open', disabled: !can }), field, btn(t('menu.joinBtn'), () => { const c = typed.trim().toUpperCase(); if (c) online({ code: /^DU-/.test(c) ? c : 'DU-' + c }); }, { id: 'du-join', disabled: !can }),
          isTouch() ? null : btn(t('du.keys'), () => local(null), { id: 'du-keys', title: t('du.keysd') })),
        h('p', { class: 'small dim' }, b.won.human + b.lost.human ? t('du.recordHuman', { a: b.won.human, b: b.lost.human }) : t('du.openHelp')));
    },
  });
  // ------------------------------------------------------------------------------------------------ waiting for each other
  const lobby = () => {
    const l = link; if (!l || round) return;
    if (ui.open === 'duel-lobby') return ui.renderNow();
    ui.show({
      id: 'duel-lobby', title: t('du.title'), icon: 'team', sticky: true, cls: 'menu', back: () => { leave(); setup(); },
      render: (body) => {
        const s = l.state, away = () => { leave(); setup(); };
        if (l.status === 'failed') { body.append(h('p', null, t(l.error === 'no_room' ? 'du.gone' : 'net.err.' + l.error)), h('div', { class: 'row' }, btn(t('ui.back'), away, { cls: 'big primary', id: 'du-back' }))); return; }
        if (!s || l.status !== 'online') { body.append(h('p', null, t('net.connecting')), l.waited > 6 ? h('p', { class: 'dim small' }, t('net.waking', { n: Math.round(l.waited) })) : '', h('div', { class: 'row' }, btn(t('ui.cancel'), away, { cls: 'big', id: 'du-back' }))); return; }
        const o = l.other, link_ = location.origin + location.pathname + '?room=' + s.code, who = s.names[o];
        body.append(chapters((v) => l.choose(v)), h('p', { class: 'small dim' }, t('er.d.' + s.id)));
        if (!who) body.append(h('div', { class: 'card', style: 'align-items:center' }, h('span', { class: 'dim' }, t('du.code')), h('div', { class: 'code-big', 'data-id': 'du-code-big' }, s.code), h('span', { class: 'small dim' }, t('du.codeHelp')),
          btn(t('team.copy'), () => { void navigator.clipboard?.writeText(link_).then(() => ui.toast(t('team.copied'), 'good'), () => ui.toast(link_)); }, { cls: 'small', id: 'du-copy' })));
        body.append(h('div', { class: 'list' }, ([s.you, o] as const).map((i, k) => s.names[i] ? h('div', { class: 'item' }, h('b', { class: 'grow' }, s.names[i] + (k ? '' : ' (' + t('ar.you') + ')')), tally[0] + tally[1] ? h('span', { class: 'tag' }, String(tally[k])) : null, h('span', { class: s.ready[i] ? 'good' : 'dim' }, t(!s.on[i] ? 'du.away' : s.ready[i] ? 'du.ready' : 'du.notReady'))) : null)),
          h('div', { class: 'row right' }, who ? btn(t(s.ready[s.you] ? 'du.wait' : 'du.imReady', { p: who }), () => l.ready(!s.ready[s.you]), { cls: s.ready[s.you] ? '' : 'good', id: 'du-ready' }) : h('span', { class: 'dim' }, t('du.waiting'))));
      },
    });
  };
  if (race) haunt(race, false); else if (code) online({ code }); else setup();
}

interface DuelOpts { id: EraId; seed: number; names: [string, string]; foe?: DuelFoe; /** The one from a round played before: what the hands did, and whether it is one's own. */ ghost?: { g: Ghost; own: boolean }; link?: DuelLink; tally: [number, number] }
/** One of the two rooms on the screen. */
class Pane {
  cv = h('canvas', { width: ERA_W, height: ERA_H, class: 'era-cv' }) as HTMLCanvasElement;
  c2 = this.cv.getContext('2d')!;
  stats = h('div', { class: 'era-stats' }); line = h('div', { class: 'era-line' }); box = h('div', { class: 'du-over' }); points = h('b', { class: 'du-points' });
  stage = h('div', { class: 'era-stage' }, this.cv, this.box);
  el: HTMLElement;
  floats: EraFloat[] = []; until = 0;
  constructor(readonly run: DuelRun, readonly who: string, readonly full: boolean, private col?: string) { this.el = h('div', { class: 'du-pane' + (full ? '' : ' side'), 'data-id': full && !col ? 'du-mine' : 'du-theirs' }, h('div', { class: 'du-name' }, h('span', { class: 'du-who', style: 'color:' + (col ?? '#facc15') }, who), this.points, full ? this.stats : null), this.stage, this.line); }
  news(now: number, loud: boolean) {
    const g = this.run.g, l = g.news.splice(0);
    for (const n of l) {
      // Somebody else's refusals ("not now") are nobody's business.
      if (!loud && n.k.startsWith('no.')) continue;
      this.line.textContent = t('er.n.' + n.k, eraVars(g.def.id, n.p)); this.line.className = 'era-line ' + n.lvl; this.until = now + 3;
      if (loud) audio.play(ERA_SOUND[n.k] ?? (n.k.startsWith('no.') ? 'ui' : n.lvl === 'bad' ? 'error' : n.lvl === 'good' ? 'beep' : 'ui'), 0.5);
      if (n.at && (n.k === 'done' || n.k === 'mended' || n.k === 'midOk' || n.k === 'early')) { const b = g.station(n.at).box; this.floats.push({ text: '+' + n.p!.n, x: b[0] + b[2] / 2, y: b[1], at: now, c: '#fde047' }); }
    }
    this.floats = this.floats.filter((f) => now - f.at < 1.6);
  }
  paint(now: number, near: string | null, tip: string | null) { paintEra(this.c2, this.run.g, now, { near, arrow: tip !== near ? tip : null, calm: calmNow(), names: eraNames(), floats: this.floats, col: this.col }); }
  size() {
    // What is left between the name above and the line below.
    const w = this.el.clientWidth, tall = this.el.clientHeight - (this.el.firstElementChild as HTMLElement).offsetHeight - this.line.offsetHeight - 12, dpr = devicePixelRatio || 1; let k = Math.min(w / ERA_W, tall / ERA_H) * dpr;
    if (dpr < 1.5 && k >= 1 && Math.floor(k) / k > 0.86) k = Math.floor(k);
    this.cv.style.width = (ERA_W * k) / dpr + 'px'; this.cv.style.height = (ERA_H * k) / dpr + 'px';
  }
}

/** Plays one round. `again`: another one is wanted (with a friend: both back to being asked); `quit`: enough for today. */
function playDuel(ui: UI, o: DuelOpts, again: () => void, quit: () => void): { over: () => void } {
  const { id, seed, foe, link } = o, def = ERA_BY_ID[id], touch = isTouch(), ghost = o.ghost, keysMode = !foe && !link && !ghost, roundNo = link?.state?.round ?? 0;
  const mine = new DuelRun(id, seed), other = new DuelRun(id, seed), bot = foe ? new DuelBot(other, DUEL_FOES.find((f) => f.id === foe)!, seed * 7 + 3) : null;
  if (ghost) for (const x of ghost.g.log) other.log.push(x);
  const A = new Pane(mine, o.names[0], true), B = new Pane(other, o.names[1], keysMode, ghost ? GHOST : COLOR);
  let phase: 'count' | 'play' | 'end' = 'count', count = 3.4, clock = 0, last = performance.now(), now = 0, hud = 0, menu = false, closed = false, idle = 0, sendAt = 0, said = 0, quiet = 0, known = false, ended = false, record = false, heard = 0, heardAgo = 0, shown = 0, their: number | null = null, asked = false;
  const won: string[] = [], tug = h('i', null), time = h('i', null), box = h('div', { class: 'era-box', 'data-id': 'du-box' }), note = h('div', { class: 'du-note' });
  const el = h('div', { class: 'era duel' + (keysMode ? ' keys' : ''), 'data-id': 'duel' },
    h('div', { class: 'era-top' }, h('b', null, String(def.year)), h('div', { class: 'du-tug', title: t('du.tug') }, tug), h('div', { class: 'era-time' }, time), note, btn(icon('pause'), () => ask(), { cls: 'small ghost', id: 'du-pause', title: t('pause.title') })),
    h('div', { class: 'du-body' }, A.el, B.el), box);
  const show = (...kids: (Node | null)[]) => { box.replaceChildren(...(kids.filter(Boolean) as Node[])); box.classList.toggle('on', kids.length > 0); };
  const over = () => {
    if (closed) return;
    closed = true; ui.game.hold = null; music.play(null);
    removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('resize', size); removeEventListener('blur', away); document.removeEventListener('visibilitychange', away); clearInterval(back);
    if (link) { link.onNews = () => {}; link.onState = stateWas; }
    el.remove();
    for (const w of won) earn(ui, w);
  };
  /** The menu in the middle. Against the machine and at one keyboard everything stands still meanwhile; with a friend it goes on. */
  const ask = () => {
    if (phase === 'end') return;
    menu = !menu;
    if (!menu) { show(); last = performance.now(); return; }
    mine.steer(0, 0); keys.clear(); if (keysMode) other.steer(0, 0);
    show(h('h3', null, t('er.howto')), h('ul', { class: 'small' }, [1, 2, 3, 4].map((i) => h('li', null, t(`er.${id}.r${i}`)))), h('p', { class: 'small dim' }, t(link ? 'du.goesOn' : keysMode ? 'du.keysHelp' : touch ? 'er.touch' : 'er.keys')),
      h('div', { class: 'row right wrap' }, btn(t(link ? 'du.giveUp' : 'er.quit'), () => { over(); quit(); }, { cls: 'ghost', id: 'du-quit' }), btn([icon('play'), t('er.go')], () => ask(), { cls: 'primary', id: 'du-resume' })));
  };

  // ------------------------------------------------------------------------------------------------ the end
  const finish = () => {
    phase = 'end'; menu = false; keys.clear();
    const a = mine.g.score, b = their ?? other.g.score, left = !!link && their === null && !other.g.over, r = left ? 1 : Math.sign(a - b), who: DuelWho = foe ?? 'human', n = mine.g.stars();
    if (r > 0) o.tally[0]++; else if (r < 0) o.tally[1]++;
    audio.play(r >= 0 || keysMode ? 'good' : 'error', 0.6);
    if (!keysMode) {
      record = eraRecord(id, a, n); keepGhost(mine, ui.game.app.playerName()); const book = ghost ? duelBook() : duelResult(who, id, r);
      if (ghost && r > 0) won.push(ghost.own ? 'ghost' : 'ghost-friend');
      if (n) won.push('era-' + id);
      if (foe === 'kolb' && r > 0) { won.push('duel-kolb'); if (ERAS.every((e) => book.kolb.includes(e.id))) won.push('duel-three'); }
      if (link && !left) won.push('duel-friend');
    }
    A.line.textContent = B.line.textContent = ''; result(r, a, b, left);
  };
  const result = (r: number, a: number, b: number, left: boolean) => {
    const side = (name: string, s: number, stars: number, win: boolean) => h('div', { class: 'du-side' + (win ? ' win' : '') }, h('b', null, name), h('span', { class: 'du-big' }, eraScore(id, s)), h('span', { class: 'era-big' }, starRow(stars))), st = (s: number) => def.stars.filter((x) => s >= x).length;
    const mood: Mood = r > 0 ? (foe === 'kolb' ? 'a' : 'w') : r < 0 ? 'l' : 's', s = link?.state, waits = !!s?.ready[link!.other];
    show(h('h3', { 'data-id': 'du-end' }, left ? t('du.gave', { p: o.names[1] }) : r === 0 ? t('du.draw') : t('du.wins', { p: o.names[r > 0 ? 0 : 1] })),
      h('div', { class: 'du-sides' }, side(o.names[0], a, st(a), r > 0), h('span', { class: 'du-tally', 'data-id': 'du-tally' }, o.tally[0] + ' : ' + o.tally[1]), side(o.names[1], b, st(b), r < 0)),
      record ? h('div', { class: 'row center' }, h('span', { class: 'tag good' }, t('er.best'))) : null,
      ghost ? h('p', { class: 'small dim' }, t(ghost.own ? (r > 0 ? 'gh.newOwn' : 'gh.stillOwn') : r > 0 ? 'gh.sendBack' : 'gh.once')) : null,
      foe ? eraSaid(foe, mood, t(`du.f.${foe}.${r > 0 ? 'lose' : r < 0 ? 'win' : 'draw'}`), t('du.f.' + foe)) : null,
      link && waits && !asked ? h('p', { class: 'good' }, t('du.wants', { p: o.names[1] })) : null,
      h('div', { class: 'row right wrap' }, btn(t('ui.back'), () => { over(); quit(); }, { cls: 'ghost', id: 'du-back' }), link ? btn(t('du.other'), () => { over(); again(); }, { id: 'du-lobby' }) : null,
        left ? null : btn(t(asked ? 'du.wait' : 'du.again', { p: o.names[1] }), () => { if (!link) { over(); again(); return; } asked = !asked; link.ready(asked); result(r, a, b, left); }, { cls: 'primary', id: 'du-again' })));
  };

  // ------------------------------------------------------------------------------------------------ the friend's side
  const stateWas = link?.onState ?? (() => {});
  /** Tells the other side everything it has not confirmed yet (`said` entries it has), and the server when that is all. */
  const talk = (dt: number) => {
    if (!link || (sendAt -= dt) > 0) return;
    const over = mine.g.over, st = link.state; sendAt = phase === 'end' || over ? 0.4 : 0.1;
    if (over) quiet += sendAt;
    if (!st || st.round !== roundNo || !st.live) return;
    if (st.on[link.other]) { const m: DuelNews = { r: roundNo, i: said, l: mine.log.slice(said), n: mine.n, h: other.log.length, ...(over ? { s: mine.g.score } : {}), ...(their !== null ? { g: true } : {}) }; link.tell(m); }
    // Both know how it ended (or the other one does not answer any more, although connected): this side is done.
    if (over && !ended && ((known && their !== null) || (quiet > 8 && st.on[link.other] && heardAgo > 8))) { ended = true; link.end(roundNo); }
  };
  if (link) {
    link.onNews = (m) => { heardAgo = 0; said = Math.min(mine.log.length, m.h); if (m.g) known = true; if (hearDuel(other, m)) { heard = Math.max(heard, m.n); if (m.s !== undefined) their = m.s; } };
    link.onState = () => { if (phase === 'end') { const a = mine.g.score, b = their ?? other.g.score, left = !!link.state && !link.state.names[link.other]; asked = !!link.state?.ready[link.state.you]; result(left ? 1 : Math.sign(a - b), a, b, left || link.status === 'failed'); } };
  }
  /** Nothing more will come from the other side: they left, gave up, or the line is dead. */
  const deserted = () => !!link && (link.status === 'failed' || !link.state?.names[link.other] || (!link.state.live && link.state.round === roundNo && their === null && link.status === 'online' && mine.g.over));

  // ------------------------------------------------------------------------------------------------ keys, mouse, finger
  const keys = new Set<string>(), W: Record<string, [number, number]> = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }, R: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const steer = (run: DuelRun, set: Record<string, [number, number]>) => { let x = 0, z = 0; for (const k of keys) if (set[k]) { x += set[k][0]; z += set[k][1]; } run.steer(x, z); };
  const hand = (code: string): [DuelRun, Record<string, [number, number]>] | null => (keysMode ? (W[code] ? [mine, W] : R[code] ? [other, R] : null) : W[code] || R[code] ? [mine, { ...W, ...R }] : null);
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) ask(); return; }
    const m = hand(e.code), a = e.code === 'KeyE' || e.code === 'Space', b = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ShiftRight';
    if (m || a || b) e.preventDefault();
    if (e.repeat) return;
    if (menu || phase === 'end') { if ((a || b) && phase !== 'end') box.querySelector<HTMLButtonElement>('.btn.primary')?.click(); return; }
    if (phase !== 'play') return;
    idle = 0;
    if (m) { keys.add(e.code); steer(...m); } else if (a || b) { const run = keysMode && b ? other : mine; if (run.g.near()) audio.play('click', 0.35); run.use(); }
  };
  const up = (e: KeyboardEvent) => { if (!keys.delete(e.code)) return; const m = hand(e.code); if (m && phase === 'play' && !menu) steer(...m); };
  for (const p of keysMode ? [A, B] : [A]) p.cv.addEventListener('pointerdown', (e) => { if (phase !== 'play' || menu) return; e.preventDefault(); idle = 0; const { hit, x, y } = eraHit(p.run.g, p.cv, e); if (hit) p.run.goto(hit); else p.run.walk(x, y); });
  const away = () => { if (!link && phase === 'play' && !menu && (document.hidden || !document.hasFocus())) ask(); };

  // ------------------------------------------------------------------------------------------------ every frame
  const size = () => { A.size(); B.size(); };
  const step = () => {
    const ts = performance.now(), dt = (ts - last) / 1000; last = ts; now += dt; heardAgo += dt;
    talk(dt);
    if (phase === 'end' || (menu && !link)) return;
    if (count > 0) { const was = Math.ceil(count - 0.4); count -= dt; const c = Math.ceil(count - 0.4), s = count <= 0 ? '' : c > 0 ? String(c) : t('du.start'); if (c !== was && count > 0) audio.play(c > 0 ? 'beep' : 'good', 0.5); for (const p of [A, B]) if (p.box.textContent !== s) p.box.textContent = s; if (count > 0) return; phase = 'play'; }
    // With a friend real time counts, also for whoever looks at something else for a moment.
    clock += link ? dt : Math.min(dt, 0.25);
    const n = Math.floor(clock / DUEL_STEP), hold = mine.g.hands;
    mine.to(n); if (mine.g.hands !== hold) audio.play(mine.g.hands ? 'grab' : 'drop', 0.4);
    if (bot) bot.to(n); else if (!link) other.to(n);
    else {
      // The other room is shown a moment late and catches up when news was held up on the way.
      const behind = heard - shown; shown = behind > 900 ? heard : Math.min(heard, shown + (dt / DUEL_STEP) * (behind > 45 ? 3 : behind < 4 ? 0.9 : 1)); other.to(Math.floor(shown));
    }
    if (mine.g.over && (other.g.over || deserted())) finish();
  };
  const frame = () => {
    if (closed) return;
    step();
    idle = mine.g.busy || mine.g.walking ? 0 : idle + 1 / 60;
    A.news(now, true); B.news(now, keysMode);
    const live = phase === 'play' && !menu, look = (p: Pane) => { const g = p.run.g; return live && !g.busy && !g.over && !(g instanceof Millennium && g.mid >= 0) ? g.near() : null; }, near = look(A), tip = live && !mine.g.busy && !mine.g.over && idle > 6 ? mine.g.advise() : null;
    A.paint(now, near, tip); B.paint(now, keysMode ? look(B) : null, null);
    if (now > hud) {
      hud = now + 0.15; music.setHeat(phase === 'play' ? 0.3 + 0.7 * (mine.g.t / def.len) : 0.1);
      const a = mine.g.score, b = their ?? other.g.score, share = a + b > 0 ? a / (a + b) : 0.5;
      tug.style.width = Math.round(share * 100) + '%'; time.style.width = Math.round((mine.g.left / def.len) * 100) + '%'; time.classList.toggle('low', mine.g.left < 30);
      for (const p of [A, B]) { const s = fmtNum(p === B ? b : a) + (id === 'y2007' ? ' k' : ''); if (p.points.textContent !== s) p.points.textContent = s; if (p.full) p.stats.replaceChildren(...eraStats(p.run.g)); }
      if (live) for (const p of keysMode ? [A, B] : [A]) if (now > p.until) { const s = p.run.g.over ? t('du.done', { p: o.names[p === A ? 1 : 0] }) : eraLine(p.run.g, p === A ? near : look(B), p === A ? tip : null, touch ? '' : p === B ? 'ENTER' : 'E'); if (p.line.textContent !== s) p.line.textContent = s; p.line.className = 'era-line' + (!p.run.g.over && (p === A ? near : look(B)) ? ' can' : ''); }
      if (!keysMode && now > B.until && B.line.textContent) B.line.textContent = '';
      const w = !link ? '' : link.status !== 'online' ? t('du.mending') : !link.state!.on[link.other] ? t('du.otherAway', { p: o.names[1] }) : ''; if (note.textContent !== w) note.textContent = w;
    }
    requestAnimationFrame(frame);
  };
  // Hidden pages get no frames, but a duel with a friend goes on there as well.
  const back = setInterval(() => { if (link && document.hidden && !closed) step(); }, 200);
  ui.game.report.mark('duel');
  ui.close();
  ui.game.hold = { get g() { return mine.g; }, get other() { return other.g; }, get phase() { return phase; } };
  ui.root.append(el); music.play(id);
  addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('resize', size); addEventListener('blur', away); document.addEventListener('visibilitychange', away);
  size(); requestAnimationFrame(frame);
  return { over };
}
