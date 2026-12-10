// WebGL renderer, camera and scene. Quality levels change resolution and anti-aliasing.
import * as THREE from 'three';
import { effectiveQuality } from '../settings';
import { Building } from './building';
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

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.tx = makeTextures();
    this.scene.background = new THREE.Color(0x0a0f18);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    this.scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x6b7280, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(0.5, 1, 0.35);
    this.scene.add(sun);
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

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
