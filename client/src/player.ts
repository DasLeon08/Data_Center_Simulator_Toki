// The local player: first-person movement with simple collision against walls, racks and furniture.
import { FIX } from '@dcs/shared';
import type { Collider } from './gfx/building';
import type { Input } from './input';

const RADIUS = 0.3;
export const EYE = 1.65;

export class PlayerCtl {
  x = FIX.spawn.x;
  z = FIX.spawn.z;
  yaw = Math.PI;
  pitch = 0;
  /** Metres walked, for the tutorial. */
  walked = 0;
  private bob = 0;
  bobY = 0;

  update(dt: number, input: Input, colliders: Collider[]) {
    this.yaw -= input.lookX;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - input.lookY));
    input.lookX = input.lookY = 0;
    let mx = input.mx, my = input.my;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const speed = input.sprint ? 5.2 : 3.4;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // Forward is -z at yaw 0.
    const dx = (-sin * my + cos * mx) * speed * dt;
    const dz = (-cos * my - sin * mx) * speed * dt;
    const ox = this.x, oz = this.z;
    [this.x, this.z] = resolve(this.x + dx, this.z, colliders);
    [this.x, this.z] = resolve(this.x, this.z + dz, colliders);
    const moved = Math.hypot(this.x - ox, this.z - oz);
    this.walked += moved;
    this.bob += moved * 2.2;
    this.bobY = len > 0.1 ? Math.sin(this.bob * 2) * 0.018 : this.bobY * 0.9;
  }
}

/** Pushes a circle out of every box it overlaps. */
export function resolve(x: number, z: number, cols: Collider[]): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const c of cols) {
      const nx = Math.max(c.x0, Math.min(c.x1, x)), nz = Math.max(c.z0, Math.min(c.z1, z));
      const dx = x - nx, dz = z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        x = nx + (dx / d) * RADIUS; z = nz + (dz / d) * RADIUS;
      } else {
        // Centre is inside the box: leave through the nearest side.
        const l = x - c.x0, r = c.x1 - x, t = z - c.z0, b = c.z1 - z;
        const m = Math.min(l, r, t, b);
        if (m === l) x = c.x0 - RADIUS; else if (m === r) x = c.x1 + RADIUS; else if (m === t) z = c.z0 - RADIUS; else z = c.z1 + RADIUS;
      }
    }
  }
  return [x, z];
}
