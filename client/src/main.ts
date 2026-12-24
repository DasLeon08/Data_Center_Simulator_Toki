import { feastPin } from './feast';
import './style.css';
import { App } from './app';
import { applyAccess } from './access';
import { fitUi, h } from './dom';
import { icon } from './ui/icons';
import { Game } from './game';
import { Net } from './net';
import { t } from './i18n';
import { music } from './music';
import { settings } from './settings';
import { Tutorial } from './tutorial';
import { toki } from './toki';

applyAccess();
addEventListener('resize', fitUi);
const canvas = document.getElementById('view') as HTMLCanvasElement;
const game = new Game(canvas);
const app = new App(game);
game.tutorial = new Tutorial(game);
document.documentElement.lang = settings.lang;

// ?debug exposes the game for automated browser tests. It changes nothing for players.
if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __dcs: unknown }).__dcs = { game, app, settings, music, feastPin };

game.ui.openMainMenu();

// Shared data centers: Toki tells whether publishing works, and may open the game to show one.
toki.onShare(() => { if (game.ui.open) game.ui.renderNow(); });
toki.onCreation((id) => game.openCreation(id));

// The game is built for landscape. A phone held upright gets a hint instead of a squeezed picture.
const rotateText = h('div', null);
document.body.appendChild(h('div', { class: 'rotate' }, icon('phone', 'ph'), rotateText));
const showRotate = () => { rotateText.textContent = t('rotate.hint'); };
showRotate();
addEventListener('resize', showRotate);

// Co-op. An invite link (?room=CODE) leads straight into the room.
const net = new Net(game);
game.net = net;
if (net.pendingCode && net.available) net.join(net.pendingCode);
