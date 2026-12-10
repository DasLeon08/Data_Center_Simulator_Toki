// Checks for the pixel look: the bundled font matches its source, every text can be written with it, and the icons are well formed.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_INFO, OS_LIST, PART_LIST, RESEARCH, ROOMS, SERVICES, STAGES } from '../shared/src/index';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
import { GLYPHS } from '../client/src/pix/glyphs';
import { ICONS } from '../client/src/ui/icons';
// @ts-expect-error: plain JavaScript build script without types
import { buildFont, FONT_FILE } from '../scripts/font.mjs';

/** Characters the font leaves to the browser on purpose: spaces of every width. */
const BLANK = /[\s   ]/;

describe('pixel font', () => {
  it('is the file the build script makes from glyphs.ts', () => {
    expect(Buffer.compare(readFileSync(FONT_FILE), buildFont() as Buffer), 'run: node scripts/font.mjs').toBe(0);
  });

  it('has a letter for every character of every text', () => {
    const texts: string[] = [...Object.values(de), ...Object.values(en)];
    for (const list of [PART_LIST, OS_LIST, SERVICES, RESEARCH, ROOMS, STAGES, ACHIEVEMENT_INFO] as unknown as Record<string, unknown>[][]) {
      // `icon` is the emoji Toki shows for an achievement on its own pages, not in the game.
      for (const o of list) for (const [k, v] of Object.entries(o)) if (typeof v === 'string' && k !== 'icon') texts.push(v);
    }
    const missing = new Set<string>();
    for (const s of texts) for (const ch of s) if (!BLANK.test(ch) && !GLYPHS[ch]) missing.add(ch);
    expect([...missing]).toEqual([]);
  });
});

describe('icons', () => {
  it('are 12 by 12 pixels', () => {
    for (const [name, rows] of Object.entries(ICONS)) {
      const r = Array.isArray(rows) ? rows : String(rows).split('/');
      expect(r.length, name).toBe(12);
      for (const row of r) expect(String(row).length, name).toBe(12);
    }
  });
});
