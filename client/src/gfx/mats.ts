// How surfaces are shaded. The level is chosen once when the game starts (see renderer.ts):
// low keeps the simple shading, medium adds reflections of the room, high adds fine relief on top.
import * as THREE from 'three';

export const tier = {
  /** Physically based surfaces that reflect the room. */
  pbr: false,
  /** Relief from height pictures (normal maps). */
  relief: false,
  /** Small extras that cost fill rate: the glow around status lights. */
  fx: false,
};

export interface Surf {
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  /** Picture of how much room light reaches the surface; uses the second set of texture coordinates. */
  aoMap?: THREE.Texture | null;
  color?: number;
  /** 0 mirror-smooth … 1 dull. */
  rough?: number;
  /** 0 paint or plastic … 1 bare metal. */
  metal?: number;
  vertexColors?: boolean;
  transparent?: boolean;
  opacity?: number;
}

/** A lit surface in the shading of the current level. */
export function surf(o: Surf): THREE.Material {
  const base = { map: o.map ?? null, aoMap: o.aoMap ?? null, color: o.color ?? 0xffffff, vertexColors: !!o.vertexColors, transparent: !!o.transparent, opacity: o.opacity ?? 1 };
  if (!tier.pbr) return new THREE.MeshLambertMaterial(base);
  return new THREE.MeshStandardMaterial({ ...base, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, normalMap: tier.relief ? o.normalMap ?? null : null });
}

/** Something that shines by itself: screens, signs, lamps. Stays as bright as painted. */
export function lit(o: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
}
