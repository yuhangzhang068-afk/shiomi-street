"""汐见街 hero_torii_steps（日漫风）：下鸟居、18 级石阶、灯笼座、上鸟居、平台与山顶小社殿。

局部原点 = manifest 的 anchor (0, 0, -160)，即局部 zL = 世界 z + 160。
石阶 18 级：世界 z -160 → -196 线性升 0 → 6.4（与 pathElevation 一致），z -196 → -198 过渡到 6.6，
平台 z -198 → -212 顶面 6.6。下鸟居 zL=-3（世界 -163），上鸟居 zL=-38.5（世界 -198.5），
小社殿中心 zL=-48.4（世界 -208.4）。灯笼座每 4 m 一座（zL=-2,-6,…, -34，x=±3.65，座面高 elev+0.62），
运行时占位灯笼继续放在座面上。
重建：assets-src/rebuild.sh hero_torii_steps [preview]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import hero  # noqa: E402

OUT = os.environ.get("HERO_OUT", os.path.join(HERE, "out", "hero_torii_steps.glb"))
PREVIEW = "preview" in sys.argv
TEX = os.path.join(HERE, "tex_web")

STEPS = 18
RISE = 6.4 / STEPS
PLAT_H = 6.6
SEAT_TOP = 0.62
SEAT_X = 3.65


def elev(zl):
    """局部 zL 处的脚底高度（本地版 pathElevation(0, zL - 160)）。"""
    if zl >= 0:
        return 0.0
    if zl >= -36:
        return -6.4 / 36 * zl
    if zl >= -38:
        return 6.4 + (-zl - 36) * 0.1
    return PLAT_H


model = hero.Model("hero_torii_steps", anchor=(0, 0, -160))
paving = model.part("shrine_paving", bevel=0.025)
ashlar = model.part("shrine_ashlar", bevel=0.02)
pale = model.part("shrine_pale", bevel=0.022)
stone = model.part("shrine_stone", bevel=0.03)
vermilion = model.part("shrine_vermilion", bevel=0.016)
wood = model.part("shrine_wood", bevel=0.016)
plaster = model.part("shrine_plaster", bevel=0.015)
roof = model.part("shrine_roof", bevel=0.012)
straw = model.part("shrine_straw_wood", bevel=0.0)
lamp = model.part("shrine_lantern_glow", bevel=0.018)
window = model.part("shrine_window", bevel=0.0)

hull_torii = model.outline("torii", 0.03)
hull_roof = model.outline("roof", 0.035)
hull_shrine = model.outline("shrine", 0.028)


def curved_beam(part, half_len, cx_y, ht, hd, zc, rise, power, segs, hull=None, tile=3.0):
    """沿 x 的微微上翘横梁（鸟居岛木/笠木）：y(x) = cx_y + rise·(|x|/half_len)^power。"""

    def yc(x):
        return cx_y + rise * (abs(x) / half_len) ** power

    x0, x1 = -half_len, half_len
    z0, z1 = zc - hd, zc + hd
    for i in range(segs):
        xa = x0 + (x1 - x0) * i / segs
        xb = x0 + (x1 - x0) * (i + 1) / segs
        ya, yb = yc(xa), yc(xb)
        quad = {
            "top": ([(xa, ya + ht, z0), (xb, yb + ht, z0), (xb, yb + ht, z1), (xa, ya + ht, z1)], (0, 1, 0)),
            "bottom": ([(xa, ya - ht, z0), (xb, yb - ht, z0), (xb, yb - ht, z1), (xa, ya - ht, z1)], (0, -1, 0)),
            "front": ([(xa, ya - ht, z1), (xb, yb - ht, z1), (xb, yb + ht, z1), (xa, ya + ht, z1)], (0, 0, 1)),
            "back": ([(xa, ya - ht, z0), (xb, yb - ht, z0), (xb, yb + ht, z0), (xa, ya + ht, z0)], (0, 0, -1)),
        }
        for pts, out in quad.values():
            part.face(pts, out=out, tile=tile)
            if hull is not None:
                hull.face(pts, out=out)
    for x, y, out in ((x0, yc(x0), (-1, 0, 0)), (x1, yc(x1), (1, 0, 0))):
        pts = [(x, y - ht, z0), (x, y - ht, z1), (x, y + ht, z1), (x, y + ht, z0)]
        part.face(pts, out=out, tile=tile)
        if hull is not None:
            hull.face(pts, out=out)


def build_torii(scale, base_y, zc):
    s = scale
    for side in (-1, 1):
        px = side * 2.42 * s
        hero.box(stone, px - 0.36 * s, px + 0.36 * s, base_y - 0.2 * s, base_y + 0.18 * s,
                 zc - 0.40 * s, zc + 0.40 * s, skip=("-y",), hull=hull_torii)
        hero.box(roof, px - 0.29 * s, px + 0.29 * s, base_y + 0.16 * s, base_y + 0.56 * s,
                 zc - 0.29 * s, zc + 0.29 * s, skip=("-y",), hull=hull_torii)
        hero.prism(vermilion, (px, base_y + 0.52 * s, zc), (px, base_y + 4.87 * s, zc),
                   0.235 * s, 0.175 * s, 12, phase=math.pi / 12, hull=hull_torii, hull_n=8)
        # 楔（栓）：穿过贯木外露的小木块
        x0, x1 = sorted((side * 2.66 * s, side * 2.84 * s))
        hero.box(vermilion, x0, x1, base_y + 3.52 * s, base_y + 3.84 * s,
                 zc - 0.15 * s, zc + 0.15 * s, hull=hull_torii)
    # 贯（下横梁）
    hero.box(vermilion, -3.15 * s, 3.15 * s, base_y + 3.72 * s, base_y + 3.98 * s,
             zc - 0.12 * s, zc + 0.12 * s, hull=hull_torii)
    # 额束与匾额
    hero.box(vermilion, -0.16 * s, 0.16 * s, base_y + 3.98 * s, base_y + 4.56 * s,
             zc - 0.10 * s, zc + 0.10 * s, hull=hull_torii)
    hero.box(wood, -0.37 * s, 0.37 * s, base_y + 4.06 * s, base_y + 4.74 * s,
             zc + 0.11 * s, zc + 0.17 * s, hull=hull_torii)
    hero.box(plaster, -0.25 * s, 0.25 * s, base_y + 4.17 * s, base_y + 4.63 * s,
             zc + 0.17 * s, zc + 0.184 * s)
    # 岛木（朱）与笠木（瓦色，两端上翘）
    curved_beam(vermilion, 2.95 * s, base_y + 4.65 * s, 0.125 * s, 0.135 * s, zc, 0.22 * s, 2.4, 10, hull_torii)
    curved_beam(roof, 3.55 * s, base_y + 4.87 * s, 0.135 * s, 0.21 * s, zc, 0.34 * s, 2.6, 12, hull_torii, tile=2.4)


# ---------------- 1. 南端前庭、18 级石阶与过渡 ----------------
hero.box(paving, -3.3, 3.3, -0.35, 0.0, -0.0, 4.0, skip=("-y",))
hero.box(pale, -3.34, 3.34, 0.0, 0.025, 3.78, 4.0, skip=("-y",))

for i in range(STEPS):
    top = (i + 1) * RISE
    z_south = -2.0 * i
    z_north = -2.0 * (i + 1)
    bottom = elev((z_south + z_north) / 2) - 1.1
    col = (1.0, 0.995, 0.985, 1.0) if i % 2 == 0 else (0.955, 0.95, 0.995, 1.0)
    hero.box(paving, -2.85, 2.85, bottom, top, z_north + 0.006, z_south, skip=("-y",), color=col)
    # 踏步前缘的浅色收边（略挑出 2 cm）
    hero.box(pale, -2.87, 2.87, top - 0.085, top + 0.005, z_south - 0.18, z_south + 0.02, skip=("-y",))

for idx, (z0, z1, top) in enumerate(((-37.0, -36.0, 6.5), (-38.0, -37.0, 6.6))):
    hero.box(paving, -2.85, 2.85, top - 1.3, top, z0 + 0.006, z1, skip=("-y",),
             color=(1.0, 0.995, 0.985, 1.0) if idx == 0 else (0.955, 0.95, 0.995, 1.0))
    hero.box(pale, -2.87, 2.87, top - 0.085, top + 0.005, z1 - 0.18, z1 + 0.02, skip=("-y",))

# ---------------- 2. 石阶两侧挡墙、压顶与灯笼座 ----------------
for side in (-1, 1):
    x0, x1 = sorted((side * 2.85, side * 3.25))
    c0, c1 = sorted((side * 2.78, side * 3.32))
    for k in range(9):
        zc = -2.0 - 4.0 * k
        top = elev(zc) + 0.86
        tilt = -6.4 / 36
        hero.box(ashlar, x0, x1, top - 2.4, top, zc - 2.0, zc + 2.0, tilt=tilt, tile=3.0)
        hero.box(pale, c0, c1, top, top + 0.14, zc - 1.98, zc + 1.98, skip=("-y",), tilt=tilt)
    hero.box(ashlar, x0, x1, 7.36 - 2.5, 7.36, -38.0, -36.0, tilt=-0.1, tile=3.0)
    hero.box(pale, c0, c1, 7.36, 7.50, -37.98, -36.02, skip=("-y",), tilt=-0.1)
    # 灯笼座（顶面 = elev(z) + SEAT_TOP，运行时占位灯笼放在座面上）
    for k in range(9):
        zc = -2.0 - 4.0 * k
        y_top = elev(zc) + SEAT_TOP
        cx = side * SEAT_X
        hero.box(stone, cx - 0.36, cx + 0.36, elev(zc) - 1.0, y_top - 0.12, zc - 0.36, zc + 0.36, skip=("-y",))
        hero.box(pale, cx - 0.41, cx + 0.41, y_top - 0.12, y_top, zc - 0.41, zc + 0.41, skip=("-y",))

# ---------------- 3. 平台（zL -38 → -52，顶面 6.6）与两侧矮墙 ----------------
hero.box(ashlar, -4.4, 4.4, 5.3, 6.44, -52.0, -38.0, skip=("+y",), tile=3.0)
hero.box(paving, -4.42, 4.42, 6.44, PLAT_H, -52.01, -37.99, skip=("-y",), tile=2.6)
for side in (-1, 1):
    x0, x1 = sorted((side * 4.4, side * 4.8))
    c0, c1 = sorted((side * 4.36, side * 4.86))
    hero.box(ashlar, x0, x1, 5.3, 7.3, -52.0, -38.0, skip=("-y",), tile=3.0)
    hero.box(pale, c0, c1, 7.3, 7.44, -52.03, -37.97, skip=("-y",))

# ---------------- 4. 下鸟居与上鸟居 ----------------
build_torii(1.0, 2 * RISE, -3.0)
build_torii(0.82, PLAT_H, -38.5)

# ---------------- 5. 小社殿（轴心 zL = -48.4） ----------------
SZ = -48.4
# 石基座 + 浅色台面
hero.box(stone, -2.6, 2.6, PLAT_H, 7.08, -50.4, -46.6, skip=("-y",), hull=hull_shrine)
hero.box(pale, -2.68, 2.68, 7.08, 7.2, -50.48, -46.52, skip=("-y",), hull=hull_shrine)
# 正面两级台阶（朝南）
hero.box(pale, -1.8, 1.8, 6.45, 7.02, -46.6, -46.1, skip=("-y",))
hero.box(pale, -1.8, 1.8, 6.45, 6.82, -46.1, -45.6, skip=("-y",))
# 墙体（灰泥）+ 木墙裙
hero.box(plaster, -1.95, 1.95, 7.2, 9.45, -49.85, -47.05, hull=hull_shrine)
hero.box(wood, -1.98, 1.98, 7.2, 7.95, -47.16, -46.98)
for side in (-1, 1):
    x0, x1 = sorted((side * 1.95, side * 2.09))
    hero.box(wood, x0, x1, 7.2, 7.95, -49.86, -46.98)
# 四角朱柱 + 上下枋
for side in (-1, 1):
    cx = side * 1.95
    for zc in (-47.0, -49.82):
        hero.box(vermilion, cx - 0.13, cx + 0.13, 7.2, 9.62, zc - 0.13, zc + 0.13, skip=("-y",), hull=hull_shrine)
hero.box(vermilion, -2.12, 2.12, 9.22, 9.56, -47.16, -46.84, hull=hull_shrine)
hero.box(wood, -2.08, 2.08, 7.2, 7.42, -47.16, -46.9)
# 正面中央障子门（暖光）+ 木格栅 + 上方横披
hero.box(window, -0.84, 0.84, 7.48, 9.12, -47.08, -46.97)
for xc in (-0.80, -0.29, 0.29, 0.80):
    hero.box(wood, xc - 0.035, xc + 0.035, 7.46, 9.14, -46.98, -46.90)
for yc in (8.02, 8.57, 9.12):
    hero.box(wood, -0.88, 0.88, yc - 0.035, yc + 0.035, -46.98, -46.90)
for xc in (-0.9, 0.9):
    hero.box(wood, xc - 0.05, xc + 0.05, 7.42, 9.18, -47.02, -46.88)
# 两侧亮窗（柔光）+ 木框
for side in (-1, 1):
    cx = side * 1.42
    hero.box(window, cx - 0.19, cx + 0.19, 7.98, 8.96, -47.09, -46.98)
    for xc in (cx - 0.23, cx + 0.23):
        hero.box(wood, xc - 0.045, xc + 0.045, 7.92, 9.02, -47.08, -46.9)
    for yc in (7.94, 9.0):
        hero.box(wood, cx - 0.27, cx + 0.27, yc - 0.05, yc + 0.05, -47.08, -46.9)
    hero.box(wood, cx - 0.03, cx + 0.03, 7.98, 8.96, -46.98, -46.90)
# 檐下悬灯笼（暖光）
for side in (-1, 1):
    cx = side * 1.58
    hero.box(lamp, cx - 0.15, cx + 0.15, 9.2, 9.52, -46.5, -46.2)
    hero.box(wood, cx - 0.19, cx + 0.19, 9.52, 9.58, -46.54, -46.16)
    hero.box(wood, cx - 0.19, cx + 0.19, 9.14, 9.2, -46.54, -46.16)
    hero.box(wood, cx - 0.025, cx + 0.025, 9.58, 9.9, -46.37, -46.33)
# 檐下木斗拱
for side in (-1, 1):
    for zc in (-47.0, -49.82):
        hero.box(wood, side * 1.84 - 0.08, side * 1.84 + 0.08, 9.44, 9.8, zc - 0.08, zc + 0.08)
# 屋顶（四坡和式，檐角上翘）+ 屋脊与鬼瓦
for tgt in (roof, hull_roof):
    hero.roof(tgt, 0.0, 9.62, SZ, 3.2, 2.65, 1.75, ridge=1.5, thick=0.16, curve=0.6, lift=0.2, nu=12, nv=9,
              tile=2.4, color=(1.0, 0.99, 0.97, 1.0))
curved_beam(roof, 0.98, 11.42, 0.10, 0.17, SZ, 0.10, 2.2, 6, hull_roof, tile=2.4)
for side in (-1, 1):
    x0, x1 = sorted((side * 0.88, side * 1.06))
    hero.box(roof, x0, x1, 11.18, 11.68, SZ - 0.21, SZ + 0.21, skip=("-y",), hull=hull_roof)
# 注连绳（下垂弧线）+ 三枚纸垂
rope = [(-1.8 + 3.6 * i / 10, 9.04 - 0.3 * math.sin(math.pi * i / 10), -46.74) for i in range(11)]
for a, b in zip(rope, rope[1:]):
    hero.prism(straw, a, b, 0.085, 0.085, 8, cap0=False, cap1=False, tile=1.0)
for t in (0.2, 0.5, 0.8):
    cx = -1.8 + 3.6 * t
    y0 = 9.04 - 0.3 * math.sin(math.pi * t) - 0.05
    for k in range(3):
        off = 0.055 if k % 2 == 0 else -0.055
        hero.box(plaster, cx + off - 0.10, cx + off + 0.10, y0 - 0.23 * (k + 1), y0 - 0.23 * k + 0.02,
                 -46.78, -46.74)
# 赛钱箱（平台前部）
hero.box(wood, -0.72, 0.72, PLAT_H, 7.12, -45.42, -44.86)
hero.box(pale, -0.80, 0.80, 7.12, 7.2, -45.48, -44.8, skip=("-y",))
for k in range(5):
    xc = -0.52 + 0.26 * k
    hero.box(wood, xc - 0.04, xc + 0.04, 7.2, 7.245, -45.42, -44.86)

TEXTURES = {name: os.path.join(TEX, file) for name, file in (
    ("shrine_ashlar", "ashlar.webp"), ("shrine_paving", "paving.webp"),
    ("shrine_pale", "pale.webp"), ("shrine_stone", "stone.webp"),
    ("shrine_vermilion", "vermilion.webp"), ("shrine_wood", "wood.webp"),
    ("shrine_plaster", "plaster.webp"), ("shrine_roof", "roof.webp"),
    ("shrine_straw_wood", "straw.webp"), ("shrine_lantern_glow", "lamp.webp"),
    ("shrine_window", "window.webp"))}

if PREVIEW:
    hero.preview(
        model, TEXTURES, os.path.join(HERE, "out"), (0, 4.5, -26), 30,
        ground=(70, 90, -0.7, (0.075, 0.13, 0.075)), shots=[
            ("south_wide", (0, 6.5, 16), (0, 4.0, -20), 26),
            ("approach", (0, 1.9, 6.0), (0, 2.8, -6), 32),
            ("steps_mid", (0, 5.6, -14), (0, 5.2, -30), 35),
            ("upper_torii", (0, 8.8, -31), (0, 8.7, -42), 35),
            ("shrine_front", (0, 9.4, -37.5), (0, 9.1, -47.5), 34),
            ("shrine_close", (3.2, 8.8, -42.0), (0, 9.0, -48.0), 40),
            ("high", (-14, 20, -10), (0, 5.0, -34), 35),
        ])
else:
    hero.export(model, TEXTURES, OUT)
