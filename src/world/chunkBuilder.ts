// 分块世界的材质表与合并几何构建器（拆出以保持 chunkWorld.ts ≤ 500 行）；材质统一走日漫风 toonStyle。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD_PALETTE } from './toonPalette';
import { toonMaterial } from './toonStyle';
import type { ToonRole } from './toonStyle';

// 占位体与世界地形共用一套卡通材质：基色取自世界色板（06 号 §3），三阶渐变与边缘光由 toonStyle 统一给出。
const lit = (
  color: string,
  role: ToonRole,
  extra: { side?: THREE.Side; transparent?: boolean; opacity?: number } = {}
): THREE.MeshToonMaterial => toonMaterial({ color, role, ...extra });

export const MAT = {
  stone: lit(WORLD_PALETTE.stoneLight, 'stone'),
  stoneDark: lit('#8C89A8', 'stone'),
  stoneLight: lit('#D4D0E0', 'stone'),
  wood: lit(WORLD_PALETTE.wood, 'wood'),
  vermilion: lit(WORLD_PALETTE.vermilion, 'paint'),
  roof: lit(WORLD_PALETTE.tile, 'roof'),
  plaster: lit('#E6DCC8', 'plaster'),
  water: lit(WORLD_PALETTE.water, 'water', { transparent: true, opacity: 0.86 }),
  grass: lit('#5E7A4E', 'leaf'),
  path: lit('#A8A4B8', 'paving', { side: THREE.DoubleSide }),
  bark: lit('#6B4A3E', 'wood'),
  leaf: lit('#4F6A48', 'leaf'),
  glow: new THREE.MeshBasicMaterial({ color: WORLD_PALETTE.lamp, toneMapped: false }),
  glowSoft: new THREE.MeshBasicMaterial({ color: WORLD_PALETTE.lampSoft, toneMapped: false }),
  dark: lit('#35335F', 'stone'),
};

export type MatKey = keyof typeof MAT;

export class Builder {
  private readonly buckets = new Map<MatKey, THREE.BufferGeometry[]>();
  private readonly custom: THREE.Mesh[] = [];

  add(key: MatKey, geometry: THREE.BufferGeometry): void {
    const list = this.buckets.get(key) ?? [];
    list.push(geometry);
    this.buckets.set(key, list);
  }

  addMesh(mesh: THREE.Mesh): void {
    this.custom.push(mesh);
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

  finish(group: THREE.Group, fade?: { value: number }, fadeInv?: { value: number }): void {
    for (const m of this.custom) {
      if (fade && m.material instanceof THREE.MeshToonMaterial) {
        const cloned = m.material.clone();
        cloned.onBeforeCompile = m.material.onBeforeCompile;
        cloned.userData.fade = fade;
        cloned.userData.fadeInv = fadeInv ?? { value: 0 };
        m.material = cloned;
      }
      group.add(m);
    }
    this.custom.length = 0;
    for (const [key, list] of this.buckets) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      let mat: THREE.Material = MAT[key];
      if (fade && key !== 'glow' && key !== 'glowSoft') {
        const cloned = (MAT[key] as THREE.MeshToonMaterial).clone();
        const roleMat = MAT[key] as THREE.MeshToonMaterial;
        cloned.onBeforeCompile = (sh, r) => {
          roleMat.onBeforeCompile?.(sh, r);
          sh.uniforms.uFade = fade;
          sh.uniforms.uFadeInv = fadeInv ?? { value: 0 };
        };
        cloned.customProgramCacheKey = () => 'shiomi-toon';
        mat = cloned;
      }
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = `chunk-${key}`;
      // 地形与占位体接收英雄资产投下的阴影；自发光的灯不参与
      mesh.receiveShadow = key !== 'glow' && key !== 'glowSoft';
      mesh.castShadow = false;
      group.add(mesh);
    }
    this.buckets.clear();
  }
}
