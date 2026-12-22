// 分块世界的静态占位与地形网格构建函数（拆出以保持 chunkWorld.ts ≤ 500 行）。
import * as THREE from 'three';
import {
  CASTLE_HEIGHT,
  hillsideCenterX,
  pathElevation,
  ridgeHeight,
  ridgeProfile,
  SHRINE_PLATFORM,
} from '../core/chunks';
import type { LampSpot, RidgeProfile } from '../core/chunks';
import { Builder } from './chunkBuilder';
import { terrainColor } from './terrain';
import { toonMaterial } from './toonStyle';

export function tree(b: Builder, x: number, y: number, z: number, size: number): void {
  b.cyl('bark', 0.16 * size, 0.24 * size, 3.2 * size, 7, x, y + 1.6 * size, z);
  b.cone('leaf', 1.5 * size, 2.8 * size, 8, x, y + 4.1 * size, z);
  b.cone('leaf', 1.15 * size, 2.3 * size, 8, x, y + 5.5 * size, z);
}

/** 石灯笼占位体（hero_lamps 未交付时的回退），位置取自 chunks.lampSpots()。 */
export function lantern(target: Builder, spot: LampSpot): void {
  const { x, y, z, s = 1 } = spot;
  target.box('stoneDark', 0.36 * s, 0.5 * s, 0.36 * s, x, y + 0.25 * s, z);
  target.cyl('stoneDark', 0.1 * s, 0.13 * s, 1.0 * s, 6, x, y + 1.0 * s, z);
  target.box('stoneDark', 0.46 * s, 0.12 * s, 0.46 * s, x, y + 1.56 * s, z);
  target.box('glow', 0.28 * s, 0.3 * s, 0.28 * s, x, y + 1.78 * s, z);
  target.box('stoneDark', 0.5 * s, 0.12 * s, 0.5 * s, x, y + 2.0 * s, z);
  target.cone('stoneDark', 0.34 * s, 0.24 * s, 4, x, y + 2.16 * s, z);
}

export function buildBridge(core: Builder, detail: Builder, stand: Builder): void {
  const water = new THREE.PlaneGeometry(170, 28, 1, 1);
  water.rotateX(-Math.PI / 2);
  water.translate(0, -2.8, -128);
  core.add('water', water);
  core.box('stoneDark', 170, 3.4, 0.7, 0, -1.3, -114.3);
  core.box('stoneDark', 170, 3.4, 0.7, 0, -1.3, -141.7);
  stand.ribbon(
    'path',
    -100,
    -156,
    5.6,
    () => 0,
    (z) => pathElevation(0, z),
    0.02,
    40
  );
  for (const side of [-1, 1]) {
    for (let z = -101; z >= -155; z -= 2) {
      const y = pathElevation(0, z);
      stand.box('stone', 0.28, 0.82, 2.04, side * 2.88, y + 0.38, z);
    }
    for (let z = -102; z >= -154; z -= 4) {
      const y = pathElevation(0, z);
      stand.box('stoneDark', 0.46, 0.96, 0.46, side * 2.9, y + 0.44, z);
      detail.box('glow', 0.22, 0.24, 0.22, side * 2.9, y + 1.08, z);
      detail.box('stoneDark', 0.36, 0.08, 0.36, side * 2.9, y + 1.26, z);
    }
  }
  for (const z of [-116, -128, -140]) {
    const deckY = pathElevation(0, z);
    stand.box('stoneDark', 5.4, deckY + 3.0, 2.4, 0, (deckY - 3.0) / 2 - 0.35, z);
    stand.box('stone', 6.2, 0.5, 2.8, 0, deckY - 0.5, z);
  }
  for (const side of [-1, 1]) {
    for (const z of [-101, -155]) stand.box('stoneDark', 0.7, 3.4, 0.7, side * 3.6, 1.7, z);
  }
}

function torii(core: Builder, baseY: number, z: number, scale: number): void {
  for (const x of [-2.0, 2.0]) {
    core.cyl('vermilion', 0.2 * scale, 0.24 * scale, 4.6 * scale, 10, x * scale, baseY + 2.3 * scale, z);
    core.box('stoneDark', 0.72 * scale, 0.3 * scale, 0.72 * scale, x * scale, baseY + 0.15 * scale, z);
  }
  core.box('vermilion', 5.0 * scale, 0.28 * scale, 0.34 * scale, 0, baseY + 3.85 * scale, z);
  core.box('vermilion', 6.0 * scale, 0.36 * scale, 0.5 * scale, 0, baseY + 4.62 * scale, z);
  core.box('dark', 6.5 * scale, 0.16 * scale, 0.62 * scale, 0, baseY + 4.88 * scale, z);
  core.box('dark', 0.56 * scale, 0.86 * scale, 0.16 * scale, 0, baseY + 4.22 * scale, z);
}

/** 山脊地形网格：带世界 UV 与噪声分区混色；道路下方略下压防 Z-fighting。 */
function buildRidgeTerrain(
  core: Builder,
  kind: 'shrine' | 'hillside',
  zStart: number,
  rows: number,
  detailTex: THREE.CanvasTexture
): void {
  const cols = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    const z = zStart - r * 4;
    const profile: RidgeProfile = ridgeProfile(kind, z);
    for (let c = 0; c < cols; c += 1) {
      const dx = (c - (cols - 1) / 2) * 4;
      const x = profile.centerX + dx;
      const sink = kind === 'hillside' && Math.abs(dx) <= profile.halfWidth + 0.6 ? -0.14 : 0;
      const y = ridgeHeight(profile, dx, c, z) + sink;
      positions.push(x, y, z);
      uvs.push(x / 7.5, z / 7.5);
      const slope = Math.abs(dx) > profile.halfWidth ? profile.slope : 0.08;
      const [cr, cg, cb] = terrainColor(x, y, z, Math.abs(dx), slope);
      colors.push(cr, cg, cb);
    }
  }
  for (let r = 0; r < rows - 1; r += 1) {
    for (let c = 0; c < cols - 1; c += 1) {
      const a = r * cols + c;
      indices.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  }
  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrain.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrain.setIndex(indices);
  terrain.computeVertexNormals();
  const mat = toonMaterial({ name: 'ridge_ground', color: 0xffffff, map: detailTex, vertexColors: true, role: 'leaf' });
  const mesh = new THREE.Mesh(terrain, mat);
  mesh.name = `ridge-${kind}`;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  core.addMesh(mesh);
}

export function buildShrine(core: Builder, stand: Builder, detailTex: THREE.CanvasTexture): void {
  buildRidgeTerrain(core, 'shrine', -156, 15, detailTex);
  stand.box('stone', 6.6, 0.4, 4, 0, -0.2, -158);
  const steps = 18;
  const rise = 6.4 / steps;
  for (let i = 0; i < steps; i += 1) {
    const top = (i + 1) * rise;
    stand.box('stone', 5.7, top, 2.04, 0, top / 2 - 0.02, -160 - (i + 0.5) * 2);
  }
  stand.box('stone', 8.8, 0.6, 14.2, 0, SHRINE_PLATFORM - 0.3, -205.1);
  for (const side of [-1, 1]) {
    for (let z = -160; z >= -196; z -= 4) {
      const y = pathElevation(0, z);
      stand.box('stoneDark', 0.5, 0.9, 3.8, side * 3.05, y + 0.3, z - 1.8);
    }
    stand.box('stoneDark', 0.34, 0.85, 13.8, side * 4.45, SHRINE_PLATFORM + 0.42, -205);
    for (let k = 0; k < 9; k += 1) {
      const z = -162 - 4 * k;
      stand.box('stone', 0.72, 1.4, 0.72, side * 3.65, pathElevation(0, z) + 0.62 - 0.7, z);
    }
  }
  torii(stand, 0.45, -163, 1);
  torii(stand, SHRINE_PLATFORM, -198.5, 0.82);
  const base = SHRINE_PLATFORM;
  stand.box('stoneLight', 5.2, 0.5, 3.8, 0, base + 0.25, -208.4);
  stand.box('wood', 4.2, 2.5, 3.0, 0, base + 1.75, -208.4);
  for (const x of [-1.85, 1.85]) stand.box('vermilion', 0.22, 2.7, 0.22, x, base + 1.85, -206.8);
  stand.box('roof', 5.8, 0.22, 2.5, 0, base + 3.35, -209.4, 0, 0.5);
  stand.box('roof', 5.8, 0.22, 2.5, 0, base + 3.35, -207.4, 0, -0.5);
  stand.box('dark', 6.1, 0.2, 0.3, 0, base + 3.95, -208.4);
  stand.box('wood', 1.0, 0.55, 0.7, 0, base + 0.8, -206.9);
  stand.box('glowSoft', 0.62, 1.5, 0.08, 0, base + 1.65, -206.86);
  for (const x of [-1.4, 1.4]) {
    stand.box('glow', 0.28, 0.42, 0.28, x, base + 2.45, -206.7);
    stand.box('dark', 0.36, 0.08, 0.36, x, base + 2.72, -206.7);
  }
}

export function buildHillside(core: Builder, detail: Builder, detailTex: THREE.CanvasTexture): void {
  buildRidgeTerrain(core, 'hillside', -212, 13, detailTex);
  core.ribbon('path', -212, -260, 4.2, hillsideCenterX, (z) => pathElevation(0, z), 0.08, 36);
  for (let z = -214; z >= -258; z -= 4) {
    const cx = hillsideCenterX(z);
    const side = z % 8 === 0 ? -1 : 1;
    core.box('stoneDark', 0.4, 0.9, 3.9, cx + side * 2.45, pathElevation(0, z) - 0.25, z - 1.8);
  }
  const trees: Array<[number, number, number]> = [
    [-8, -218, 1.1],
    [9, -222, 1.2],
    [-11, -230, 1.3],
    [12, -236, 1.15],
    [-9, -244, 1.25],
    [-9.5, -250, 1.2],
    [-6, -256, 1.1],
    [-7.5, -258, 1.05],
  ];
  for (const [ox, z, size] of trees) tree(detail, hillsideCenterX(z) + ox, pathElevation(0, z) - 1.4, z, size);
  const houses: Array<[number, number, number, number]> = [
    [hillsideCenterX(-226) - 10, pathElevation(0, -226) - 1.1, -226, 0.4],
    [hillsideCenterX(-248) - 11.5, pathElevation(0, -248) - 1.2, -248, 0.35],
  ];
  for (const [x, y, z, ry] of houses) {
    core.box('plaster', 4.4, 3.2, 3.6, x, y + 1.6, z, ry);
    core.box('roof', 5.2, 0.3, 4.4, x, y + 3.4, z, ry);
    const fx = Math.sin(ry);
    const fz = Math.cos(ry);
    const rx = Math.cos(ry);
    const rz = -Math.sin(ry);
    core.box('glow', 1.1, 0.9, 0.08, x + fx * 1.86, y + 1.9, z + fz * 1.86, ry);
    core.box('dark', 0.9, 1.7, 0.1, x + fx * 1.85 + rx * 1.4, y + 0.85, z + fz * 1.85 + rz * 1.4, ry);
  }
}

export function buildCastle(stand: Builder): void {
  const base = CASTLE_HEIGHT;
  stand.box('stone', 18.4, 0.5, 32.4, 0, base - 0.25, -276);
  for (const side of [-1, 1]) {
    stand.box('stoneDark', 0.5, 1.2, 32, side * 9.2, base + 0.6, -276);
    for (const z of [-264, -274, -284]) {
      stand.box('stoneDark', 0.6, 3.0, 0.6, side * 5.4, base + 1.5, z);
      stand.box('glow', 0.34, 0.4, 0.34, side * 5.4, base + 3.15, z);
      stand.box('dark', 0.52, 0.12, 0.52, side * 5.4, base + 3.42, z);
    }
  }
  for (const x of [-3.8, 3.8]) stand.box('stoneDark', 1.0, 4.0, 1.0, x, base + 2.0, -260.4);
  stand.box('stoneDark', 8.8, 0.9, 1.1, 0, base + 4.2, -260.4);
  stand.box('stone', 24, 1.4, 16, 0, base + 0.7, -300);
  stand.box('stone', 22, 13, 14, 0, base + 7.9, -299);
  for (const x of [-11.2, 11.2]) {
    for (const z of [-294, -304]) {
      stand.cyl('stone', 2.5, 2.7, 20, 12, x, base + 10, z);
      stand.cone('roof', 3.1, 5.6, 12, x, base + 22.8, z);
      stand.box('glow', 0.5, 0.9, 0.1, x, base + 16.5, z + 2.52);
      stand.box('glow', 0.5, 0.9, 0.1, x, base + 12.5, z + 2.55);
    }
  }
  stand.box('stone', 6.4, 20, 6.4, 0, base + 11.4, -304);
  stand.cone('roof', 4.8, 7.2, 4, 0, base + 25, -304);
  stand.box('glow', 0.8, 1.2, 0.1, 0, base + 19.5, -300.75);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      if ((row === 0 && col === 3) || (row * 3 + col) % 7 === 5) continue;
      const x = -7.8 + col * 2.6;
      const y = base + 4.6 + row * 3.4;
      stand.box((row + col) % 3 === 0 ? 'glowSoft' : 'glow', 1.05, 1.65, 0.12, x, y, -291.9);
      stand.box('dark', 1.3, 1.9, 0.08, x, y, -291.96);
      stand.box('dark', 0.08, 1.65, 0.1, x, y, -291.83);
      stand.box('dark', 1.05, 0.08, 0.1, x, y, -291.83);
    }
  }
  stand.box('dark', 3.0, 4.6, 0.3, 0, base + 2.9, -291.7);
  stand.box('glow', 2.0, 3.2, 0.12, 0, base + 2.6, -291.54);
  stand.box('stoneDark', 4.2, 0.4, 2.6, 0, base + 0.2, -290.6);
  for (const x of [-2.2, 2.2]) {
    stand.box('glow', 0.42, 0.62, 0.42, x, base + 3.3, -291.3);
    stand.box('dark', 0.56, 0.1, 0.56, x, base + 3.68, -291.3);
  }
  for (let x = -10.2; x <= 10.2; x += 2.4) stand.box('stone', 1.3, 0.8, 0.4, x, base + 14.9, -292.1);
  for (const x of [-7, 7]) stand.box('stoneDark', 1.2, 4.5, 1.2, x, base + 16.4, -301);
}
