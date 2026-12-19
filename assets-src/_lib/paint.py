"""日漫风手绘贴图生成（hero 资产共享）：低频色块 + 渐变 + 少量笔触，不做高频噪点与细裂纹。输出 1024 WebP。
颜色取自世界色板（06 号美术方向 §3），贴图画的是“受光面的颜色”，暗部由运行时卡通着色压暗。
需要 numpy + Pillow：/opt/anaconda3/bin/python3。所有贴图无缝（噪声用周期频域法，笔触用 3×3 平铺裁切）。
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PALETTE = {
    "stone": "#B9B4C8", "stone_pale": "#D4D0E0", "stone_dark": "#5B5A86", "wood": "#7A4A3A",
    "tile": "#4A4F78", "plaster": "#E6DCC8", "vermilion": "#D2452E", "outline": "#1C1946",
    "lamp": "#FFB45E", "lamp_soft": "#FFD99A", "water": "#27456E",
}


def rgb(hex_color):
    h = hex_color.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])


def fnoise(n, scale, seed):
    """周期性值噪声：频域高斯滤波，天然无缝。scale 越大越低频。"""
    r = np.random.default_rng(seed)
    F = np.fft.fft2(r.standard_normal((n, n)))
    fx = np.fft.fftfreq(n)[:, None]
    fy = np.fft.fftfreq(n)[None, :]
    F *= np.exp(-(np.sqrt(fx * fx + fy * fy) * scale) ** 2)
    o = np.real(np.fft.ifft2(F))
    return (o - o.min()) / (o.max() - o.min() + 1e-9)


def fbm(n, scale, seed, octaves=3):
    tot = np.zeros((n, n))
    amp, s = 1.0, 0.0
    for i in range(octaves):
        tot += amp * fnoise(n, scale / (2 ** i), seed + i)
        s += amp
        amp *= 0.5
    tot /= s
    return (tot - tot.min()) / (tot.max() - tot.min() + 1e-9)


def stroke_mask(n, count, length, width, seed, angle=(0.0, 0.0), curve=0.25):
    """笔触掩膜（0..1，无缝）：长椭圆弧线，软边。angle 为相对水平的角度区间（弧度）。"""
    r = np.random.default_rng(seed)
    big = n * 3
    img = Image.new("L", (big, big), 0)
    d = ImageDraw.Draw(img)
    for _ in range(count):
        cx, cy = r.uniform(0, big), r.uniform(0, big)
        a = r.uniform(*angle)
        ln = r.uniform(*length) * n
        wdt = r.uniform(*width) * n
        dx, dy = np.cos(a) * ln / 2, np.sin(a) * ln / 2
        bend = r.uniform(-curve, curve) * ln
        nx, ny = -np.sin(a) * bend, np.cos(a) * bend
        d.line([(cx - dx, cy - dy), (cx + nx, cy + ny), (cx + dx, cy + dy)], fill=255, width=int(max(2, wdt)), joint="curve")
    img = img.filter(ImageFilter.GaussianBlur(n * 0.004))
    return np.asarray(img.crop((n, n, 2 * n, 2 * n))).astype(float) / 255.0


def paint(col, mask, amount, tint=None):
    """按掩膜把颜色朝 tint（或变亮/变暗）推 amount。"""
    if tint is None:
        return col * (1.0 + mask[..., None] * amount)
    return col * (1.0 - mask[..., None] * amount) + np.array(tint)[None, None, :] * mask[..., None] * amount


def save(col, path, quality=86):
    Image.fromarray(np.clip(col * 255 + 0.5, 0, 255).astype(np.uint8)).save(path, "WEBP", quality=quality, method=6)


def _edge(inner, bound, frac, span, axis):
    """块内沿某条边做软边带（0..1 掩膜）：bound 为边位置，span 为块跨度，axis 0=行 1=列。"""
    n = inner.shape[0]
    idx = np.arange(n)
    width = max(2.0, span * frac)
    d = np.abs(idx - bound)[:, None] if axis == 0 else np.abs(idx - bound)[None, :]
    return np.exp(-(d / width) ** 2) * inner


def blocks(n, courses, per_row, seed):
    """大而少的石块布局：返回 (block_id, 行下边界, 行上边界, 块左边界, 块右边界) 列表与块掩膜函数。"""
    r = np.random.default_rng(seed)
    out = []
    ch = n / courses
    for c in range(courses):
        y0, y1 = int(c * ch), int((c + 1) * ch if c < courses - 1 else n)
        widths = [r.uniform(0.7, 1.3) for _ in range(per_row)]
        tot = sum(widths)
        cuts = np.cumsum([0] + widths)
        cuts = (cuts / tot * n).astype(int)
        shift = int(r.uniform(0, n))
        bounds = [((cuts[i] + shift) % n, (cuts[i + 1] + shift) % n) for i in range(per_row)]
        for (a, b) in bounds:
            xs = np.arange(a, a + ((b - a) % n)) % n
            out.append((c, y0, y1, xs))
    return out


def ashlar(path, base=PALETTE["stone"], dark=PALETTE["stone_dark"], n=1024, courses=4, per_row=3, seed=3):
    """大石块砌面：每块一个色阶，上/左沿提亮、下/右沿压暗（手绘倒角），细缝，少量笔触。"""
    r = np.random.default_rng(seed)
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    yy = np.arange(n)[:, None]
    joint = np.zeros((n, n))
    for c, y0, y1, xs in blocks(n, courses, per_row, seed):
        tone = 1.0 + r.uniform(-0.07, 0.07)
        warm = r.uniform(-0.025, 0.025)
        rows = np.arange(y0, y1)
        col[y0:y1, xs] *= np.array([tone + warm, tone, tone - warm])
        inner = np.zeros((n, n))
        inner[y0:y1, xs] = 1.0
        span_y = y1 - y0
        col = paint(col, _edge(inner, y0, 0.10, span_y, 0), 0.09)                  # 上沿提亮
        col = paint(col, _edge(inner, y1 - 1, 0.16, span_y, 0), -0.11)             # 下沿压暗
        col = paint(col, _edge(inner, xs[0], 0.10, len(xs), 1), 0.04)              # 左沿提亮
        col = paint(col, _edge(inner, xs[-1], 0.16, len(xs), 1), -0.06)            # 右沿压暗
        joint[y0:y0 + 3, :] = 1.0
        for x in xs:
            pass
        jx = xs[-1]
        joint[y0:y1, (jx - 2) % n] = 1.0
        joint[y0:y1, (jx - 1) % n] = 1.0
        joint[y0:y1, jx] = 1.0
    col = paint(col, joint, 0.55, rgb(dark))
    col = paint(col, stroke_mask(n, 14, (0.25, 0.5), (0.02, 0.045), seed + 7, (-0.35, 0.35)), 0.06)
    col = paint(col, stroke_mask(n, 9, (0.2, 0.45), (0.015, 0.03), seed + 8, (-0.35, 0.35)), -0.05)
    col = paint(col, fbm(n, 60, seed + 9), 0.035)
    save(col, path)


def flagstones(path, base=PALETTE["stone"], dark=PALETTE["stone_dark"], n=1024, cells=10, seed=5):
    """大块铺石：Voronoi 色块 + 细缝 + 缝内一圈提亮 + 湿面长笔触。"""
    r = np.random.default_rng(seed)
    pts = r.uniform(0, n, (cells, 2))
    yy, xx = np.mgrid[0:n, 0:n]
    best = np.full((n, n), 1e9)
    second = np.full((n, n), 1e9)
    idx = np.zeros((n, n), int)
    for i, (py, px) in enumerate(pts):
        for oy in (-n, 0, n):
            for ox in (-n, 0, n):
                d = np.hypot(yy - (py + oy), xx - (px + ox))
                m = d < best
                second = np.where(m, best, np.minimum(second, d))
                idx = np.where(m, i, idx)
                best = np.minimum(best, d)
    edge = second - best
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    tone = r.uniform(-0.06, 0.06, cells)
    warm = r.uniform(-0.02, 0.02, cells)
    col *= np.stack([1 + tone[idx] + warm[idx], 1 + tone[idx], 1 + tone[idx] - warm[idx]], -1)
    col = paint(col, np.clip(1 - edge / 22.0, 0, 1) * np.clip(edge / 5.0, 0, 1), 0.07)   # 缝内提亮
    col = paint(col, np.clip(1 - edge / 5.0, 0, 1), 0.55, rgb(dark))                      # 绝缝
    col = paint(col, stroke_mask(n, 12, (0.3, 0.6), (0.012, 0.03), seed + 3, (-0.12, 0.12)), 0.07)
    col = paint(col, stroke_mask(n, 7, (0.3, 0.6), (0.02, 0.04), seed + 4, (-0.12, 0.12)), -0.05)
    col = paint(col, fbm(n, 50, seed + 5), 0.03)
    save(col, path)


def tiles(path, base=PALETTE["tile"], n=1024, cols=10, rows=6, seed=11):
    """和瓦：竖向筒瓦棱（中亮边暗、三阶）+ 横向搭接阴影与唇线，每块瓦略有色差。"""
    r = np.random.default_rng(seed)
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    u = (xx / n * cols) % 1.0                                  # 列内位置
    v = (yy / n * rows) % 1.0                                  # 行内位置
    prof = np.where(np.abs(u - 0.5) < 0.22, 0.10, np.where(np.abs(u - 0.5) < 0.38, 0.0, -0.17))
    col *= (1.0 + prof)[..., None]
    lip = np.exp(-((v - 0.86) / 0.03) ** 2)
    shadow = (v > 0.88).astype(float)
    col *= (1.0 + 0.09 * lip - 0.17 * shadow)[..., None]
    ci = (xx / n * cols).astype(int) % cols
    ri = (yy / n * rows).astype(int) % rows
    tone = r.uniform(-0.05, 0.05, (rows, cols))
    warm = r.uniform(-0.02, 0.02, (rows, cols))
    col *= np.stack([1 + tone[ri, ci] + warm[ri, ci], 1 + tone[ri, ci], 1 + tone[ri, ci] - warm[ri, ci]], -1)
    col = paint(col, stroke_mask(n, 10, (0.3, 0.6), (0.012, 0.03), seed + 2, (-0.1, 0.1)), 0.05)
    col = paint(col, fbm(n, 60, seed + 3), 0.03)
    save(col, path)


def wood(path, base=PALETTE["wood"], n=1024, planks=6, seed=17):
    """竖向木板：每板一个色阶，几道柔和木纹，板缝压暗。"""
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    pw = n / planks
    pi = (xx / pw).astype(int)
    tone = r.uniform(-0.07, 0.07, planks)
    warm = r.uniform(-0.03, 0.03, planks)
    col *= np.stack([1 + tone[pi] + warm[pi], 1 + tone[pi], 1 + tone[pi] - warm[pi]], -1)
    u = (xx / pw) % 1.0
    col = paint(col, np.where((u < 0.05) | (u > 0.95), 1.0, 0.0), -0.32)                 # 板缝
    col = paint(col, np.exp(-((u - 0.08) / 0.03) ** 2), 0.07)                            # 板缝旁提亮
    grain = np.sin(xx / pw * 2 * np.pi * 3 + 4 * fbm(n, 40, seed + 1) + pi * 1.7)
    col = paint(col, np.clip(grain - 0.86, 0, 1) * 7, -0.10)
    col = paint(col, stroke_mask(n, 12, (0.3, 0.6), (0.012, 0.03), seed + 2, (1.35, 1.8)), 0.05)
    col = paint(col, fbm(n, 50, seed + 3), 0.03)
    save(col, path)


def plaster(path, base=PALETTE["plaster"], n=1024, seed=23):
    """灰泥：近乎平涂，只有大块柔和斑驳与几笔。"""
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    col = paint(col, fbm(n, 30, seed), 0.035)
    col = paint(col, stroke_mask(n, 10, (0.3, 0.6), (0.03, 0.07), seed + 1, (-0.3, 0.3)), 0.018)
    col = paint(col, stroke_mask(n, 6, (0.3, 0.6), (0.03, 0.07), seed + 2, (-0.3, 0.3)), -0.018)
    save(col, path)


def lacquer(path, base=PALETTE["vermilion"], n=1024, seed=29):
    """朱漆：平涂朱红 + 极轻的流挂笔触。"""
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    col = paint(col, fbm(n, 40, seed), 0.025)
    col = paint(col, stroke_mask(n, 8, (0.3, 0.6), (0.02, 0.05), seed + 1, (1.3, 1.85)), 0.025)
    save(col, path)


def flat(path, base, n=256, seed=31):
    """近纯色（灯光纸面、金属件等）。"""
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    col = paint(col, fbm(n, 40, seed), 0.02)
    save(col, path)


def mottle(path, base, n=512, seed=41, amount=0.035, strokes=6):
    """素石/灰面：近乎平涂，只有大块柔和斑驳与几道淡笔触（栏柱、压顶等小构件用）。"""
    col = np.ones((n, n, 3)) * rgb(base)[None, None, :]
    col = paint(col, fbm(n, 30, seed), amount)
    col = paint(col, stroke_mask(n, strokes, (0.3, 0.6), (0.03, 0.07), seed + 1, (-0.3, 0.3)), amount * 0.5)
    col = paint(col, stroke_mask(n, strokes, (0.3, 0.6), (0.03, 0.07), seed + 2, (-0.3, 0.3)), -amount * 0.5)
    save(col, path)
