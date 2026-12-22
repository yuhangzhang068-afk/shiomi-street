// 日漫风全局风格层（06 号美术方向 §2）：卡通着色、描边外壳与世界色板的运行时落地。
// 着色 = 3 阶渐变（暗部冷紫蓝 / 中间调 / 亮部暖橙）+ 窄高光 + 边缘光；金属度一律 0，不读 glTF 里的 PBR。
import * as THREE from 'three';
import { PALETTE, lightingValues } from '../core/daynight';
import { TOON, WORLD_PALETTE, emissiveScale, hexToLinear, outlineOn, toonTints } from './toonPalette';
import type { Rgb } from './toonPalette';

export * from './toonPalette';

/** 材质分工：决定高光宽度、高光强度与边缘光强度。 */
export type ToonRole = 'stone' | 'paving' | 'wood' | 'roof' | 'plaster' | 'paint' | 'leaf' | 'light' | 'water';

interface RoleSpec {
  spec: number;
  shininess: number;
  rim: number;
}

const ROLE: Record<ToonRole, RoleSpec> = {
  stone: { spec: 0.1, shininess: 22, rim: 0.55 },
  paving: { spec: 0.34, shininess: 30, rim: 0.35 },
  wood: { spec: 0.08, shininess: 18, rim: 0.45 },
  roof: { spec: 0.36, shininess: 34, rim: 0.4 },
  plaster: { spec: 0.05, shininess: 16, rim: 0.7 },
  paint: { spec: 0.4, shininess: 46, rim: 0.5 },
  leaf: { spec: 0.04, shininess: 14, rim: 0.3 },
  light: { spec: 0.12, shininess: 30, rim: 0.2 },
  water: { spec: 0.9, shininess: 90, rim: 0.5 },
};

const ROLE_BY_PATTERN: ReadonlyArray<readonly [RegExp, ToonRole]> = [
  [/glow|lamp|window|paper|lantern|emissive/i, 'light'],
  [/roof|tile/i, 'roof'],
  [/wood|timber|bark|plank/i, 'wood'],
  [/vermilion|lacquer|paint/i, 'paint'],
  [/plaster|stucco/i, 'plaster'],
  [/paving|path|deck|ground|floor/i, 'paving'],
  [/water|river/i, 'water'],
  [/leaf|grass|moss|foliage/i, 'leaf'],
];

/** 从材质名或网格名推断分工（Blender 导出与占位材质表共用同一套命名）。 */
export function toonRoleOf(name: string): ToonRole {
  for (const [pattern, role] of ROLE_BY_PATTERN) if (pattern.test(name)) return role;
  return 'stone';
}

const U = {
  uShadowTint: { value: new THREE.Color() },
  uMidTint: { value: new THREE.Color() },
  uLightTint: { value: new THREE.Color() },
  uRimColor: { value: new THREE.Color() },
  uSunLight: { value: new THREE.Color() },
  uRamp: { value: new THREE.Vector4(...TOON.ramp) },
};
/** 窗与灯笼共用的自发光倍率：随昼夜由 updateToonStyle 写入。 */
const LIGHT = { uEmissive: { value: 1 } };
const SUN = hexToLinear(PALETTE.sun);

let ramp: THREE.DataTexture | null = null;

function gradientMap(): THREE.DataTexture {
  if (!ramp) {
    const data = new Uint8Array(TOON.gradient.length * 4);
    TOON.gradient.forEach((v, i) => {
      data[i * 4] = Math.round(v * 255);
      data[i * 4 + 3] = 255;
    });
    ramp = new THREE.DataTexture(data, TOON.gradient.length, 1, THREE.RGBAFormat);
    ramp.minFilter = THREE.NearestFilter;
    ramp.magFilter = THREE.NearestFilter;
    ramp.generateMipmaps = false;
    ramp.needsUpdate = true;
  }
  return ramp;
}

const TOON_PARS = /* glsl */ `
uniform vec3 uShadowTint;uniform vec3 uMidTint;uniform vec3 uLightTint;uniform vec3 uRimColor;uniform vec3 uSunLight;
uniform vec4 uRamp;uniform float uSpecular;uniform float uShininess;uniform float uRim;uniform float uEmissive;
uniform float uFade;uniform float uFadeInv;
float toonBayer(vec2 p){
	vec2 q=mod(floor(p),4.);
	float i=q.x+q.y*4.;
	return (mod(i*5.+q.y*3.,16.)+0.5)/16.;
}
`;

// 接在光照累加之后：用“实际受光 ÷ 应受光”得到受光系数（含阴影贴图），再按三阶渐变取色；支持 4x4 抖动淡入淡出。
const TOON_OUT = /* glsl */ `
{
	if(uFadeInv<0.5){if(uFade<0.999&&toonBayer(gl_FragCoord.xy)>=uFade)discard;}
	else{if(uFade>0.001&&toonBayer(gl_FragCoord.xy)<uFade)discard;}
	vec3 toonLum=vec3(.2126,.7152,.0722);
	float toonFull=max(1e-4,dot(diffuseColor.rgb*uSunLight*RECIPROCAL_PI,toonLum));
	float toonKey=clamp(dot(reflectedLight.directDiffuse,toonLum)/toonFull,0.,1.);
	float toonMid=smoothstep(uRamp.x,uRamp.y,toonKey);
	float toonHi=smoothstep(uRamp.z,uRamp.w,toonKey);
	vec3 toon=diffuseColor.rgb*mix(mix(uShadowTint,uMidTint,toonMid),uLightTint,toonHi);
	#if ( NUM_DIR_LIGHTS > 0 )
	vec3 toonH=normalize(directionalLight.direction+geometryViewDir);
	float toonSpec=pow(max(dot(geometryNormal,toonH),0.),uShininess);
	toon+=uLightTint*smoothstep(.35,.65,toonSpec)*toonHi*uSpecular;
	#endif
	float toonRim=pow(1.-max(dot(geometryNormal,geometryViewDir),0.),2.6);
	toon+=uRimColor*toonRim*uRim*(.35+.65*toonHi);
	outgoingLight=toon+totalEmissiveRadiance*uEmissive;
}
#include <opaque_fragment>
`;

function patchToon(
  spec: RoleSpec,
  light: boolean,
  fade: { value: number },
  fadeInv: { value: number }
): NonNullable<THREE.Material['onBeforeCompile']> {
  return (sh) => {
    Object.assign(sh.uniforms, U, {
      uSpecular: { value: spec.spec },
      uShininess: { value: spec.shininess },
      uRim: { value: spec.rim },
      uEmissive: light ? LIGHT.uEmissive : { value: 1 },
      uFade: fade,
      uFadeInv: fadeInv,
    });
    sh.fragmentShader = TOON_PARS + sh.fragmentShader.replace('#include <opaque_fragment>', TOON_OUT);
  };
}

export interface ToonOptions {
  name?: string;
  role?: ToonRole;
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  emissive?: THREE.ColorRepresentation;
  emissiveMap?: THREE.Texture | null;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  vertexColors?: boolean;
  alphaTest?: number;
  fade?: { value: number };
  fadeInv?: { value: number };
}

/** 造一个卡通材质：只认 baseColor 贴图与自发光，法线/金属度/粗糙度贴图一律不读。 */
export function toonMaterial(o: ToonOptions): THREE.MeshToonMaterial {
  const role = o.role ?? toonRoleOf(o.name ?? '');
  const fade = o.fade ?? { value: 1 };
  const fadeInv = o.fadeInv ?? { value: 0 };
  const mat = new THREE.MeshToonMaterial({
    name: o.name ?? `toon_${role}`,
    color: o.color ?? 0xffffff,
    map: o.map ?? null,
    gradientMap: gradientMap(),
    emissive: o.emissive ?? 0x000000,
    emissiveMap: o.emissiveMap ?? null,
    emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
    vertexColors: o.vertexColors ?? false,
    alphaTest: o.alphaTest ?? 0,
  });
  mat.userData.fade = fade;
  mat.userData.fadeInv = fadeInv;
  mat.onBeforeCompile = patchToon(ROLE[role], role === 'light', fade, fadeInv);
  // 所有卡通材质的着色器代码相同，共用一个 program。
  mat.customProgramCacheKey = (): string => 'shiomi-toon';
  return mat;
}

const OUTLINE_NAME = /outline/i;
let outline: THREE.MeshBasicMaterial | null = null;

/** 描边材质：深靛紫、不受光，只画外壳的背面（反向外壳描边）。 */
export function outlineMaterial(): THREE.MeshBasicMaterial {
  outline ??= new THREE.MeshBasicMaterial({ color: WORLD_PALETTE.outline, side: THREE.BackSide });
  outline.name = 'toon_outline';
  return outline;
}

export function isOutlineMesh(name: string, material: THREE.Material | THREE.Material[]): boolean {
  const names = Array.isArray(material) ? material.map((m) => m.name) : [material.name];
  return [name, ...names].some((n) => OUTLINE_NAME.test(n));
}

function toonFrom(src: THREE.Material, fade: { value: number }, fadeInv: { value: number }): THREE.Material {
  const s = src as THREE.MeshStandardMaterial;
  return toonMaterial({
    name: s.name,
    color: s.color,
    map: s.map,
    emissive: s.emissive,
    emissiveMap: s.emissiveMap,
    emissiveIntensity: s.emissiveIntensity,
    transparent: s.transparent,
    opacity: s.opacity,
    side: s.side,
    vertexColors: s.vertexColors,
    alphaTest: s.alphaTest,
    fade,
    fadeInv,
  });
}

export interface ToonStyle {
  model: THREE.Object3D;
  /** 换成卡通材质的网格数。 */
  meshes: number;
  /** 描边外壳网格数。 */
  outlines: number;
  /** 相机移动后调用：按带滞回的距离开关描边外壳。 */
  update(cameraDistance: number): void;
  /** 0..1 抖动淡入进度（invert=true 用于占位体互补淡出）。 */
  setFade(value: number, invert?: boolean): void;
}

/** 把加载好的英雄资产整体换成日漫风：材质统一卡通化，描边外壳单独登记。同一源材质只转换一次。 */
export function toonify(model: THREE.Object3D, opts: { outline?: boolean } = {}): ToonStyle {
  const fade = { value: 1 };
  const fadeInv = { value: 0 };
  const cache = new Map<THREE.Material, THREE.Material>();
  const convert = (m: THREE.Material): THREE.Material => {
    let out = cache.get(m);
    if (!out) {
      out = toonFrom(m, fade, fadeInv);
      cache.set(m, out);
    }
    return out;
  };
  const shells: THREE.Mesh[] = [];
  let meshes = 0;
  let outlineActive = false;
  model.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (isOutlineMesh(obj.name, obj.material)) {
      shells.push(obj);
      obj.material = outlineMaterial();
      obj.castShadow = false;
      obj.receiveShadow = false;
      return;
    }
    obj.material = Array.isArray(obj.material) ? obj.material.map(convert) : convert(obj.material);
    obj.castShadow = true;
    obj.receiveShadow = true;
    meshes += 1;
  });
  return {
    model,
    meshes,
    outlines: shells.length,
    update(cameraDistance) {
      outlineActive = opts.outline !== false && outlineOn(cameraDistance, outlineActive);
      const show = outlineActive && fade.value >= 0.72;
      for (const shell of shells) shell.visible = show;
    },
    setFade(value, invert = false) {
      fade.value = Math.max(0, Math.min(1, value));
      fadeInv.value = invert ? 1 : 0;
      if (fade.value < 0.72) for (const shell of shells) shell.visible = false;
    },
  };
}

/** 每帧调用：按昼夜混合值刷新全部卡通材质共用的三阶色、边缘光、方向光与自发光倍率。 */
export function updateToonStyle(blend: number): void {
  const t = toonTints(blend);
  U.uShadowTint.value.setRGB(...t.shadow);
  U.uMidTint.value.setRGB(...t.mid);
  U.uLightTint.value.setRGB(...t.light);
  U.uRimColor.value.setRGB(...t.rim);
  U.uSunLight.value.setRGB(...SUN).multiplyScalar(lightingValues(blend).sunIntensity);
  LIGHT.uEmissive.value = emissiveScale(blend);
}

/** 当前共用 uniform 的读数（QA 与单测用）。 */
export function toonState(): { shadow: Rgb; mid: Rgb; light: Rgb; rim: Rgb; emissive: number } {
  const rgb = (c: THREE.Color): Rgb => [c.r, c.g, c.b];
  return {
    shadow: rgb(U.uShadowTint.value),
    mid: rgb(U.uMidTint.value),
    light: rgb(U.uLightTint.value),
    rim: rgb(U.uRimColor.value),
    emissive: LIGHT.uEmissive.value,
  };
}
