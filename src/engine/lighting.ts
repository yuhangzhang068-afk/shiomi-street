// 场景光照：半球光、带阴影的太阳方向光、雾，随昼夜混合值插值。
import * as THREE from 'three';
import { PALETTE, lightingValues } from '../core/daynight';

export interface Lighting {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  update(blend: number, cameraZ: number, yaw: number, renderer: THREE.WebGLRenderer): void;
}

export function setupLighting(scene: THREE.Scene): Lighting {
  const hemi = new THREE.HemisphereLight(0xc1d4f2, 0xa98674, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdab0, 1.15);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 29, bottom: -29, near: 1, far: 120 });
  sun.shadow.normalBias = 0.037;
  sun.shadow.bias = -0.00018;
  sun.shadow.camera.updateProjectionMatrix();
  const fog = new THREE.FogExp2(0x9d9593, 0.0105);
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
        sun.position.set(-34, 52, z + 25);
        renderer.shadowMap.needsUpdate = true;
      }
    },
  };
}
