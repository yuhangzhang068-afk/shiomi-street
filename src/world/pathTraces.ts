// 路径上的生活痕迹：桥栏顶、桥北头与古堡庭院里“刚刚还有人”的小物件。没有任何人形。
// 栏顶与走廊外的物件不需要碰撞；庭院内的物件在 core/chunks.ts 的 TRACE_COLLIDERS 里登记。
import * as THREE from 'three';
import { CASTLE_HEIGHT, pathElevation } from '../core/chunks';
import { toonMaterial } from './toonStyle';

const materials = new Map<number, THREE.Material>();
function mat(color: number): THREE.Material {
  let m = materials.get(color);
  if (!m) materials.set(color, (m = toonMaterial({ color, role: 'paint' })));
  return m;
}

type V = readonly [number, number, number];
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const ring = new THREE.TorusGeometry(0.33, 0.035, 6, 20);

function add(g: THREE.Group, geo: THREE.BufferGeometry, color: number, at: V, size: V, rot?: V): void {
  const mesh = new THREE.Mesh(geo, mat(color));
  mesh.position.set(...at);
  mesh.scale.set(...size);
  if (rot) mesh.rotation.set(...rot);
  g.add(mesh);
}
const box = (g: THREE.Group, c: number, at: V, size: V, rot?: V): void => add(g, unitBox, c, at, size, rot);
const cyl = (g: THREE.Group, c: number, at: V, d: number, h: number, rot?: V): void =>
  add(g, unitCyl, c, at, [d, h, d], rot);

const wood = 0x8a5f45;
const metal = 0x465064;
const cream = 0xeadfc4;
const red = 0xc8503c;
const blue = 0x3f6f98;
const green = 0x4f7a55;

/** 各类物件以自身底面中心为原点。 */
const MAKERS: Record<string, (g: THREE.Group) => void> = {
  bicycle(g) {
    for (const x of [-0.55, 0.55]) add(g, ring, metal, [x, 0.37, 0], [1, 1, 1]);
    box(g, red, [-0.2, 0.55, 0], [0.06, 0.62, 0.05], [0, 0, -0.55]);
    box(g, red, [0.05, 0.62, 0], [0.75, 0.05, 0.05]);
    box(g, red, [0.3, 0.52, 0], [0.06, 0.66, 0.05], [0, 0, 0.6]);
    box(g, wood, [-0.38, 0.86, 0], [0.26, 0.07, 0.12]);
    box(g, metal, [0.52, 0.93, 0], [0.06, 0.05, 0.46]);
  },
  umbrella(g) {
    add(g, new THREE.ConeGeometry(0.4, 0.2, 10), red, [0, 0.3, 0], [1, 1, 1], [0.95, 0, 0.3]);
    cyl(g, wood, [0.04, 0.3, 0.14], 0.04, 0.72, [0.95, 0, 0.3]);
  },
  fishing(g) {
    cyl(g, blue, [0, 0.17, 0], 0.36, 0.34);
    cyl(g, wood, [0.45, 0.72, -0.2], 0.035, 1.9, [0.5, 0, -0.75]);
  },
  bottles(g) {
    for (const x of [-0.09, 0.09]) {
      cyl(g, cream, [x, 0.12, 0], 0.11, 0.24);
      cyl(g, blue, [x, 0.27, 0], 0.06, 0.07);
    }
  },
  books(g) {
    [blue, cream, red].forEach((c, i) =>
      box(g, c, [0, 0.04 + i * 0.08, 0], [0.38 - i * 0.04, 0.07, 0.28], [0, i * 0.35, 0])
    );
  },
  teacups(g) {
    box(g, wood, [0, 0.03, 0], [0.62, 0.05, 0.4]);
    cyl(g, metal, [-0.14, 0.15, 0], 0.2, 0.18);
    for (const z of [-0.09, 0.1]) cyl(g, cream, [0.16, 0.11, z], 0.11, 0.1);
  },
  bowl(g) {
    cyl(g, cream, [0, 0.05, 0], 0.32, 0.09);
    cyl(g, wood, [0, 0.1, 0], 0.24, 0.02);
  },
  bench(g) {
    box(g, wood, [0, 0.46, 0], [2.0, 0.09, 0.55]);
    for (const x of [-0.85, 0.85]) box(g, metal, [x, 0.22, 0], [0.12, 0.44, 0.45]);
    box(g, red, [-0.5, 0.54, 0], [0.62, 0.07, 0.44]);
  },
  laundry(g) {
    for (const x of [-1.5, 1.5]) cyl(g, wood, [x, 1.0, 0], 0.09, 2.0);
    cyl(g, metal, [0, 1.92, 0], 0.03, 3.0, [0, 0, Math.PI / 2]);
    [cream, blue, cream, red].forEach((c, i) =>
      box(g, c, [-1.05 + i * 0.7, 1.55 - (i % 2) * 0.08, 0], [0.52, 0.7 + (i % 2) * 0.16, 0.03])
    );
  },
  broom(g) {
    cyl(g, wood, [0, 0.82, 0], 0.045, 1.45, [0.22, 0, 0.12]);
    add(g, new THREE.ConeGeometry(0.2, 0.42, 8), 0xc59a55, [0.09, 0.2, -0.17], [1, 1, 0.55], [0.22, 0, 0.12]);
  },
  wateringCan(g) {
    cyl(g, green, [0, 0.17, 0], 0.3, 0.32);
    cyl(g, green, [0.26, 0.24, 0], 0.07, 0.4, [0, 0, -0.9]);
    add(g, ring, metal, [-0.04, 0.34, 0], [0.45, 0.45, 0.6]);
  },
  plant(g) {
    cyl(g, 0xa8735a, [0, 0.18, 0], 0.46, 0.36);
    for (const [x, y, z] of [
      [0, 0.62, 0],
      [-0.17, 0.5, 0.06],
      [0.18, 0.52, -0.05],
    ] as const)
      add(g, new THREE.IcosahedronGeometry(0.22, 0), green, [x, y, z], [1, 1.2, 1]);
  },
  crate(g) {
    for (const [x, y] of [
      [-0.33, 0.21],
      [0.34, 0.21],
      [0.02, 0.62],
    ] as const) {
      box(g, wood, [x, y, 0], [0.62, 0.4, 0.48], [0, x * 0.3, 0]);
      for (let i = 0; i < 3; i++)
        add(g, new THREE.SphereGeometry(0.1, 8, 6), red, [x - 0.16 + i * 0.16, y + 0.24, 0], [1, 1, 1]);
    }
  },
  ema(g) {
    for (const x of [-0.8, 0.8]) cyl(g, wood, [x, 0.75, 0], 0.09, 1.5);
    box(g, 0x4a4f78, [0, 1.56, 0], [1.95, 0.08, 0.36]);
    for (let row = 0; row < 2; row++) {
      box(g, wood, [0, 1.3 - row * 0.42, 0], [1.6, 0.05, 0.05]);
      for (let i = 0; i < 6; i++)
        box(g, i % 3 ? cream : 0xd8b27a, [-0.6 + i * 0.24, 1.13 - row * 0.42, 0.03], [0.18, 0.24, 0.02]);
    }
  },
};

export interface TraceSpot {
  kind: keyof typeof MAKERS;
  at: V;
  yaw?: number;
}

/** 栏顶面高度：桥面高度 + 0.79。 */
const rail = (side: number, z: number): V => [side * 2.86, pathElevation(0, z) + 0.79, z];
const court = (x: number, z: number): V => [x, CASTLE_HEIGHT, z];

export const TRACE_SPOTS: readonly TraceSpot[] = [
  { kind: 'bottles', at: rail(-1, -133) },
  { kind: 'books', at: rail(1, -135) },
  { kind: 'umbrella', at: rail(1, -137), yaw: 0.6 },
  { kind: 'bowl', at: rail(-1, -137) },
  { kind: 'fishing', at: rail(-1, -143) },
  { kind: 'teacups', at: rail(1, -143), yaw: 1.57 },
  { kind: 'bicycle', at: [4.05, 0, -158], yaw: 1.45 },
  { kind: 'ema', at: [-4.7, 0, -158.2], yaw: 0.35 },
  { kind: 'broom', at: [-3.95, 0, -157] },
  { kind: 'laundry', at: court(-5.2, -283), yaw: 0.45 },
  { kind: 'bench', at: court(4.9, -283.5), yaw: -0.5 },
  { kind: 'teacups', at: [5.15, CASTLE_HEIGHT + 0.51, -283.36], yaw: -0.5 },
  { kind: 'bicycle', at: court(-5.6, -277.5), yaw: 1.2 },
  { kind: 'plant', at: court(-3.6, -288) },
  { kind: 'plant', at: court(3.6, -288) },
  { kind: 'wateringCan', at: court(2.9, -287.6), yaw: 2.4 },
  { kind: 'crate', at: court(5.7, -277), yaw: -0.3 },
];

export function buildPathTraces(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'path-traces';
  for (const spot of TRACE_SPOTS) {
    const g = new THREE.Group();
    g.name = `trace-${spot.kind}`;
    g.userData.trace = spot.kind;
    MAKERS[spot.kind]!(g);
    g.position.set(...spot.at);
    g.rotation.y = spot.yaw ?? 0;
    root.add(g);
  }
  return root;
}
