// The surroundings that shiny surfaces reflect and that light the scene softly from all sides: a plain room with
// rows of ceiling lamps, drawn once at start-up. No picture file is needed.
import * as THREE from 'three';

export function roomEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const flat = (color: number, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.BackSide });
  // Walls are brighter towards the ceiling, as the lamps shine on them from above. The floor is kept bright:
  // it stands for the light that bounces back up, without which ceilings and undersides would turn black.
  const c = document.createElement('canvas');
  c.width = 4; c.height = 64;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#bdbdbd'); gr.addColorStop(0.55, '#929292'); gr.addColorStop(1, '#666666');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  const wallTex = new THREE.CanvasTexture(c);
  wallTex.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide });
  const room = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 14), [wall, wall, flat(0x626262), flat(0x8e8e8e), wall, wall]);
  room.position.y = 0.1;
  scene.add(room);
  // Lamps much brighter than white: they are what gives metal its highlights.
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(14) });
  const panel = new THREE.PlaneGeometry(1.2, 0.3).rotateX(Math.PI / 2);
  for (let i = -1.5; i <= 1.5; i++) for (let j = -1.5; j <= 1.5; j++) {
    const m = new THREE.Mesh(panel, lamp);
    m.position.set(i * 3.4, 1.58, j * 3.4);
    scene.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.03, 0.1, 50);
  pmrem.dispose();
  room.geometry.dispose(); panel.dispose(); wallTex.dispose();
  return target.texture;
}
