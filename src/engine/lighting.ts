// 场景光照：半球光、带阴影的太阳方向光、雾；随昼夜混合值与 z 向大气曲线（F2 区域过渡）插值。
import * as THREE from 'three';
import { atmosphereAt } from '../core/atmosphere';
import type { Atmosphere } from '../core/atmosphere';
import { PALETTE, lightingValues } from '../core/daynight';
import type { SolarState } from '../core/vista';

export interface Lighting {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  update(
    blend: number,
    cameraZ: number,
    yaw: number,
    renderer: THREE.WebGLRenderer,
    air?: Atmosphere,
    cameraX?: number,
    cameraY?: number,
    solar?: SolarState
  ): void;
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
  const half = 36;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 2, far: 160 });
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.00032;
  sun.shadow.camera.updateProjectionMatrix();
  const fog = new THREE.FogExp2(0x9d9593, 0.0085);
  scene.fog = fog;

  const duskFog = new THREE.Color(PALETTE.duskFog);
  const dayFog = new THREE.Color(PALETTE.dayFog);
  const duskSky = new THREE.Color(PALETTE.duskSky);
  const daySky = new THREE.Color(PALETTE.daySky);
  const sunBase = new THREE.Color(PALETTE.sun);
  const dawnColor = new THREE.Color('#F3BA9A');
  const sunsetColor = new THREE.Color('#E88F7A');
  const sunOffset = new THREE.Vector3(-12, 62, 16);
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3();
  const fwdVec = new THREE.Vector3();
  const texel = (half * 2) / 2048;
  let lastSnapX = Infinity;
  let lastSnapY = Infinity;
  let lastSnapZ = Infinity;
  let lastSunHash = 0;

  return {
    hemi,
    sun,
    fog,
    update(blend, cameraZ, yaw, renderer, air = atmosphereAt(cameraZ), cameraX = 0, cameraY = 1.69, solar) {
      const v = lightingValues(blend);
      const golden = solar ? Math.min(1, solar.dawn + solar.dusk) : 0;
      hemi.intensity = v.hemiIntensity * air.hemi * (1 - 0.1 * golden);
      hemi.color
        .copy(daySky)
        .lerp(duskSky, blend)
        .multiply(tint(air.skyWarm, HEMI_COOL, HEMI_WARM));
      if (solar) {
        if (solar.dawn > 0.01) hemi.color.lerp(dawnColor, solar.dawn * 0.42);
        if (solar.dusk > 0.01) hemi.color.lerp(sunsetColor, solar.dusk * 0.36);
      }
      sun.intensity = v.sunIntensity * air.sun * (solar ? 0.92 + 0.38 * golden : 1);
      sun.color.copy(sunBase).multiply(tint(air.skyWarm, SUN_COOL, SUN_WARM));
      if (solar && solar.dawn > 0.01) sun.color.lerp(dawnColor, solar.dawn * 0.45);
      if (solar && solar.dusk > 0.01) sun.color.lerp(sunsetColor, solar.dusk * 0.5);
      fog.color
        .copy(dayFog)
        .lerp(duskFog, blend)
        .multiply(tint(air.fogWarm, FOG_COOL, FOG_WARM));
      if (solar) {
        if (solar.dawn > 0.01) fog.color.lerp(dawnColor, solar.dawn * 0.55);
        if (solar.dusk > 0.01) fog.color.lerp(sunsetColor, solar.dusk * 0.48);
      }
      // 观景台/高处视野开阔，适度收雾密度以便俯视街道、桥、神社与远山层次。
      const elevClear = Math.max(0.42, 1 - Math.max(0, cameraY - 7) * 0.045);
      fog.density = v.fogDensity * air.fog * elevClear;
      if (solar) {
        const lift = Math.max(0.28, solar.sunDir[1]);
        sunOffset.set(solar.sunDir[0] * 58, lift * 72 + 18, solar.sunDir[2] * 58);
      } else {
        sunOffset.set(-12, 62, 16);
      }
      // 阴影相机按 texel 网格对齐，避免行走或转向时阴影边缘逐帧爬行抖动。
      const focusX = cameraX - Math.sin(yaw) * 6;
      const focusY = Math.max(0, cameraY - 1.69);
      const focusZ = cameraZ - Math.cos(yaw) * 6;
      const sunHash =
        Math.round(sunOffset.x * 0.5) * 1009 + Math.round(sunOffset.y * 0.5) * 37 + Math.round(sunOffset.z * 0.5);
      const needMove =
        Math.abs(focusX - lastSnapX) > 6 ||
        Math.abs(focusZ - lastSnapZ) > 6 ||
        Math.abs(focusY - lastSnapY) > 4 ||
        sunHash !== lastSunHash;
      if (needMove) {
        fwdVec.copy(sunOffset).normalize();
        rightVec.set(0, 1, 0).cross(fwdVec).normalize();
        upVec.crossVectors(fwdVec, rightVec).normalize();
        const tx = Math.round((focusX * rightVec.x + focusY * rightVec.y + focusZ * rightVec.z) / texel) * texel;
        const ty = Math.round((focusX * upVec.x + focusY * upVec.y + focusZ * upVec.z) / texel) * texel;
        const tz = focusX * fwdVec.x + focusY * fwdVec.y + focusZ * fwdVec.z;
        const sx = rightVec.x * tx + upVec.x * ty + fwdVec.x * tz;
        const sy = rightVec.y * tx + upVec.y * ty + fwdVec.y * tz;
        const sz = rightVec.z * tx + upVec.z * ty + fwdVec.z * tz;
        sun.target.position.set(sx, sy, sz);
        sun.position.set(sx + sunOffset.x, sy + sunOffset.y, sz + sunOffset.z);
        lastSnapX = focusX;
        lastSnapY = focusY;
        lastSnapZ = focusZ;
        lastSunHash = sunHash;
        renderer.shadowMap.needsUpdate = true;
      }
    },
  };
}
