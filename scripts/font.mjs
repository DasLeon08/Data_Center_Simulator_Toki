// Builds the font file of the interface from the hand-drawn pixel letters in client/src/pix/glyphs.ts.
// Usage: node scripts/font.mjs   (writes client/src/pix/pixel.ttf; run it again after changing a letter)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BASELINE, CELL, GLYPHS, MISSING } from '../client/src/pix/glyphs.ts';

/** Font units per pixel of a letter. */
const PX = 100;
const EM = CELL * PX, ASC = BASELINE * PX, DESC = (CELL - BASELINE) * PX;
const NAME = 'DCS Pixel';

/** Joins the pixel runs of a letter into as few rectangles as possible: [x, row, width, height]. */
function rects(glyph) {
  const runs = [...glyph.runs].sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
  const out = [];
  for (const [x, y, n] of runs) {
    const last = out[out.length - 1];
    if (last && last[0] === x && last[2] === n && last[1] + last[3] === y) last[3]++;
    else out.push([x, y, n, 1]);
  }
  return out;
}

function outline(glyph) {
  const pts = [], ends = [];
  for (const [x, y, w, h] of rects(glyph)) {
    const x0 = x * PX, x1 = (x + w) * PX, top = (BASELINE - y) * PX, bottom = (BASELINE - y - h) * PX;
    // Clockwise, as TrueType wants the outside of a shape.
    pts.push([x0, bottom], [x0, top], [x1, top], [x1, bottom]);
    ends.push(pts.length - 1);
  }
  if (!pts.length) return { data: Buffer.alloc(0), box: [0, 0, 0, 0], points: 0, contours: 0 };
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const b = Buffer.alloc(10 + ends.length * 2 + 2 + pts.length * 5);
  let o = 0;
  const i16 = (v) => { b.writeInt16BE(v, o); o += 2; }, u16 = (v) => { b.writeUInt16BE(v, o); o += 2; };
  i16(ends.length); box.forEach(i16);
  ends.forEach(u16);
  u16(0);
  for (let i = 0; i < pts.length; i++) b.writeUInt8(1, o++);
  for (const k of [0, 1]) { let prev = 0; for (const p of pts) { i16(p[k] - prev); prev = p[k]; } }
  const pad = (4 - (b.length % 4)) % 4;
  return { data: Buffer.concat([b, Buffer.alloc(pad)]), box, points: pts.length, contours: ends.length };
}

function table(size, fill) {
  const b = Buffer.alloc(size);
  let o = 0;
  fill({
    u8: (v) => { b.writeUInt8(v, o); o += 1; }, u16: (v) => { b.writeUInt16BE(v & 0xffff, o); o += 2; }, i16: (v) => { b.writeInt16BE(v, o); o += 2; },
    u32: (v) => { b.writeUInt32BE(v >>> 0, o); o += 4; }, skip: (n) => { o += n; }, at: () => o,
  });
  return b;
}

function checksum(b) {
  let sum = 0;
  for (let i = 0; i < b.length; i += 4) sum = (sum + b.readUInt32BE(i)) >>> 0;
  return sum;
}
const pad4 = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);

export function buildFont() {
  // Glyph 0 stands for letters the font lacks; the others follow in the order of their characters.
  const chars = Object.keys(GLYPHS).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  const glyphs = [MISSING, ...chars.map((c) => GLYPHS[c])];
  const gid = new Map(chars.map((c, i) => [c.codePointAt(0), i + 1]));
  // A space that does not break is the same picture as a space.
  for (const c of [0xa0, 0x2009, 0x202f]) gid.set(c, gid.get(0x20));

  const outlines = glyphs.map(outline);
  const adv = glyphs.map((g) => (g.w + 1) * PX);
  const used = outlines.filter((g) => g.points);
  const box = [Math.min(...used.map((g) => g.box[0])), Math.min(...used.map((g) => g.box[1])), Math.max(...used.map((g) => g.box[2])), Math.max(...used.map((g) => g.box[3]))];
  const n = glyphs.length;

  const glyf = Buffer.concat(outlines.map((g) => g.data));
  const loca = table((n + 1) * 4, (w) => { let off = 0; for (const g of outlines) { w.u32(off); off += g.data.length; } w.u32(off); });
  const hmtx = table(n * 4, (w) => outlines.forEach((g, i) => { w.u16(adv[i]); w.i16(g.box[0]); }));
  const head = table(54, (w) => {
    w.u32(0x00010000); w.u32(0x00010000); w.u32(0); w.u32(0x5f0f3cf5); w.u16(0x000b); w.u16(EM);
    w.skip(16);
    box.forEach(w.i16);
    w.u16(0); w.u16(CELL); w.i16(2); w.i16(1); w.i16(0);
  });
  const maxAdv = Math.max(...adv);
  const hhea = table(36, (w) => {
    w.u32(0x00010000); w.i16(ASC); w.i16(-DESC); w.i16(0); w.u16(maxAdv); w.i16(box[0]); w.i16(0); w.i16(box[2]);
    w.i16(1); w.i16(0); w.i16(0); w.skip(8); w.i16(0); w.u16(n);
  });
  const maxp = table(32, (w) => {
    w.u32(0x00010000); w.u16(n); w.u16(Math.max(...outlines.map((g) => g.points))); w.u16(Math.max(...outlines.map((g) => g.contours)));
    w.u16(0); w.u16(0); w.u16(2); w.u16(0); w.u16(0); w.u16(0); w.u16(0); w.u16(0); w.u16(0); w.u16(0); w.u16(0);
  });
  const codes = [...gid.keys()].sort((a, b) => a - b);
  const os2 = table(96, (w) => {
    w.u16(4); w.i16(Math.round(adv.reduce((a, b) => a + b, 0) / n)); w.u16(400); w.u16(5); w.u16(0);
    // Sub- and superscripts, strike-out.
    w.i16(EM / 2); w.i16(EM / 2); w.i16(0); w.i16(PX); w.i16(EM / 2); w.i16(EM / 2); w.i16(0); w.i16(4 * PX); w.i16(PX); w.i16(3 * PX);
    w.i16(0); w.skip(10);
    w.u32(0b11); w.u32(0); w.u32(0); w.u32(0);
    for (const c of 'DCS ') w.u8(c.charCodeAt(0));
    w.u16(0x00c0); w.u16(codes[0]); w.u16(Math.min(0xffff, codes[codes.length - 1]));
    w.i16(ASC); w.i16(-DESC); w.i16(0); w.u16(ASC); w.u16(DESC);
    w.u32(1); w.u32(0);
    w.i16(5 * PX); w.i16(7 * PX); w.u16(0); w.u16(0x20); w.u16(1);
  });
  // Character map: runs of characters whose glyph numbers rise in step.
  const segs = [];
  for (const c of codes) {
    const g = gid.get(c), last = segs[segs.length - 1];
    if (last && c === last.end + 1 && g - c === last.delta) last.end = c;
    else segs.push({ start: c, end: c, delta: g - c });
  }
  segs.push({ start: 0xffff, end: 0xffff, delta: 1 });
  const sc = segs.length, sub = 16 + sc * 8;
  const cmap = table(12 + sub, (w) => {
    w.u16(0); w.u16(1); w.u16(3); w.u16(1); w.u32(12);
    const pow = 2 ** Math.floor(Math.log2(sc));
    w.u16(4); w.u16(sub); w.u16(0); w.u16(sc * 2); w.u16(pow * 2); w.u16(Math.log2(pow)); w.u16(sc * 2 - pow * 2);
    segs.forEach((s) => w.u16(s.end)); w.u16(0);
    segs.forEach((s) => w.u16(s.start)); segs.forEach((s) => w.u16(s.delta)); segs.forEach(() => w.u16(0));
  });
  const names = [[1, NAME], [2, 'Regular'], [3, NAME + ' 1.0'], [4, NAME], [5, 'Version 1.0'], [6, 'DCSPixel-Regular']];
  const strings = names.map(([, s]) => Buffer.from(s, 'utf16le').swap16());
  const name = Buffer.concat([
    table(6 + names.length * 12, (w) => {
      w.u16(0); w.u16(names.length); w.u16(6 + names.length * 12);
      let off = 0;
      names.forEach(([id], i) => { w.u16(3); w.u16(1); w.u16(0x409); w.u16(id); w.u16(strings[i].length); w.u16(off); off += strings[i].length; });
    }),
    ...strings,
  ]);
  const post = table(32, (w) => { w.u32(0x00030000); w.u32(0); w.i16(-PX); w.i16(PX); w.u32(0); w.u32(0); w.u32(0); w.u32(0); w.u32(0); });
  // Ask for plain, unsmoothed pixels at every size.
  const gasp = table(8, (w) => { w.u16(1); w.u16(1); w.u16(0xffff); w.u16(0x0001); });

  const tables = Object.entries({ 'OS/2': os2, cmap, gasp, glyf, head, hhea, hmtx, loca, maxp, name, post }).map(([tag, data]) => ({ tag, data: pad4(data), length: data.length }));
  const nt = tables.length, pow = 2 ** Math.floor(Math.log2(nt));
  let offset = 12 + nt * 16;
  const dir = table(offset, (w) => {
    w.u32(0x00010000); w.u16(nt); w.u16(pow * 16); w.u16(Math.log2(pow)); w.u16(nt * 16 - pow * 16);
    for (const t of tables) {
      for (const c of t.tag) w.u8(c.charCodeAt(0));
      w.u32(checksum(t.data)); w.u32(offset); w.u32(t.length);
      t.offset = offset; offset += t.data.length;
    }
  });
  const font = Buffer.concat([dir, ...tables.map((t) => t.data)]);
  font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, tables.find((t) => t.tag === 'head').offset + 8);
  return font;
}

export const FONT_FILE = fileURLToPath(new URL('../client/src/pix/pixel.ttf', import.meta.url));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const font = buildFont();
  writeFileSync(FONT_FILE, font);
  console.log(`Wrote ${FONT_FILE}: ${Object.keys(GLYPHS).length} letters, ${font.length} bytes`);
}
