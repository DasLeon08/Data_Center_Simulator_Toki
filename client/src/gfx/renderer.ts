// WebGL renderer, camera and scene. Quality levels change resolution and anti-aliasing.
import * as THREE from 'three';
import { effectiveQuality } from '../settings';
import { Building } from './building';
import { LOOK } from './looks';
import { makeTextures, type Textures } from './textures';
import { WorldView } from './view';

export class Gfx {
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(72, 1, 0.05, 90);
  tx: Textures;
  building: Building;
  view: WorldView;
  canvas: HTMLCanvasElement;
  private quality = '';
  private ambient = new THREE.AmbientLight(LOOK.ambient[0], LOOK.ambient[1]);
  private hemi = new THREE.HemisphereLight(LOOK.hemi[0], LOOK.hemi[1], LOOK.hemi[2]);
  private sun = new THREE.DirectionalLight(LOOK.sun[0], LOOK.sun[1]);
  private ambientColor = new THREE.Color(LOOK.ambient[0]);
  private bg = new THREE.Color(LOOK.bg);
  private mood = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.tx = makeTextures();
    this.scene.background = this.bg.clone();
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.scene.add(this.ambient, this.hemi);
    this.sun.position.set(0.5, 1, 0.35);
    this.scene.add(this.sun);
    this.building = new Building(this.tx);
    this.view = new WorldView(this.tx, this.camera);
    this.scene.add(this.building.group, this.view.group);
    this.applyQuality();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  /** Applies the chosen quality. Anti-aliasing is fixed when the renderer is created (needs a reload to change). */
  applyQuality() {
    const q = effectiveQuality();
    if (q === this.quality) return;
    this.quality = q;
    if (!this.renderer) this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: q === 'high', powerPreference: 'high-performance', stencil: false });
    const aniso = q === 'low' ? 1 : q === 'med' ? 2 : 8;
    for (const t of Object.values(this.tx)) for (const x of t instanceof THREE.Texture ? [t] : (Object.values(t) as THREE.Texture[])) { x.anisotropy = aniso; x.needsUpdate = true; }
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const cap = this.quality === 'low' ? 1 : this.quality === 'med' ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    // Narrow phone screens get a slightly wider view.
    this.camera.fov = w / h > 1.9 ? 64 : 72;
    this.camera.updateProjectionMatrix();
  }

  /** Room lighting: 1 normal, 0 emergency light during a power outage. Fades over a moment. */
  setMood(target: number, dt: number) {
    if (Math.abs(target - this.mood) < 0.002) return;
    this.mood += Math.sign(target - this.mood) * Math.min(Math.abs(target - this.mood), dt * 1.5);
    const m = this.mood;
    const mix = (dark: number, bright: number) => dark + (bright - dark) * m;
    this.ambient.intensity = mix(0.42, LOOK.ambient[1]);
    this.ambient.color.setRGB(1, 0.55, 0.5).lerp(this.ambientColor, m);
    this.hemi.intensity = mix(0.25, LOOK.hemi[2]);
    this.sun.intensity = mix(0.15, LOOK.sun[1]);
    this.building.setLights(m);
    (this.scene.background as THREE.Color).copy(this.bg).multiplyScalar(m);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
