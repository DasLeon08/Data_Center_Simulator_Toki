import './style.css';
import { App } from './app';
import { Game } from './game';
import { Net } from './net';
import { settings } from './settings';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const game = new Game(canvas);
const app = new App(game);
document.documentElement.lang = settings.lang;

// ?debug exposes the game for automated browser tests. It changes nothing for players.
if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __dcs: unknown }).__dcs = { game, app, settings };

game.ui.openMainMenu();

// Co-op. An invite link (?room=CODE) leads straight into the room.
const net = new Net(game);
game.net = net;
if (net.pendingCode && net.available) net.join(net.pendingCode);
