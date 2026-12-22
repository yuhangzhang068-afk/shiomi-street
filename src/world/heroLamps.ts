// hero_lamps.glb 的实例化管理：模板只转一次卡通材质，各分段按登记位置用 InstancedMesh 摆放。
import * as THREE from 'three';
import type { LampSpot } from '../core/chunks';
import { isOutlineMesh, outlineOn, toonify } from './toonStyle';

interface LampPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  relative: THREE.Matrix4;
  outline: boolean;
}

export class HeroLamps {
  private parts: LampPart[] | null = null;
  private outlines: Array<{ mesh: THREE.InstancedMesh; centerZ: number; on: boolean }> = [];
  active = false;

  get ready(): boolean {
    return this.parts !== null;
  }

  /** 把加载好的 GLB 模板转成日漫风并收集可实例化的网格；返回非描边网格数。 */
  adopt(root: THREE.Object3D): number {
    const style = toonify(root);
    root.updateMatrixWorld(true);
    const parts: LampPart[] = [];
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      parts.push({
        geometry: obj.geometry,
        material: obj.material as THREE.Material,
        relative: obj.matrixWorld.clone(),
        outline: isOutlineMesh(obj.name, obj.material),
      });
    });
    this.parts = parts.length > 0 ? parts : null;
    return style.meshes;
  }

  /** 在分段 core 上按位置摆放实例，移除占位灯笼组；返回实例根节点。 */
  install(
    core: THREE.Group,
    name: string,
    spots: LampSpot[],
    centerZ: number,
    placeholder?: THREE.Group
  ): THREE.Group | null {
    if (!this.parts || spots.length === 0) return null;
    const root = new THREE.Group();
    root.name = name;
    const pos = new THREE.Matrix4();
    const scale = new THREE.Matrix4();
    const mat = new THREE.Matrix4();
    for (const part of this.parts) {
      const inst = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
      inst.name = part.outline ? `outline-${name}` : name;
      spots.forEach((spot, i) => {
        const s = spot.s ?? 1;
        pos.makeTranslation(spot.x, spot.y, spot.z);
        scale.makeScale(s, s, s);
        mat.multiplyMatrices(pos, scale).multiply(part.relative);
        inst.setMatrixAt(i, mat);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = !part.outline;
      inst.receiveShadow = !part.outline;
      if (part.outline) {
        inst.visible = false;
        this.outlines.push({ mesh: inst, centerZ, on: false });
      } else {
        inst.computeBoundingSphere();
      }
      root.add(inst);
    }
    core.add(root);
    if (placeholder?.parent) placeholder.parent.remove(placeholder);
    this.active = true;
    return root;
  }

  update(cameraZ: number): void {
    for (const oil of this.outlines) {
      oil.on = outlineOn(Math.abs(cameraZ - oil.centerZ), oil.on);
      oil.mesh.visible = oil.on;
    }
  }
}
