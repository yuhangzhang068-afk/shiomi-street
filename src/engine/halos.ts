// 窗灯与路灯的暖色光晕（面向相机的加色平面，实例化绘制）。
import * as THREE from 'three';

export type WarmPoint = readonly [x: number, y: number, z: number, s: number];

export interface Halos {
  mesh: THREE.InstancedMesh;
  material: THREE.MeshBasicMaterial;
  aim(camera: THREE.Camera, points: ReadonlyArray<WarmPoint>): void;
}

export function createHalos(count: number): Halos {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('2D canvas context unavailable');
  const a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  a.addColorStop(0, 'rgba(255,211,148,.73)');
  a.addColorStop(0.08, 'rgba(255,179,106,.42)');
  a.addColorStop(0.31, 'rgba(255,164,89,.11)');
  a.addColorStop(1, 'rgba(255,152,65,0)');
  g.fillStyle = a;
  g.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(canvas);
  const material = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(), material, count);
  halos.frustumCulled = false;
  halos.renderOrder = 2;
  const dummy = new THREE.Object3D();
  return {
    mesh: halos,
    material,
    aim(camera, points) {
      points.forEach(([x, y, z, s], i) => {
        dummy.position.set(x, y, z);
        dummy.quaternion.copy(camera.quaternion);
        dummy.scale.setScalar(s * 3.7);
        dummy.updateMatrix();
        halos.setMatrixAt(i, dummy.matrix);
      });
      halos.instanceMatrix.needsUpdate = true;
    },
  };
}
