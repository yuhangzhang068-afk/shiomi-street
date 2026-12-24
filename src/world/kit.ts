// 世界生成基础：实例化合批、碰撞盒登记、文字图集与招牌绘制。
// 局部坐标：+Z 朝向街道。静态物件按街段与材质合批。
import * as THREE from 'three';
import type { Rect } from '../core/types';
import { nightAmount, surface, isBoardColor } from './materials';
import type { SurfaceType } from './materials';
import { rand, range } from './random';

export { nightAmount };
export { rand, range, pick } from './random';

export type ShapeKind = 'box' | 'cyl' | 'round' | 'pot' | 'shade' | 'ball' | 'leaf' | 'card' | 'wheel' | 'sprig';

export const colliders: Rect[] = [];
export const glowMaterials: THREE.Material[] = [];

const distances: Array<{
  mesh: THREE.InstancedMesh;
  far?: THREE.InstancedMesh;
  z: number;
  range: number;
  on: boolean;
}> = [];
let batches = new Map<string, Batch>();
let labelBatches = new Map<string, LabelBatch>();
const pages: Page[] = [];
const cache = new Map<string, Region>();

interface Batch {
  kind: ShapeKind;
  type: SurfaceType;
  zone: number;
  fine: boolean;
  matrices: THREE.Matrix4[];
  colors: string[];
}

interface LabelBatch {
  page: Page;
  pos: number[];
  uv: number[];
}

interface Page {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  row: number;
  id: number;
  mat: THREE.MeshBasicMaterial;
}

export interface Region {
  p: Page;
  u: number;
  v: number;
  U: number;
  V: number;
}

const frame = new THREE.Matrix4();
export function basis(x = 0, z = 0, yaw = 0): void {
  frame.makeRotationY(yaw);
  frame.setPosition(x, 0, z);
}

function canopySprig(): THREE.BufferGeometry {
  const pos: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < 35; i++) {
    const a = range(0, Math.PI * 2);
    const r = Math.sqrt(rand()) * 0.49;
    const middle = new THREE.Vector3(Math.cos(a) * r, range(-0.24, 0.24) + 0.1 * (1 - r), Math.sin(a) * r);
    const length = range(0.1, 0.22);
    const width = length * range(0.25, 0.37);
    const axis = new THREE.Vector3(Math.cos(a) * length, range(-0.11, 0.1), Math.sin(a) * length);
    const across = new THREE.Vector3(-Math.sin(a) * width, range(-0.025, 0.025), Math.cos(a) * width);
    const base = pos.length / 3;
    const c = range(0.78, 1.04);
    for (const [u, v, lift, shade] of [
      [-1, 0, 0, 0.85],
      [0, -1, 0, 0.89],
      [0, 0, 0.018, 1.03],
      [0, 1, 0, 1],
      [1, 0, -0.018, 0.94],
    ] as const) {
      const p = middle.clone().addScaledVector(axis, u).addScaledVector(across, v);
      pos.push(p.x, p.y + lift, p.z);
      colors.push(c * shade, c * shade, c * shade * 0.94);
    }
    for (const j of [0, 2, 1, 0, 3, 2, 2, 4, 1, 2, 3, 4] as const) indices.push(base + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const shape: Record<ShapeKind, THREE.BufferGeometry> = {
  box: new THREE.BoxGeometry(),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  round: new THREE.CylinderGeometry(0.5, 0.5, 1, 32),
  pot: new THREE.CylinderGeometry(0.5, 0.37, 1, 12),
  shade: new THREE.CylinderGeometry(0.16, 0.5, 1, 16),
  ball: new THREE.SphereGeometry(0.5, 12, 8),
  leaf: new THREE.IcosahedronGeometry(0.5, 0),
  card: new THREE.PlaneGeometry(),
  wheel: new THREE.TorusGeometry(0.47, 0.035, 6, 28),
  sprig: canopySprig(),
};

const transform = new THREE.Object3D();

function instance(
  kind: ShapeKind,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  type: SurfaceType = 'matte',
  rx = 0,
  ry = 0,
  rz = 0
): void {
  let surfaceType = type;
  if (surfaceType === 'matte' && isBoardColor(color)) surfaceType = 'wood';
  transform.position.set(x, y, z);
  transform.rotation.set(rx, ry, rz);
  transform.scale.set(w, h, d);
  transform.updateMatrix();
  const m = new THREE.Matrix4().multiplyMatrices(frame, transform.matrix);
  const zone = Math.floor(m.elements[14]! / 36);
  const fine = Math.max(w, h, d) < 0.72 && surfaceType !== 'lit';
  const key = [kind, surfaceType, zone, fine].join('/');
  let b = batches.get(key);
  if (!b) {
    b = { kind, type: surfaceType, zone, fine, matrices: [], colors: [] };
    batches.set(key, b);
  }
  b.matrices.push(m);
  b.colors.push(color);
}

export const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  t: SurfaceType = 'matte',
  rx = 0,
  ry = 0,
  rz = 0
): void => instance('box', x, y, z, w, h, d, c, t, rx, ry, rz);
export const cyl = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  t: SurfaceType = 'matte',
  rx = 0,
  ry = 0,
  rz = 0
): void => instance('cyl', x, y, z, w, h, d, c, t, rx, ry, rz);
export const form = (
  kind: ShapeKind,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  t: SurfaceType = 'matte',
  rx = 0,
  ry = 0,
  rz = 0
): void => instance(kind, x, y, z, w, h, d, c, t, rx, ry, rz);

export function rod(
  a: readonly number[],
  b: readonly number[],
  r: number,
  color: string,
  type: SurfaceType = 'metal'
): void {
  const from = new THREE.Vector3(a[0], a[1], a[2]);
  const to = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = to.clone().sub(from);
  const rot = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
  );
  const p = from.lerp(to, 0.5);
  cyl(p.x, p.y, p.z, 2 * r, dir.length(), 2 * r, color, type, rot.x, rot.y, rot.z);
}

export function block(x: number, z: number, w: number, d: number): void {
  const a = new THREE.Vector3(x - w / 2, 0, z - d / 2).applyMatrix4(frame);
  const b = new THREE.Vector3(x + w / 2, 0, z + d / 2).applyMatrix4(frame);
  const absX = Math.abs((a.x + b.x) / 2);
  if (w < 6 && d < 3 && absX > 4.9) {
    const y = absX > 9.35 ? 0.193 : 0.111;
    instance('card', x, y, z, w + 1.05, d + 1.05, 1, '#ffffff', 'contact', -Math.PI / 2);
  }
  colliders.push([Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)]);
}

function newPage(): Page {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  const tx = new THREE.CanvasTexture(canvas);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide });
  const p: Page = { canvas, ctx, x: 2, y: 2, row: 0, id: pages.length, mat };
  pages.push(p);
  return p;
}

export type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;

export function graphic(key: string, w: number, h: number, paint: Painter): Region {
  const hit = cache.get(key);
  if (hit) return hit;
  let p = pages.at(-1) ?? newPage();
  if (p.x + w + 4 > 2048) {
    p.x = 2;
    p.y += p.row + 4;
    p.row = 0;
  }
  if (p.y + h + 4 > 2048) p = newPage();
  p.ctx.save();
  p.ctx.translate(p.x, p.y);
  p.ctx.beginPath();
  p.ctx.rect(0, 0, w, h);
  p.ctx.clip();
  paint(p.ctx, w, h);
  p.ctx.restore();
  const region: Region = {
    p,
    u: (p.x + 0.5) / 2048,
    v: 1 - (p.y + h - 0.5) / 2048,
    U: (p.x + w - 0.5) / 2048,
    V: 1 - (p.y + 0.5) / 2048,
  };
  p.x += w + 4;
  p.row = Math.max(p.row, h);
  cache.set(key, region);
  return region;
}

export function panel(x: number, y: number, z: number, w: number, h: number, region: Region, yaw = 0, tilt = 0): void {
  const mat = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ'));
  mat.setPosition(x, y, z);
  mat.premultiply(frame);
  const zone = Math.floor(mat.elements[14]! / 40);
  const key = region.p.id + '/' + zone;
  let b = labelBatches.get(key);
  if (!b) {
    b = { page: region.p, pos: [], uv: [] };
    labelBatches.set(key, b);
  }
  for (const [a, c] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
  ] as const) {
    const q = new THREE.Vector3((a - 0.5) * w, (c - 0.5) * h, 0).applyMatrix4(mat);
    b.pos.push(q.x, q.y, q.z);
    b.uv.push(a ? region.U : region.u, c ? region.V : region.v);
  }
}

const serif = 'Georgia, "Songti SC", "Noto Serif CJK SC", serif';
const sans = 'Arial, "PingFang SC", sans-serif';

export function sign(title: string, sub: string, bg: string, ink: string, style = 0): Region {
  const vertical = style === 3;
  const w = vertical ? 140 : 640;
  const h = vertical ? 512 : 170;
  return graphic([title, sub, bg, ink, style].join('|'), w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (style === 1 || vertical) {
      g.lineWidth = 2;
      g.strokeRect(7, 7, w - 14, h - 14);
    }
    if (vertical) {
      const chars = [...title];
      g.font = 'bold ' + Math.min(96, 355 / chars.length) + 'px ' + serif;
      chars.forEach((s, i) => g.fillText(s, w / 2, 48 + ((i + 0.5) * (h - 105)) / chars.length));
      g.font = 'bold 13px Arial';
      g.fillText(sub, w / 2, h - 22, w - 16);
      return;
    }
    g.font = (style === 2 ? '700 ' : '500 ') + (sub ? 79 : 91) + 'px ' + (style === 2 ? sans : serif);
    g.fillText(title, w / 2, sub ? 70 : 88, w - 45);
    if (sub) {
      g.font = '600 19px ' + sans;
      g.fillText(sub.split('').join(' '), w / 2, 128, w - 50);
    }
  });
}

/**
 * 把 build 里登记的实例与文字面板单独烘焙成一个 Group（不进主街道合批与 LOD），
 * 供英雄资产加载后整组隐藏。文字图集页仍与全街共享。
 */
export function captureGroup(build: () => void): THREE.Group {
  const outer = { batches, labelBatches };
  batches = new Map();
  labelBatches = new Map();
  build();
  const group = new THREE.Group();
  flushInto(group, false);
  ({ batches, labelBatches } = outer);
  return group;
}

function flushInto(target: THREE.Object3D, lod: boolean): void {
  for (const b of batches.values()) {
    const mesh = new THREE.InstancedMesh(shape[b.kind], surface[b.type], b.matrices.length);
    b.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new THREE.Color(b.colors[i]));
    });
    mesh.castShadow = !b.fine && !['lit', 'contact', 'foliage', 'canopy'].includes(b.type);
    mesh.receiveShadow = b.type !== 'lit' && b.type !== 'contact';
    mesh.computeBoundingSphere();
    target.add(mesh);
    if (b.kind === 'sprig') {
      const far = new THREE.InstancedMesh(shape.leaf, surface.leaf, Math.ceil(b.matrices.length / 3));
      let n = 0;
      for (let i = 0; i < b.matrices.length; i += 3) {
        far.setMatrixAt(n, b.matrices[i]!);
        far.setColorAt(n++, new THREE.Color(b.colors[i]).multiplyScalar(0.75));
      }
      far.computeBoundingSphere();
      target.add(far);
      if (lod) distances.push({ mesh, far, z: b.zone * 36 + 18, range: 60, on: true });
    } else if (b.fine && lod) distances.push({ mesh, z: b.zone * 36 + 18, range: 78, on: true });
  }
  for (const b of labelBatches.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    target.add(new THREE.Mesh(geo, b.page.mat));
  }
}

export function finish(scene: THREE.Scene): void {
  flushInto(scene, true);
  for (const p of pages) {
    glowMaterials.push(p.mat);
  }
  batches.clear();
  labelBatches.clear();
  cache.clear();
}

export function updateDetail(z: number): void {
  for (const b of distances) {
    const d = Math.abs(z - b.z);
    // 18% 滞回区间：进入 <= range，退出 > range * 1.18，避免临界点来回切换闪烁。
    b.on = b.on ? d <= b.range * 1.18 : d <= b.range;
    b.mesh.visible = b.on;
    if (b.far) b.far.visible = !b.on;
  }
}
