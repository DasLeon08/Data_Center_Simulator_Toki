// What is new: a page one opens oneself, never one that pops up. A picture, two sentences, and where to find it, with a
// button that goes there when that is possible from here.
import { btn, h } from '../dom';
import { t } from '../i18n';
import { NP_H, NP_W, newsPic } from '../pix/newspic';
import { openQuick, openScenarios } from './menu';
import type { UI } from './ui';

/** Newest first. `quick`: a tab of the quick rounds, reached from the title screen; `game`: a window inside a data center. */
export interface News { id: string; v: string; quick?: [Parameters<typeof openQuick>[1], string?]; /** Another page of the title screen. */ menu?: (ui: UI) => void; game?: (ui: UI) => void }
export const NEWS: News[] = [
  { id: 'trek', v: '13.46', quick: ['knot', 'trek'] }, { id: 'gadget', v: '13.45', quick: ['gate', 'as'] }, { id: 'cargo', v: '13.44', game: (ui) => ui.openCargo() }, { id: 'night', v: '13.43', game: (ui) => ui.openNight() }, { id: 'museum', v: '13.41', game: (ui) => ui.openMuseum() }, { id: 'taster', v: '13.40', game: (ui) => ui.openMgmt('staff') }, { id: 'cast', v: '13.39', game: (ui) => ui.openMgmt('energy') }, { id: 'panne', v: '13.38', quick: ['knot', 'panne'] }, { id: 'scen', v: '13.37', menu: (ui) => openScenarios(ui, 'sc') },
  { id: 'live', v: '13.35', game: (ui) => ui.openFurn('live') }, { id: 'cups', v: '13.34', game: (ui) => ui.openFurn('cup') }, { id: 'trio', v: '13.33', quick: ['td', 'trio'] }, { id: 'search', v: '13.32', game: (ui) => ui.openSearch() }, { id: 'chron', v: '13.31', game: (ui) => ui.openChron(() => ui.close()) },
  { id: 'hotline', v: '13.30', quick: ['gate', 'hot'] }, { id: 'grid', v: '13.29', quick: ['gate', 'grid'] }, { id: 'city', v: '13.28', game: (ui) => ui.openCity(() => ui.close()) }, { id: 'quiz', v: '13.27', quick: ['knot', 'quiz'] }, { id: 'feast', v: '13.26', game: (ui) => ui.openFurn('feast') }, { id: 'ghost', v: '13.25', quick: ['era'] },
  { id: 'duo', v: '13.24' }, { id: 'remote', v: '13.23', quick: ['knot', 'remote'] }, { id: 'knot', v: '13.22', quick: ['knot', 'knot'] }, { id: 'rest', v: '13.21', game: (ui) => ui.openRest() }, { id: 'brand', v: '13.20', game: (ui) => ui.openMgmt('company') }, { id: 'y2040', v: '13.18', quick: ['era'] }, { id: 'cat', v: '13.16', game: (ui) => ui.openCat() },
  { id: 'y1986', v: '13.13', quick: ['era'] }, { id: 'gate', v: '13.12', quick: ['gate', 'gate'] }, { id: 'finds', v: '13.10', game: (ui) => ui.openMgmt('finds') }, { id: 'photo', v: '13.8', game: (ui) => ui.openPhoto() }, { id: 'arcade', v: '13.6', game: (ui) => ui.openFurn('fun') }, { id: 'furn', v: '13.5', game: (ui) => ui.openMgmt('deco') },
];
const KEY = 'dcs.news';
/** How many came since somebody last looked; for a device that has never played, all of it is simply the game. */
export function newsCount(played: boolean): number { try { const v = localStorage.getItem(KEY); if (v === null) return played ? NEWS.length : 0; const i = NEWS.findIndex((x) => x.id === v); return i < 0 ? NEWS.length : i; } catch { return 0; } }
const seen = () => { try { localStorage.setItem(KEY, NEWS[0].id); } catch { /* then again next time */ } };

export function openNews(ui: UI, back: () => void, played = true) {
  const n = newsCount(played), inside = !!ui.game.session; seen();
  ui.show({
    id: 'news', title: t('nw.title'), icon: 'news', sticky: !inside, wide: true, back, render: (body) => {
      body.append(h('p', { class: 'dim' }, t('nw.intro')), h('div', { class: 'cards nw-cards', 'data-id': 'nw-cards' }, NEWS.map((x, i) => {
        const can = !!(inside ? x.game : x.quick ?? x.menu); return h('div', { class: 'card nw-card' + (i < n ? ' fresh' : ''), 'data-id': 'nw-' + x.id }, h('img', { src: pic(x.id), alt: '', width: NP_W, height: NP_H }), h('div', { class: 'row spread' }, h('h4', null, t('nw.t.' + x.id)), i < n ? h('span', { class: 'tag good' }, t('nw.new')) : h('span', { class: 'small dim' }, x.v)), h('span', { class: 'small' }, t('nw.d.' + x.id)),
          h('div', { class: 'row spread nw-foot' }, h('span', { class: 'small dim' }, t('nw.p.' + x.id)), can ? btn(t('nw.go'), () => { if (inside) { ui.close(); x.game!(ui); } else if (x.menu) x.menu(ui); else openQuick(ui, x.quick![0], x.quick![1]); }, { cls: 'small primary', id: 'nw-go-' + x.id }) : null)); })), h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' })));
    },
  });
  ui.game.report.mark('news');
}
const urls = new Map<string, string>(); const pic = (id: string) => { let u = urls.get(id); if (!u) urls.set(id, (u = newsPic(id).toDataURL())); return u; };
