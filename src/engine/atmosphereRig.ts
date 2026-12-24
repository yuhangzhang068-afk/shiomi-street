// F2/F3 区域过渡与时段编排：按相机 z 与太阳弧线同步天空、光照、曝光、后处理与环境声。
import type * as THREE from 'three';
import { atmosphereAt } from '../core/atmosphere';
import type { SolarState } from '../core/vista';
import type { StreetAudio } from '../audio/streetAudio';
import type { Lighting } from './lighting';
import type { PostFX } from './postfx';
import type { Sky } from './sky';

const BASE_EXPOSURE = 1.05;

export interface AtmosphereRig {
  frame(camera: THREE.PerspectiveCamera, blend: number, yaw: number, postfx: PostFX | null, solar?: SolarState): void;
}

export function createAtmosphereRig(deps: {
  sky: Sky;
  lighting: Lighting;
  renderer: THREE.WebGLRenderer;
  ambient: StreetAudio;
}): AtmosphereRig {
  const { sky, lighting, renderer, ambient } = deps;
  return {
    frame(camera, blend, yaw, postfx, solar) {
      const air = atmosphereAt(camera.position.z);
      sky.mesh.position.copy(camera.position);
      sky.setAtmosphere(air, solar);
      lighting.update(blend, camera.position.z, yaw, renderer, air, camera.position.x, camera.position.y, solar);
      ambient.setAtmosphere(air.wind, air.rain, camera.position.z);
      const golden = solar ? Math.min(1, solar.dawn + solar.dusk) : 0;
      renderer.toneMappingExposure = BASE_EXPOSURE * air.exposure * (1 + 0.08 * golden);
      postfx?.update(air, solar);
    },
  };
}
