// 位置与 HUD 同步：0.1 秒节拍刷新地点名、小地图、互动提示、到访记录与性能面板。
import type * as THREE from 'three';
import { districtFor, formatProgress, shopAt } from '../core/navigation';
import type { QualityTier } from '../core/performance';
import type { Shop } from '../core/types';
import type { Hud } from '../ui/hud';
import { drawMinimap } from '../ui/minimap';
import { renderPerfPanel } from '../ui/perfPanel';
import type { StreetHub } from './streetHub';

export interface PlaceSyncDeps {
  camera: THREE.PerspectiveCamera;
  mini: HTMLCanvasElement;
  shops: readonly Shop[];
  hud: Hud;
  hub: StreetHub;
  visited: Set<string>;
  ambient: { setInterior(inside: boolean): void };
  setInside(inside: boolean): void;
  perfVisible(): boolean;
  perfState(): { fps: number; draws: number; triangles: number; tier: QualityTier };
  getYaw(): number;
}

export function createPlaceSync(deps: PlaceSyncDeps): { tick(): void; perf(): void } {
  const { camera, mini, shops, hud, hub, visited, ambient } = deps;
  return {
    tick(): void {
      const { x, z } = camera.position;
      const district = districtFor(z, x);
      const shop = shopAt(shops, x, z);
      if (shop && !visited.has(shop.name)) {
        visited.add(shop.name);
        hub.visitShop(shop.name);
      }
      hub.setCurrentShop(shop ? shop.name : null);
      deps.setInside(Boolean(shop));
      ambient.setInterior(Boolean(shop));
      const lang = hub.settings.lang;
      const districtName = lang === 'en' ? district.nameEn : district.name;
      const name = shop ? (lang === 'en' ? shop.en : shop.name) : districtName;
      hud.setPlace(districtName, name);
      hud.setProgress(formatProgress(z));
      drawMinimap(mini, shops, x, z, deps.getYaw());
      hub.update(x, z);
    },
    perf(): void {
      if (!deps.perfVisible()) return;
      const s = deps.perfState();
      renderPerfPanel({ lang: hub.settings.lang, fps: s.fps, draws: s.draws, triangles: s.triangles, tier: s.tier });
    },
  };
}
