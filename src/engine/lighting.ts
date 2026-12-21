// 场景光照：半球光、带阴影的太阳方向光、雾；随昼夜混合值与 z 向大气曲线（F2 区域过渡）插值。
import * as THREE from 'three';
import { atmosphereAt } from '../core/atmosphere';
import type { Atmosphere } from '../core/atmosphere';
import { PALETTE, lightingValues } from '../core/daynight';

export interface Lighting {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  update(blend: number, cameraZ: number, yaw: number, renderer: THREE.WebGLRenderer, air?: Atmosphere): void;
}

// 冷暖色偏乘数：warm -1 偏冷蓝，+1 偏暖橙。
const HEMI_COOL = [0.86, 0.95, 1.14] as const;
const HEMI_WARM = [1.1, 0.97, 0.93] as const;
const SUN_COOL = [0.92, 0.97, 1.07] as const;
const SUN_WARM = [1.07, 0.98, 0.9] as const;
const FOG_COOL = [0.8, 0.95, 1.3] as const;
const FOG_WARM = [1.12, 0.91, 1.05] as const;
const tintColor = new THREE.Color();

function tint(
  warm: number,
  cool: readonly [number, number, number],
  hot: readonly [number, number, number]
): THREE.Color {
  const k = (Math.max(-1, Math.min(1, warm)) + 1) / 2;
  return tintColor.setRGB(
    cool[0] + (hot[0] - cool[0]) * k,
    cool[1] + (hot[1] - cool[1]) * k,
    cool[2] + (hot[2] - cool[2]) * k
  );
}

/** 店内暖光：进入可进店铺后随相机淡入，补足室内主光不足的角落。 */
export function createInteriorLamp(scene: THREE.Scene): {
  update(dt: number, inside: boolean, camera: THREE.Camera): void;
} {
  const lamp = new THREE.PointLight(0xffc98a, 0, 10, 2);
  scene.add(lamp);
  let mix = 0;
  return {
    update(dt, inside, camera) {
      mix += ((inside ? 1 : 0) - mix) * Math.min(1, dt * 3);
      lamp.intensity = mix * 9;
      lamp.position.set(camera.position.x, 2.35, camera.position.z);
    },
  };
}

export function setupLighting(scene: THREE.Scene): Lighting {
  const hemi = new THREE.HemisphereLight(0xc1d4f2, 0xa98674, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(PALETTE.sun, 1.15);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 29, bottom: -29, near: 1, far: 120 });
  sun.shadow.normalBias = 0.037;
  sun.shadow.bias = -0.00018;
  sun.shadow.camera.updateProjectionMatrix();
  const fog = new THREE.FogExp2(0x9d9593, 0.0085);
  scene.fog = fog;

  const duskFog = new THREE.Color(PALETTE.duskFog);
  const dayFog = new THREE.Color(PALETTE.dayFog);
  const duskSky = new THREE.Color(PALETTE.duskSky);
  const daySky = new THREE.Color(PALETTE.daySky);
  const sunBase = new THREE.Color(PALETTE.sun);
  let shadowZ = Infinity;

  return {
    hemi,
    sun,
    fog,
    update(blend, cameraZ, yaw, renderer, air = atmosphereAt(cameraZ)) {
      const v = lightingValues(blend);
      hemi.intensity = v.hemiIntensity * air.hemi;
      hemi.color
        .copy(daySky)
        .lerp(duskSky, blend)
        .multiply(tint(air.skyWarm, HEMI_COOL, HEMI_WARM));
      sun.intensity = v.sunIntensity * air.sun;
      sun.color.copy(sunBase).multiply(tint(air.skyWarm, SUN_COOL, SUN_WARM));
      fog.color
        .copy(dayFog)
        .lerp(duskFog, blend)
        .multiply(tint(air.fogWarm, FOG_COOL, FOG_WARM));
      fog.density = v.fogDensity * air.fog;
      if (Math.abs(cameraZ - shadowZ) > 9) {
        shadowZ = cameraZ;
        const z = shadowZ - 8 * Math.cos(yaw);
        sun.target.position.set(0, 0, z);
        // 高角度侧光：让西侧楼影落在人行道与路缘，而不是横跨整条街面（见 docs/design/SHADOWS.md）。
        sun.position.set(-12, 62, z + 16);
        renderer.shadowMap.needsUpdate = true;
      }
    },
  };
}
