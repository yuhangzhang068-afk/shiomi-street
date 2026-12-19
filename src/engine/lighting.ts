// 场景光照：半球光、带阴影的太阳方向光、雾，随昼夜混合值插值。
import * as THREE from 'three';
import { PALETTE, lightingValues } from '../core/daynight';

export interface Lighting {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  update(blend: number, cameraZ: number, yaw: number, renderer: THREE.WebGLRenderer): void;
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
  let shadowZ = Infinity;

  return {
    hemi,
    sun,
    fog,
    update(blend, cameraZ, yaw, renderer) {
      const v = lightingValues(blend);
      hemi.intensity = v.hemiIntensity;
      hemi.color.copy(daySky).lerp(duskSky, blend);
      sun.intensity = v.sunIntensity;
      fog.color.copy(dayFog).lerp(duskFog, blend);
      fog.density = v.fogDensity;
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
