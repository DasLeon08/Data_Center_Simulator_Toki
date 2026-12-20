// Accessibility: colours that hold with colour blindness, larger text and no blinking. Applied at the start and on
// every change; all three are off unless chosen (no blinking follows the system's «reduce motion» at first).
import { fitUi } from './dom';
import { setCalm, setLedColors } from './pix/pal';
import { settings } from './settings';

export function applyAccess() {
  setLedColors(settings.cvd);
  setCalm(settings.calm);
  const root = document.documentElement;
  root.classList.toggle('cvd', settings.cvd);
  root.classList.toggle('calm', settings.calm);
  fitUi();
}
