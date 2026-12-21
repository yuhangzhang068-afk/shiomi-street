// F2 区域过渡的编排：按相机 z 取大气曲线，应用到天空、光照、曝光、后处理与环境声层增益。
// 每帧只算一次 atmosphereAt，保证各通道在同一 z 采样，衔接一致。
import type * as THREE from 'three';
import { atmosphereAt } from '../core/atmosphere';
import type { StreetAudio } from '../audio/streetAudio';
import type { Lighting } from './lighting';
import type { PostFX } from './postfx';
import type { Sky } from './sky';

const BASE_EXPOSURE = 1.05;

export interface AtmosphereRig {
  frame(camera: THREE.PerspectiveCamera, blend: number, yaw: number, postfx: PostFX | null): void;
}

export function createAtmosphereRig(deps: {
  sky: Sky;
  lighting: Lighting;
  renderer: THREE.WebGLRenderer;
  ambient: StreetAudio;
}): AtmosphereRig {
  const { sky, lighting, renderer, ambient } = deps;
  return {
    frame(camera, blend, yaw, postfx) {
      const air = atmosphereAt(camera.position.z);
      sky.mesh.position.copy(camera.position);
      sky.setAtmosphere(air);
      lighting.update(blend, camera.position.z, yaw, renderer, air);
      ambient.setAtmosphere(air.wind, air.rain);
      renderer.toneMappingExposure = BASE_EXPOSURE * air.exposure;
      postfx?.update(air);
    },
  };
}
