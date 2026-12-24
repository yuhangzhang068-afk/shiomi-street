// 三间店铺的英雄门面：加载 GLB、转日漫风材质、隐藏占位门面；失败时占位门面原样保留。
import * as THREE from 'three';
import type { HeroAsset } from '../core/heroAssets';
import { shopPlaceholders } from './shopPlaceholders';
import { toonify } from './toonStyle';
import type { ToonStyle } from './toonStyle';

export class HeroShops {
  private models: Array<{ style: ToonStyle; z: number }> = [];
  readonly loaded: string[] = [];

  /** 把一个已加载的门面模型放入场景；返回卡通化的网格数。 */
  adopt(scene: THREE.Scene, asset: HeroAsset, root: THREE.Object3D): number {
    const placeholder = shopPlaceholders.get(asset.name);
    if (!placeholder) return 0;
    root.name = `hero-${asset.name}`;
    root.position.set(...asset.anchor);
    const style = toonify(root);
    style.update(0);
    scene.add(root);
    placeholder.visible = false;
    this.models.push({ style, z: asset.anchor[2] });
    this.loaded.push(asset.name);
    return style.meshes;
  }

  update(cameraZ: number): void {
    for (const m of this.models) m.style.update(Math.abs(cameraZ - m.z));
  }
}
