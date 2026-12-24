// 世界装配：按顺序生成店铺、街道、合批与玻璃，并暴露引擎需要的句柄。
import * as THREE from 'three';
import { SHRINE_COLLIDERS, TRACE_COLLIDERS } from '../core/chunks';
import type { Rect } from '../core/types';
import { fixtures } from './details';
import { colliders, finish, nightAmount, updateDetail } from './kit';
import { buildShops } from './shopFacade';
import { shopPlaceholders } from './shopPlaceholders';
import { buildStreet, groundMaterials, groundMeshes, warmPoints } from './street';
import { createGlass, createRoadReflection } from './surfaces';

export interface World {
  colliders: readonly Rect[];
  groundMeshes: readonly THREE.Mesh[];
  groundMaterials: Array<{ value: number }>;
  warmPoints: ReadonlyArray<readonly [number, number, number, number]>;
  fixtures: ReadonlyArray<readonly [number, number, number]>;
  nightAmount: { value: number };
  updateDetail: (z: number) => void;
  createReflection: (renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) => (t: number) => void;
}

export function buildWorld(scene: THREE.Scene): World {
  buildShops();
  buildStreet(scene);
  for (const rect of [...SHRINE_COLLIDERS, ...TRACE_COLLIDERS]) colliders.push([rect[0], rect[1], rect[2], rect[3]]);
  finish(scene);
  for (const placeholder of shopPlaceholders.values()) scene.add(placeholder);
  createGlass(scene, nightAmount);
  // CC0 道具（灯笼/长椅/盆栽）按需加载后放入场景；失败时保持纯程序化街道。
  void import('./gltfProps').then((mod) => mod.placeProps(scene)).catch(() => {});
  return {
    colliders,
    groundMeshes,
    groundMaterials,
    warmPoints,
    fixtures,
    nightAmount,
    updateDetail,
    createReflection: (renderer, camera) => createRoadReflection(renderer, scene, camera, groundMeshes),
  };
}
