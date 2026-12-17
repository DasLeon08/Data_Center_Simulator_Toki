// The rack seen large from the front: every unit, every device with its lights, drive bays and ports, the power strip
// on the left and the cables. Here the player chooses the unit or the device to work on.
import { PDU_LEVELS, RACK, partOf, unitsOf, type Server, type SimState } from '@dcs/shared';
import type { Target } from '../interact';
import { R, dashRect, fit, frame, line, makeCanvas, text, tiny, tinyW, type G } from './draw';
import { LED, PAL, PWR_CABLE, cableColor, idHash } from './pal';
import { arrow } from './sprites';
import { serverLeds } from './world';

export interface RackDev { id: string; u: number; n: number; sw: boolean }
/** Where the cursor is: column 0 is the power strip, column 1 the units of the rack. */
export interface RackCursor { id: string; col: 0 | 1; u: number }

/** The devices of a rack, lowest first. */
export function rackDevices(s: SimState, rack: string): RackDev[] {
  const out: RackDev[] = [];
  for (const sv of Object.values(s.servers)) if (sv.loc.t === 'rack' && sv.loc.rack === rack) out.push({ id: sv.id, u: sv.loc.u, n: unitsOf(sv.case), sw: false });
  for (const sw of Object.values(s.switches)) if (sw.rack === rack) out.push({ id: sw.id, u: sw.u, n: 1, sw: true });
  return out.sort((a, b) => a.u - b.u);
}
export const deviceAt = (devs: RackDev[], u: number) => devs.find((d) => u >= d.u && u < d.u + d.n) ?? null;

/** What the cursor points at, in the words of the context actions. */
export function cursorTarget(s: SimState, c: RackCursor): Target {
  if (c.col === 0) return { k: 'pdu', rack: c.id };
  const d = deviceAt(rackDevices(s, c.id), c.u);
  return d ? (d.sw ? { k: 'switch', id: d.id } : { k: 'server', id: d.id }) : { k: 'rack', id: c.id, u: c.u };
}

// The picture is 300 by 196 pixels: unit numbers, power strip, the rack, and the names of the devices beside it.
const W = 300, H = 196, UH = 8, Y0 = 16;
const PDU_X = 16, PDU_W = 12, POST = 34, BX = 40, BW = 100, LABEL_X = 156;
const unitY = (u: number, n = 1) => Y0 + (RACK.units - (u - 1) - n) * UH;

export class RackView {
  canvas: HTMLCanvasElement;
  private g: G;
  /** Screen pixels per pixel of the picture. */
  private k = 1;

  constructor() {
    [this.canvas, this.g] = makeCanvas(W, H);
    this.canvas.className = 'rack-canvas';
  }

  /** Makes the picture as large as the free room allows, at a whole number of screen pixels per pixel. */
  layout(availW: number, availH: number) {
    const dpr = window.devicePixelRatio || 1;
    this.k = Math.max(1, Math.floor(Math.min((availW * dpr) / W, (availH * dpr) / H)));
    this.canvas.style.width = (W * this.k) / dpr + 'px';
    this.canvas.style.height = (H * this.k) / dpr + 'px';
  }

  /** Which unit (or the power strip) lies under a point of the window. */
  at(clientX: number, clientY: number): { col: 0 | 1; u: number } | null {
    const b = this.canvas.getBoundingClientRect();
    if (!b.width) return null;
    const x = ((clientX - b.left) / b.width) * W, y = ((clientY - b.top) / b.height) * H;
    if (y < Y0 - 4 || y >= Y0 + RACK.units * UH + 4 || x < 0 || x >= W) return null;
    const u = Math.max(1, Math.min(RACK.units, RACK.units - Math.floor((y - Y0) / UH)));
    return x < POST - 2 ? { col: 0, u } : { col: 1, u };
  }

  draw(s: SimState, me: string, cur: RackCursor, guide: ((t: Target) => boolean) | null, state: (id: string) => string, now: number) {
    const g = this.g, rack = s.racks[cur.id];
    g.clearRect(0, 0, W, H);
    if (!rack) return;
    const on = Math.floor(now * 2.5) % 2 === 0;
    const devs = rackDevices(s, cur.id);
    const bottom = Y0 + RACK.units * UH;

    // Unit numbers.
    for (let u = 1; u <= RACK.units; u++) {
      const label = String(u), sel = cur.col === 1 && u === cur.u;
      tiny(g, label, 12 - tinyW(label), unitY(u) + 2, sel ? PAL.amber : u % 5 === 0 || u === 1 ? PAL.dim : '#4a525c');
    }
    // Frame of the rack: posts with their holes, cap and plinth.
    R(g, 'rgba(0,0,0,0.35)', POST - 2, bottom + 10, BW + 16, 3);
    R(g, PAL.rack, POST, Y0 - 8, BW + 12, bottom - Y0 + 18);
    R(g, PAL.rackHi, POST, Y0 - 8, BW + 12, 2); R(g, PAL.rackHi, POST, Y0 - 8, 1, bottom - Y0 + 18);
    R(g, PAL.rackTop, POST, bottom + 2, BW + 12, 8); R(g, PAL.hole, POST + 3, bottom + 8, 8, 2); R(g, PAL.hole, POST + BW + 1, bottom + 8, 8, 2);
    R(g, PAL.hole, BX, Y0, BW, bottom - Y0);
    for (const px of [POST + 1, BX + BW + 1]) {
      R(g, PAL.rail, px, Y0, 4, bottom - Y0);
      for (let u = 0; u < RACK.units; u++) { R(g, PAL.hole, px + 1, Y0 + u * UH + 1, 2, 2); R(g, PAL.hole, px + 1, Y0 + u * UH + 5, 2, 2); }
    }
    // Empty units: a faint line each, so the height can be counted.
    for (let u = 1; u <= RACK.units; u++) if (!deviceAt(devs, u)) R(g, '#101317', BX + 2, unitY(u) + UH - 1, BW - 4, 1);

    // Power strip with its outlets and the breaker.
    const lvl = PDU_LEVELS[rack.pdu], outlets = lvl.outlets, pitch = (bottom - Y0 - 14) / outlets;
    const outletY = (p: number) => Math.round(Y0 + 12 + (p % outlets) * pitch);
    frame(g, PDU_X, Y0 - 4, PDU_W, bottom - Y0 + 8, '#2a3037', PAL.hudEdge);
    R(g, PAL.hole, PDU_X + 3, Y0, 6, 6); R(g, rack.trip ? (on ? LED.red : LED.off) : rack.ov > 0 ? LED.amber : LED.green, PDU_X + 4, Y0 + 1, 4, 4);
    const usedOutlets = new Set<number>();
    for (const c of Object.values(s.cables)) if (c.k === 'pwr' && c.b) for (const e of [c.a, c.b]) if (e.d === 'pdu:' + cur.id) usedOutlets.add(e.p % outlets);
    // The big strips have their outlets closer together.
    const oh = Math.max(2, Math.min(5, Math.floor(pitch) - 1));
    for (let p = 0; p < outlets; p++) { R(g, PAL.hole, PDU_X + 3, outletY(p) - 2, 6, oh); if (usedOutlets.has(p)) R(g, PWR_CABLE, PDU_X + 4, outletY(p) - 1, 4, Math.max(1, oh - 2)); }

    // Devices.
    const rows = new Map<string, { y: number; h: number }>();
    for (const d of devs) {
      const y = unitY(d.u, d.n), h = d.n * UH;
      rows.set(d.id, { y, h });
      if (d.sw) this.switch(g, y, s, d.id, on); else this.server(g, y, d.n, s.servers[d.id], on);
      // Name and state beside the rack.
      const sv = s.servers[d.id];
      const name = sv ? sv.name : partOf(s.switches[d.id]?.model, 'switch')?.name ?? 'Switch';
      const ty = y + Math.floor((h - 10) / 2);
      const end = text(g, fit(name, 70), LABEL_X, ty, PAL.text);
      if (sv) text(g, fit(state(d.id), W - end - 8), end + 5, ty, sv.pw === 'fail' || sv.lost ? PAL.bad : sv.contracts.length && sv.q < 0.9 ? PAL.amber : PAL.dim);
    }

    // Cables: power to the strip on the left, network along the right post.
    for (const c of Object.values(s.cables)) {
      const col = cableColor(c), ra = rows.get(c.a.d), rb = c.b ? rows.get(c.b.d) : undefined;
      if (c.k === 'pwr') {
        const dev = ra ?? rb, pduEnd = c.a.d === 'pdu:' + cur.id ? c.a : c.b?.d === 'pdu:' + cur.id ? c.b : null;
        if (dev && pduEnd) {
          const y = dev.y + dev.h - 3, oy = outletY(pduEnd.p), lane = POST - 2 - (idHash(c.id) % 2) * 2;
          line(g, col, BX, y, lane, y); line(g, col, lane, y, lane, oy); line(g, col, lane, oy, PDU_X + PDU_W - 3, oy);
        } else if (dev && c.b) { const y = dev.y + dev.h - 3; line(g, col, BX, y, POST - 4, y); line(g, col, POST - 4, y, POST - 4, bottom + 2); }
        else if (dev && !c.b) this.loose(g, col, BX, dev.y + dev.h - 3, cur, c.hold === me);
        else if (!c.b && c.a.d === 'pdu:' + cur.id) this.loose(g, col, PDU_X + PDU_W - 3, outletY(c.a.p), cur, c.hold === me);
        continue;
      }
      const lane = BX + BW + 7 + (idHash(c.id) % 4) * 2;
      const ya = ra ? ra.y + 3 : -1, yb = rb ? rb.y + 3 : -1;
      if (ra && rb) { line(g, col, BX + BW - 2, ya, lane, ya); line(g, col, lane, ya, lane, yb); line(g, col, lane, yb, BX + BW - 2, yb); }
      else if ((ra || rb) && c.b) { const y = ra ? ya : yb; line(g, col, BX + BW - 2, y, lane, y); line(g, col, lane, y, lane, Y0 - 12); }
      else if (ra && !c.b) this.loose(g, col, BX + BW - 2, ya, cur, c.hold === me);
    }

    // The cursor, and where a carried device would go.
    const hold = s.players[me]?.hold;
    const heldUnits = hold?.k === 'server' ? unitsOf(s.servers[hold.id]?.case ?? '') : hold?.k === 'item' && partOf(s.items[hold.id]?.part, 'switch') ? 1 : 0;
    if (cur.col === 0) this.cursor(g, PDU_X - 2, Y0 - 6, PDU_W + 4, bottom - Y0 + 12, now);
    else {
      const d = deviceAt(devs, cur.u);
      if (d) this.cursor(g, BX - 3, unitY(d.u, d.n) - 1, BW + 6, d.n * UH + 2, now);
      else {
        if (heldUnits) {
          const free = cur.u + heldUnits - 1 <= RACK.units && !devs.some((x) => x.u < cur.u + heldUnits && x.u + x.n > cur.u);
          g.globalAlpha = 0.35; R(g, free ? LED.green : LED.red, BX, unitY(cur.u, heldUnits), BW, heldUnits * UH); g.globalAlpha = 1;
        }
        this.cursor(g, BX - 3, unitY(cur.u) - 1, BW + 6, UH + 2, now);
      }
    }
    // The tutorial points at what to choose next.
    if (guide) {
      const bob = Math.round(2 * Math.sin(now * 5));
      let done = false;
      if (guide({ k: 'pdu', rack: cur.id })) { arrow(g, PDU_X + PDU_W / 2, Y0 + 30 + bob, 'down'); done = true; }
      for (const d of devs) {
        if (done || !guide(d.sw ? { k: 'switch', id: d.id } : { k: 'server', id: d.id })) continue;
        arrow(g, LABEL_X - 10 + bob, unitY(d.u, d.n) + (d.n * UH) / 2 - 4, 'left'); done = true;
      }
      if (!done && guide({ k: 'rack', id: cur.id, u: 1 })) {
        // Any free unit will do: point at the lowest one.
        let u = 1;
        while (u <= RACK.units && deviceAt(devs, u)) u++;
        if (u <= RACK.units) arrow(g, LABEL_X - 10 + bob, unitY(u), 'left');
      }
    }
  }

  private cursor(g: G, x: number, y: number, w: number, h: number, now: number) {
    dashRect(g, PAL.hudEdge, { x: x + 1, y: y + 1, w, h }, now * 10, 3);
    dashRect(g, '#ffffff', { x, y, w, h }, now * 10, 3);
  }

  /** A cable whose other end is still in a hand: it hangs out of the port; the player's own one reaches to the cursor. */
  private loose(g: G, col: string, x: number, y: number, cur: RackCursor, mine: boolean) {
    const ty = mine ? (cur.col === 1 ? unitY(cur.u) + 4 : y) : y + 10, tx = mine && cur.col === 0 ? PDU_X + PDU_W : x < BX + 10 ? POST - 6 : BX + BW + 14;
    line(g, col, x, y, tx, y); line(g, col, tx, y, tx, ty);
    R(g, PAL.white, tx - 1, ty, 3, 2);
  }

  private server(g: G, y: number, n: number, sv: Server, on: boolean) {
    const x = BX, w = BW, h = n * UH;
    R(g, PAL.srv, x, y, w, h); R(g, PAL.srvHi, x, y, w, 1); R(g, PAL.srvLo, x, y + h - 1, w, 1);
    for (const ex of [x, x + w - 4]) { R(g, PAL.ear, ex, y, 4, h); R(g, PAL.steelDk, ex + 1, y + 2, 2, 2); if (n > 1) R(g, PAL.steelDk, ex + 1, y + h - 4, 2, 2); }
    // Drive bays: a tray with its light where a disk sits, a dark hole where none does.
    // A storage array packs its sixty bays in small rows.
    const bays = partOf(sv.case, 'case')?.bays ?? 4, dense = bays > 24, cols = dense ? 10 : n >= 4 ? 6 : 4, bw = dense ? 5 : n >= 4 ? 9 : 13, rh = dense ? 5 : 7, bh = dense ? 4 : 6;
    for (let i = 0; i < bays; i++) {
      const bx = x + 6 + (i % cols) * (bw + 1), by = y + 1 + Math.floor(i / cols) * rh + (n === 1 ? 0 : 1), d = sv.disks[i];
      if (by + bh > y + h) break;
      if (!d) { R(g, PAL.bay, bx, by, bw, bh); continue; }
      R(g, '#5b6570', bx, by, bw, bh); R(g, '#77828e', bx, by, bw, 1); if (!dense) R(g, PAL.bay, bx + 1, by + 4, bw - 5, 1);
      R(g, d.h === 2 ? LED.red : d.h === 3 ? (on ? LED.amber : LED.off) : d.h === 1 ? LED.amber : sv.pw === 'on' ? LED.green : LED.off, bx + bw - (dense ? 2 : 3), by + (dense ? 1 : 2), dense ? 1 : 2, 2);
    }
    // Lights for power, network and alerts, and the power button.
    const px = x + 68;
    serverLeds(sv, on).forEach((c, i) => { R(g, PAL.hole, px + i * 6, y + 2, 4, 4); R(g, c, px + i * 6 + 1, y + 3, 2, 2); });
    R(g, PAL.steelDk, px + 20, y + 2, 4, 4); R(g, sv.pw === 'off' ? PAL.srvLo : LED.green, px + 21, y + 3, 2, 2);
    if (sv.gpus.length && h >= 16) {
      // Graphics cards: a green card per slot with its light; a failed one glows red.
      // Eight cards in a tall case: two rows of four.
      const rows = sv.gpus.length > 4 && h >= 28 ? 2 : 1, ch = Math.floor((h - 10 - (rows - 1)) / rows);
      sv.gpus.slice(0, rows * 4).forEach((_, i) => {
        const cx = px + (i % 4) * 6, cy = y + 8 + Math.floor(i / 4) * (ch + 1), hh = sv.gpuH[i];
        R(g, '#123222', cx, cy, 5, ch); R(g, '#3ddc84', cx + 1, cy + 2, 1, ch - 3); R(g, '#2a9d5c', cx + 3, cy + 2, 1, ch - 3);
        R(g, hh === 2 ? LED.red : hh === 1 ? LED.amber : sv.pw === 'on' ? LED.green : LED.off, cx + 1, cy, 3, 1);
      });
    } else {
      for (let r = 9; r + 2 < h; r += 3) for (let i = 0; i < 8; i++) R(g, PAL.srvLo, px + i * 3, y + r, 2, 1);
      if (sv.gpus.length) R(g, sv.gpuH.some((x) => x === 2) ? LED.red : '#3ddc84', px, y + h - 2, 24, 1);
    }
  }

  private switch(g: G, y: number, s: SimState, id: string, on: boolean) {
    const sw = s.switches[id], x = BX, w = BW;
    R(g, PAL.sw, x, y, w, UH); R(g, PAL.swHi, x, y, w, 1); R(g, '#16293a', x, y + UH - 1, w, 1);
    for (const ex of [x, x + w - 4]) { R(g, PAL.ear, ex, y, 4, UH); R(g, PAL.steelDk, ex + 1, y + 3, 2, 2); }
    const ports = partOf(sw.model, 'switch')?.ports ?? 8, cols = Math.ceil(ports / 2), pitch = cols > 12 ? 3 : 5;
    const plugged = new Map<number, string>();
    for (const c of Object.values(s.cables)) if (c.k === 'net') for (const e of [c.a, c.b]) if (e && e.d === id) plugged.set(e.p, cableColor(c));
    // Two rows of ports; a plugged one shows the colour of its cable.
    for (let p = 0; p < ports; p++) R(g, plugged.get(p) ?? PAL.hole, x + 6 + Math.floor(p / 2) * pitch, y + 1 + (p % 2) * 3, pitch - 1, 2);
    R(g, sw.hasPw ? LED.green : LED.off, x + w - 12, y + 2, 2, 2); R(g, sw.up ? (on ? LED.blue : LED.blueDim) : LED.off, x + w - 8, y + 2, 2, 2);
  }
}

export const RACK_VIEW = { W, H };
