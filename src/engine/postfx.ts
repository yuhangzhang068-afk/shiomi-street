// 借用 postprocessing（pmndrs，MIT）做 Bloom 与日漫风调色：灯笼、窗光与古堡暖窗在雨夜里发光，
// 阴影偏紫、高光偏橙、饱和度略提（参数来自 world/toonPalette，06 号美术方向 §2.4）。
// F2 起按 z 向大气曲线微调 Bloom 强度、饱和度与冷暖（区域过渡）。
import * as THREE from 'three';
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ShaderPass } from 'postprocessing';
import type { Atmosphere } from '../core/atmosphere';
import type { SolarState } from '../core/vista';
import { BLOOM, GRADE } from '../world/toonStyle';

export interface PostFX {
  render(delta: number): void;
  setSize(width: number, height: number): void;
  update(air: Atmosphere, solar?: SolarState): void;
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

// 冷（warm=-1）与暖（warm=+1）两端的调色乘数。
const SHADOW_COOL = [0.86, 0.92, 1.24] as const;
const SHADOW_WARM = [0.98, 0.88, 1.18] as const;
const HIGH_COOL = [1.04, 1.05, 0.98] as const;
const HIGH_WARM = [1.15, 1.0, 0.8] as const;

const tint = (rgb: readonly [number, number, number]): THREE.Uniform => new THREE.Uniform(new THREE.Vector3(...rgb));

function mixWarm(out: THREE.Vector3, warm: number, cool: readonly number[], hot: readonly number[]): void {
  const k = (Math.max(-1, Math.min(1, warm)) + 1) / 2;
  out.set(
    cool[0]! + (hot[0]! - cool[0]!) * k,
    cool[1]! + (hot[1]! - cool[1]!) * k,
    cool[2]! + (hot[2]! - cool[2]!) * k
  );
}

// 场景偶尔会算出一个 NaN/无穷像素，Bloom 的 mipmap 模糊会把它扩散成整屏黑帧，进 Bloom 前先清掉。
const sanitizePass = (): ShaderPass =>
  new ShaderPass(
    new THREE.ShaderMaterial({
      uniforms: { inputBuffer: new THREE.Uniform(null) },
      vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `uniform sampler2D inputBuffer;varying vec2 vUv;
void main(){vec4 c=texture2D(inputBuffer,vUv);
bool bad=any(isnan(c.rgb))||any(isinf(c.rgb));
gl_FragColor=vec4(bad?vec3(0.):min(c.rgb,vec3(1000.)),1.);}`,
      depthWrite: false,
      depthTest: false,
    })
  );

export function createPostFX(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): PostFX | null {
  try {
    const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(sanitizePass());
    const bloom = new BloomEffect({
      intensity: BLOOM.intensity,
      luminanceThreshold: BLOOM.luminanceThreshold,
      luminanceSmoothing: BLOOM.luminanceSmoothing,
      radius: BLOOM.radius,
      mipmapBlur: true,
    });
    const uSat = new THREE.Uniform<number>(GRADE.saturation);
    const uShadowTint = tint(GRADE.shadowTint);
    const uHighlightTint = tint(GRADE.highlightTint);
    const grade = new Effect('ToonGrade', GRADE_SHADER, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ['uSaturation', uSat],
        ['uShadowTint', uShadowTint],
        ['uHighlightTint', uHighlightTint],
        ['uStrength', new THREE.Uniform(GRADE.strength)],
        ['uShadowMax', new THREE.Uniform(GRADE.shadowMax)],
        ['uHighlightMin', new THREE.Uniform(GRADE.highlightMin)],
      ]),
    });
    composer.addPass(new EffectPass(camera, bloom, grade));
    return {
      render: (delta: number) => composer.render(delta),
      setSize: (width: number, height: number) => composer.setSize(width, height),
      update: (air: Atmosphere, solar?: SolarState) => {
        const golden = solar ? Math.min(1, solar.dawn + solar.dusk) : 0;
        bloom.intensity = BLOOM.intensity * air.bloom * (1 + 0.16 * golden);
        uSat.value = GRADE.saturation * air.sat * (1 + 0.08 * golden);
        const warmShift = solar
          ? Math.max(-1, Math.min(1, air.skyWarm + golden * 0.55 - solar.nightMix * 0.12))
          : air.skyWarm;
        mixWarm(uShadowTint.value as THREE.Vector3, warmShift, SHADOW_COOL, SHADOW_WARM);
        mixWarm(uHighlightTint.value as THREE.Vector3, warmShift, HIGH_COOL, HIGH_WARM);
      },
    };
  } catch {
    return null;
  }
}
