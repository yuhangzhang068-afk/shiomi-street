// 把主循环里的相机/世界状态接到 QA 测量接口（仅 ?qa 生效）。
import type * as THREE from 'three';
import type { StreetAudio } from '../audio/streetAudio';
import type { VistaPreset } from '../core/vista';
import { installQa } from './qa';
import type { QaChunks, QaSources } from './qa';
import type { StreetHub } from './streetHub';

export interface GameQaContext {
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  hub: StreetHub;
  shopsCount: number;
  visited(): string[];
  location(): string;
  prompt(): string;
  sheet(): string | null;
  worldMinutes(): number;
  chunks(): QaChunks;
  humanoids(): number;
  sound(): ReturnType<StreetAudio['state']>;
  state(): ReturnType<QaSources['state']>;
  teleport(x: number, z: number, yaw?: number): void;
  setPitch?(pitch: number): void;
  setYaw?(yaw: number): void;
  colliders?(): ReadonlyArray<readonly number[]>;
  setVistaMode?(preset: VistaPreset): void;
  setWait?(on: boolean): void;
}

export function bindGameQa(src: GameQaContext): void {
  installQa({
    camera: src.camera,
    canvas: src.canvas,
    renderer: src.renderer,
    hub: src.hub,
    shopsCount: src.shopsCount,
    visited: src.visited,
    location: src.location,
    prompt: src.prompt,
    sheet: src.sheet,
    shopOpen: () => src.hub.shopOpenNow(),
    scene: () => src.hub.currentScene(),
    worldMinutes: src.worldMinutes,
    chunks: src.chunks,
    humanoids: src.humanoids,
    sound: src.sound,
    state: src.state,
    teleport: src.teleport,
    setPitch: src.setPitch,
    setYaw: src.setYaw,
    colliders: src.colliders,
    setVistaMode: src.setVistaMode,
    setWait: src.setWait,
  });
}
