import './style.css';
import { Game } from './game';
import { LocalSession } from './session';
import { settings } from './settings';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const game = new Game(canvas);
document.documentElement.lang = settings.lang;

const q = new URLSearchParams(location.search);
// ?debug exposes the game for automated browser tests. It changes nothing for players.
if (q.has('debug')) (window as unknown as { __dcs: unknown }).__dcs = { game, settings, LocalSession };

game.ui.openMainMenu();
if (!game.ui.blocking) game.start(LocalSession.create({ mode: 'endless' }, 'Test', settings.name || 'Player'));
