// Accessibility: the colour-blind lights keep apart under red-green colour blindness (computed, not eyeballed), the
// lights can be swapped back, nothing blinks when calm, and faults, warnings and notes have signs of their own.
import { describe, expect, it } from 'vitest';
import { LED, blinkOn, setCalm, setLedColors } from '../client/src/pix/pal';
import { ICONS } from '../client/src/ui/icons';

// Machado, Oliveira & Fernandes (2009), severity 1.0, applied in linear RGB.
const SIM: Record<string, number[][]> = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
function oklab([r, g, b]: number[]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/** Colour distance (OKLab ×100) as someone with this colour blindness sees it. */
function seen(a: string, b: string, kind: string) {
  const sim = (c: number[]) => SIM[kind].map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2])));
  const [x, y] = [oklab(sim(rgb(a))), oklab(sim(rgb(b)))];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

describe('accessibility', () => {
  it('keeps running, warning, fault and network lights apart with red-green colour blindness', () => {
    setLedColors(true);
    const set = [LED.green, LED.amber, LED.red, LED.blue];
    for (const kind of ['protan', 'deutan']) for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) {
      expect(seen(set[i], set[j], kind), `${set[i]} / ${set[j]} (${kind})`).toBeGreaterThanOrEqual(12);
    }
    // The normal lights are the ones that needed it: running and warning come close (the blinking helps there).
    setLedColors(false);
    expect(Math.min(seen(LED.green, LED.amber, 'protan'), seen(LED.green, LED.amber, 'deutan'))).toBeLessThan(12);
    expect(LED.green).toBe('#4ade80');
  });

  it('lights everything steadily when calm', () => {
    const at = [0, 0.3, 0.5, 0.7, 1.1];
    expect(new Set(at.map((t) => blinkOn(t))).size).toBe(2);
    setCalm(true);
    expect(at.every((t) => blinkOn(t, 6))).toBe(true);
    setCalm(false);
  });

  it('gives faults, warnings and notes signs with different outlines', () => {
    const shapes = ['stop', 'warn', 'info'].map((n) => ICONS[n]);
    expect(new Set(shapes).size).toBe(3);
    for (const s of shapes) expect(s.split('/')).toHaveLength(12);
  });
});
