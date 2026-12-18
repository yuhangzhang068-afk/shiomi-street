// 借用 postprocessing（pmndrs，MIT）做 Bloom：让灯笼、窗光与古堡暖窗在雨夜里发光。
import * as THREE from 'three';
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from 'postprocessing';

export interface PostFX {
  render(delta: number): void;
  setSize(width: number, height: number): void;
}

export function createPostFX(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): PostFX | null {
  try {
    const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      intensity: 0.72,
      luminanceThreshold: 0.66,
      luminanceSmoothing: 0.24,
      mipmapBlur: true,
    });
    composer.addPass(new EffectPass(camera, bloom));
    return {
      render: (delta: number) => composer.render(delta),
      setSize: (width: number, height: number) => composer.setSize(width, height),
    };
  } catch {
    return null;
  }
}
