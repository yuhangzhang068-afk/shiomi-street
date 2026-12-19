// 分块世界的材质表与合并几何构建器（拆出以保持 chunkWorld.ts ≤ 500 行）。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const MAT = {
  stone: new THREE.MeshStandardMaterial({ color: 0x8b8478, roughness: 0.95 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x5b5750, roughness: 0.95 }),
  stoneLight: new THREE.MeshStandardMaterial({ color: 0xb6ae9d, roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4a35, roughness: 0.85 }),
  vermilion: new THREE.MeshStandardMaterial({ color: 0xb23c2a, roughness: 0.72 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x343b45, roughness: 0.82, metalness: 0.08 }),
  plaster: new THREE.MeshStandardMaterial({ color: 0xd6ccb6, roughness: 0.92 }),
  water: new THREE.MeshStandardMaterial({
    color: 0x16323c,
    roughness: 0.12,
    metalness: 0.55,
    transparent: true,
    opacity: 0.86,
  }),
  grass: new THREE.MeshStandardMaterial({ color: 0x4c5b40, roughness: 1 }),
  path: new THREE.MeshStandardMaterial({ color: 0x8c8778, roughness: 0.95, side: THREE.DoubleSide }),
  bark: new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.95 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f5138, roughness: 0.95 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xffb45e, toneMapped: false }),
  glowSoft: new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false }),
  dark: new THREE.MeshStandardMaterial({ color: 0x23282c, roughness: 0.9 }),
};

export type MatKey = keyof typeof MAT;

export class Builder {
  private readonly buckets = new Map<MatKey, THREE.BufferGeometry[]>();

  add(key: MatKey, geometry: THREE.BufferGeometry): void {
    const list = this.buckets.get(key) ?? [];
    list.push(geometry);
    this.buckets.set(key, list);
  }

  box(key: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0): void {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    g.applyMatrix4(m);
    this.add(key, g);
  }

  cyl(key: MatKey, rTop: number, rBottom: number, h: number, seg: number, x: number, y: number, z: number): void {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg);
    g.translate(x, y, z);
    this.add(key, g);
  }

  cone(key: MatKey, radius: number, h: number, seg: number, x: number, y: number, z: number): void {
    const g = new THREE.ConeGeometry(radius, h, seg);
    g.translate(x, y, z);
    this.add(key, g);
  }

  ribbon(
    key: MatKey,
    zStart: number,
    zEnd: number,
    width: number,
    centerX: (z: number) => number,
    elev: (z: number) => number,
    yOffset: number,
    steps = 32
  ): void {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const z = zStart + (zEnd - zStart) * t;
      const cx = centerX(z);
      const y = elev(z) + yOffset;
      positions.push(cx - width / 2, y, z, cx + width / 2, y, z);
      uvs.push(0, t * 12, 1, t * 12);
      if (i < steps) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    this.add(key, g);
  }

  finish(group: THREE.Group): void {
    for (const [key, list] of this.buckets) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, MAT[key]);
      mesh.name = `chunk-${key}`;
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      group.add(mesh);
    }
    this.buckets.clear();
  }
}
