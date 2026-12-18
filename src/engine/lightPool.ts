// 街灯点光源池：只把 4 盏动态点光挪到离相机最近的灯位，避免每盏灯都占一个光源。
import * as THREE from 'three';

type Fixture = readonly [number, number, number];

export interface LightPool {
  update(camera: THREE.Camera): void;
}

export function createLightPool(scene: THREE.Scene, fixtures: ReadonlyArray<Fixture>): LightPool {
  const lamps = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight(0xffcf97, 14, 8, 2);
    scene.add(light);
    return light;
  });
  const centre = new THREE.Vector3(1e4, 0, 0);
  function update(camera: THREE.Camera): void {
    if (centre.distanceToSquared(camera.position) < 0.9) return;
    centre.copy(camera.position);
    const distance = (f: Fixture): number => (f[0] - camera.position.x) ** 2 + (f[2] - camera.position.z) ** 2;
    const ordered = fixtures.slice().sort((a, b) => distance(a) - distance(b));
    lamps.forEach((lamp, i) => {
      const p = ordered[i];
      if (p) lamp.position.set(p[0], p[1], p[2]);
    });
  }
  return { update };
}
