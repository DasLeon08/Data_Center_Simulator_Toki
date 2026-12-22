// A window draws itself the moment it is opened. What its function declares with const or let after that call does not
// exist yet, and the window crashes – but only in the state that needs it. So: function declarations, or before the call.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = new URL('../client/src/ui/', import.meta.url);

describe('windows', () => {
  it('nothing a window draws with is declared after it has been shown', () => {
    const bad: string[] = [];
    let shown = 0;
    for (const f of readdirSync(DIR).filter((x) => x.endsWith('.ts'))) {
      const lines = readFileSync(new URL(f, DIR), 'utf8').split('\n');
      // Functions of the file (two spaces inside), and the methods of a class (four).
      for (const pad of ['  ', '    ']) {
        let open = false;
        lines.forEach((l, i) => {
          if (l.startsWith(pad + 'ui.show({') || l.startsWith(pad + 'this.show({')) { open = true; shown++; return; }
          if (l.startsWith(pad.slice(2) + '}')) open = false;
          if (open && new RegExp('^' + pad + '(const|let) ').test(l)) bad.push(`${f}:${i + 1} ${l.trim().slice(0, 80)}`);
        });
      }
    }
    expect(shown).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  });
});
