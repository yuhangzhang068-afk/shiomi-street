// 性能预算与画质档位：纯函数，引擎采集数据后在这里判定。
export type QualityTier = 'high' | 'medium' | 'low';

export const QUALITY_TIERS: readonly QualityTier[] = ['high', 'medium', 'low'];

export const TIER_PIXEL_RATIO_CAP: Record<QualityTier, number> = { high: 1.55, medium: 1.1, low: 0.8 };

export const PERF_BUDGET = {
  /** 目标帧率（fps）。 */
  fpsTarget: 45,
  /** 主画面单帧绘制调用上限。 */
  drawCallsMax: 220,
  /** JS 堆内存上限（MB），仅 Chromium 系浏览器有 performance.memory。 */
  heapMBMax: 256,
} as const;

export interface PerfSample {
  fps: number;
  draws: number;
  triangles: number;
  heapMB: number | null;
}

export interface PerfVerdict {
  withinBudget: boolean;
  issues: string[];
}

/** 根据帧率与连续低帧次数决定下一档位：高→中（<45fps 两次）→低（<28fps 或在中档再两次）。 */
export function nextQualityTier(current: QualityTier, fps: number, slowSamples: number): QualityTier {
  const index = QUALITY_TIERS.indexOf(current);
  if (index < 0 || index === QUALITY_TIERS.length - 1) return current;
  const threshold = current === 'high' ? 45 : 32;
  if (fps < 28 || (fps < threshold && slowSamples >= 2)) return QUALITY_TIERS[index + 1]!;
  return current;
}

export function evaluatePerformance(sample: PerfSample): PerfVerdict {
  const issues: string[] = [];
  if (sample.fps > 0 && sample.fps < PERF_BUDGET.fpsTarget)
    issues.push('fps ' + sample.fps.toFixed(1) + ' < ' + PERF_BUDGET.fpsTarget);
  if (sample.draws > PERF_BUDGET.drawCallsMax) issues.push('draws ' + sample.draws + ' > ' + PERF_BUDGET.drawCallsMax);
  if (sample.heapMB !== null && sample.heapMB > PERF_BUDGET.heapMBMax) {
    issues.push('heap ' + sample.heapMB.toFixed(1) + 'MB > ' + PERF_BUDGET.heapMBMax + 'MB');
  }
  return { withinBudget: issues.length === 0, issues };
}
