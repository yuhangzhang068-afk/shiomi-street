import { describe, expect, it } from 'vitest';
import manifestRaw from '../../public/models/hero/manifest.json';
import { heroDecision, parseHeroManifest } from '../../src/core/heroAssets';

describe('heroAssets manifest 与回退决策', () => {
  it('仓库 manifest 合法：7 个英雄资产，已交付的有三角面数、未交付的仍是占位', () => {
    const { manifest, errors } = parseHeroManifest(manifestRaw);
    expect(errors).toEqual([]);
    expect(manifest!.assets).toHaveLength(7);
    expect(manifest!.assets.map((a) => a.file)).toEqual([
      'hero_bridge.glb',
      'hero_torii_steps.glb',
      'hero_castle.glb',
      'hero_lamps.glb',
      'hero_shop_akari.glb',
      'hero_shop_sen.glb',
      'hero_shop_ushio.glb',
    ]);
    for (const asset of manifest!.assets) {
      expect(['placeholder', 'delivered']).toContain(asset.status);
      expect(asset.license).toBe('CC0-1.0');
      expect(asset.triangles).toBeLessThanOrEqual(30000);
      if (asset.status === 'delivered') expect(asset.triangles).toBeGreaterThan(0);
    }
  });

  it('回退决策：未交付/缺失/超预算回退占位，已交付才加载', () => {
    const { manifest } = parseHeroManifest(manifestRaw);
    expect(heroDecision(manifest, undefined)).toEqual({ action: 'none' });
    // 仓库里的资产可能已全部交付，占位分支用一条构造的条目来测。
    const pending = { ...manifest!.assets[0]!, status: 'placeholder' as const };
    expect(heroDecision({ ...manifest!, assets: [pending] }, pending.file)).toMatchObject({
      action: 'fallback',
      reason: 'placeholder pending',
    });
    const shipped = manifest!.assets.find((a) => a.status === 'delivered');
    if (shipped) expect(heroDecision(manifest, shipped.file)).toMatchObject({ action: 'load' });
    expect(heroDecision(manifest, 'hero_unknown.glb')).toMatchObject({
      action: 'fallback',
      reason: 'asset not listed',
    });
    expect(heroDecision(null, 'hero_bridge.glb')).toMatchObject({ action: 'fallback', reason: 'manifest missing' });
    const delivered = {
      version: 1,
      assets: [{ ...manifest!.assets[0]!, status: 'delivered' as const, triangles: 12000 }],
    };
    expect(heroDecision(delivered, 'hero_bridge.glb')).toMatchObject({ action: 'load' });
    const heavy = {
      version: 1,
      assets: [{ ...manifest!.assets[0]!, status: 'delivered' as const, triangles: 45000 }],
    };
    expect(heroDecision(heavy, 'hero_bridge.glb')).toMatchObject({
      action: 'fallback',
      reason: 'over triangle budget',
    });
  });

  it('坏 manifest 条目报错', () => {
    expect(parseHeroManifest({}).errors[0]).toContain('expected');
    const bad = parseHeroManifest({
      assets: [
        {
          name: 'x',
          file: 'x.obj',
          anchor: [0, 0],
          bbox: [1, 2, 3],
          triangles: -1,
          license: '',
          source: '',
          status: 'wip',
        },
      ],
    });
    expect(bad.errors.join('\n')).toContain('file must be .glb');
    expect(bad.manifest).toBeNull();
  });
});
