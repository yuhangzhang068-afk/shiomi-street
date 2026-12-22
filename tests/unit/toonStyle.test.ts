import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  BLOOM,
  GRADE,
  OUTLINE,
  TOON,
  WORLD_PALETTE,
  emissiveScale,
  hexToLinear,
  outlineOn,
  toonTints,
} from '../../src/world/toonPalette';
import type { Rgb } from '../../src/world/toonPalette';
import {
  isOutlineMesh,
  outlineMaterial,
  toonMaterial,
  toonRoleOf,
  toonState,
  toonify,
  updateToonStyle,
} from '../../src/world/toonStyle';
import { MAT } from '../../src/world/chunkBuilder';

const near = (a: number, b: number, eps = 1e-4): void => expect(Math.abs(a - b)).toBeLessThan(eps);
const rgbNear = (a: Rgb, b: Rgb): void => a.forEach((v, i) => near(v, b[i]));

describe('toonPalette 世界色板与风格参数（06 号美术方向）', () => {
  it('色板 token 与 06 §3 逐项一致', () => {
    expect(WORLD_PALETTE).toMatchObject({
      skyTop: '#3A2E6B',
      skyMid: '#C45A8A',
      skyHorizon: '#F2A25A',
      shadow: '#2B2A5C',
      stoneLight: '#B9B4C8',
      stoneDark: '#5B5A86',
      wood: '#7A4A3A',
      tile: '#4A4F78',
      vermilion: '#D2452E',
      lamp: '#FFB45E',
      lampSoft: '#FFD99A',
      water: '#27456E',
    });
    // 描边是深靛紫而不是纯黑：比阴影更暗，且蓝分量高于红绿
    const outline = hexToLinear(WORLD_PALETTE.outline);
    const shadow = hexToLinear(WORLD_PALETTE.shadow);
    expect(outline[2]).toBeGreaterThan(outline[0]);
    expect(outline[0] + outline[1] + outline[2]).toBeLessThan(shadow[0] + shadow[1] + shadow[2]);
    expect(outline.some((v) => v > 0)).toBe(true);
  });

  it('hexToLinear：sRGB → 线性，非法输入报错', () => {
    rgbNear(hexToLinear('#000000'), [0, 0, 0]);
    rgbNear(hexToLinear('#FFFFFF'), [1, 1, 1]);
    rgbNear(hexToLinear('#808080'), [0.2158605, 0.2158605, 0.2158605]);
    expect(() => hexToLinear('#FFF')).toThrow(/#RRGGBB/);
    expect(() => hexToLinear('blue')).toThrow(/#RRGGBB/);
  });

  it('toonTints：傍晚暗部系数 = 石的暗部 ÷ 亮部，中间调夹在暗部与亮部之间', () => {
    const dusk = toonTints(1);
    const light = hexToLinear(WORLD_PALETTE.stoneLight);
    const dark = hexToLinear(WORLD_PALETTE.stoneDark);
    dusk.shadow.forEach((v, i) => near(v, (dark[i] / light[i]) * TOON.duskExposure));
    dusk.light.forEach((v, i) => near(v, TOON.duskLight[i] * TOON.duskExposure));
    // 亮部偏暖：红分量最高
    expect(dusk.light[0]).toBeGreaterThan(dusk.light[1]);
    expect(dusk.light[1]).toBeGreaterThan(dusk.light[2]);
    for (const blend of [0, 0.5, 1]) {
      const t = toonTints(blend);
      t.shadow.forEach((v, i) => {
        expect(v).toBeLessThan(t.mid[i]);
        expect(t.mid[i]).toBeLessThan(t.light[i]);
      });
    }
    // 傍晚的暗部比白天暗、更偏蓝紫；blend 超界被夹住
    expect(toonTints(1).shadow[0]).toBeLessThan(toonTints(0).shadow[0]);
    expect(toonTints(1).shadow[2] / toonTints(1).shadow[0]).toBeGreaterThan(
      toonTints(0).shadow[2] / toonTints(0).shadow[0]
    );
    expect(toonTints(-1)).toEqual(toonTints(0));
    expect(toonTints(2)).toEqual(toonTints(1));
  });

  it('窗与灯笼只在傍晚/夜里点亮；描边按距离开关；调色与 Bloom 参数在规定区间', () => {
    expect(emissiveScale(0)).toBeCloseTo(0.2);
    expect(emissiveScale(0.25)).toBeCloseTo(0.2);
    expect(emissiveScale(1)).toBeCloseTo(1);
    expect(emissiveScale(0.5)).toBeGreaterThan(emissiveScale(0.3));
    expect(OUTLINE.widthMin).toBeGreaterThanOrEqual(0.02);
    expect(OUTLINE.widthMax).toBeLessThanOrEqual(0.04);
    expect(outlineOn(0)).toBe(true);
    expect(outlineOn(OUTLINE.maxDistance)).toBe(true);
    expect(outlineOn(OUTLINE.maxDistance + 0.01)).toBe(false);
    // 滞回区间：已开启状态下超过 maxDistance 但未过 offDistance 仍保持开启，且进出阈值差 ≥15%
    expect(OUTLINE.offDistance / OUTLINE.maxDistance).toBeGreaterThanOrEqual(1.15);
    expect(outlineOn(OUTLINE.maxDistance + 1, true)).toBe(true);
    expect(outlineOn(OUTLINE.offDistance, true)).toBe(true);
    expect(outlineOn(OUTLINE.offDistance + 0.01, true)).toBe(false);
    // 饱和度 +15–25%；阴影乘数偏紫蓝、高光乘数偏橙
    expect(GRADE.saturation).toBeGreaterThanOrEqual(1.15);
    expect(GRADE.saturation).toBeLessThanOrEqual(1.25);
    expect(GRADE.shadowTint[2]).toBeGreaterThan(GRADE.shadowTint[0]);
    expect(GRADE.highlightTint[0]).toBeGreaterThan(GRADE.highlightTint[2]);
    // Bloom 加强只落在灯笼与窗口（线性亮度 ≥ 1）上：强度与半径不低于原值，软膝不得低到把受光石材（≈0.4）也晕开
    expect(BLOOM.intensity).toBeGreaterThanOrEqual(0.72);
    expect(BLOOM.radius).toBeGreaterThanOrEqual(0.7);
    expect(BLOOM.luminanceThreshold - BLOOM.luminanceSmoothing).toBeGreaterThan(0.5);
    expect(BLOOM.luminanceThreshold).toBeLessThan(1);
    // 3 阶渐变：前两档为暗部，ramp 两个区间递增
    expect(TOON.gradient).toHaveLength(4);
    expect(TOON.gradient[0]).toBe(0);
    expect(TOON.gradient[1]).toBe(0);
    expect(TOON.gradient[3]).toBe(1);
    expect(TOON.ramp[0]).toBeLessThan(TOON.ramp[1]);
    expect(TOON.ramp[1]).toBeLessThan(TOON.ramp[2]);
    expect(TOON.ramp[2]).toBeLessThan(TOON.ramp[3]);
  });
});

describe('toonStyle 卡通着色与描边外壳', () => {
  type Shader = Parameters<NonNullable<THREE.Material['onBeforeCompile']>>[0];
  const fakeShader = (): Shader =>
    ({ uniforms: {}, fragmentShader: 'void main(){\n#include <opaque_fragment>\n}' }) as Shader;

  it('按材质名推断分工', () => {
    expect(toonRoleOf('bridge_ashlar')).toBe('stone');
    expect(toonRoleOf('toon_glow')).toBe('light');
    expect(toonRoleOf('shrine_window')).toBe('light');
    expect(toonRoleOf('roof_tile')).toBe('roof');
    expect(toonRoleOf('torii_vermilion')).toBe('paint');
    expect(toonRoleOf('oak_planks')).toBe('wood');
    expect(toonRoleOf('deck_paving')).toBe('paving');
    expect(toonRoleOf('river_water')).toBe('water');
    expect(toonRoleOf('hillside_grass')).toBe('leaf');
    expect(toonRoleOf('wall_plaster')).toBe('plaster');
    expect(toonRoleOf('')).toBe('stone');
  });

  it('toonMaterial：3 阶梯度贴图、共用 program、共用 uniform，灯光类自发光随昼夜', () => {
    const stone = toonMaterial({ name: 'bridge_ashlar', color: 0xb9b4c8 });
    const glow = toonMaterial({ name: 'toon_glow', emissive: 0xffb45e, emissiveIntensity: 2 });
    expect(stone).toBeInstanceOf(THREE.MeshToonMaterial);
    // 金属度一律 0：卡通材质上根本没有金属度这个属性
    expect('metalness' in stone).toBe(false);
    const ramp = stone.gradientMap as THREE.DataTexture;
    expect(ramp.image.width).toBe(TOON.gradient.length);
    expect(ramp.minFilter).toBe(THREE.NearestFilter);
    expect(glow.emissive.getHex()).toBe(0xffb45e);
    expect(glow.emissiveIntensity).toBe(2);
    expect(stone.customProgramCacheKey()).toBe(glow.customProgramCacheKey());

    const a = fakeShader();
    const b = fakeShader();
    stone.onBeforeCompile(a, null as unknown as THREE.WebGLRenderer);
    glow.onBeforeCompile(b, null as unknown as THREE.WebGLRenderer);
    expect(a.fragmentShader).toContain('toonKey');
    expect(a.fragmentShader.match(/#include <opaque_fragment>/g)).toHaveLength(1);
    // uniform 声明插在 main() 之前
    expect(a.fragmentShader.indexOf('uniform vec3 uShadowTint')).toBeGreaterThan(-1);
    expect(a.fragmentShader.indexOf('uniform vec3 uShadowTint')).toBeLessThan(a.fragmentShader.indexOf('void main'));
    for (const key of ['uShadowTint', 'uMidTint', 'uLightTint', 'uRimColor', 'uSunLight', 'uRamp'])
      expect(a.uniforms[key]).toBe(b.uniforms[key]);
    expect(a.uniforms.uSpecular).not.toBe(b.uniforms.uSpecular);
    // 石材不受“窗灯昼夜倍率”影响，灯光类受影响
    updateToonStyle(0);
    expect((a.uniforms.uEmissive as { value: number }).value).toBe(1);
    expect((b.uniforms.uEmissive as { value: number }).value).toBeCloseTo(0.2);
    updateToonStyle(1);
    expect((b.uniforms.uEmissive as { value: number }).value).toBeCloseTo(1);
  });

  it('updateToonStyle 把三阶色与方向光写进共用 uniform', () => {
    updateToonStyle(1);
    const state = toonState();
    rgbNear(state.shadow, toonTints(1).shadow);
    rgbNear(state.mid, toonTints(1).mid);
    rgbNear(state.light, toonTints(1).light);
    rgbNear(state.rim, toonTints(1).rim);
    expect(state.emissive).toBeCloseTo(1);
    updateToonStyle(0.5);
    expect(toonState().emissive).toBeCloseTo(emissiveScale(0.5));
    expect(toonState().shadow).not.toEqual(state.shadow);
  });

  it('toonify：整体换卡通材质、同源材质共享、描边外壳单独登记并按距离开关', () => {
    const shared = new THREE.MeshStandardMaterial({ name: 'bridge_ashlar' });
    shared.map = new THREE.Texture();
    shared.emissive.set(0x000000);
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const a = new THREE.Mesh(geometry, shared);
    const b = new THREE.Mesh(geometry, shared);
    const lamp = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ name: 'toon_glow', emissive: 0xffb45e }));
    const shellDeck = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ name: 'hull' }));
    shellDeck.name = 'outline_deck';
    const shellPost = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ name: 'toon_outline' }));
    const model = new THREE.Group();
    model.add(a, b, lamp, shellDeck, shellPost, new THREE.PointLight(0xffffff, 1));

    const style = toonify(model);
    expect(style.meshes).toBe(3);
    expect(style.outlines).toBe(2);
    expect(a.material).toBeInstanceOf(THREE.MeshToonMaterial);
    expect(a.material).toBe(b.material);
    const stoneMat = a.material as unknown as THREE.MeshToonMaterial;
    expect(stoneMat.map).toBe(shared.map);
    expect('metalness' in stoneMat).toBe(false);
    expect(stoneMat.vertexColors).toBe(false);
    expect((lamp.material as unknown as THREE.MeshToonMaterial).emissive.getHex()).toBe(0xffb45e);
    expect(a.castShadow).toBe(true);
    expect(a.receiveShadow).toBe(true);
    expect(shellDeck.material).toBe(outlineMaterial());
    expect(shellPost.material).toBe(outlineMaterial());
    expect(outlineMaterial().side).toBe(THREE.BackSide);
    expect(outlineMaterial().color.getHexString()).toBe(WORLD_PALETTE.outline.slice(1).toLowerCase());
    expect(shellDeck.castShadow).toBe(false);
    expect(isOutlineMesh('deck', shared)).toBe(false);
    expect(isOutlineMesh('outline_deck', shared)).toBe(true);
    expect(isOutlineMesh('deck', [shared, outlineMaterial()])).toBe(true);

    style.update(OUTLINE.maxDistance);
    expect(shellDeck.visible).toBe(true);
    // 滞回带内不抖动关闭
    style.update(OUTLINE.maxDistance + 1);
    expect(shellDeck.visible).toBe(true);
    // 超过 offDistance 才关闭；回退带内不立即重新开启
    style.update(OUTLINE.offDistance + 0.1);
    expect(shellDeck.visible).toBe(false);
    expect(shellPost.visible).toBe(false);
    style.update(OUTLINE.offDistance - 1);
    expect(shellDeck.visible).toBe(false);
    style.update(OUTLINE.maxDistance);
    expect(shellDeck.visible).toBe(true);
    expect(a.visible).toBe(true);
    // 抖动淡入期间关闭描边，避免半透明噪点外圈
    style.setFade(0.4);
    style.update(10);
    expect(shellDeck.visible).toBe(false);
    style.setFade(1);
    style.update(10);
    expect(shellDeck.visible).toBe(true);
    const flat = toonify(model, { outline: false });
    flat.update(1);
    expect(shellDeck.visible).toBe(false);
  });

  it('占位材质表 MAT 已接入同一套卡通材质', () => {
    for (const [key, mat] of Object.entries(MAT)) {
      if (key === 'glow' || key === 'glowSoft') {
        expect(mat).toBeInstanceOf(THREE.MeshBasicMaterial);
        continue;
      }
      expect(mat, key).toBeInstanceOf(THREE.MeshToonMaterial);
      expect((mat as THREE.MeshToonMaterial).customProgramCacheKey()).toBe('shiomi-toon');
    }
    expect(MAT.glow.color.getHexString()).toBe(WORLD_PALETTE.lamp.slice(1).toLowerCase());
    expect(MAT.water.transparent).toBe(true);
  });
});
