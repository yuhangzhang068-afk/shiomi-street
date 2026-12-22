#!/usr/bin/env python3
"""量化检测录屏中的远景突现（pop-in）与闪烁（flicker）。

沿固定路径录屏逐帧计算指定远景区域（ROI）的：
1. 相邻帧平均亮度绝对差（luma_diff，0-255）；
2. 相邻帧结构差异（struct_diff = 1 - SSIM，0-1）；
3. 孤立突变尖峰（相对前后局部中位数的突发跳变）；
4. 单帧闪烁（frame i 与 i-1、i+1 都明显不同，而 i-1 与 i+1 相近）。

用法：
  /opt/anaconda3/bin/python3 scripts/check_pop.py <video> [--json out.json]
    [--roi 0.18,0.58,0.12,0.88]
    [--luma-thresh 8.0] [--struct-thresh 0.22]
    [--luma-spike 4.5] [--struct-spike 0.12]
    [--flicker-luma 3.5]
退出码：pop_frames == 0 返回 0，否则返回 1。
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np


def compute_ssim(a: np.ndarray, b: np.ndarray) -> float:
    """快速灰度 SSIM（高斯窗口 11x11）。输入为 float32 0-255 灰度图。"""
    c1 = (0.01 * 255.0) ** 2
    c2 = (0.03 * 255.0) ** 2
    mu1 = cv2.GaussianBlur(a, (11, 11), 1.5)
    mu2 = cv2.GaussianBlur(b, (11, 11), 1.5)
    mu1_sq = mu1 * mu1
    mu2_sq = mu2 * mu2
    mu1_mu2 = mu1 * mu2
    sigma1_sq = cv2.GaussianBlur(a * a, (11, 11), 1.5) - mu1_sq
    sigma2_sq = cv2.GaussianBlur(b * b, (11, 11), 1.5) - mu2_sq
    sigma12 = cv2.GaussianBlur(a * b, (11, 11), 1.5) - mu1_mu2
    num = (2.0 * mu1_mu2 + c1) * (2.0 * sigma12 + c2)
    den = (mu1_sq + mu2_sq + c1) * (sigma1_sq + sigma2_sq + c2)
    return float(np.mean(num / np.maximum(den, 1e-6)))


def crop_roi(gray: np.ndarray, roi: tuple[float, float, float, float], size: tuple[int, int]) -> np.ndarray:
    h, w = gray.shape[:2]
    y0, y1, x0, x1 = roi
    iy0, iy1 = max(0, int(round(h * y0))), min(h, int(round(h * y1)))
    ix0, ix1 = max(0, int(round(w * x0))), min(w, int(round(w * x1)))
    patch = gray[iy0:iy1, ix0:ix1]
    if patch.shape[1] != size[0] or patch.shape[0] != size[1]:
        patch = cv2.resize(patch, size, interpolation=cv2.INTER_AREA)
    return patch.astype(np.float32)


def local_median(arr: list[float], idx: int, half: int = 5) -> float:
    lo = max(0, idx - half)
    hi = min(len(arr), idx + half + 1)
    window = [arr[j] for j in range(lo, hi) if j != idx]
    if not window:
        return 0.0
    return float(np.median(window))


def analyze(
    video_path: Path,
    roi: tuple[float, float, float, float],
    luma_thresh: float,
    struct_thresh: float,
    luma_spike: float,
    struct_spike: float,
    flicker_luma: float,
    max_seconds: float | None = None,
) -> dict:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"无法打开视频: {video_path}")
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 30.0)
    if fps <= 0:
        fps = 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    max_frames = int(round(max_seconds * fps)) if max_seconds else None

    target_size = (320, 144)
    luma_diffs: list[float] = []
    struct_diffs: list[float] = []
    mean_luma: list[float] = []
    flicker_scores: list[float] = []
    frame_times: list[float] = []

    prev_roi: np.ndarray | None = None
    prev2_roi: np.ndarray | None = None
    prev_luma_d = 0.0
    frames_read = 0

    while True:
        if max_frames is not None and frames_read >= max_frames:
            break
        ok, frame = cap.read()
        if not ok:
            break
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        patch = crop_roi(gray, roi, target_size)
        mean_luma.append(float(np.mean(patch)))
        if prev_roi is not None:
            l_d = float(np.mean(np.abs(patch - prev_roi)))
            s_d = max(0.0, 1.0 - compute_ssim(patch, prev_roi))
            luma_diffs.append(l_d)
            struct_diffs.append(s_d)
            frame_times.append(frames_read / fps)
            if prev2_roi is not None:
                skip_d = float(np.mean(np.abs(patch - prev2_roi)))
                f_score = max(0.0, min(prev_luma_d, l_d) - skip_d)
                flicker_scores.append(f_score)
            else:
                flicker_scores.append(0.0)
            prev_luma_d = l_d
        prev2_roi = prev_roi
        prev_roi = patch
        frames_read += 1

    cap.release()
    if not luma_diffs:
        raise RuntimeError(f"视频帧数不足: {frames_read}")

    pop_events: list[dict] = []
    for i, (l_d, s_d, t_s) in enumerate(zip(luma_diffs, struct_diffs, frame_times)):
        # flicker_scores[i+1] measures bounce centered at frame i+1 (between i and i+2)
        f_bounce = flicker_scores[i + 1] if i + 1 < len(flicker_scores) else 0.0
        l_med = local_median(luma_diffs, i)
        s_med = local_median(struct_diffs, i)
        l_sp = l_d - l_med
        s_sp = s_d - s_med
        reasons: list[str] = []
        if l_d > luma_thresh:
            reasons.append("luma_abs")
        if s_d > struct_thresh:
            reasons.append("struct_abs")
        if l_sp > luma_spike:
            reasons.append("luma_spike")
        if s_sp > struct_spike:
            reasons.append("struct_spike")
        if f_bounce > flicker_luma:
            reasons.append("flicker")
        if reasons:
            pop_events.append(
                {
                    "frame": i + 1,
                    "time_s": round(t_s, 3),
                    "luma_diff": round(l_d, 3),
                    "struct_diff": round(s_d, 4),
                    "luma_spike": round(l_sp, 3),
                    "struct_spike": round(s_sp, 4),
                    "flicker_luma": round(f_bounce, 3),
                    "reasons": reasons,
                }
            )

    def pct(vals: list[float], p: float) -> float:
        return round(float(np.percentile(vals, p)), 4)

    return {
        "video": str(video_path),
        "width": width,
        "height": height,
        "fps": round(fps, 3),
        "total_frames": frames_read,
        "duration_s": round(frames_read / fps, 3),
        "roi": {"y0": roi[0], "y1": roi[1], "x0": roi[2], "x1": roi[3]},
        "thresholds": {
            "luma_abs": luma_thresh,
            "struct_abs": struct_thresh,
            "luma_spike": luma_spike,
            "struct_spike": struct_spike,
            "flicker_luma": flicker_luma,
        },
        "metrics": {
            "mean_luma_diff": round(float(np.mean(luma_diffs)), 4),
            "p95_luma_diff": pct(luma_diffs, 95),
            "p99_luma_diff": pct(luma_diffs, 99),
            "max_luma_diff": round(max(luma_diffs), 4),
            "mean_struct_diff": round(float(np.mean(struct_diffs)), 4),
            "p95_struct_diff": pct(struct_diffs, 95),
            "p99_struct_diff": pct(struct_diffs, 99),
            "max_struct_diff": round(max(struct_diffs), 4),
            "max_flicker_luma": round(max(flicker_scores) if flicker_scores else 0.0, 4),
            "luma_min": round(min(mean_luma), 2),
            "luma_max": round(max(mean_luma), 2),
        },
        "pop_frames": len(pop_events),
        "pass": len(pop_events) == 0,
        "pop_events": pop_events[:50],
    }


def parse_roi(spec: str) -> tuple[float, float, float, float]:
    parts = [float(x.strip()) for x in spec.split(",")]
    if len(parts) != 4:
        raise argparse.ArgumentTypeError("ROI 必须为 y0,y1,x0,x1")
    y0, y1, x0, x1 = parts
    if not (0 <= y0 < y1 <= 1 and 0 <= x0 < x1 <= 1):
        raise argparse.ArgumentTypeError("ROI 范围须在 [0, 1] 且 y0<y1, x0<x1")
    return (y0, y1, x0, x1)


def main() -> int:
    ap = argparse.ArgumentParser(description="远景突现与闪烁量化检查脚本")
    ap.add_argument("video", type=Path, help="输入视频路径（webm/mp4）")
    ap.add_argument("--roi", type=parse_roi, default=(0.22, 0.56, 0.24, 0.76))
    ap.add_argument("--luma-thresh", type=float, default=14.0)
    ap.add_argument("--struct-thresh", type=float, default=0.35)
    ap.add_argument("--luma-spike", type=float, default=4.8)
    ap.add_argument("--struct-spike", type=float, default=0.14)
    ap.add_argument("--flicker-luma", type=float, default=2.5)
    ap.add_argument("--max-seconds", type=float, default=None)
    ap.add_argument("--json", type=Path, default=None, help="写入 JSON 报告")
    args = ap.parse_args()

    res = analyze(
        args.video,
        roi=args.roi,
        luma_thresh=args.luma_thresh,
        struct_thresh=args.struct_thresh,
        luma_spike=args.luma_spike,
        struct_spike=args.struct_spike,
        flicker_luma=args.flicker_luma,
        max_seconds=args.max_seconds,
    )
    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(json.dumps(res, ensure_ascii=False, indent=2) + "\n", encoding="utf8")

    m = res["metrics"]
    print(
        f"[check_pop] {args.video.name}: frames={res['total_frames']} ({res['duration_s']}s @{res['fps']}fps) "
        f"luma(mean/p99/max)={m['mean_luma_diff']}/{m['p99_luma_diff']}/{m['max_luma_diff']} "
        f"struct(mean/p99/max)={m['mean_struct_diff']}/{m['p99_struct_diff']}/{m['max_struct_diff']} "
        f"flicker_max={m['max_flicker_luma']} pop_frames={res['pop_frames']} pass={res['pass']}"
    )
    for ev in res["pop_events"][:10]:
        print(
            f"  pop @{ev['time_s']}s (f{ev['frame']}): luma={ev['luma_diff']} (+{ev['luma_spike']}) "
            f"struct={ev['struct_diff']} (+{ev['struct_spike']}) flick={ev['flicker_luma']} {ev['reasons']}"
        )
    return 0 if res["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
