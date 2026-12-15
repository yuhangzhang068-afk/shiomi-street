// 世界装配：按顺序生成店铺、街道、合批、玻璃与行人，并暴露引擎需要的句柄。
import * as THREE from 'three';
import type { Rect } from '../core/types';
import { fixtures } from './details';
import { colliders, finish, nightAmount, updateDetail } from './kit';
import { buildShops } from './shopFacade';
import { buildStreet, groundMaterials, groundMeshes, warmPoints } from './street';
import { createGlass, createRoadReflection } from './surfaces';
import { animateWalkers, batchWalkers } from './walkers';

export interface World {
  colliders: readonly Rect[];
  groundMeshes: readonly THREE.Mesh[];
  groundMaterials: Array<{ value: number }>;
  warmPoints: ReadonlyArray<readonly [number, number, number, number]>;
  fixtures: ReadonlyArray<readonly [number, number, number]>;
  nightAmount: { value: number };
  updateDetail: (z: number) => void;
  animate: (t: number, dt: number) => void;
  pose: () => void;
  createReflection: (renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) => (t: number) => void;
}

export function buildWorld(scene: THREE.Scene): World {
  buildShops();
  buildStreet(scene);
  finish(scene);
  createGlass(scene, nightAmount);
  const pose = batchWalkers(scene);
  pose();
  return {
    colliders,
    groundMeshes,
    groundMaterials,
    warmPoints,
    fixtures,
    nightAmount,
    updateDetail,
    animate: animateWalkers,
    pose,
    createReflection: (renderer, camera) => createRoadReflection(renderer, scene, camera, groundMeshes),
  };
}
