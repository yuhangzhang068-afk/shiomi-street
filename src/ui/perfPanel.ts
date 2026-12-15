// 性能面板（按 P 开关）：显示帧率、绘制调用、三角形、堆内存与当前画质档位。
import { t } from '../core/i18n';
import { PERF_BUDGET } from '../core/performance';
import type { QualityTier } from '../core/performance';
import type { Lang } from '../core/weather';
import { byId } from './dom';

export interface PerfSnapshot {
  lang: Lang;
  fps: number;
  draws: number;
  triangles: number;
  tier: QualityTier;
}

export function renderPerfPanel(snapshot: PerfSnapshot): void {
  const { lang, fps, draws, triangles, tier } = snapshot;
  const perfAny = performance as Performance & { memory?: { usedJSHeapSize: number } };
  const heapMB = perfAny.memory ? perfAny.memory.usedJSHeapSize / 1048576 : null;
  const over = fps > 0 && fps < PERF_BUDGET.fpsTarget;
  const row = (label: string, value: string): string => `<span>${t(lang, label)} ${value}</span>`;
  byId('perf').innerHTML =
    `<b>${t(lang, 'perf.title')}</b>` +
    row('perf.fps', fps.toFixed(1)) +
    row('perf.draws', `${draws}/${PERF_BUDGET.drawCallsMax}`) +
    row('perf.triangles', String(triangles)) +
    row('perf.heap', heapMB === null ? '—' : `${heapMB.toFixed(1)} MB`) +
    row('perf.tier', tier) +
    `<span class="${over ? 'over' : 'ok'}">${over ? t(lang, 'perf.over') : t(lang, 'perf.ok')}</span>`;
}
