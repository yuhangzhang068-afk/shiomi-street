// V2 北延世界：石拱桥、鸟居石阶、山坡小径、山顶古堡的分段构建、LOD、英雄资产加载与回退。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  CASTLE_HEIGHT,
  chunkAt,
  chunksNear,
  chunksToUnload,
  hillsideCenterX,
  pathElevation,
  SHRINE_PLATFORM,
} from '../core/chunks';
import type { ChunkId } from '../core/chunks';
import { heroDecision, parseHeroManifest } from '../core/heroAssets';
import type { HeroManifest } from '../core/heroAssets';

export interface ChunkStatus {
  loaded: ChunkId[];
  fallback: ChunkId[];
  heroLoaded: ChunkId[];
}

export interface ChunkWorld {
  update(cameraZ: number, time: number, nightBlend: number): void;
  status(): ChunkStatus;
}

const MAT = {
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

type MatKey = keyof typeof MAT;

class Builder {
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

function tree(b: Builder, x: number, y: number, z: number, size: number): void {
  b.cyl('bark', 0.16 * size, 0.24 * size, 3.2 * size, 7, x, y + 1.6 * size, z);
  b.cone('leaf', 1.5 * size, 2.8 * size, 8, x, y + 4.1 * size, z);
  b.cone('leaf', 1.15 * size, 2.3 * size, 8, x, y + 5.5 * size, z);
}

function lantern(b: Builder, x: number, y: number, z: number, detail: Builder | null): void {
  const target = detail ?? b;
  target.box('stoneDark', 0.36, 0.5, 0.36, x, y + 0.25, z);
  target.cyl('stoneDark', 0.1, 0.13, 1.0, 6, x, y + 1.0, z);
  target.box('stoneDark', 0.46, 0.12, 0.46, x, y + 1.56, z);
  target.box('glow', 0.28, 0.3, 0.28, x, y + 1.78, z);
  target.box('stoneDark', 0.5, 0.12, 0.5, x, y + 2.0, z);
  target.cone('stoneDark', 0.34, 0.24, 4, x, y + 2.16, z);
}

function buildBridge(core: Builder, detail: Builder): void {
  // 河面与两岸
  const water = new THREE.PlaneGeometry(170, 28, 1, 1);
  water.rotateX(-Math.PI / 2);
  water.translate(0, -2.8, -128);
  core.add('water', water);
  core.box('stoneDark', 170, 3.4, 0.7, 0, -1.3, -114.3);
  core.box('stoneDark', 170, 3.4, 0.7, 0, -1.3, -141.7);
  core.box('grass', 170, 0.32, 14, 0, -0.18, -107);
  core.box('grass', 170, 0.32, 14, 0, -0.18, -149);
  core.ribbon(
    'path',
    -100,
    -156,
    5.6,
    () => 0,
    (z) => pathElevation(0, z),
    0.02,
    40
  );
  // 桥身侧墙与桥墩
  for (const side of [-1, 1]) {
    for (let z = -101; z >= -155; z -= 2) {
      const y = pathElevation(0, z);
      core.box('stone', 0.28, 0.82, 2.04, side * 2.88, y + 0.38, z);
    }
    for (let z = -102; z >= -154; z -= 4) {
      const y = pathElevation(0, z);
      core.box('stoneDark', 0.46, 0.96, 0.46, side * 2.9, y + 0.44, z);
      detail.box('glow', 0.22, 0.24, 0.22, side * 2.9, y + 1.08, z);
      detail.box('stoneDark', 0.36, 0.08, 0.36, side * 2.9, y + 1.26, z);
    }
  }
  for (const z of [-116, -128, -140]) {
    const deckY = pathElevation(0, z);
    core.box('stoneDark', 5.4, deckY + 3.0, 2.4, 0, (deckY - 3.0) / 2 - 0.35, z);
    core.box('stone', 6.2, 0.5, 2.8, 0, deckY - 0.5, z);
  }
  for (const side of [-1, 1]) {
    for (const z of [-101, -155]) {
      core.box('stoneDark', 0.7, 3.4, 0.7, side * 3.6, 1.7, z);
      detail.box('glow', 0.34, 0.4, 0.34, side * 3.6, 3.55, z);
      detail.box('dark', 0.52, 0.1, 0.52, side * 3.6, 3.82, z);
    }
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

function buildShrine(core: Builder, detail: Builder): void {
  core.box('stone', 9, 0.4, 4, 0, -0.2, -158);
  const steps = 18;
  const rise = 6.4 / steps;
  for (let i = 0; i < steps; i += 1) {
    const top = (i + 1) * rise;
    core.box('stone', 5.6, top, 2.04, 0, top / 2 - 0.02, -160 - (i + 0.5) * 2);
  }
  core.box('stone', 9.2, 0.6, 14.2, 0, SHRINE_PLATFORM - 0.3, -205.1);
  for (const side of [-1, 1]) {
    for (let z = -160; z >= -196; z -= 4) {
      const y = pathElevation(0, z);
      core.box('stoneDark', 0.5, 0.9, 3.8, side * 3.15, y + 0.3, z - 1.8);
      lantern(core, side * 3.55, y + 0.6, z - 1.8, detail);
    }
    core.box('stoneDark', 0.34, 0.85, 13.8, side * 4.45, SHRINE_PLATFORM + 0.42, -205);
  }
  torii(core, 0.45, -163, 1);
  torii(core, SHRINE_PLATFORM, -198.5, 0.82);
  // 小社殿
  const base = SHRINE_PLATFORM;
  core.box('stoneLight', 5.2, 0.5, 3.8, 0, base + 0.25, -208.4);
  core.box('wood', 4.2, 2.5, 3.0, 0, base + 1.75, -208.4);
  for (const x of [-1.85, 1.85]) core.box('vermilion', 0.22, 2.7, 0.22, x, base + 1.85, -206.8);
  core.box('roof', 5.8, 0.22, 2.5, 0, base + 3.35, -209.4, 0, 0.5);
  core.box('roof', 5.8, 0.22, 2.5, 0, base + 3.35, -207.4, 0, -0.5);
  core.box('dark', 6.1, 0.2, 0.3, 0, base + 3.95, -208.4);
  core.box('wood', 1.0, 0.55, 0.7, 0, base + 0.8, -206.9);
  core.box('glowSoft', 0.62, 1.5, 0.08, 0, base + 1.65, -206.86);
  for (const x of [-1.4, 1.4]) {
    core.box('glow', 0.28, 0.42, 0.28, x, base + 2.45, -206.7);
    detail.box('dark', 0.36, 0.08, 0.36, x, base + 2.72, -206.7);
  }
  detail.box('plaster', 1.6, 0.3, 0.12, 0, base + 3.05, -206.82);
}

function buildHillside(core: Builder, detail: Builder): void {
  // 山坡地形网格
  const cols = 12;
  const rows = 13;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    const z = -212 - r * 4;
    const cx = hillsideCenterX(z);
    const elev = pathElevation(0, z);
    for (let c = 0; c < cols; c += 1) {
      const dx = (c - (cols - 1) / 2) * 4;
      const d = Math.abs(dx);
      const drop = d <= 2.2 ? 0 : (d - 2.2) * 0.55;
      const ripple = Math.sin(z * 0.21 + c * 1.3) * 0.16;
      positions.push(cx + dx, elev - 0.12 - drop + ripple, z);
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
  terrain.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  terrain.setIndex(indices);
  terrain.computeVertexNormals();
  core.add('grass', terrain);
  core.ribbon('path', -212, -260, 4.2, hillsideCenterX, (z) => pathElevation(0, z), 0.03, 36);
  for (let z = -214; z >= -258; z -= 4) {
    const cx = hillsideCenterX(z);
    const y = pathElevation(0, z);
    const side = z % 8 === 0 ? -1 : 1;
    core.box('stoneDark', 0.4, 0.9, 3.9, cx + side * 2.45, y - 0.25, z - 1.8);
    if (z % 8 === 0) lantern(core, cx - 2.0, y + 0.1, z, detail);
    else lantern(core, cx + 2.0, y + 0.1, z, detail);
  }
  const trees: Array<[number, number, number]> = [
    [-8, -218, 1.1],
    [9, -222, 1.2],
    [-11, -230, 1.3],
    [12, -236, 1.15],
    [-9, -244, 1.25],
    [10, -250, 1.2],
    [-6, -256, 1.1],
    [7, -258, 1.05],
  ];
  for (const [ox, z, size] of trees) tree(detail, hillsideCenterX(z) + ox, pathElevation(0, z) - 1.4, z, size);
  // 山坡民居（亮窗）
  const houses: Array<[number, number, number, number]> = [
    [hillsideCenterX(-226) - 10, pathElevation(0, -226) - 1.1, -226, 0.4],
    [hillsideCenterX(-248) + 11, pathElevation(0, -248) - 0.6, -248, -0.35],
  ];
  for (const [x, y, z, ry] of houses) {
    core.box('plaster', 4.4, 3.2, 3.6, x, y + 1.6, z, ry);
    core.box('roof', 5.2, 0.3, 4.4, x, y + 3.4, z, ry);
    core.box('glow', 1.1, 0.9, 0.08, x, y + 1.9, z + 1.86, ry);
    core.box('dark', 0.9, 1.7, 0.1, x + 1.4, y + 0.85, z + 1.85, ry);
  }
}

function buildCastle(core: Builder, detail: Builder): void {
  const base = CASTLE_HEIGHT;
  core.box('stone', 18.4, 0.5, 32.4, 0, base - 0.25, -276);
  for (const side of [-1, 1]) {
    core.box('stoneDark', 0.5, 1.2, 32, side * 9.2, base + 0.6, -276);
    for (const z of [-264, -274, -284]) {
      core.box('stoneDark', 0.6, 3.0, 0.6, side * 5.4, base + 1.5, z);
      core.box('glow', 0.34, 0.4, 0.34, side * 5.4, base + 3.15, z);
      detail.box('dark', 0.52, 0.12, 0.52, side * 5.4, base + 3.42, z);
    }
  }
  // 南侧院门
  for (const x of [-3.8, 3.8]) core.box('stoneDark', 1.0, 4.0, 1.0, x, base + 2.0, -260.4);
  core.box('stoneDark', 8.8, 0.9, 1.1, 0, base + 4.2, -260.4);
  // 主体与塔楼（立面 z=-292 朝南）
  core.box('stone', 24, 1.4, 16, 0, base + 0.7, -300);
  core.box('stone', 22, 13, 14, 0, base + 7.9, -299);
  for (const x of [-11.2, 11.2]) {
    for (const z of [-294, -304]) {
      core.cyl('stone', 2.5, 2.7, 20, 12, x, base + 10, z);
      core.cone('roof', 3.1, 5.6, 12, x, base + 22.8, z);
      core.box('glow', 0.5, 0.9, 0.1, x, base + 16.5, z + 2.52);
      core.box('glow', 0.5, 0.9, 0.1, x, base + 12.5, z + 2.55);
    }
  }
  core.box('stone', 6.4, 20, 6.4, 0, base + 11.4, -304);
  core.cone('roof', 4.8, 7.2, 4, 0, base + 25, -304);
  core.box('glow', 0.8, 1.2, 0.1, 0, base + 19.5, -300.75);
  // 主立面暖窗（部分窗暗着/半亮，加窗棂让立面像有人住的古堡）
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      if (row === 0 && col === 3) continue;
      if ((row * 3 + col) % 7 === 5) continue;
      const x = -7.8 + col * 2.6;
      const y = base + 4.6 + row * 3.4;
      const lit = (row + col) % 3 === 0 ? 'glowSoft' : 'glow';
      core.box(lit, 1.05, 1.65, 0.12, x, y, -291.9);
      detail.box('dark', 1.3, 1.9, 0.08, x, y, -291.96);
      detail.box('dark', 0.08, 1.65, 0.1, x, y, -291.83);
      detail.box('dark', 1.05, 0.08, 0.1, x, y, -291.83);
    }
  }
  // 正门
  core.box('dark', 3.0, 4.6, 0.3, 0, base + 2.9, -291.7);
  core.box('glow', 2.0, 3.2, 0.12, 0, base + 2.6, -291.54);
  core.box('stoneDark', 4.2, 0.4, 2.6, 0, base + 0.2, -290.6);
  for (const x of [-2.2, 2.2]) {
    core.box('glow', 0.42, 0.62, 0.42, x, base + 3.3, -291.3);
    detail.box('dark', 0.56, 0.1, 0.56, x, base + 3.68, -291.3);
  }
  // 屋顶女儿墙
  for (let x = -10.2; x <= 10.2; x += 2.4) {
    detail.box('stone', 1.3, 0.8, 0.4, x, base + 14.9, -292.1);
  }
  for (const x of [-7, 7]) core.box('stoneDark', 1.2, 4.5, 1.2, x, base + 16.4, -301);
}

function buildChunk(id: ChunkId): { core: THREE.Group; detail: THREE.Group } {
  const core = new THREE.Group();
  core.name = `chunk-${id}`;
  const detail = new THREE.Group();
  detail.name = `chunk-${id}-detail`;
  const cb = new Builder();
  const db = new Builder();
  if (id === 'bridge') buildBridge(cb, db);
  else if (id === 'shrine') buildShrine(cb, db);
  else if (id === 'hillside') buildHillside(cb, db);
  else if (id === 'castle') buildCastle(cb, db);
  cb.finish(core);
  db.finish(detail);
  core.add(detail);
  return { core, detail };
}

export function createChunkWorld(scene: THREE.Scene): ChunkWorld {
  const root = new THREE.Group();
  root.name = 'world-path-chunks';
  scene.add(root);
  // Poly Haven CC0 1k 贴图：石材、屋顶瓦与木纹；加载失败保持纯色材质。
  const texLoader = new THREE.TextureLoader();
  const applyMap = (mat: THREE.MeshStandardMaterial, file: string, repeat: number): void => {
    texLoader.load(
      `./assets/polyhaven/${file}`,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat, repeat);
        mat.map = tex;
        mat.color.set(0xffffff);
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
  };
  applyMap(MAT.stone, 'stone_wall_04_diff_1k.jpg', 2);
  applyMap(MAT.roof, 'grey_roof_tiles_diff_1k.jpg', 3);
  applyMap(MAT.wood, 'oak_wood_planks_diff_1k.jpg', 2);
  applyMap(MAT.path, 'stone_wall_04_diff_1k.jpg', 7);
  MAT.path.color.set(0x9c978a);
  const groups = new Map<ChunkId, { core: THREE.Group; detail: THREE.Group; centerZ: number }>();
  const loaded = new Set<ChunkId>(['street']);
  const fallback = new Set<ChunkId>();
  const heroLoaded = new Set<ChunkId>();
  const heroAttempted = new Set<ChunkId>();
  let manifest: HeroManifest | null = null;
  let manifestReady = false;
  const manifestPromise = fetch('./models/hero/manifest.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((raw) => {
      const parsed = parseHeroManifest(raw);
      manifest = parsed.manifest;
    })
    .catch(() => {
      manifest = null;
    })
    .finally(() => {
      manifestReady = true;
    });

  async function tryHero(id: ChunkId, file: string): Promise<void> {
    await manifestPromise;
    if (!manifestReady) return;
    const decision = heroDecision(manifest, file);
    if (decision.action === 'none') return;
    if (decision.action === 'fallback') {
      fallback.add(id);
      return;
    }
    try {
      const mod = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new mod.GLTFLoader().loadAsync(`./models/hero/${decision.asset.file}`);
      const model = gltf.scene;
      model.name = `hero-${id}`;
      const entry = groups.get(id);
      if (entry) entry.core.visible = false;
      root.add(model);
      heroLoaded.add(id);
      fallback.delete(id);
    } catch {
      fallback.add(id);
    }
  }

  function ensure(id: ChunkId): void {
    if (groups.has(id)) return;
    const built = buildChunk(id);
    const chunk = chunkAt(id === 'bridge' ? -128 : id === 'shrine' ? -184 : id === 'hillside' ? -236 : -280);
    const centerZ = (chunk.zMax + chunk.zMin) / 2;
    built.core.visible = false;
    root.add(built.core);
    groups.set(id, { ...built, centerZ });
  }

  return {
    update(cameraZ: number, time: number, nightBlend: number): void {
      void time;
      const wanted = new Set(chunksNear(cameraZ, 35));
      for (const id of wanted) {
        if (id === 'street') continue;
        loaded.add(id);
        ensure(id);
        const entry = groups.get(id);
        if (entry) entry.core.visible = true;
        const chunk = chunkAt(id === 'bridge' ? -128 : id === 'shrine' ? -184 : id === 'hillside' ? -236 : -280);
        if (chunk.hero && !heroAttempted.has(id)) {
          heroAttempted.add(id);
          void tryHero(id, chunk.hero);
        }
      }
      for (const id of chunksToUnload(cameraZ, 60)) {
        if (id === 'street') continue;
        loaded.delete(id);
        const entry = groups.get(id);
        if (entry) entry.core.visible = false;
      }
      for (const [id, entry] of groups) {
        if (id === 'street') continue;
        const far = Math.abs(cameraZ - entry.centerZ);
        entry.detail.visible = far < 82 && entry.core.visible;
      }
      MAT.glow.color.setRGB(0.62 + nightBlend * 0.86, 0.42 + nightBlend * 0.6, 0.2 + nightBlend * 0.3);
      MAT.glowSoft.color.setRGB(0.6 + nightBlend * 0.62, 0.48 + nightBlend * 0.48, 0.3 + nightBlend * 0.28);
      MAT.water.roughness = 0.1 + nightBlend * 0.04;
    },
    status: () => ({
      loaded: [...loaded],
      fallback: [...fallback],
      heroLoaded: [...heroLoaded],
    }),
  };
}
