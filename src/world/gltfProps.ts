// 借用 three 的 GLTFLoader 加载 Kenney CC0 低面数道具（灯笼、长椅、盆栽、花），替换/补充程序化街道小件。
// 加载失败时静默跳过，程序化街道保持原样。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { colliders } from './kit';

interface PropSpec {
  file: string;
  x: number;
  z: number;
  rot: number;
  height: number;
  collider?: number;
}

const PROPS: readonly PropSpec[] = [
  { file: 'lantern', x: -9.15, z: 93.6, rot: 0.2, height: 0.95 },
  { file: 'lantern', x: 9.15, z: 92.6, rot: -0.2, height: 0.95 },
  { file: 'lantern', x: -9.15, z: 60.9, rot: 0.1, height: 0.95 },
  { file: 'lantern', x: 9.15, z: -10.1, rot: -0.1, height: 0.95 },
  { file: 'bench', x: 4.9, z: 88.4, rot: -Math.PI / 2, height: 0.86, collider: 1.05 },
  { file: 'pottedPlant', x: -9.0, z: 73.6, rot: 0.4, height: 0.72, collider: 0.34 },
  { file: 'flower_purpleA', x: -8.55, z: 74.6, rot: 0.2, height: 0.36 },
  { file: 'pottedPlant', x: -9.0, z: 80.4, rot: -0.3, height: 0.72, collider: 0.34 },
  { file: 'flower_purpleA', x: -8.55, z: 79.4, rot: 1.1, height: 0.36 },
  { file: 'pottedPlant', x: 9.0, z: 86.2, rot: 0.6, height: 0.72, collider: 0.34 },
];

const BASE = './assets/models/props/';

export async function placeProps(scene: THREE.Scene): Promise<number> {
  const loader = new GLTFLoader();
  const files = [...new Set(PROPS.map((p) => p.file))];
  const templates = new Map<string, THREE.Group>();
  await Promise.all(
    files.map(async (file) => {
      try {
        const gltf = await loader.loadAsync(`${BASE}${file}.glb`);
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        templates.set(file, gltf.scene);
      } catch {
        // 单个道具失败不影响其它道具
      }
    })
  );
  let placed = 0;
  for (const spec of PROPS) {
    const tpl = templates.get(spec.file);
    if (!tpl) continue;
    const obj = tpl.clone(true);
    const box = new THREE.Box3().setFromObject(obj);
    const height = Math.max(0.05, box.max.y - box.min.y);
    const scale = spec.height / height;
    obj.scale.setScalar(scale);
    const scaled = new THREE.Box3().setFromObject(obj);
    obj.position.set(
      spec.x - (scaled.min.x + scaled.max.x) / 2,
      -scaled.min.y,
      spec.z - (scaled.min.z + scaled.max.z) / 2
    );
    obj.rotation.y = spec.rot;
    scene.add(obj);
    if (spec.collider) {
      const h = spec.collider;
      colliders.push([spec.x - h, spec.x + h, spec.z - h, spec.z + h]);
    }
    placed += 1;
  }
  return placed;
}
