// The local player: walks in the four screen directions (and diagonally) and is stopped by walls, racks and furniture.
import { FIX } from '@dcs/shared';
import type { Collider } from './colliders';
import type { Input } from './input';
import type { Facing } from './pix/sprites';

const RADIUS = 0.3;

export class PlayerCtl {
  x = FIX.spawn.x;
  z = FIX.spawn.z;
  /** Direction the player looks in: 0 is north, turning left grows it. The other players see it. */
  yaw = Math.PI;
  facing: Facing = 'down';
  /** Leg position of the walk: 0 stands, 1 and 2 are the two steps. */
  step = 0;
  /** Metres walked, for the tutorial. */
  walked = 0;
  private phase = 0;

  /** `boost`: a coffee makes the walk faster. */
  update(dt: number, input: Input, colliders: Collider[], boost = 1) {
    let mx = input.mx, my = input.my;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const speed = (input.sprint ? 5.2 : 3.4) * boost;
    const ox = this.x, oz = this.z;
    // North is up on the screen, so "up" walks towards smaller z.
    [this.x, this.z] = resolve(this.x + mx * speed * dt, this.z, colliders);
    [this.x, this.z] = resolve(this.x, this.z - my * speed * dt, colliders);
    const moved = Math.hypot(this.x - ox, this.z - oz);
    this.walked += moved;
    if (len > 0.15) {
      this.yaw = Math.atan2(-mx, my);
      // Keep looking the same way on a diagonal until the other direction clearly wins.
      const side = this.facing === 'left' || this.facing === 'right', ax = Math.abs(mx), ay = Math.abs(my);
      const across = side ? ax * 1.25 >= ay : ax > ay * 1.25;
      this.facing = across ? (mx > 0 ? 'right' : 'left') : my > 0 ? 'up' : 'down';
    }
    if (moved > dt * 0.5) { this.phase += moved * 3.2; this.step = 1 + (Math.floor(this.phase) % 2); } else this.step = 0;
  }

  /** Unit vector of the direction the player looks in, on the floor plan. */
  get dir(): [number, number] { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }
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
