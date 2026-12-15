// 帧率采样与画质自动降档：每 1.5 秒评估一次，档位只降不升。
import { nextQualityTier, TIER_PIXEL_RATIO_CAP } from '../core/performance';
import type { QualityTier } from '../core/performance';

export interface QualityState {
  period: number;
  frames: number;
  measuredFPS: number;
  slow: number;
  qualityTier: QualityTier;
  ratio: number;
}

export function sampleQuality(state: QualityState, raw: number): boolean {
  if (raw >= 0.25) return false;
  state.period += raw;
  state.frames++;
  if (state.period < 1.5) return false;
  state.measuredFPS = state.frames / state.period;
  state.slow = state.measuredFPS < 37 ? state.slow + 1 : 0;
  const nextTier = nextQualityTier(state.qualityTier, state.measuredFPS, state.slow);
  let resized = false;
  if (nextTier !== state.qualityTier) {
    state.qualityTier = nextTier;
    state.ratio = Math.min(state.ratio, TIER_PIXEL_RATIO_CAP[state.qualityTier]);
    resized = true;
  } else if (state.slow >= 2 && state.ratio > 0.77) {
    state.ratio = Math.max(0.76, state.ratio * 0.85);
    resized = true;
    state.slow = 0;
  }
  state.period = 0;
  state.frames = 0;
  return resized;
}
