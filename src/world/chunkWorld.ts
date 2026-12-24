// V2/F3 北延世界：石拱桥、鸟居石阶、山坡、古堡与观景台的按需流式加载、抖动淡入、滞回 LOD 与英雄资产管理。
import * as THREE from 'three';
import { chunkAt, chunksNear, chunksToUnload, hysteresis, lampSpots } from '../core/chunks';
import type { ChunkId, LampSpot } from '../core/chunks';
import { heroDecision, parseHeroManifest } from '../core/heroAssets';
import type { HeroManifest } from '../core/heroAssets';
import type { SolarState } from '../core/vista';
import { Builder, MAT } from './chunkBuilder';
import { buildBridge, buildCastle, buildHillside, buildShrine, lantern } from './chunkMeshes';
import { createDistantScape } from './distantScape';
import { HeroLamps } from './heroLamps';
import { buildPathTraces } from './pathTraces';
import { HeroShops } from './heroShops';
import { shopPlaceholders } from './shopPlaceholders';
import { buildValleyTerrain, makeGroundDetailTex } from './terrain';
import { toonify, updateToonStyle } from './toonStyle';
import type { ToonStyle } from './toonStyle';
import { buildVistaDeck } from './vistaDeck';

export interface ChunkStatus {
  loaded: ChunkId[];
  fallback: ChunkId[];
  heroLoaded: ChunkId[];
  /** 已换成日漫风卡通材质的网格数。 */
  toonMeshes: number;
  /** hero_lamps 是否已接手灯笼实例。 */
  heroLamps: boolean;
  heroShops: string[];
}

export interface ChunkWorld {
  update(cameraZ: number, time: number, nightBlend: number, solar?: SolarState): void;
  status(): ChunkStatus;
}

const FADE_SEC = 0.6;
const CHUNK_LOAD_MARGIN = 135;
const CHUNK_UNLOAD_MARGIN = 165;
const DETAIL_ENTER = 82;
const DETAIL_EXIT = 96;
const PROBE: Record<ChunkId, number> = { street: 0, bridge: -128, shrine: -184, hillside: -236, castle: -280 };

function centerZOf(id: ChunkId): number {
  const chunk = chunkAt(PROBE[id]);
  return (chunk.zMax + chunk.zMin) / 2;
}

interface BuiltChunk {
  core: THREE.Group;
  detail: THREE.Group;
  stand?: THREE.Group;
  lampSpots: LampSpot[];
  lampPlaceholder?: THREE.Group;
  coreFade: { value: number };
  standFade: { value: number };
  standInv: { value: number };
}

function buildChunk(id: ChunkId, detailTex: THREE.CanvasTexture): BuiltChunk {
  const core = new THREE.Group();
  core.name = `chunk-${id}`;
  const detail = new THREE.Group();
  detail.name = `chunk-${id}-detail`;
  const coreFade = { value: 0 };
  const standFade = { value: 1 };
  const standInv = { value: 0 };
  const cb = new Builder();
  const db = new Builder();
  const sb = new Builder();
  const lb = new Builder();
  const spots = lampSpots(id);
  for (const spot of spots) lantern(lb, spot);
  if (id === 'bridge') buildBridge(cb, db, sb);
  else if (id === 'shrine') buildShrine(cb, sb, detailTex);
  else if (id === 'hillside') buildHillside(cb, db, detailTex);
  else if (id === 'castle') buildCastle(sb);
  cb.finish(core, coreFade);
  db.finish(detail, coreFade);
  core.add(detail);
  const stand = new THREE.Group();
  stand.name = `chunk-${id}-stand`;
  sb.finish(stand, standFade, standInv);
  if (stand.children.length > 0) core.add(stand);
  const lampPlaceholder = new THREE.Group();
  lampPlaceholder.name = `chunk-${id}-lamp-placeholder`;
  lb.finish(lampPlaceholder, coreFade);
  if (lampPlaceholder.children.length > 0) core.add(lampPlaceholder);
  return {
    core,
    detail,
    stand: stand.children.length > 0 ? stand : undefined,
    lampSpots: spots,
    lampPlaceholder: lampPlaceholder.children.length > 0 ? lampPlaceholder : undefined,
    coreFade,
    standFade,
    standInv,
  };
}

export function createChunkWorld(scene: THREE.Scene, onModelAdded?: () => void): ChunkWorld {
  const root = new THREE.Group();
  root.name = 'world-path-chunks';
  scene.add(root);
  const detailTex = makeGroundDetailTex();
  const valley = buildValleyTerrain(detailTex);
  const scape = createDistantScape();
  const deck = buildVistaDeck();
  root.add(valley, scape.group, deck.group, buildPathTraces());

  const groups = new Map<
    ChunkId,
    BuiltChunk & { centerZ: number; lampRoot?: THREE.Group; detailOn: boolean; fade: number }
  >();
  const models = new Map<ChunkId, { model: THREE.Object3D; style: ToonStyle; centerZ: number; fade: number }>();
  const lampSet = new HeroLamps();
  const shopSet = new HeroShops();
  let shopsAttempted = false;
  let toonMeshes = 0;
  let prevTime = -1;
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
      manifest = parseHeroManifest(raw).manifest;
    })
    .catch(() => {
      manifest = null;
    })
    .finally(() => {
      manifestReady = true;
    });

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

  async function tryHeroShops(): Promise<void> {
    await manifestPromise;
    const mod = await import('three/examples/jsm/loaders/GLTFLoader.js');
    for (const name of shopPlaceholders.keys()) {
      const decision = heroDecision(manifest, `hero_${name}.glb`);
      if (decision.action !== 'load') continue;
      try {
        const gltf = await new mod.GLTFLoader().loadAsync(`./models/hero/${decision.asset.file}`);
        toonMeshes += shopSet.adopt(scene, decision.asset, gltf.scene);
        onModelAdded?.();
      } catch {
        // 加载失败保留占位门面
      }
    }
  }

  function installLamps(id: ChunkId): void {
    const entry = groups.get(id);
    if (!entry || !lampSet.ready || entry.lampRoot || entry.lampSpots.length === 0) return;
    const lamps = lampSet.install(
      entry.core,
      `hero-lamps-${id}`,
      entry.lampSpots,
      entry.centerZ,
      entry.lampPlaceholder
    );
    if (!lamps) return;
    entry.lampRoot = lamps;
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
      model.position.set(...decision.asset.anchor);
      const style = toonify(model);
      style.setFade(0, false);
      toonMeshes += style.meshes;
      models.set(id, { model, style, centerZ: centerZOf(id), fade: 0 });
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
    const built = buildChunk(id, detailTex);
    const centerZ = centerZOf(id);
    built.core.visible = false;
    root.add(built.core);
    groups.set(id, { ...built, centerZ, detailOn: false, fade: 0 });
    if (lampSet.ready) installLamps(id);
  }

  return {
    update(cameraZ: number, time: number, nightBlend: number, solar?: SolarState): void {
      const dt = prevTime < 0 ? 0.016 : Math.min(0.1, Math.max(0, time - prevTime));
      prevTime = time;
      updateToonStyle(nightBlend);
      scape.update(time, solar);
      deck.update(time);
      if (!lampsAttempted) {
        lampsAttempted = true;
        void tryHeroLamps();
      }
      if (!shopsAttempted) {
        shopsAttempted = true;
        void tryHeroShops();
      }
      shopSet.update(cameraZ);
      const wanted = new Set(chunksNear(cameraZ, CHUNK_LOAD_MARGIN));
      for (const id of wanted) {
        if (id === 'street') continue;
        loaded.add(id);
        ensure(id);
        const entry = groups.get(id);
        if (entry) {
          if (!entry.core.visible) entry.fade = 0;
          entry.core.visible = true;
          entry.fade = Math.min(1, entry.fade + dt / FADE_SEC);
          entry.coreFade.value = entry.fade;
        }
        const chunk = chunkAt(PROBE[id]);
        if (chunk.hero && !heroAttempted.has(id)) {
          heroAttempted.add(id);
          void tryHero(id, chunk.hero);
        }
      }
      for (const id of chunksToUnload(cameraZ, CHUNK_UNLOAD_MARGIN)) {
        if (id === 'street') continue;
        loaded.delete(id);
        const entry = groups.get(id);
        if (entry) {
          entry.fade = 0;
          entry.coreFade.value = 0;
          entry.core.visible = false;
        }
      }
      for (const [id, m] of models) {
        const entry = groups.get(id);
        if (!loaded.has(id)) {
          m.fade = 0;
          m.model.visible = false;
          m.style.setFade(0);
          continue;
        }
        m.model.visible = true;
        m.fade = Math.min(1, m.fade + dt / FADE_SEC);
        m.style.setFade(m.fade, false);
        m.style.update(Math.abs(cameraZ - m.centerZ));
        if (entry?.stand) {
          if (m.fade >= 0.999) {
            entry.stand.visible = false;
          } else {
            entry.stand.visible = true;
            entry.standInv.value = 1;
            entry.standFade.value = m.fade;
          }
        } else if (entry && m.fade >= 0.999) {
          entry.core.visible = false;
        }
      }
      for (const [id, entry] of groups) {
        if (id === 'street') continue;
        const far = Math.abs(cameraZ - entry.centerZ);
        entry.detailOn = hysteresis(far, entry.detailOn, DETAIL_ENTER, DETAIL_EXIT);
        entry.detail.visible = entry.detailOn && entry.core.visible;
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
      heroShops: [...shopSet.loaded],
    }),
  };
}
