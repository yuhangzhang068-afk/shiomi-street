"""汐见街 hero_castle（日漫风）：山顶「灯守古堡」——石砌基座庭院、院门、石灯、四角圆塔、中央主塔与暖窗立面。

局部原点 = manifest 的 anchor (0, 15, -304)，即局部 yL = 世界 y - 15、zL = 世界 z + 304。
庭院地面顶面 yL=0（= pathElevation 山顶 15），zL 12 → 44（世界 z -292 → -260）；
古堡正立面 zL=12（世界 -292）朝南；正门台阶 zL 12 → 14.7；主屋顶檐口 yL=12.2；
中央主塔顶 yL≈25.2 + 宝珠；四角圆塔顶 yL≈18.35 + 宝珠。
重建：assets-src/rebuild.sh hero_castle [preview]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import hero  # noqa: E402

OUT = os.environ.get("HERO_OUT", os.path.join(HERE, "out", "hero_castle.glb"))
PREVIEW = "preview" in sys.argv
TEX = os.path.join(HERE, "tex_web")

model = hero.Model("hero_castle", anchor=(0, 15, -304))
ashlar = model.part("castle_ashlar", bevel=0.035)
paving = model.part("castle_paving", bevel=0.022)
pale = model.part("castle_pale", bevel=0.025)
stone = model.part("castle_stone", bevel=0.028)
plaster = model.part("castle_plaster", bevel=0.02)
wood = model.part("castle_wood", bevel=0.016)
door = model.part("castle_door", bevel=0.012)
roof = model.part("castle_roof", bevel=0.014)
window = model.part("castle_window_soft", bevel=0.0)
lamp = model.part("castle_lamp", bevel=0.016)
glass = model.part("castle_glass_dark", bevel=0.0)

hull_main = model.outline("main", 0.035)
hull_roof = model.outline("roof", 0.035)
hull_towers = model.outline("towers", 0.03)

FRONT = 12.0


def roof_pair(*args, **kw):
    for tgt in (roof, hull_roof):
        hero.roof(tgt, *args, **kw)


def curved_beam(part, half_len, cx_y, ht, hd, zc, rise, power, segs, hull=None, tile=2.4):
    def yc(x):
        return cx_y + rise * (abs(x) / half_len) ** power

    x0, x1 = -half_len, half_len
    z0, z1 = zc - hd, zc + hd
    for i in range(segs):
        xa = x0 + (x1 - x0) * i / segs
        xb = x0 + (x1 - x0) * (i + 1) / segs
        ya, yb = yc(xa), yc(xb)
        quads = (
            ([(xa, ya + ht, z0), (xb, yb + ht, z0), (xb, yb + ht, z1), (xa, ya + ht, z1)], (0, 1, 0)),
            ([(xa, ya - ht, z0), (xb, yb - ht, z0), (xb, yb - ht, z1), (xa, ya - ht, z1)], (0, -1, 0)),
            ([(xa, ya - ht, z1), (xb, yb - ht, z1), (xb, yb + ht, z1), (xa, ya + ht, z1)], (0, 0, 1)),
            ([(xa, ya - ht, z0), (xb, yb - ht, z0), (xb, yb + ht, z0), (xa, ya + ht, z0)], (0, 0, -1)),
        )
        for pts, out in quads:
            part.face(pts, out=out, tile=tile)
            if hull is not None:
                hull.face(pts, out=out)
    for x, y, out in ((x0, yc(x0), (-1, 0, 0)), (x1, yc(x1), (1, 0, 0))):
        pts = [(x, y - ht, z0), (x, y - ht, z1), (x, y + ht, z1), (x, y + ht, z0)]
        part.face(pts, out=out, tile=tile)
        if hull is not None:
            hull.face(pts, out=out)


# ---------------- 窗与门构件（南向 z+ / 侧向 x±） ----------------
def win_z(x, y, z, w, h, lit=True, big=False):
    hero.box(wood, x - w / 2 - 0.16, x + w / 2 + 0.16, y - h / 2 - 0.16, y + h / 2 + 0.16, z, z + 0.09, skip=("-y",))
    part = window if lit else glass
    hero.box(part, x - w / 2, x + w / 2, y - h / 2, y + h / 2, z + 0.09, z + 0.135)
    bars = [x] + ([x - w / 4, x + w / 4] if big else [])
    for bx in bars:
        hero.box(wood, bx - 0.045, bx + 0.045, y - h / 2, y + h / 2, z + 0.135, z + 0.175)
    hero.box(wood, x - w / 2, x + w / 2, y - 0.04, y + 0.04, z + 0.135, z + 0.175)


def win_x(xs, side, y, z, w, h, lit=True):
    xo = lambda d: xs + side * d
    x0, x1 = sorted((xo(0.0), xo(0.09)))
    hero.box(wood, x0, x1, y - h / 2 - 0.16, y + h / 2 + 0.16, z - w / 2 - 0.16, z + w / 2 + 0.16, skip=("-y",))
    part = window if lit else glass
    x0, x1 = sorted((xo(0.09), xo(0.135)))
    hero.box(part, x0, x1, y - h / 2, y + h / 2, z - w / 2, z + w / 2)
    x0, x1 = sorted((xo(0.135), xo(0.175)))
    hero.box(wood, x0, x1, y - h / 2, y + h / 2, z - 0.045, z + 0.045)
    hero.box(wood, x0, x1, y - 0.04, y + 0.04, z - w / 2, z + w / 2)


# ---------------- 1. 庭院：山岩基座、铺地、围墙、院门与石灯 ----------------
# 基座/挡土墙（世界 y 11.8 → 15，z 世界 -291.8 → -259.8）
hero.box(ashlar, -9.1, 9.1, -4.2, -1.8, 12.0, 44.1, tile=3.2, hull=hull_main)
hero.box(ashlar, -9.3, 9.3, -1.8, 0.0, 12.2, 44.2, skip=("+y",), tile=3.2, hull=hull_main)
# 庭院铺地（顶面 yL=0 与 pathElevation 对齐）
hero.box(paving, -8.62, 8.62, -0.14, 0.0, 12.15, 43.95, skip=("-y",), tile=2.8)
hero.box(pale, -8.28, -7.92, -0.05, 0.014, 12.3, 43.8, skip=("-y",), tile=3.0)
hero.box(pale, 7.92, 8.28, -0.05, 0.014, 12.3, 43.8, skip=("-y",), tile=3.0)
hero.box(pale, -1.55, 1.55, -0.05, 0.014, 14.9, 43.7, skip=("-y",), tile=3.0)

# 两侧围墙 + 压顶 + 墙柱
for side in (-1, 1):
    x0, x1 = sorted((side * 8.68, side * 9.14))
    hero.box(ashlar, x0, x1, 0.0, 1.05, 12.3, 43.85, skip=("-y",), tile=3.0, hull=hull_main)
    c0, c1 = sorted((side * 8.57, side * 9.25))
    hero.box(pale, c0, c1, 1.05, 1.22, 12.24, 43.9, skip=("-y",), tile=3.0)
    for zc in (12.5, 22.8, 33.1, 43.7):
        p0, p1 = sorted((side * 8.5, side * 9.3))
        hero.box(ashlar, p0, p1, 0.0, 1.5, zc - 0.35, zc + 0.35, skip=("-y",), tile=3.0, hull=hull_main)
        q0, q1 = sorted((side * 8.42, side * 9.38))
        hero.box(pale, q0, q1, 1.5, 1.66, zc - 0.42, zc + 0.42, skip=("-y",), tile=3.0)
    # 南墙（院门两侧）
    s0, s1 = sorted((side * 4.05, side * 8.68))
    hero.box(ashlar, s0, s1, 0.0, 1.05, 43.55, 44.0, skip=("-y",), tile=3.0, hull=hull_main)
    sc0, sc1 = sorted((side * 3.95, side * 8.75))
    hero.box(pale, sc0, sc1, 1.05, 1.22, 43.48, 44.07, skip=("-y",), tile=3.0)

# 南侧院门（门洞 x ±3.2 净空；zL 43.35 → 44.15，世界 z≈-260.4）
for side in (-1, 1):
    p0, p1 = sorted((side * 3.2, side * 4.05))
    hero.box(ashlar, p0, p1, 0.0, 4.1, 43.35, 44.15, skip=("-y",), tile=3.0, hull=hull_main)
    b0, b1 = sorted((side * 3.12, side * 4.13))
    hero.box(pale, b0, b1, 0.0, 0.34, 43.26, 44.24, skip=("-y",), tile=3.0)
    c0, c1 = sorted((side * 3.08, side * 4.17))
    hero.box(pale, c0, c1, 3.84, 4.12, 43.24, 44.26, skip=("-y",), tile=3.0)
hero.box(wood, -4.78, 4.78, 4.12, 4.46, 43.45, 44.05, hull=hull_main)
hero.box(pale, -0.52, 0.52, 4.45, 4.86, 43.52, 43.98)
hero.box(wood, -0.66, 0.66, 4.38, 4.92, 43.46, 44.04, skip=("-y",))
roof_pair(0.0, 4.46, 43.70, 5.05, 1.45, 0.95, ridge=6.2, thick=0.14, curve=0.55, lift=0.18,
          nu=10, nv=5, tile=2.2)
curved_beam(roof, 3.42, 5.44, 0.08, 0.14, 43.70, 0.06, 2.0, 4, hull_roof, tile=2.2)
for side in (-1, 1):
    cx = side * 2.3
    hero.box(lamp, cx - 0.13, cx + 0.13, 3.34, 3.72, 43.42, 43.64)
    hero.box(wood, cx - 0.17, cx + 0.17, 3.72, 3.78, 43.38, 43.68)
    hero.box(wood, cx - 0.17, cx + 0.17, 3.28, 3.34, 43.38, 43.68)
    hero.box(wood, cx - 0.025, cx + 0.025, 3.78, 4.12, 43.51, 43.55)


def lamp_post(x, z):
    hero.box(stone, x - 0.31, x + 0.31, 0.0, 0.28, z - 0.31, z + 0.31, skip=("-y",))
    hero.prism(stone, (x, 0.28, z), (x, 1.22, z), 0.17, 0.13, 8, phase=math.pi / 8)
    hero.box(pale, x - 0.27, x + 0.27, 1.22, 1.32, z - 0.27, z + 0.27, skip=("-y",))
    hero.box(lamp, x - 0.14, x + 0.14, 1.38, 1.66, z - 0.14, z + 0.14)
    for dx in (-0.145, 0.145):
        for dz in (-0.145, 0.145):
            hero.box(wood, x + dx - 0.03, x + dx + 0.03, 1.37, 1.67, z + dz - 0.03, z + dz + 0.03)
    hero.box(wood, x - 0.22, x + 0.22, 1.32, 1.37, z - 0.22, z + 0.22)
    hero.box(wood, x - 0.22, x + 0.22, 1.67, 1.73, z - 0.22, z + 0.22)
    hero.prism(roof, (x, 1.73, z), (x, 2.02, z), 0.45, 0.04, 4, phase=math.pi / 4, tile=2.0)


for side in (-1, 1):
    for z in (19.0, 28.5, 38.0):
        lamp_post(side * 7.55, z)

# ---------------- 2. 古堡主体：底层石材 + 上层灰泥木骨架 ----------------
hero.box(ashlar, -10.2, 10.2, 0.0, 6.4, -4.0, FRONT, tile=3.2, hull=hull_main)
hero.box(pale, -10.35, 10.35, 0.0, 0.55, -4.1, FRONT + 0.12, skip=("-y",), tile=3.0)
hero.box(pale, -10.0, 10.0, 6.25, 6.58, -3.6, FRONT + 0.16, skip=("-y",), tile=3.0)
hero.box(plaster, -9.7, 9.7, 6.58, 12.2, -3.4, 11.65, hull=hull_main)

# 上层木骨架（南立面 + 两侧）
for px in (-9.56, -7.45, -5.4, -3.48, 3.48, 5.4, 7.45, 9.56):
    hero.box(wood, px - 0.11, px + 0.11, 6.58, 12.2, 11.65, 11.84)
for y0, y1 in ((6.58, 6.86), (9.0, 9.28), (11.92, 12.2)):
    hero.box(wood, -9.7, 9.7, y0, y1, 11.65, 11.84)
for side in (-1, 1):
    xs = side * 9.7
    x0, x1 = sorted((xs, xs + side * 0.18))
    for zc in (-3.2, 1.8, 4.8, 7.8, 11.4):
        hero.box(wood, x0, x1, 6.58, 12.2, zc - 0.11, zc + 0.11)
    for y0, y1 in ((9.0, 9.28), (11.92, 12.2)):
        hero.box(wood, x0, x1, y0, y1, -3.4, 11.65)

# 一层石墙窗（南立面）
for i, (x, lit) in enumerate(((-8.25, True), (-5.55, True), (5.55, False), (8.25, True))):
    win_z(x, 3.3, FRONT, 1.15, 2.0, lit, big=(i == 0))
# 二层灰泥翼楼窗（两排 × 三列 × 两侧）
for row, (y, h, lit_row) in enumerate(((7.85, 1.8, (True, False, True, True, False, True)),
                                       (10.25, 1.45, (False, True, True, False, True, True)))):
    for c, x in enumerate((-8.45, -6.45, -4.35, 4.35, 6.45, 8.45)):
        win_z(x, y, 11.65, 1.05, h, lit_row[c], big=(row == 0 and c in (0, 5)))
# 两侧山墙窗（石墙 1 + 灰泥墙 1，避开前后塔）
for side in (-1, 1):
    win_x(side * 10.2, side, 3.3, 3.9, 1.2, 1.9, lit=(side < 0))
    win_x(side * 9.7, side, 9.0, 4.8, 1.2, 1.9, lit=True)

# ---------------- 3. 四角圆塔 ----------------
TOWER_X = 11.25
TOWER_R = 2.2
TN = 14
TPH = -math.pi / 2 - math.pi / TN


def tower_r(y, r0, r1, y0, y1):
    return r0 + (r1 - r0) * (y - y0) / (y1 - y0)


for side in (-1, 1):
    for tz, front in ((9.4, True), (-2.35, False)):
        tx = side * TOWER_X
        hero.prism(ashlar, (tx, 0.0, tz), (tx, 6.4, tz), 2.2, 2.08, TN, phase=TPH, tile=3.0, hull=hull_towers, hull_n=8)
        hero.prism(pale, (tx, 6.4, tz), (tx, 6.76, tz), 2.22, 2.14, TN, phase=TPH, tile=3.0)
        hero.prism(plaster, (tx, 6.76, tz), (tx, 14.7, tz), 2.0, 1.86, TN, phase=TPH, tile=3.0,
                   hull=hull_towers, hull_n=8)
        hero.prism(wood, (tx, 14.42, tz), (tx, 14.84, tz), 2.02, 2.14, TN, phase=TPH, tile=3.0)
        roof_pair(tx, 14.84, tz, 3.15, 3.15, 3.5, ridge=0.0, thick=0.16, curve=0.52, lift=0.28,
                  nu=12, nv=8, tile=2.4)
        hero.prism(roof, (tx, 18.28, tz), (tx, 19.28, tz), 0.14, 0.025, 6, tile=2.0)
        hero.prism(pale, (tx, 19.24, tz), (tx, 19.46, tz), 0.13, 0.13, 6, tile=2.0)
        # 南向窗（圆塔正面，位于切平面上）
        rs = lambda y, r0, r1, y0, y1: tower_r(y, r0, r1, y0, y1) * math.cos(math.pi / TN)
        if front:
            win_z(tx, 3.35, tz + rs(3.35, 2.2, 2.08, 0.0, 6.4) - 0.06, 0.9, 1.65, lit=True)
        win_z(tx, 9.35, tz + rs(9.35, 2.0, 1.86, 6.76, 14.7) - 0.06, 0.95, 1.7, lit=True)
        win_z(tx, 12.25, tz + rs(12.25, 2.0, 1.86, 6.76, 14.7) - 0.06, 0.95, 1.5, lit=(front and side < 0) or (not front and side > 0))
        # 外侧向窗（朝 ±x）
        sxs = lambda y, r0, r1, y0, y1: tx + side * (tower_r(y, r0, r1, y0, y1) * math.cos(math.pi / TN) - 0.06)
        win_x(sxs(9.3, 2.0, 1.86, 6.76, 14.7), side, 9.3, tz, 0.9, 1.7, lit=True)
        win_x(sxs(12.2, 2.0, 1.86, 6.76, 14.7), side, 12.2, tz, 0.9, 1.45, lit=(front or side < 0))

# ---------------- 4. 主屋顶与中央主塔 ----------------
roof_pair(0.0, 12.2, 4.0, 10.4, 8.6, 3.4, ridge=5.2, thick=0.16, curve=0.52, lift=0.32,
          nu=16, nv=10, tile=2.4)

KZ0, KZ1 = 1.8, 12.0
KCX, KCZ = 0.0, 6.9
hero.box(plaster, -3.3, 3.3, 6.4, 20.4, KZ0, KZ1, hull=hull_main)
for side in (-1, 1):
    hero.box(wood, side * 3.18 - 0.14, side * 3.18 + 0.14, 6.4, 20.4, FRONT, FRONT + 0.16)
    hero.box(wood, side * 3.3 - 0.14, side * 3.3 + 0.14, 12.2, 20.4, 5.8, 6.08)
for y0, y1 in ((6.4, 6.76), (12.2, 12.55), (17.1, 17.36), (19.98, 20.4)):
    hero.box(wood, -3.3, 3.3, y0, y1, FRONT - 0.02, FRONT + 0.16)
# 主塔窗：下层三扇、中央大窗、两侧窄窗；东西侧墙各一扇
for x, lit in ((-2.1, True), (0.0, True), (2.1, False)):
    win_z(x, 9.0, FRONT, 0.95, 1.9, lit=lit)
win_z(0.0, 14.8, FRONT, 1.75, 3.1, lit=True, big=True)
for side, lit in ((-1, True), (1, False)):
    win_z(side * 2.38, 14.8, FRONT, 0.55, 2.3, lit=lit)
for side, lit in ((-1, True), (1, False)):
    win_x(side * 3.3, side, 15.2, KCZ, 0.8, 2.2, lit=lit)

roof_pair(0.0, 20.4, KCZ, 4.85, 5.7, 4.8, ridge=3.2, thick=0.18, curve=0.56, lift=0.38,
          nu=14, nv=10, tile=2.4)
curved_beam(roof, 1.86, 25.24, 0.10, 0.17, KCZ, 0.08, 2.0, 6, hull_roof, tile=2.4)
for side in (-1, 1):
    x0, x1 = sorted((side * 1.72, side * 1.92))
    hero.box(roof, x0, x1, 25.02, 25.6, KCZ - 0.21, KCZ + 0.21, skip=("-y",), hull=hull_roof)
# 主塔宝珠
hero.prism(roof, (0.0, 25.55, KCZ), (0.0, 25.95, KCZ), 0.22, 0.12, 8, tile=2.0)
hero.prism(pale, (0.0, 25.92, KCZ), (0.0, 26.35, KCZ), 0.18, 0.05, 8, tile=2.0)
hero.prism(pale, (0.0, 26.35, KCZ), (0.0, 27.1, KCZ), 0.045, 0.02, 6, tile=2.0)

# ---------------- 5. 正门：台阶、石套木门、横披窗、门廊瓦檐与壁灯 ----------------
for x0, x1, z0, z1, top in ((2.8, 2.8, 13.85, 14.7, 0.3), (2.68, 2.68, 13.05, 14.0, 0.6), (2.55, 2.55, 12.0, 13.2, 0.9)):
    hero.box(pale, -x0, x1, 0.0, top, z0, z1, skip=("-y",), tile=3.0)
# 门套
hero.box(pale, -1.92, 1.92, 0.9, 4.95, FRONT, FRONT + 0.16, skip=("-y",))
hero.box(wood, -1.62, 1.62, 0.9, 4.6, FRONT + 0.16, FRONT + 0.3, skip=("-y",))
# 双扇深木门 + 横档
hero.box(door, -1.36, -0.05, 0.9, 3.82, FRONT + 0.3, FRONT + 0.4, skip=("-y",))
hero.box(door, 0.05, 1.36, 0.9, 3.82, FRONT + 0.3, FRONT + 0.4, skip=("-y",))
for yc in (1.55, 3.05):
    hero.box(wood, -1.36, -0.05, yc - 0.08, yc + 0.08, FRONT + 0.4, FRONT + 0.45)
    hero.box(wood, 0.05, 1.36, yc - 0.08, yc + 0.08, FRONT + 0.4, FRONT + 0.45)
# 横披窗（暖光）
hero.box(wood, -1.3, 1.3, 3.86, 4.52, FRONT + 0.16, FRONT + 0.3, skip=("-y",))
hero.box(window, -1.08, 1.08, 3.98, 4.4, FRONT + 0.3, FRONT + 0.36)
for bx in (-0.36, 0.36):
    hero.box(wood, bx - 0.035, bx + 0.035, 3.98, 4.4, FRONT + 0.36, FRONT + 0.4)
# 门廊小瓦檐 + 托木
for side in (-1, 1):
    x0, x1 = sorted((side * 1.65, side * 2.05))
    hero.box(wood, x0, x1, 4.68, 4.94, FRONT, FRONT + 0.9)
roof_pair(0.0, 4.95, 12.72, 2.6, 1.38, 0.85, ridge=3.0, thick=0.13, curve=0.55, lift=0.16,
          nu=8, nv=4, tile=2.2)
curved_beam(roof, 1.72, 5.85, 0.06, 0.11, 12.72, 0.05, 2.0, 3, hull_roof, tile=2.2)
# 门两侧壁灯
for side in (-1, 1):
    cx = side * 2.52
    hero.box(wood, cx - 0.04, cx + 0.04, 3.55, 3.68, FRONT, FRONT + 0.36)
    hero.box(lamp, cx - 0.12, cx + 0.12, 3.3, 3.66, FRONT + 0.24, FRONT + 0.48)
    hero.box(wood, cx - 0.16, cx + 0.16, 3.66, 3.72, FRONT + 0.2, FRONT + 0.52)
    hero.box(wood, cx - 0.16, cx + 0.16, 3.24, 3.3, FRONT + 0.2, FRONT + 0.52)

TEXTURES = {name: os.path.join(TEX, file) for name, file in (
    ("castle_ashlar", "ashlar.webp"), ("castle_paving", "paving.webp"),
    ("castle_pale", "pale.webp"), ("castle_stone", "stone.webp"),
    ("castle_plaster", "plaster.webp"), ("castle_wood", "wood.webp"),
    ("castle_door", "door.webp"), ("castle_roof", "roof.webp"),
    ("castle_window_soft", "window.webp"), ("castle_lamp", "lamp.webp"),
    ("castle_glass_dark", "glass.webp"))}

if PREVIEW:
    hero.preview(
        model, TEXTURES, os.path.join(HERE, "out"), (0, 9, 8), 38,
        ground=(130, 130, -4.3, (0.075, 0.13, 0.075)), shots=[
            ("courtyard_wide", (0, 7.0, 38), (0, 10.5, 8), 26),
            ("facade", (0, 9.0, 30), (0, 11.5, 6), 30),
            ("entry_close", (0, 7.0, 21), (0, 10.0, 10), 35),
            ("side_left", (-22, 12, 27), (0, 10.5, 6), 32),
            ("tower_close", (-8.5, 9.5, 21), (-11.0, 10.5, 9.5), 38),
            ("gate_court", (0, 4.2, 41), (0, 9.5, 10), 24),
            ("high_orbit", (-19, 24, 30), (0, 8, 7), 34),
        ])
else:
    hero.export(model, TEXTURES, OUT)
