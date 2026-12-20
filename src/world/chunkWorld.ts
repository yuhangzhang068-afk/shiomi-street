// V2 北延世界：石拱桥、鸟居石阶、山坡小径、山顶古堡的分段构建、LOD、英雄资产加载与回退。
import * as THREE from 'three';
import {
  CASTLE_HEIGHT,
  chunkAt,
  chunksNear,
  chunksToUnload,
  hillsideCenterX,
  lampSpots,
  pathElevation,
  ridgeHeight,
  ridgeProfile,
  SHRINE_PLATFORM,
} from '../core/chunks';
import type { ChunkId, LampSpot, RidgeProfile } from '../core/chunks';
import { heroDecision, parseHeroManifest } from '../core/heroAssets';
import type { HeroManifest } from '../core/heroAssets';
import { Builder, MAT } from './chunkBuilder';
import { HeroLamps } from './heroLamps';
import { toonify, updateToonStyle } from './toonStyle';
import type { ToonStyle } from './toonStyle';

export interface ChunkStatus {
  loaded: ChunkId[];
  fallback: ChunkId[];
  heroLoaded: ChunkId[];
  /** 已换成日漫风卡通材质的网格数。 */
  toonMeshes: number;
  /** hero_lamps 是否已接手灯笼实例。 */
  heroLamps: boolean;
}

export interface ChunkWorld {
  update(cameraZ: number, time: number, nightBlend: number): void;
  status(): ChunkStatus;
}

// 每个分段取一个代表 z，用来查分段定义与算资产到相机的距离。
const PROBE: Record<ChunkId, number> = { street: 0, bridge: -128, shrine: -184, hillside: -236, castle: -280 };

function centerZOf(id: ChunkId): number {
  const chunk = chunkAt(PROBE[id]);
  return (chunk.zMax + chunk.zMin) / 2;
}

function tree(b: Builder, x: number, y: number, z: number, size: number): void {
  b.cyl('bark', 0.16 * size, 0.24 * size, 3.2 * size, 7, x, y + 1.6 * size, z);
  b.cone('leaf', 1.5 * size, 2.8 * size, 8, x, y + 4.1 * size, z);
  b.cone('leaf', 1.15 * size, 2.3 * size, 8, x, y + 5.5 * size, z);
}

/** 石灯笼占位体（hero_lamps 未交付时的回退），位置取自 chunks.lampSpots()。 */
function lantern(target: Builder, spot: LampSpot): void {
  const { x, y, z, s = 1 } = spot;
  target.box('stoneDark', 0.36 * s, 0.5 * s, 0.36 * s, x, y + 0.25 * s, z);
  target.cyl('stoneDark', 0.1 * s, 0.13 * s, 1.0 * s, 6, x, y + 1.0 * s, z);
  target.box('stoneDark', 0.46 * s, 0.12 * s, 0.46 * s, x, y + 1.56 * s, z);
  target.box('glow', 0.28 * s, 0.3 * s, 0.28 * s, x, y + 1.78 * s, z);
  target.box('stoneDark', 0.5 * s, 0.12 * s, 0.5 * s, x, y + 2.0 * s, z);
  target.cone('stoneDark', 0.34 * s, 0.24 * s, 4, x, y + 2.16 * s, z);
}

/** 桥：河面与两岸在 core（英雄资产加载后仍可见）；桥体占位（桥面带、侧墙、桥墩、端柱）在 stand，hero_bridge.glb 加载后隐藏。 */
function buildBridge(core: Builder, detail: Builder, stand: Builder): void {
  // 河面与两岸
  const water = new THREE.PlaneGeometry(170, 28, 1, 1);
  water.rotateX(-Math.PI / 2);
  water.translate(0, -2.8, -128);
  core.add('water', water);
  core.box('stoneDark', 170, 3.4, 0.7, 0, -1.3, -114.3);
  core.box('stoneDark', 170, 3.4, 0.7, 0, -1.3, -141.7);
  core.box('grass', 170, 0.32, 14, 0, -0.18, -107);
  core.box('grass', 170, 0.32, 14, 0, -0.18, -149);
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
  // 桥身侧墙与桥墩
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
    for (const z of [-101, -155]) {
      stand.box('stoneDark', 0.7, 3.4, 0.7, side * 3.6, 1.7, z);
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

/** 山坡地形网格：神社段与山坡段共用 ridgeProfile / ridgeHeight，边界 z=-212 处逐格同高。 */
function buildRidgeTerrain(core: Builder, kind: 'shrine' | 'hillside', zStart: number, rows: number): void {
  const cols = 12;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    const z = zStart - r * 4;
    const profile: RidgeProfile = ridgeProfile(kind, z);
    for (let c = 0; c < cols; c += 1) {
      const dx = (c - (cols - 1) / 2) * 4;
      positions.push(profile.centerX + dx, ridgeHeight(profile, dx, c, z), z);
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
}

/** 神社：山坡地形保留在 core；占位台阶/平台/鸟居/社殿在 stand，hero_torii_steps 加载后隐藏；灯笼占位单独成组、由 hero_lamps 替换。 */
function buildShrine(core: Builder, stand: Builder): void {
  buildRidgeTerrain(core, 'shrine', -156, 15);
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
      const seat = pathElevation(0, z) + 0.62;
      stand.box('stone', 0.72, 1.4, 0.72, side * 3.65, seat - 0.7, z);
    }
  }
  torii(stand, 0.45, -163, 1);
  torii(stand, SHRINE_PLATFORM, -198.5, 0.82);
  // 小社殿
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

function buildHillside(core: Builder, detail: Builder): void {
  buildRidgeTerrain(core, 'hillside', -212, 13);
  core.ribbon('path', -212, -260, 4.2, hillsideCenterX, (z) => pathElevation(0, z), 0.03, 36);
  for (let z = -214; z >= -258; z -= 4) {
    const cx = hillsideCenterX(z);
    const y = pathElevation(0, z);
    const side = z % 8 === 0 ? -1 : 1;
    core.box('stoneDark', 0.4, 0.9, 3.9, cx + side * 2.45, y - 0.25, z - 1.8);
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

/** 古堡：占位庭院/院门/塔楼全部在 stand，hero_castle 加载后隐藏（英雄资产自带庭院与地面，顶面 y=15 与 pathElevation 齐平）。 */
function buildCastle(stand: Builder): void {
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
  // 南侧院门
  for (const x of [-3.8, 3.8]) stand.box('stoneDark', 1.0, 4.0, 1.0, x, base + 2.0, -260.4);
  stand.box('stoneDark', 8.8, 0.9, 1.1, 0, base + 4.2, -260.4);
  // 主体与塔楼（立面 z=-292 朝南）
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
  // 主立面暖窗（部分窗暗着/半亮，加窗棂让立面像有人住的古堡）
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      if (row === 0 && col === 3) continue;
      if ((row * 3 + col) % 7 === 5) continue;
      const x = -7.8 + col * 2.6;
      const y = base + 4.6 + row * 3.4;
      const lit = (row + col) % 3 === 0 ? 'glowSoft' : 'glow';
      stand.box(lit, 1.05, 1.65, 0.12, x, y, -291.9);
      stand.box('dark', 1.3, 1.9, 0.08, x, y, -291.96);
      stand.box('dark', 0.08, 1.65, 0.1, x, y, -291.83);
      stand.box('dark', 1.05, 0.08, 0.1, x, y, -291.83);
    }
  }
  // 正门
  stand.box('dark', 3.0, 4.6, 0.3, 0, base + 2.9, -291.7);
  stand.box('glow', 2.0, 3.2, 0.12, 0, base + 2.6, -291.54);
  stand.box('stoneDark', 4.2, 0.4, 2.6, 0, base + 0.2, -290.6);
  for (const x of [-2.2, 2.2]) {
    stand.box('glow', 0.42, 0.62, 0.42, x, base + 3.3, -291.3);
    stand.box('dark', 0.56, 0.1, 0.56, x, base + 3.68, -291.3);
  }
  // 屋顶女儿墙
  for (let x = -10.2; x <= 10.2; x += 2.4) {
    stand.box('stone', 1.3, 0.8, 0.4, x, base + 14.9, -292.1);
  }
  for (const x of [-7, 7]) stand.box('stoneDark', 1.2, 4.5, 1.2, x, base + 16.4, -301);
}

interface BuiltChunk {
  core: THREE.Group;
  detail: THREE.Group;
  stand?: THREE.Group;
  lampSpots: LampSpot[];
  lampPlaceholder?: THREE.Group;
}

function buildChunk(id: ChunkId): BuiltChunk {
  const core = new THREE.Group();
  core.name = `chunk-${id}`;
  const detail = new THREE.Group();
  detail.name = `chunk-${id}-detail`;
  const cb = new Builder();
  const db = new Builder();
  const sb = new Builder();
  const lb = new Builder();
  const spots = lampSpots(id);
  for (const spot of spots) lantern(lb, spot);
  if (id === 'bridge') buildBridge(cb, db, sb);
  else if (id === 'shrine') buildShrine(cb, sb);
  else if (id === 'hillside') buildHillside(cb, db);
  else if (id === 'castle') buildCastle(sb);
  cb.finish(core);
  db.finish(detail);
  core.add(detail);
  // stand：只在没有英雄资产时显示的占位体（桥、神社、古堡已用；其余分块整个 core 即占位）
  const stand = new THREE.Group();
  stand.name = `chunk-${id}-stand`;
  sb.finish(stand);
  if (stand.children.length > 0) core.add(stand);
  // 占位灯笼单独成组，hero_lamps 接手后整体移除
  const lampPlaceholder = new THREE.Group();
  lampPlaceholder.name = `chunk-${id}-lamp-placeholder`;
  lb.finish(lampPlaceholder);
  if (lampPlaceholder.children.length > 0) core.add(lampPlaceholder);
  return {
    core,
    detail,
    stand: stand.children.length > 0 ? stand : undefined,
    lampSpots: spots,
    lampPlaceholder: lampPlaceholder.children.length > 0 ? lampPlaceholder : undefined,
  };
}

/** onModelAdded：英雄资产入场景后回调（主循环用它请求刷新一次阴影贴图）。 */
export function createChunkWorld(scene: THREE.Scene, onModelAdded?: () => void): ChunkWorld {
  const root = new THREE.Group();
  root.name = 'world-path-chunks';
  scene.add(root);
  const groups = new Map<
    ChunkId,
    {
      core: THREE.Group;
      detail: THREE.Group;
      stand?: THREE.Group;
      centerZ: number;
      lampSpots: LampSpot[];
      lampPlaceholder?: THREE.Group;
      lampRoot?: THREE.Group;
    }
  >();
  const models = new Map<ChunkId, { model: THREE.Object3D; style: ToonStyle; centerZ: number }>();
  const lampSet = new HeroLamps();
  let toonMeshes = 0;
  const loaded = new Set<ChunkId>(['street']);
  const fallback = new Set<ChunkId>();
  const heroLoaded = new Set<ChunkId>();
  const heroAttempted = new Set<ChunkId>();
  let manifest: HeroManifest | null = null;
  let manifestReady = false;
  let heroLamps = false;
  let lampsAttempted = false;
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

  // hero_lamps：加载一次，转成模板后按各分段登记的位置用 InstancedMesh 摆放，替换占位灯笼组。
  async function tryHeroLamps(): Promise<void> {
    await manifestPromise;
    if (!manifestReady) return;
    const decision = heroDecision(manifest, 'hero_lamps.glb');
    if (decision.action !== 'load') return;
    try {
      const mod = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new mod.GLTFLoader().loadAsync(`./models/hero/${decision.asset.file}`);
      const meshes = lampSet.adopt(gltf.scene);
      if (!lampSet.ready) return;
      toonMeshes += meshes;
      for (const id of groups.keys()) installLamps(id);
    } catch {
      // 加载失败保留占位灯笼
    }
  }

  function installLamps(id: ChunkId): void {
    const entry = groups.get(id);
    if (!entry || !lampSet.ready || entry.lampRoot || entry.lampSpots.length === 0) return;
    const root = lampSet.install(entry.core, `hero-lamps-${id}`, entry.lampSpots, entry.centerZ, entry.lampPlaceholder);
    if (!root) return;
    entry.lampRoot = root;
    heroLamps = true;
  }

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
      // 资产按“原点 = anchor”交付，运行时平移到锚点；材质整体换成日漫风
      model.position.set(...decision.asset.anchor);
      const style = toonify(model);
      toonMeshes += style.meshes;
      models.set(id, { model, style, centerZ: centerZOf(id) });
      root.add(model);
      onModelAdded?.();
      heroLoaded.add(id);
      fallback.delete(id);
    } catch {
      fallback.add(id);
    }
  }

  function ensure(id: ChunkId): void {
    if (groups.has(id)) return;
    const built = buildChunk(id);
    const centerZ = centerZOf(id);
    built.core.visible = false;
    root.add(built.core);
    groups.set(id, { ...built, centerZ });
    if (lampSet.ready) installLamps(id);
  }

  return {
    update(cameraZ: number, time: number, nightBlend: number): void {
      void time;
      updateToonStyle(nightBlend);
      if (!lampsAttempted) {
        lampsAttempted = true;
        void tryHeroLamps();
      }
      const wanted = new Set(chunksNear(cameraZ, 35));
      for (const id of wanted) {
        if (id === 'street') continue;
        loaded.add(id);
        ensure(id);
        const entry = groups.get(id);
        if (entry) {
          entry.core.visible = true;
          // 英雄资产已加载：隐藏占位体（有 stand 只隐藏 stand，保留河面与两岸；否则整个 core）
          if (heroLoaded.has(id)) (entry.stand ?? entry.core).visible = false;
        }
        const chunk = chunkAt(PROBE[id]);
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
      // 英雄资产随分段显隐；描边外壳按相机距离开关
      for (const [id, entry] of models) {
        entry.model.visible = loaded.has(id);
        entry.style.update(Math.abs(cameraZ - entry.centerZ));
      }
      for (const [id, entry] of groups) {
        if (id === 'street') continue;
        const far = Math.abs(cameraZ - entry.centerZ);
        entry.detail.visible = far < 82 && entry.core.visible;
      }
      lampSet.update(cameraZ);
      MAT.glow.color.setRGB(0.62 + nightBlend * 0.86, 0.42 + nightBlend * 0.6, 0.2 + nightBlend * 0.3);
      MAT.glowSoft.color.setRGB(0.6 + nightBlend * 0.62, 0.48 + nightBlend * 0.48, 0.3 + nightBlend * 0.28);
    },
    status: () => ({
      loaded: [...loaded],
      fallback: [...fallback],
      heroLoaded: [...heroLoaded],
      toonMeshes,
      heroLamps,
    }),
  };
}
