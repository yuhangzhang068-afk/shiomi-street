// 借用 postprocessing（pmndrs，MIT）做 Bloom 与日漫风调色：灯笼、窗光与古堡暖窗在雨夜里发光，
// 阴影偏紫、高光偏橙、饱和度略提（参数来自 world/toonPalette，06 号美术方向 §2.4）。
import * as THREE from 'three';
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass } from 'postprocessing';
import { BLOOM, GRADE } from '../world/toonStyle';

export interface PostFX {
  render(delta: number): void;
  setSize(width: number, height: number): void;
}

// 在线性 HDR 空间里做：先提饱和，再按亮度把阴影推向紫、高光推向橙。
const GRADE_SHADER = /* glsl */ `
uniform float uSaturation;uniform vec3 uShadowTint;uniform vec3 uHighlightTint;uniform float uStrength;
uniform float uShadowMax;uniform float uHighlightMin;
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
	vec3 c=inputColor.rgb;
	float l=dot(c,vec3(.2126,.7152,.0722));
	c=mix(vec3(l),c,uSaturation);
	c*=mix(vec3(1.),uShadowTint,(1.-smoothstep(0.,uShadowMax,l))*uStrength);
	c*=mix(vec3(1.),uHighlightTint,smoothstep(uHighlightMin,uHighlightMin*2.,l)*uStrength);
	outputColor=vec4(c,inputColor.a);
}`;

const tint = (rgb: readonly [number, number, number]): THREE.Uniform => new THREE.Uniform(new THREE.Vector3(...rgb));

export function createPostFX(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): PostFX | null {
  try {
    const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      intensity: BLOOM.intensity,
      luminanceThreshold: BLOOM.luminanceThreshold,
      luminanceSmoothing: BLOOM.luminanceSmoothing,
      radius: BLOOM.radius,
      mipmapBlur: true,
    });
    const grade = new Effect('ToonGrade', GRADE_SHADER, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ['uSaturation', new THREE.Uniform(GRADE.saturation)],
        ['uShadowTint', tint(GRADE.shadowTint)],
        ['uHighlightTint', tint(GRADE.highlightTint)],
        ['uStrength', new THREE.Uniform(GRADE.strength)],
        ['uShadowMax', new THREE.Uniform(GRADE.shadowMax)],
        ['uHighlightMin', new THREE.Uniform(GRADE.highlightMin)],
      ]),
    });
    composer.addPass(new EffectPass(camera, bloom, grade));
    return {
      render: (delta: number) => composer.render(delta),
      setSize: (width: number, height: number) => composer.setSize(width, height),
    };
  } catch {
    return null;
  }
}
