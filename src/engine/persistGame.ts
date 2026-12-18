// 把当前漫步状态写回本地存档与足迹日记。
import type * as THREE from 'three';
import { writeSave } from '../core/save';
import { writeJournal } from '../core/journal';
import type { StreetHub } from './streetHub';

export interface PersistContext {
  storage: Storage | null;
  hub: StreetHub;
  camera: THREE.Camera;
  night: boolean;
  minutes: number;
  yaw: number;
  pitch: number;
  visited: Iterable<string>;
}

export function persistGame(ctx: PersistContext): void {
  if (!ctx.storage) return;
  writeSave(ctx.storage, {
    night: ctx.night,
    worldMinutes: ctx.minutes,
    weather: ctx.hub.weather,
    x: ctx.camera.position.x,
    z: ctx.camera.position.z,
    yaw: ctx.yaw,
    pitch: ctx.pitch,
    visited: [...ctx.visited],
    collected: [...ctx.hub.collected],
    achievements: [...ctx.hub.achievements],
    quests: ctx.hub.log,
    settings: ctx.hub.settings,
    savedAt: Date.now(),
  });
  writeJournal(ctx.storage, ctx.hub.journal);
}
