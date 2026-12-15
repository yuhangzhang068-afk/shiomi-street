// 雨的视觉：相机周围的线段雨滴（LineSegments），强度由 0..1 插值控制透明度与可见性。
import * as THREE from 'three';

export interface RainField {
  mesh: THREE.LineSegments;
  setStrength(value: number): void;
  update(dt: number, camera: THREE.Camera): void;
}

const DROPS = 900;
const TOP = 14;
const SPEED = 15;

export function createRain(scene: THREE.Scene): RainField {
  const positions = new Float32Array(DROPS * 2 * 3);
  for (let i = 0; i < DROPS; i++) {
    const x = (Math.random() - 0.5) * 26;
    const y = Math.random() * TOP;
    const z = (Math.random() - 0.5) * 26;
    positions[i * 6] = x;
    positions[i * 6 + 1] = y;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x + 0.04;
    positions[i * 6 + 4] = y - 0.55;
    positions[i * 6 + 5] = z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({ color: 0xbcd6ea, transparent: true, opacity: 0, depthWrite: false });
  const mesh = new THREE.LineSegments(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  function setStrength(value: number): void {
    material.opacity = Math.max(0, Math.min(1, value)) * 0.55;
    mesh.visible = value > 0.02;
  }

  function update(dt: number, camera: THREE.Camera): void {
    if (!mesh.visible) return;
    mesh.position.set(camera.position.x, 0, camera.position.z);
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const fall = Math.min(0.1, dt) * SPEED;
    for (let i = 0; i < DROPS; i++) {
      let y = arr[i * 6 + 1] - fall;
      let y2 = arr[i * 6 + 4] - fall;
      if (y < 0) {
        y += TOP;
        y2 += TOP;
      }
      arr[i * 6 + 1] = y;
      arr[i * 6 + 4] = y2;
    }
    attr.needsUpdate = true;
  }

  return { mesh, setStrength, update };
}
