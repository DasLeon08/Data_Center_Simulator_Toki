// WebGL renderer, camera and scene. The quality level decides how surfaces are shaded and how many pixels are drawn.
import * as THREE from 'three';
import { effectiveQuality, settings } from '../settings';
import { Building } from './building';
import { roomEnvironment } from './env';
import { LOOK } from './looks';
import { tier } from './mats';
import { makeTextures, type Textures } from './textures';
import { WorldView } from './view';

export class Gfx {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(72, 1, 0.05, 90);
  tx!: Textures;
  building!: Building;
  view!: WorldView;
  canvas: HTMLCanvasElement;
  /** Counts how often the world's meshes were built anew. Whoever feeds them with the game state has to do so again. */
  gen = 0;
  /** How long painting the textures took, for the debug read-out. */
  paintMs = 0;
  private quality = '';
  /** What the current meshes and textures were built for. */
  private built = '';
  private painted = { relief: false, half: false };
  private env: THREE.Texture | null = null;
  /** Whether the device can draw the room reflections at all (they need a renderable half-float texture). */
  private canReflect: boolean;
  private ambient = new THREE.AmbientLight(LOOK.ambient[0], LOOK.ambient[1]);
  private hemi = new THREE.HemisphereLight(LOOK.hemi[0], LOOK.hemi[1], LOOK.hemi[2]);
  private sun = new THREE.DirectionalLight(LOOK.sun[0], LOOK.sun[1]);
  private ambientColor = new THREE.Color(LOOK.ambient[0]);
  private bg = new THREE.Color(LOOK.bg);
  /** Light strengths at full brightness: ambient, hemisphere, sun, room light. */
  private full: [number, number, number, number] = [LOOK.ambient[1], LOOK.hemi[2], LOOK.sun[1], 0];
  private mood = 1;
  // Automatic quality: share of the pixels that is drawn, whether the simple shading was forced, and the state of the frame-rate watch.
  private scale = 1;
  private plain = false;
  private pace = { t: 0, n: 0, warm: 2, probe: 0, undo: null as null | (() => void), off: false };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    // Anti-aliasing is the one thing that is fixed when the page loads.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: effectiveQuality() === 'high', powerPreference: 'high-performance', stencil: false });
    const ext = this.renderer.extensions;
    this.canReflect = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
    this.scene.background = this.bg.clone();
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.scene.add(this.ambient, this.hemi);
    this.sun.position.set(0.5, 1, 0.35);
    this.scene.add(this.sun);
    this.applyQuality();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  /** Applies the chosen quality at once (all but anti-aliasing) and lets the automatic level start afresh. */
  applyQuality() {
    const q = (this.quality = effectiveQuality());
    this.scale = 1; this.plain = false;
    this.pace = { t: 0, n: 0, warm: 2, probe: 0, undo: null, off: false };
    this.build();
    const aniso = q === 'low' ? 1 : q === 'med' ? 2 : 8;
    const all = Object.values(this.tx).flatMap((t) => (t instanceof THREE.Texture ? [t] : (Object.values(t) as (THREE.Texture | undefined)[])));
    for (const x of all) if (x && x.anisotropy !== aniso) { x.anisotropy = aniso; x.needsUpdate = true; }
    this.resize();
  }

  /**
   * Builds textures, materials and meshes for the current level, if they are not built for it already:
   * low – simple shading, large textures at half size; medium – simple shading, full textures, glowing lights;
   * high – surfaces reflect the room and show fine relief.
   */
  private build() {
    const q = this.quality;
    const pbr = q === 'high' && this.canReflect && !this.plain, half = q === 'low';
    const sig = `${pbr}|${q !== 'low'}|${half}`;
    if (sig === this.built) return;
    this.built = sig;
    tier.pbr = pbr; tier.relief = pbr; tier.fx = q !== 'low';
    const old = this.view ? { view: this.view, building: this.building } : null;
    if (old) this.scene.remove(old.building.group, old.view.group);
    // Paint the textures again only if something is missing: half or full size, or the relief.
    if (!this.tx || this.painted.half !== half || (pbr && !this.painted.relief)) {
      if (this.tx) for (const t of Object.values(this.tx)) for (const x of t instanceof THREE.Texture ? [t] : (Object.values(t) as (THREE.Texture | undefined)[])) x?.dispose();
      const t0 = performance.now();
      this.tx = makeTextures({ relief: pbr, half });
      this.paintMs = Math.round(performance.now() - t0);
      this.painted = { relief: pbr, half };
    }
    if (pbr) this.env ??= roomEnvironment(this.renderer);
    this.scene.environment = pbr ? this.env : null;
    this.renderer.toneMapping = pbr ? THREE.NeutralToneMapping : THREE.NoToneMapping;
    this.renderer.toneMappingExposure = pbr ? LOOK.pbr.exposure : 1;
    this.full = pbr ? [LOOK.pbr.ambient, LOOK.pbr.hemi, LOOK.pbr.sun, LOOK.pbr.env] : [LOOK.ambient[1], LOOK.hemi[2], LOOK.sun[1], 0];
    this.building = new Building(this.tx);
    this.view = new WorldView(this.tx, this.camera);
    if (old) {
      // Keep what the game set once and does not repeat every frame.
      this.building.colliders = old.building.colliders;
      this.view.setGuide(old.view.guidePos);
      old.view.dispose(); old.building.dispose();
    }
    this.scene.add(this.building.group, this.view.group);
    this.light();
    this.gen++;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const cap = this.quality === 'low' ? 1 : this.quality === 'med' ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap) * this.scale);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    // Narrow phone screens get a slightly wider view.
    this.camera.fov = w / h > 1.9 ? 64 : 72;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Automatic quality watches the frame rate. When frames come slowly it first gives up the reflecting surfaces and then
   * draws fewer pixels – but keeps each step only if the picture really got smoother, because a frame rate that the
   * device caps (battery saver) does not react to it. `dt` is the real time since the last frame, in seconds.
   */
  watch(dt: number) {
    const p = this.pace;
    if (settings.quality !== 'auto' || p.off) return;
    // A gap of a second or more means the tab was in the background: measure again.
    if (dt > 1) { p.t = 0; p.n = 0; return; }
    p.t += dt; p.n++;
    if (p.t < 1.5) return;
    const fps = p.n / p.t;
    p.t = 0; p.n = 0;
    // The first seconds, and the moment after a change, are slow anyway while the browser prepares the shaders.
    if (p.warm > 0) { p.warm--; return; }
    if (p.probe > 0) {
      if (fps < p.probe * 1.12) { p.undo?.(); p.off = true; return; }
      p.probe = 0;
    }
    // The reflections go first, and early: without them the picture stays sharp.
    if (fps >= (tier.pbr ? 48 : 42)) return;
    if (tier.pbr) {
      p.undo = () => { this.plain = false; this.build(); };
      this.plain = true; this.build();
    } else if (this.scale > 0.55) {
      const before = this.scale;
      p.undo = () => { this.scale = before; this.resize(); };
      this.scale *= 0.8; this.resize();
    } else return;
    p.probe = fps; p.warm = 1;
  }

  /** Room lighting: 1 normal, 0 emergency light during a power outage. Fades over a moment. */
  setMood(target: number, dt: number) {
    if (Math.abs(target - this.mood) < 0.002) return;
    this.mood += Math.sign(target - this.mood) * Math.min(Math.abs(target - this.mood), dt * 1.5);
    this.light();
  }

  private light() {
    const m = this.mood, [amb, hemi, sun, env] = this.full;
    const mix = (dark: number, bright: number) => dark + (bright - dark) * m;
    this.ambient.intensity = mix(Math.min(amb, 0.42), amb);
    this.ambient.color.setRGB(1, 0.55, 0.5).lerp(this.ambientColor, m);
    this.hemi.intensity = mix(hemi * 0.25, hemi);
    this.sun.intensity = mix(sun * 0.19, sun);
    this.scene.environmentIntensity = mix(env * 0.12, env);
    this.building.setLights(m);
    (this.scene.background as THREE.Color).copy(this.bg).multiplyScalar(m);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
