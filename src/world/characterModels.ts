// 借用 three 的 GLTFLoader 与 SkeletonUtils 加载 Kenney CC0 低面数人物模型（CC0 1.0）。
// 模型自带 idle / walk / sprint 动画；加载失败时由 npcs.ts 保留程序化人形兜底。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface CharacterInstance {
  root: THREE.Group;
  update(dt: number, moving: boolean, speed: number): void;
}

/** 12 位街坊与 12 个 CC0 模型一一对应（6 女 6 男，角色轮廓与职业配色区分）。 */
const VARIANT_OF: Record<string, string> = {
  mina: 'female-a',
  sho: 'male-a',
  rin: 'female-b',
  kaito: 'male-b',
  haru: 'female-c',
  nana: 'female-d',
  sora: 'male-c',
  yui: 'female-e',
  ren: 'male-d',
  mika: 'female-f',
  gen: 'male-e',
  tsumugi: 'female-f',
};

const BASE = './assets/models/characters/';
const TARGET_HEIGHT = 1.7;

interface Template {
  scene: THREE.Group;
  clips: THREE.AnimationClip[];
  height: number;
}

/**
 * Kenney 的原始 walk 动画腿部摆幅约 ±56°，配在 Q 版短腿上像坐姿；
 * 这里把所有旋转轨道朝恒等四元数收缩到 factor 倍（根骨骼位移同比缩小），保留步态节奏。
 */
function softenClip(clip: THREE.AnimationClip, factor: number): THREE.AnimationClip {
  const out = clip.clone();
  const id = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  for (const track of out.tracks) {
    if (track.name.endsWith('.quaternion')) {
      const v = track.values;
      for (let i = 0; i < v.length; i += 4) {
        q.set(v[i]!, v[i + 1]!, v[i + 2]!, v[i + 3]!);
        if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        q.slerp(id, 1 - factor);
        v[i] = q.x;
        v[i + 1] = q.y;
        v[i + 2] = q.z;
        v[i + 3] = q.w;
      }
    } else if (track.name.endsWith('.position') && track.name.startsWith('root')) {
      const v = track.values;
      for (let i = 0; i < v.length; i += 3) {
        v[i] = v[i]! * factor;
        v[i + 1] = v[i + 1]! * factor;
        v[i + 2] = v[i + 2]! * factor;
      }
    }
  }
  return out;
}

export async function loadCharacters(ids: readonly string[]): Promise<Record<string, CharacterInstance>> {
  const loader = new GLTFLoader();
  const wanted = [...new Set(ids.map((id) => VARIANT_OF[id] ?? 'female-a'))];
  const templates = new Map<string, Template>();
  await Promise.all(
    wanted.map(async (variant) => {
      try {
        const gltf = await loader.loadAsync(`${BASE}character-${variant}.glb`);
        const scene = gltf.scene;
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
          }
        });
        const box = new THREE.Box3().setFromObject(scene);
        const height = Math.max(0.1, box.max.y - box.min.y);
        templates.set(variant, { scene, clips: gltf.animations, height });
      } catch {
        // 单个模型加载失败时，该街坊保留程序化人形兜底
      }
    })
  );
  const out: Record<string, CharacterInstance> = {};
  for (const id of ids) {
    const tpl = templates.get(VARIANT_OF[id] ?? 'female-a');
    if (!tpl) continue;
    const root = new THREE.Group();
    root.name = `npc-model-${id}`;
    const model = cloneSkeleton(tpl.scene) as THREE.Group;
    const orient = new THREE.Group();
    orient.add(model);
    orient.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(orient);
    orient.scale.setScalar(TARGET_HEIGHT / Math.max(0.1, rawBox.max.y - rawBox.min.y));
    orient.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orient);
    orient.position.y = -box.min.y;
    root.add(orient);
    const mixer = new THREE.AnimationMixer(model);
    const pick = (name: string): THREE.AnimationClip | null => tpl.clips.find((c) => c.name === name) ?? null;
    const idleClip = pick('idle') ?? tpl.clips[0] ?? null;
    const walkRaw = pick('walk') ?? idleClip;
    const walkClip = walkRaw ? softenClip(walkRaw, 0.45) : null;
    const idle = idleClip ? mixer.clipAction(idleClip) : null;
    const walk = walkClip ? mixer.clipAction(walkClip) : null;
    idle?.play();
    let state = false;
    out[id] = {
      root,
      update(dt, moving, speed) {
        if (moving !== state) {
          state = moving;
          if (moving) {
            idle?.fadeOut(0.18);
            walk?.reset().fadeIn(0.18).play();
          } else {
            walk?.fadeOut(0.18);
            idle?.reset().fadeIn(0.18).play();
          }
        }
        if (walk && moving) walk.timeScale = Math.min(1.5, 0.7 + speed * 0.9);
        mixer.update(Math.min(0.05, Math.max(0, dt)));
      },
    };
  }
  return out;
}
