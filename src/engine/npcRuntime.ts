// 街坊运行时：把世界时钟、Yuka 驱动与可互动坐标同步封装在一起，供主循环每帧推进。
// Yuka 驱动的街坊模块按需动态加载：首屏只渲染街道，街坊在后台分块就绪后入场。
import type * as THREE from 'three';
import { periodFor, WORLD_MODEL } from '../core/worldModel';
import type { WorldModel } from '../core/worldModel';
import type { NpcField, NpcPosition } from '../world/npcs';
import type { StreetHub } from './streetHub';

export interface NpcRuntime {
  update(delta: number, hub: StreetHub): void;
  positions(): Record<string, NpcPosition>;
  minutes(): number;
  setMinutes(value: number): void;
  /** 街坊分块是否已加载完成（QA 与测试据此等待）。 */
  ready(): boolean;
}

/** 1 秒现实时间推进 1.5 分钟游戏时间，12 位街坊按 world_model.json 作息自动换地点。 */
export function createNpcRuntime(
  scene: THREE.Scene,
  hub: StreetHub,
  model: WorldModel = WORLD_MODEL,
  start = 18 * 60 + 40
): NpcRuntime {
  let minutes = start;
  let field: NpcField | null = null;
  void import('../world/npcs')
    .then((mod) => {
      field = mod.buildNpcs(scene, model, minutes, periodFor(minutes));
      hub.syncNpcPositions(field.positions());
    })
    .catch(() => {
      // 街坊分块加载失败时街道仍可游玩，只是没有行人
    });
  return {
    update(delta: number, target: StreetHub): void {
      minutes = (minutes + delta * 1.5) % 1440;
      field?.update(delta, minutes, periodFor(minutes));
      target.setWorldMinutes(minutes);
      if (field) target.syncNpcPositions(field.positions());
    },
    positions: () => field?.positions() ?? {},
    minutes: () => minutes,
    setMinutes(value: number): void {
      minutes = ((value % 1440) + 1440) % 1440;
    },
    ready: () => field !== null,
  };
}
