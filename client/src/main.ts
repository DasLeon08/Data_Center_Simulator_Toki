import './style.css';
import { App } from './app';
import { Game } from './game';
import { settings } from './settings';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const game = new Game(canvas);
const app = new App(game);
document.documentElement.lang = settings.lang;

// ?debug exposes the game for automated browser tests. It changes nothing for players.
if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __dcs: unknown }).__dcs = { game, app, settings };

game.ui.openMainMenu();
