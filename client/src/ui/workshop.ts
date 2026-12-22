// The puzzle workshop: today's puzzle, random ones, the editor for one's own, and passing puzzles on – as a code to
// paste (with one's result, as a challenge) or on Toki among the shared creations. Whatever comes in from outside is
// checked by checkPuzzle before it is shown or played; its texts are shown as text only.
import { NAME_A, NAME_B, PUZZLE_SVCS, PZ_MAX_CUSTS, checkPuzzle, puzzleHash, dailyPuzzle, genPuzzle, puzzleCapital, puzzleCode, puzzleFromCode, puzzleMarks, todayKey, todayLeftMs, type CustSvc, type PuzzleDef } from '@dcs/shared';
import { earn } from '../badges';
import { btn, fmtDur, fmtMoney, fmtWatts, h } from '../dom';
import { t } from '../i18n';
import { puzzleTitle, reqText, starRow, starText } from '../puzzlebest';
import { scores } from '../scores';
import { toki, tokiError } from '../toki';
import { icon } from './icons';
import type { UI } from './ui';

/** Starts a puzzle in a game of its own (set by the menu, which owns the save slots). */
let start: (ui: UI, d: string | PuzzleDef) => void = () => {};
export const setPuzzleStarter = (f: typeof start) => { start = f; };

const fmtOf = (d: PuzzleDef) => (d.metric === 'watts' ? fmtWatts : fmtMoney);

/** A puzzle in a few lines: its customers' wishes, the money and the star marks. */
function summary(d: PuzzleDef): HTMLElement {
  const [three, two] = puzzleMarks(d), f = fmtOf(d);
  return h('div', { class: 'pz-sum' },
    h('ul', { class: 'pz-custs' }, d.custs.map((c) => h('li', null, h('b', null, c.cust + ': '), reqText(c.req)))),
    h('span', { class: 'small' }, t(d.metric === 'watts' ? 'pz.lineW' : 'pz.line', { n: d.custs.length, cap: fmtMoney(puzzleCapital(d)) })),
    h('span', { class: 'small' }, t('pz.marks', { a: f(three), b: f(two) })));
}

/** The top of the puzzle tab: today's puzzle, and the buttons for a random one, the workshop and a code. */
export function renderPuzzleExtras(ui: UI, body: HTMLElement, back: () => void) {
  const date = todayKey(Date.now()), d = dailyPuzzle(date), best = scores.puzzleDayBest();
  body.appendChild(h('div', { class: 'card pz-daily', 'data-id': 'pz-daily' },
    h('div', { class: 'row spread' }, h('b', null, icon('flag'), ' ', t('pz.dailyTitle')),
      h('span', { class: 'small dim' }, t('pz.dailyNext', { t: fmtDur(todayLeftMs(Date.now()) / 1000) }))),
    summary(d),
    h('div', { class: 'row spread' }, h('span', { class: 'small', 'data-id': 'pz-daily-best' }, best !== null ? t('pz.dailyBest', { v: fmtMoney(best) }) : t('pz.dailyNone')),
      btn([icon('play'), t('menu.start')], () => start(ui, d), { cls: 'good small', id: 'pz-daily-start' }))));
  body.appendChild(h('div', { class: 'row pz-tools' },
    btn([icon('ping'), t('pz.random')], () => start(ui, genPuzzle((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)), { cls: 'small', id: 'pz-random' }),
    btn([icon('build'), t('pz.workshop')], () => openWorkshop(ui, back), { cls: 'small', id: 'pz-workshop' }),
    btn([icon('folder'), t('pz.enterCode')], () => openPuzzleCode(ui, back), { cls: 'small', id: 'pz-code' })));
}

// ---- The editor ----

interface DraftCust { svc: CustSvc; cores: number; ram: number; tb: number; tol: number; tier: number; ghz: number }
interface Draft { name: string; metric: 'spent' | 'watts'; budget: number; custs: DraftCust[] }
const DRAFT_KEY = 'dcs.pzdraft';
const newCust = (svc: CustSvc = 'web'): DraftCust => ({ svc, cores: 2, ram: 4, tb: 0, tol: 0, tier: 1, ghz: 0 });
function loadDraft(): Draft {
  try {
    const v = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
    if (v && Array.isArray(v.custs) && v.custs.length) return v;
  } catch { /* no draft yet */ }
  return { name: '', metric: 'spent', budget: 1.4, custs: [newCust()] };
}
const saveDraft = (d: Draft) => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* not kept */ } };
/** A customer of a made puzzle gets a name like the game's customers: a place and a trade, fixed by its place and service. */
const custName = (i: number, svc: CustSvc) => { const x = puzzleHash('pz' + i + svc); return NAME_A[x % NAME_A.length] + ' ' + NAME_B[svc][(x >>> 8) % NAME_B[svc].length]; };
const draftPuzzle = (d: Draft) => checkPuzzle({ name: d.name, metric: d.metric, budget: d.budget, custs: d.custs.map((c, i) => ({ cust: custName(i, c.svc), req: { ...c } })) });

const STEPS: Record<'cores' | 'ram' | 'tb' | 'tol' | 'ghz', number[]> = {
  cores: [0, 1, 2, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96],
  ram: [0, 2, 4, 8, 16, 32, 64, 128, 256, 512],
  tb: [0, 0.5, 1, 2, 4, 6, 8, 12, 16, 24, 48, 96, 160],
  tol: [0, 1, 2],
  ghz: [0, 3.5, 4, 4.2, 4.4],
};

/** A value from a list with − and + (thumb-sized on a phone, no typing). */
function stepper(id: string, list: number[], cur: number, show: (n: number) => string, set: (n: number) => void) {
  const i = Math.max(0, list.indexOf(cur));
  return h('div', { class: 'stepper', 'data-id': id },
    btn('−', () => set(list[Math.max(0, i - 1)]), { cls: 'small', id: id + '-down', disabled: i === 0 }),
    h('span', { class: 'val' }, show(list[i])),
    btn('+', () => set(list[Math.min(list.length - 1, i + 1)]), { cls: 'small', id: id + '-up', disabled: i === list.length - 1 }));
}

/** The workshop: up to four customers with their wishes, scoring and budget; checked as one types. */
export function openWorkshop(ui: UI, back: () => void) {
  const dr = loadDraft();
  const change = () => { saveDraft(dr); ui.renderNow(); };
  const none = (n: number, f: (n: number) => string) => (n ? f(n) : t('pz.none'));
  ui.show({
    id: 'pz-workshop', title: t('pz.workshop'), icon: 'build', back, cls: 'menu wide-list',
    render: (body) => {
      body.appendChild(h('p', { class: 'small dim' }, t('pz.wsIntro')));
      body.appendChild(h('div', { class: 'field' }, h('label', null, t('pz.wsName')),
        h('input', { type: 'text', value: dr.name, maxLength: 40, placeholder: t('pz.customName'), 'data-id': 'pz-name', oninput: (e: Event) => { dr.name = (e.target as HTMLInputElement).value.slice(0, 40); saveDraft(dr); } })));
      dr.custs.forEach((c, i) => {
        const set = <K extends keyof DraftCust>(k: K, v: DraftCust[K]) => { c[k] = v; change(); };
        body.appendChild(h('div', { class: 'card pz-edit', 'data-id': 'pz-cust-' + i },
          h('div', { class: 'row spread' }, h('b', null, t('pz.custN', { n: i + 1 })),
            dr.custs.length > 1 ? btn(icon('x'), () => { dr.custs.splice(i, 1); change(); }, { cls: 'small ghost', id: 'pz-del-' + i, title: t('pz.wsDel') }) : null),
          h('div', { class: 'seg' }, PUZZLE_SVCS.map((s) => h('button', { class: c.svc === s ? 'on' : '', 'data-id': `pz-svc-${i}-${s}`, onclick: () => set('svc', s) }, t('svc.' + s)))),
          h('div', { class: 'pz-grid' },
            h('label', null, t('pz.ws.cores'), stepper(`pz-cores-${i}`, STEPS.cores, c.cores, (n) => none(n, String), (n) => set('cores', n))),
            h('label', null, t('pz.ws.ram'), stepper(`pz-ram-${i}`, STEPS.ram, c.ram, (n) => none(n, (x) => x + ' GB'), (n) => set('ram', n))),
            h('label', null, t('pz.ws.tb'), stepper(`pz-tb-${i}`, STEPS.tb, c.tb, (n) => none(n, (x) => x + ' TB'), (n) => set('tb', n))),
            h('label', null, t('pz.ws.tol'), stepper(`pz-tol-${i}`, STEPS.tol, c.tol, (n) => none(n, String), (n) => set('tol', n))),
            h('label', null, t('pz.ws.ghz'), stepper(`pz-ghz-${i}`, STEPS.ghz, c.ghz, (n) => none(n, (x) => x + ' GHz'), (n) => set('ghz', n))),
            h('label', null, t('pz.ws.tier'), h('div', { class: 'seg' }, [1, 2, 3].map((n) => h('button', { class: c.tier === n ? 'on' : '', 'data-id': `pz-tier-${i}-${n}`, onclick: () => set('tier', n) }, t('pz.tier' + n))))))));
      });
      if (dr.custs.length < PZ_MAX_CUSTS) body.appendChild(h('div', { class: 'row' }, btn([icon('plus'), t('pz.wsAdd')], () => { dr.custs.push(newCust(dr.custs[dr.custs.length - 1]?.svc)); change(); }, { cls: 'small', id: 'pz-add' })));
      body.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow' }, t('pz.wsMetric')),
        h('div', { class: 'seg' }, (['spent', 'watts'] as const).map((m) => h('button', { class: dr.metric === m ? 'on' : '', 'data-id': 'pz-metric-' + m, onclick: () => { dr.metric = m; change(); } }, t('pz.metric.' + m))))));
      body.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow' }, t('pz.wsBudget')),
        h('div', { class: 'seg' }, ([[1.2, 'tight'], [1.4, 'normal'], [2, 'loose']] as const).map(([v, k]) => h('button', { class: dr.budget === v ? 'on' : '', 'data-id': 'pz-budget-' + k, onclick: () => { dr.budget = v; change(); } }, t('pz.budget.' + k))))));
      // The check, live: buildable or not, and what it needs.
      const d = draftPuzzle(dr);
      if (!d) body.appendChild(h('p', { class: 'bad', 'data-id': 'pz-ws-bad' }, t('pz.wsBad')));
      else {
        body.appendChild(h('div', { class: 'card', 'data-id': 'pz-ws-ok' }, summary(d),
          h('span', { class: 'small dim' }, d.research.length ? t('pz.wsResearch', { r: d.research.map((r) => t('res.' + r)).join(', ') }) : t('pz.wsNoResearch'))));
      }
      body.appendChild(h('div', { class: 'row right' },
        btn(t('ui.back'), back, { id: 'back' }),
        btn([icon('folder'), t('pz.share')], () => { if (d) openPuzzleCode(ui, () => openWorkshop(ui, back), d); }, { id: 'pz-ws-share', disabled: !d }),
        btn([icon('play'), t('pz.wsTry')], () => { if (d) start(ui, d); }, { cls: 'primary', id: 'pz-ws-try', disabled: !d })));
    },
  });
}

// ---- Codes, challenges and Toki ----

/** Copies a text. Inside some frames the clipboard is closed: then the old way, from the selected field, and if that fails too it stays selected for copying by hand. */
export function copyText(ui: UI, text: string, field: HTMLTextAreaElement | null) {
  const done = () => ui.toast(t('pz.copied'), 'good');
  const byHand = () => {
    field?.focus(); field?.select(); field?.setSelectionRange(0, field.value.length);
    let ok = false;
    try { ok = !!field && document.execCommand('copy'); } catch { /* not allowed either */ }
    if (ok) done(); else ui.toast(t('pz.copyHand'), 'info');
  };
  try { navigator.clipboard.writeText(text).then(done, byHand); } catch { byHand(); }
}

/**
 * One window for codes: with a puzzle, it shows the puzzle, its code (with one's result as a challenge when there is
 * one) and the ways to pass it on; without one, a field to paste a code into, with the puzzle it holds.
 */
export function openPuzzleCode(ui: UI, back: () => void, d?: PuzzleDef, result?: { stars: number; val: number }, opened = false) {
  let pasted = '', got: PuzzleDef | null = null, busy = false, shared = false, err = '';
  ui.show({
    id: 'pz-codewin', title: opened ? t('pz.tab') : d ? t('pz.shareTitle') : t('pz.enterCode'), icon: 'folder', back, cls: 'menu',
    render: (body) => {
      if (!d) {
        body.appendChild(h('p', { class: 'small dim' }, t('pz.pasteHelp')));
        body.appendChild(h('textarea', { class: 'pz-codefield', rows: 3, 'data-id': 'pz-paste', placeholder: 'DCS-R1.…', oninput: (e: Event) => { pasted = (e.target as HTMLTextAreaElement).value; got = puzzleFromCode(pasted); ui.renderNow(); } }, pasted));
        if (pasted.trim() && !got) body.appendChild(h('p', { class: 'bad', 'data-id': 'pz-paste-bad' }, t('pz.codeBad')));
        if (got) body.appendChild(h('div', { class: 'card', 'data-id': 'pz-paste-ok' }, h('b', null, puzzleTitle(got)), summary(got)));
        body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }),
          btn([icon('play'), t('menu.start')], () => { if (got) start(ui, got); }, { cls: 'primary', id: 'pz-paste-start', disabled: !got })));
        return;
      }
      const code = puzzleCode(d), f = fmtOf(d);
      const text = result ? t('pz.duel', { name: puzzleTitle(d), s: starText(result.stars), v: f(result.val) }) + '\n' + code : code;
      body.appendChild(h('div', { class: 'card' }, h('b', null, puzzleTitle(d), result ? [' ', starRow(result.stars)] : null), summary(d)));
      body.appendChild(h('p', { class: 'small dim' }, opened ? t('pz.openHelp') : result ? t('pz.duelHelp') : t('pz.codeHelp')));
      const field = h('textarea', { class: 'pz-codefield', rows: 3, readOnly: true, 'data-id': 'pz-codetext' }, text) as HTMLTextAreaElement;
      body.appendChild(field);
      if (err) body.appendChild(h('p', { class: 'bad', 'data-id': 'pz-share-err' }, err));
      if (shared) body.appendChild(h('p', { class: 'good', 'data-id': 'pz-shared' }, t('pz.sharedToki')));
      const canToki = toki.shareState === 'ready' && !opened;
      body.appendChild(h('div', { class: 'row right' },
        btn(t('ui.back'), back, { id: 'back' }),
        btn(t('pz.copy'), () => copyText(ui, text, field), { id: 'pz-copy' }),
        canToki && !shared ? btn(busy ? t('sh.busy') : t('pz.toToki'), () => {
          busy = true; err = ''; ui.renderNow();
          toki.share({ name: puzzleTitle(d).slice(0, 40), data: JSON.stringify({ kind: 'puzzle', code }), picture: puzzleCard(d), remixOf: null })
            .then(() => { shared = true; earn(ui, 'puzzle-maker'); })
            .catch((e) => { err = t('sh.err.' + tokiError(e)); })
            .finally(() => { busy = false; ui.renderNow(); });
        }, { cls: 'primary', id: 'pz-toki', disabled: busy }) : null,
        opened ? btn([icon('play'), t('pz.play')], () => start(ui, d), { cls: 'primary', id: 'pz-open-start' }) : null));
    },
  });
}

/** A shared creation that holds a puzzle (null for a shared data center, or anything else). */
export function puzzleFromCreation(data: string): PuzzleDef | null {
  try {
    const o = JSON.parse(data);
    return o && o.kind === 'puzzle' && typeof o.code === 'string' ? puzzleFromCode(o.code) : null;
  } catch { return null; }
}

/** The picture of a shared puzzle: a card in the game's colours with the title, the customers and the star marks. */
export function puzzleCard(d: PuzzleDef): string {
  const c = document.createElement('canvas');
  c.width = 480; c.height = 270;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b1e23'; g.fillRect(0, 0, 480, 270);
  g.fillStyle = '#e3b505'; g.fillRect(0, 0, 480, 44);
  for (let x = -20; x < 480; x += 16) { g.fillStyle = '#16181b'; g.beginPath(); g.moveTo(x, 44); g.lineTo(x + 8, 44); g.lineTo(x + 16, 52); g.lineTo(x + 8, 52); g.fill(); }
  g.fillStyle = '#e3b505'; for (let x = -12; x < 480; x += 16) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x + 8, 44); g.lineTo(x + 16, 52); g.lineTo(x + 8, 52); g.fill(); }
  g.textBaseline = 'top';
  g.font = '20px "DCS Pixel", monospace'; g.fillStyle = '#16181b'; g.fillText(t('pz.tab').toUpperCase(), 16, 12);
  g.fillStyle = '#ffb400'; g.font = '30px "DCS Pixel", monospace'; g.fillText(puzzleTitle(d).slice(0, 26), 16, 66);
  g.font = '18px "DCS Pixel", monospace'; g.fillStyle = '#c9d0d8';
  d.custs.slice(0, 4).forEach((cu, i) => g.fillText('• ' + reqText(cu.req).slice(0, 44), 16, 112 + i * 26));
  const [three, two] = puzzleMarks(d), f = fmtOf(d);
  g.fillStyle = '#8a939e'; g.fillText(t('pz.marks', { a: f(three), b: f(two) }), 16, 230);
  return c.toDataURL('image/jpeg', 0.85);
}
