import { newGame } from '@dcs/shared';

// Placeholder entry of checkpoint 1: proves that the shared simulation bundles into the client.
const s = newGame({ mode: 'career' });
document.getElementById('ui')!.textContent = `Data Center Simulator – ${Object.keys(s.rooms).length} rooms`;
