// Remote maintenance on the screen: the list of jobs, and the command line itself. One can type, or put a command together
// by tapping what is offered below; every answer of the machines is followed by a line that says what it means.
import { COMMANDS, JOBS, Shell, type Job, type Out } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h, isTouch } from '../dom';
import { t } from '../i18n';
import { music } from '../music';
import { starRow } from '../puzzlebest';
import { eraSaid } from './eraparts';
import { icon } from './icons';
import type { UI } from './ui';

const KEY = 'dcs.remote';
export function remoteBook(): number[] { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return JOBS.map((_, i) => Math.max(0, Math.min(3, Math.floor(Number(v?.[i]) || 0)))); } catch { return JOBS.map(() => 0); } }
const keep = (i: number, n: number) => { const b = remoteBook(); if (n > b[i]) { b[i] = n; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } } return b; };
const sum = (b = remoteBook()) => b.reduce((a, x) => a + x, 0);
/** The commands one has met so far, up to and with a job. */
const known = (job: number) => [...new Set(JOBS.slice(0, job + 1).flatMap((j) => j.teach))].concat('exit').filter((x, i, l) => l.indexOf(x) === i);

export function remotePage(ui: UI, body: HTMLElement, back: () => void) {
  const b = remoteBook(), open = (i: number) => i === 0 || b[i - 1] > 0, met = b.filter(Boolean).length;
  body.append(h('div', { class: 'row spread' }, h('p', { class: 'dim grow' }, t('rw.intro')), h('span', { class: 'tag' + (sum(b) === JOBS.length * 3 ? ' good' : ''), 'data-id': 'rw-stars' }, `★ ${sum(b)} / ${JOBS.length * 3}`), met ? btn([icon('book'), t('rw.sheet')], () => openSheet(ui, back), { cls: 'small', id: 'rw-sheet' }) : null),
    h('div', { class: 'list' }, JOBS.map((j, i) => h('div', { class: 'item sc-row' + (b[i] ? ' won' : '') + (open(i) ? '' : ' locked'), 'data-id': 'rw-' + j.id }, h('div', { class: 'grow' }, h('b', null, i + 1 + '. ' + t('rw.t.' + j.id), b[i] ? h('span', { class: 'tag' }, starRow(b[i])) : null), h('span', { class: 'small dim' }, open(i) ? t('rw.d.' + j.id) : t('call.locked', { name: t('rw.t.' + JOBS[i - 1].id) })), j.teach.length && open(i) ? h('span', { class: 'small rw-teach' }, j.teach.join(' · ')) : null),
      open(i) ? btn([icon('play'), t('menu.start')], () => openRemote(ui, i, back), { cls: 'good small', id: 'rw-go-' + j.id }) : null))));
}
/** What one has learned, to look things up. */
function openSheet(ui: UI, back: () => void) {
  const b = remoteBook(), last = b.reduce((a, x, i) => (x ? i : a), -1), l = known(last);
  ui.show({ id: 'remote-sheet', title: t('rw.sheet'), icon: 'book', back, cls: 'menu wide-list', render: (body) => { body.append(h('p', { class: 'dim' }, t('rw.sheetText')), h('div', { class: 'rw-list' }, COMMANDS.filter((c) => l.includes(c)).map((c) => h('div', null, h('code', null, t('rw.use.' + c)), h('span', { class: 'small' }, t('rw.c.' + c))))), h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); } });
}

export function openRemote(ui: UI, job: number, back: () => void) {
  const j: Job = JOBS[job], cmds = known(job), touch = isTouch(); let s = new Shell(j), words: string[] = [], closed = false, hist: string[] = [], at = -1, ended = false;
  const log = h('div', { class: 'rw-log', 'data-id': 'rw-log' }), prompt = h('span', { class: 'rw-prompt' }), input = h('input', { type: 'text', class: 'rw-in', 'data-id': 'rw-in', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 90, inputMode: touch ? 'none' : 'text' }) as HTMLInputElement, chips = h('div', { class: 'row chips rw-chips', 'data-id': 'rw-chips' }), goals = h('div', { class: 'rw-goals', 'data-id': 'rw-goals' }), box = h('div', { class: 'era-box' });
  const count = h('span', { class: 'small', 'data-id': 'rw-count' }), tip = btn([icon('light'), t('kn.tip')], () => help(), { cls: 'small', id: 'rw-tip' });
  const el = h('div', { class: 'era remote', 'data-id': 'remote' }, h('div', { class: 'era-top' }, h('b', null, t('rw.t.' + j.id)), count, h('span', { class: 'grow' }), touch ? btn(t('rw.keys'), () => { input.inputMode = 'text'; input.blur(); input.focus(); }, { cls: 'small ghost', id: 'rw-keys' }) : null, tip, btn(icon('x'), () => close(), { cls: 'small ghost', id: 'rw-close', title: t('ui.back') })),
    h('div', { class: 'rw-main' }, h('div', { class: 'rw-term', onclick: () => { if (!touch) input.focus(); } }, log, h('div', { class: 'rw-line' }, prompt, input, touch ? btn('↵', () => run(), { cls: 'small primary', id: 'rw-enter' }) : null)), goals), chips, box);
  const row = (kids: (Node | string)[], cls = '') => { log.append(h('div', { class: 'rw-row ' + cls }, ...kids)); while (log.childElementCount > 160) log.firstElementChild!.remove(); log.scrollTop = log.scrollHeight; };
  // Columns are set apart by at least two spaces; the letters of the game are not all equally wide.
  const cells = (x: string) => { const l = x.split(/ {2,}/).filter((y, i) => y || i); return l.length > 1 ? l.map((y, i) => h('span', { class: i < l.length - 1 ? 'rw-cell' : '' }, y)) : [x]; };
  const print = (o: Out) => { if (o.t) row(cells(o.t), o.c ?? ''); if (o.x?.[0] === 'help') { for (const c of COMMANDS.filter((q) => cmds.includes(q))) row([h('span', { class: 'rw-cell wide' }, t('rw.use.' + c)), t('rw.c.' + c)]); return; } if (o.x) row(['→ ' + t('rw.x.' + o.x[0], o.x[1])], 'say'); };
  const draw = () => {
    prompt.textContent = s.prompt + ' '; count.textContent = t('rw.count', { n: s.n, p: j.par }); goals.replaceChildren(h('b', { class: 'small' }, t('rw.goals')), ...s.goals().map((g) => h('div', { class: 'goal' + (g.ok ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, t('rw.g.' + g.k)))), h('div', { class: 'rw-map' }, Object.values(s.w.hosts).map((x) => h('span', { class: 'rw-host' + (x.up ? '' : ' down') + (s.at === x ? ' here' : '') }, x.name))));
    const l = s.offers(cmds, words); chips.replaceChildren(...(words.length ? [h('button', { class: 'chip', 'data-id': 'rw-del', onclick: () => { words.pop(); input.value = words.join(' ') + (words.length ? ' ' : ''); draw(); } }, '⌫')] : []), ...l.map((x) => h('button', { class: 'chip', 'data-id': 'rw-o-' + x, onclick: () => pick(x) }, x)), ...(words.length && Shell.alone(words[0]) && words.length === 1 && Shell.wants(words) === 1 ? [h('button', { class: 'chip on', 'data-id': 'rw-run', onclick: () => run() }, '↵')] : []));
  };
  /** Something tapped is added; a command that has all it needs is run at once. */
  const pick = (x: string) => { words = input.value.trim() ? input.value.trim().split(/\s+/) : []; words.push(x); input.value = words.join(' ') + ' '; audio.play('click', 0.3); if (words.length >= Shell.wants(words) && (words.length > 1 || (Shell.alone(words[0]) && words[0] !== 'systemctl'))) run(); else draw(); };
  const run = () => {
    const line = input.value.trim(); input.value = ''; words = []; at = -1; if (!line || ended) { draw(); return; } if (line === 'clear') { log.replaceChildren(); draw(); return; } hist.unshift(line); hist = hist.slice(0, 40); row([h('span', { class: 'rw-prompt' }, s.prompt + ' '), line], 'cmd');
    const o = s.exec(line); o.forEach(print); audio.play(o.some((x) => x.c === 'bad') ? 'ui' : 'click', 0.45); if (s.scare) earn(ui, 'remote-rm'); draw(); if (s.done || s.lost) end();
  };
  const help = () => { const c = s.advise(); if (!c || ended) return; s.tips++; row(['→ ' + t('rw.tip', { c })], 'say'); input.value = c; words = c.split(' '); draw(); if (!touch) input.focus(); };
  const end = () => {
    ended = true; const n = s.stars(), b = s.done ? keep(job, n) : remoteBook(); audio.play(s.done ? 'good' : 'error', 0.6); if (s.done) { earn(ui, 'remote1'); if (b.every(Boolean)) earn(ui, 'remote-all'); }
    setTimeout(() => { if (closed || !ended) return; const next = s.done && job + 1 < JOBS.length; box.classList.add('on'); box.replaceChildren(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'rw-end' }, s.done ? starRow(n) : t('rw.lost')), h('b', null, t('rw.used', { n: s.n }))), eraSaid(j.who, s.done ? 's' : 'w', t(s.done ? 'rw.e.' + j.id : 'rw.lostText'), t('tale.who.' + j.who)), ...(s.done && n < 3 ? [h('p', { class: 'small dim' }, t('rw.need', { n: j.par }))] : []),
      h('div', { class: 'row right wrap' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'rw-back' }), btn(t('td.again'), () => again(), { cls: next ? '' : 'primary', id: 'rw-again' }), next ? btn(t('rw.next'), () => { close(true); openRemote(ui, job + 1, back); }, { cls: 'primary', id: 'rw-next' }) : null)); box.querySelector<HTMLButtonElement>('.btn.primary')?.focus(); }, s.done ? 900 : 1400);
  };
  const begin = () => { box.classList.remove('on'); box.replaceChildren(); row([t('rw.hello')], 'dim'); if (!touch) input.focus(); };
  const again = () => { s = new Shell(j); words = []; input.value = ''; ended = false; log.replaceChildren(); draw(); begin(); };
  const intro = () => { box.classList.add('on'); box.replaceChildren(eraSaid(j.who, 'n', t('rw.i.' + j.id), t('tale.who.' + j.who)), ...(j.teach.length ? [h('div', { class: 'rw-list' }, j.teach.map((c) => h('div', null, h('code', null, t('rw.use.' + c)), h('span', { class: 'small' }, t('rw.c.' + c)))))] : []), h('div', { class: 'row right' }, h('span', { class: 'small dim grow' }, t(touch ? 'rw.howTouch' : 'rw.how')), btn([icon('play'), t('menu.start')], () => begin(), { cls: 'primary', id: 'rw-begin' }))); box.querySelector<HTMLButtonElement>('.btn.primary')?.focus(); };
  const close = (on = false) => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); el.remove(); if (!on) back(); };
  const key = (e: KeyboardEvent) => {
    e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (box.classList.contains('on') || document.activeElement !== input) { if (!box.classList.contains('on') && e.key.length === 1 && !e.ctrlKey && !e.metaKey) input.focus(); return; }
    if (e.code === 'Enter' || e.key === 'Enter') { e.preventDefault(); run(); } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); at = Math.max(-1, Math.min(hist.length - 1, at + (e.code === 'ArrowUp' ? 1 : -1))); input.value = at < 0 ? '' : hist[at]; words = input.value.split(/\s+/).filter(Boolean); draw(); }
    // Tab completes the word, as it does everywhere.
    else if (e.code === 'Tab') { e.preventDefault(); const l = input.value.split(/\s+/), w = l.pop() ?? '', m = s.offers(cmds, l.filter(Boolean)).filter((x) => x.startsWith(w)); if (m.length === 1) { input.value = [...l, m[0]].filter(Boolean).join(' ') + ' '; words = input.value.trim().split(' '); draw(); } else if (m.length > 1) { let p = m[0]; while (!m.every((x) => x.startsWith(p))) p = p.slice(0, -1); if (p.length > w.length) input.value = [...l, p].filter(Boolean).join(' '); else row([m.join('   ')], 'dim'); } }
  };
  input.addEventListener('input', () => { const v = input.value; words = /\s$/.test(v) || !v ? v.trim().split(/\s+/).filter(Boolean) : v.trim().split(/\s+/).slice(0, -1); draw(); });
  ui.game.report.mark('remote'); ui.game.hold = { get s() { return s; } }; ui.root.append(el); addEventListener('keydown', key, true); music.play('gate'); draw(); intro();
}
