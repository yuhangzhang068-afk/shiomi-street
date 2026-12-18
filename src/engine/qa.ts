// QA 测量接口：只在 URL 带 ?qa 时暴露，生产页面默认不挂载。
import type * as THREE from 'three';
import type { Settings } from '../core/settings';
import type { JournalEntry } from '../core/journal';
import type { QualityTier } from '../core/performance';
import type { Lang, Weather } from '../core/weather';
import type { StreetHub } from './streetHub';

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
  npcsReady: boolean;
  shopOpen: boolean;
  scene: string;
  npcs: Record<
    string,
    { x: number; z: number; place: string; placeName: string; behavior: string; period: string; moving: boolean }
  >;
}

export type QaTeleport = (x: number, z: number, yaw?: number) => void;

declare global {
  interface Window {
    streetQA?: (() => QaState) & { teleport: QaTeleport };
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
  npcs(): Record<
    string,
    { x: number; z: number; place: string; placeName: string; behavior: string; period: string; moving: boolean }
  >;
  worldMinutes(): number;
  npcsReady(): boolean;
  shopOpen(): boolean;
  scene(): string;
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
        npcsReady: src.npcsReady(),
        shopOpen: src.shopOpen(),
        scene: src.scene(),
        npcs: src.npcs(),
      };
    },
    { teleport: src.teleport }
  );
}
