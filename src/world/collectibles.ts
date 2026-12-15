// 收集物：发光的八面体标记，拾取后隐藏；由引擎每帧轻微旋转（减少动效时不转）。
import * as THREE from 'three';
import type { CollectibleDef } from '../core/collectibles';

export interface CollectibleField {
  group: THREE.Group;
  setCollected(id: string, collected: boolean): void;
  animate(time: number, reduceMotion: boolean): void;
}

export function buildCollectibles(scene: THREE.Scene, defs: readonly CollectibleDef[]): CollectibleField {
  const group = new THREE.Group();
  const meshes = new Map<string, THREE.Mesh>();
  const geometry = new THREE.OctahedronGeometry(0.16, 0);
  for (const def of defs) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffe2a0',
      emissive: '#ffb85c',
      emissiveIntensity: 1.4,
      roughness: 0.35,
      metalness: 0.2,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(def.x, def.y, def.z);
    group.add(mesh);
    meshes.set(def.id, mesh);
  }
  scene.add(group);
  return {
    group,
    setCollected(id, collected) {
      const mesh = meshes.get(id);
      if (mesh) mesh.visible = !collected;
    },
    animate(time, reduceMotion) {
      if (reduceMotion) return;
      for (const mesh of meshes.values()) {
        if (!mesh.visible) continue;
        mesh.rotation.y = time * 1.4;
        mesh.position.y += Math.sin(time * 2.1 + mesh.position.x) * 0.0012;
      }
    },
  };
}
