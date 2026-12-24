// QA 测量接口：只在 URL 带 ?qa 时暴露，生产页面默认不挂载。
import type * as THREE from 'three';
import type { StreetAudio } from '../audio/streetAudio';
import { atmosphereAt } from '../core/atmosphere';
import type { Atmosphere } from '../core/atmosphere';
import type { ChunkId } from '../core/chunks';
import type { Settings } from '../core/settings';
import type { JournalEntry } from '../core/journal';
import type { QualityTier } from '../core/performance';
import type { Lang, Weather } from '../core/weather';
import type { VistaPreset } from '../core/vista';
import type { StreetHub } from './streetHub';

export interface QaChunks {
  loaded: ChunkId[];
  fallback: ChunkId[];
  heroLoaded: ChunkId[];
  toonMeshes: number;
  heroLamps: boolean;
  heroShops: string[];
}

export interface QaState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  playing: boolean;
  night: boolean;
  nightBlend: number;
  weather: Weather;
  rainBlend: number;
  locked: boolean;
  shops: number;
  fps: number;
  ratio: number;
  draws: number;
  triangles: number;
  location: string;
  visited: string[];
  collected: string[];
  achievements: string[];
  quests: StreetHub['log'];
  lang: Lang;
  prompt: string;
  sheet: string | null;
  qualityTier: QualityTier;
  perfVisible: boolean;
  bootMs: number;
  settings: Settings;
  shop: string | null;
  journal: { entries: JournalEntry[]; familiarity: Record<string, number> };
  worldMinutes: number;
  shopOpen: boolean;
  scene: string;
  chunks: QaChunks;
  humanoids: number;
  atmosphere: Atmosphere;
  sound: ReturnType<StreetAudio['state']>;
}

export type QaTeleport = (x: number, z: number, yaw?: number) => void;

declare global {
  interface Window {
    streetQA?: (() => QaState) & {
      teleport: QaTeleport;
      setPitch?: (pitch: number) => void;
      /** 只改朝向、不动位置：录屏脚本逐帧连续转向用。 */
      setYaw?: (yaw: number) => void;
      /** 运行时碰撞矩形：路径模糊测试用。 */
      colliders?: () => ReadonlyArray<readonly number[]>;
      setVistaMode?: (preset: VistaPreset) => void;
      setWait?: (on: boolean) => void;
    };
  }
}

export interface QaSources {
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  hub: StreetHub;
  shopsCount: number;
  visited(): string[];
  location(): string;
  prompt(): string;
  sheet(): string | null;
  state(): {
    yaw: number;
    pitch: number;
    playing: boolean;
    night: boolean;
    nightBlend: number;
    rainBlend: number;
    fps: number;
    ratio: number;
    qualityTier: QualityTier;
    perfVisible: boolean;
    bootMs: number;
  };
  teleport(x: number, z: number, yaw?: number): void;
  setPitch?(pitch: number): void;
  setYaw?(yaw: number): void;
  colliders?(): ReadonlyArray<readonly number[]>;
  setVistaMode?(preset: VistaPreset): void;
  setWait?(on: boolean): void;
  worldMinutes(): number;
  shopOpen(): boolean;
  scene(): string;
  chunks(): QaChunks;
  humanoids(): number;
  sound(): ReturnType<StreetAudio['state']>;
}

export function installQa(src: QaSources): void {
  if (!new URLSearchParams(window.location.search).has('qa')) return;
  window.streetQA = Object.assign(
    () => {
      const s = src.state();
      const settings = src.hub.settings;
      return {
        x: src.camera.position.x,
        y: src.camera.position.y,
        z: src.camera.position.z,
        yaw: s.yaw,
        pitch: s.pitch,
        playing: s.playing,
        night: s.night,
        nightBlend: s.nightBlend,
        weather: src.hub.weather,
        rainBlend: s.rainBlend,
        locked: document.pointerLockElement === src.canvas,
        shops: src.shopsCount,
        fps: s.fps,
        ratio: s.ratio,
        draws: src.renderer.info.render.calls,
        triangles: src.renderer.info.render.triangles,
        location: src.location(),
        visited: src.visited(),
        collected: [...src.hub.collected],
        achievements: [...src.hub.achievements],
        quests: src.hub.log,
        lang: settings.lang,
        prompt: src.prompt(),
        sheet: src.sheet(),
        qualityTier: s.qualityTier,
        perfVisible: s.perfVisible,
        bootMs: s.bootMs,
        settings: { ...settings, bindings: { ...settings.bindings } },
        shop: src.hub.currentShopName(),
        journal: {
          entries: src.hub.journal.entries.map((e) => ({ ...e })),
          familiarity: { ...src.hub.journal.familiarity },
        },
        worldMinutes: src.worldMinutes(),
        shopOpen: src.shopOpen(),
        scene: src.scene(),
        chunks: src.chunks(),
        humanoids: src.humanoids(),
        atmosphere: atmosphereAt(src.camera.position.z),
        sound: src.sound(),
      };
    },
    {
      teleport: src.teleport,
      ...(src.setPitch ? { setPitch: src.setPitch } : {}),
      ...(src.setYaw ? { setYaw: src.setYaw } : {}),
      ...(src.colliders ? { colliders: src.colliders } : {}),
      ...(src.setVistaMode ? { setVistaMode: src.setVistaMode } : {}),
      ...(src.setWait ? { setWait: src.setWait } : {}),
    }
  );
}
