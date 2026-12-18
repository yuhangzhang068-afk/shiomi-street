// 场景图审计：确认画面里没有残留的人形模型（V2 去人群验收的自动扫描）。
import type * as THREE from 'three';

const HUMANOID_NAME = /npc|character|humanoid|person|streetfolk|walker|pedestrian/i;
const HUMANOID_GEOMETRY = /capsule/i;

export interface SceneAudit {
  meshes: number;
  humanoids: number;
  names: string[];
}

/** 遍历场景图，统计网格数与人形残留（按节点名、几何类型与 userData 标记）。 */
export function auditScene(root: THREE.Object3D): SceneAudit {
  let meshes = 0;
  const names: string[] = [];
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    meshes += 1;
    const name = node.name || '';
    const geometry = (mesh.geometry as { type?: string } | undefined)?.type ?? '';
    const marked = Boolean((node.userData as { humanoid?: boolean } | undefined)?.humanoid);
    if (HUMANOID_NAME.test(name) || HUMANOID_GEOMETRY.test(geometry) || marked)
      names.push(name || geometry || 'unnamed');
  });
  return { meshes, humanoids: names.length, names };
}
