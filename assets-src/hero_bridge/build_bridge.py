"""汐见街 hero_bridge（日漫风 v2）：石拱桥（双拱“眼镜桥”）。

形体、尺寸、桥面高度曲线、柱位、锚点约定与写实风 v1 完全相同；v2 按 06 号美术方向重做风格：
手绘低频贴图（大石块、大块铺石）、加大倒角、简化石块、加描边外壳（GLB 里的 outline_* 网格）。
重建：assets-src/rebuild.sh hero_bridge [preview]
坐标约定（glTF/世界）：x 东，y 上，z 南；局部原点 = (0, 0, -128)，即 局部 zL = 世界 z + 128。
桥面顶高度必须与游戏的 pathElevation 完全一致：y_top(zL) = 2.4 * sin(pi * (28 - zL) / 56)。
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import hero  # noqa: E402

OUT = os.environ.get("HERO_OUT", os.path.join(HERE, "out", "hero_bridge.glb"))
PREVIEW = "preview" in sys.argv
TEX = os.path.join(HERE, "tex_web")

# ---------------- 参数（米，与 v1 相同）----------------
L = 28.0              # 半长（世界 z -156 … -100）
ARCH = 2.4            # 桥面拱高
W = 3.10              # 桥体立面半宽
DECK_HW = 2.74        # 可走桥面半宽（路面 5.48 + 压顶）
PARAPET = 0.68        # 栏墙高（桥面以上）
BED = -3.4            # 河床
WATER = -2.8
PIER_HT = 1.05        # 中墩半厚
ABUT = 13.17          # 桥台内侧 |z|
ZC = (ABUT + PIER_HT) / 2.0          # 拱心 |z| = 7.11
CROWN = 1.30          # 拱内弧顶 y
HALF = (ABUT - PIER_HT) / 2.0
DY = CROWN - BED
R = (HALF * HALF + DY * DY) / (2.0 * DY)   # 内弧半径
YC = CROWN - R
RING = 0.62
TILE = 3.0            # 每张贴图覆盖 3 m
SEG = 4.0             # 压顶 / 腰线分段长（与栏柱同节奏）
ARCH_HALF = math.asin(math.sqrt(R * R - (BED - YC) ** 2) / R)   # 内弧在河床处的半角


def y_top(z):
    return ARCH * math.sin(math.pi * (L - z) / (2 * L))


def arch_y(z, zc):
    return YC + math.sqrt(max(R * R - (z - zc) ** 2, 0.0))


def arch_zs(zc, n):
    th = [-ARCH_HALF + 2 * ARCH_HALF * i / n for i in range(n + 1)]
    zs = [zc + R * math.sin(t) for t in th]
    return zs if zc > 0 else zs[::-1]


def vcol(p, barrel=False):
    """顶点色（线性乘数）：水线以下略压暗偏冷；拱洞内再做一层环境光遮蔽。"""
    k = min(1.0, max(0.0, (-0.6 - p[1]) / 2.6))
    r, g, b = 1.0 - 0.14 * k, 1.0 - 0.12 * k, 1.0
    if barrel:
        r, g, b = r * 0.78, g * 0.78, b * 0.86
    return (r, g, b, 1.0)


model = hero.Model("hero_bridge", anchor=(0, 0, -128))
ashlar = model.part("bridge_ashlar")             # 立面墙、拱腹、分水尖
pale = model.part("bridge_pale", bevel=0.02)     # 压顶、腰线、拱券石
paving = model.part("bridge_paving")             # 桥面
stone = model.part("bridge_stone", bevel=0.025)  # 栏柱、端柱
body = model.outline("body", 0.035)              # 桥体外壳
posts = model.outline("posts", 0.02)             # 栏柱、端柱外壳


# ---------------- 1. 桥体两侧立面（带两个圆拱洞）+ 拱腹 ----------------
def regions(step, n):
    top = lambda z: y_top(z) + PARAPET            # 立面一直升到栏墙顶
    out = [
        (hero.grid_pts(L, 14.1, step), lambda z: -0.5, top),      # 南岸引道
        ([14.1, ABUT], lambda z: BED, top),                        # 南桥台
        ([-ABUT, -14.1], lambda z: BED, top),                      # 北桥台
        (hero.grid_pts(-14.1, -L, step), lambda z: -0.5, top),     # 北岸引道
        ([PIER_HT, -PIER_HT], lambda z: BED, top),                 # 中墩
    ]
    for zc in (ZC, -ZC):
        out.append((arch_zs(zc, n), lambda z, zc=zc: arch_y(z, zc), top))
    return out


def build_walls(step, n, hull=None):
    for side in (1, -1):
        x = side * W
        for zs, bottom, top in regions(step, n):
            for za, zb in zip(zs, zs[1:]):
                if abs(zb - za) < 1e-4:
                    continue
                pts = [(x, bottom(za), za), (x, bottom(zb), zb), (x, top(zb), zb), (x, top(za), za)]
                if hull is not None:
                    hull.face(pts, out=(side, 0, 0))
                else:
                    ashlar.face(pts, color=vcol(pts[0]), out=(side, 0, 0), tile=TILE)


def build_barrels(n, hull=None):
    for zc in (ZC, -ZC):
        for i in range(n):
            t0 = -ARCH_HALF + 2 * ARCH_HALF * i / n
            t1 = -ARCH_HALF + 2 * ARCH_HALF * (i + 1) / n
            p = lambda t, x: (x, YC + R * math.cos(t), zc + R * math.sin(t))
            pts = [p(t0, -W), p(t0, W), p(t1, W), p(t1, -W)]
            mid = (0.0, YC + R * math.cos((t0 + t1) / 2), zc + R * math.sin((t0 + t1) / 2))
            out = (0, YC - mid[1], zc - mid[2])      # 朝向圆心（洞内）
            if hull is not None:
                hull.face(pts, out=out)
            else:
                uvs = [(q[0] / TILE, R * tt / TILE) for q, tt in zip(pts, (t0, t0, t1, t1))]
                ashlar.face(pts, uvs, vcol(mid, barrel=True), out=out)


build_walls(0.5, 64)
build_walls(2.0, 12, hull=body)
build_barrels(64)
build_barrels(12, hull=body)


# ---------------- 2. 桥面、栏墙内立面、压顶、腰线 ----------------
def deck(step, hull=None):
    zs = hero.grid_pts(L, -L, step)
    for za, zb in zip(zs, zs[1:]):
        pts = [(-DECK_HW, y_top(za), za), (DECK_HW, y_top(za), za), (DECK_HW, y_top(zb), zb), (-DECK_HW, y_top(zb), zb)]
        if hull is not None:
            hull.face(pts, out=(0, 1, 0))
        else:
            paving.face(pts, color=(0.97, 0.97, 1.0, 1.0), out=(0, 1, 0), tile=TILE)


def parapet_inner(step, hull=None):
    zs = hero.grid_pts(L, -L, step)
    for side in (1, -1):
        x = side * DECK_HW
        for za, zb in zip(zs, zs[1:]):
            pts = [(x, y_top(za), za), (x, y_top(zb), zb), (x, y_top(zb) + PARAPET, zb), (x, y_top(za) + PARAPET, za)]
            (hull or ashlar).face(pts, out=(-side, 0, 0), tile=TILE)


def slope(z0, z1):
    """一段构件的坡度：两端桥面高度差 ÷ 段长（分段是弦，贴住曲线，偏差 ≤ 1.5 cm）。"""
    return (y_top(z1) - y_top(z0)) / (z1 - z0)


def segments():
    z = L
    while z > -L + 1e-6:
        z1 = z
        z0 = max(-L, z - SEG)
        yield z0, z1, y_top((z0 + z1) / 2)
        z = z0


def caps():
    """压顶：比立面外凸 0.06 的分段倒角石，顶面高 = 桥面 + 0.80（与 v1 相同）。"""
    for side in (1, -1):
        for z0, z1, ym in segments():
            x_in, x_out = side * 2.68, side * 3.16
            hero.box(pale, min(x_in, x_out), max(x_in, x_out), ym + PARAPET, ym + PARAPET + 0.12,
                     z0 + 0.01, z1 - 0.01, skip=("-y",), hull=body, tilt=slope(z0, z1))


def string_course():
    """腰线：沿立面外凸 0.07、高 0.33 的分段倒角石。"""
    for side in (1, -1):
        for z0, z1, ym in segments():
            x0, x1 = side * W, side * (W + 0.07)
            hero.box(pale, min(x0, x1), max(x0, x1), ym - 0.45, ym - 0.12, z0 + 0.01, z1 - 0.01,
                     skip=("-x" if side > 0 else "+x",), tilt=slope(z0, z1))


deck(1.0)
deck(4.0, hull=body)
parapet_inner(1.0)
parapet_inner(4.0, hull=body)
caps()
string_course()


# ---------------- 3. 栏柱与端柱（位置与 v1 一致）----------------
def build_posts():
    # 每 4 m 一根，x=±2.90，z=26…-26；顶面平，抬高 0.92，上面放运行时灯笼
    for side in (1, -1):
        for k in range(14):
            z = 26.0 - 4.0 * k
            cx = side * 2.90
            yb = y_top(z) - 0.2
            hero.box(stone, cx - 0.23, cx + 0.23, yb, y_top(z) + 0.86, z - 0.23, z + 0.23, skip=("-y",), hull=posts)
            hero.box(pale, cx - 0.27, cx + 0.27, y_top(z) + 0.86, y_top(z) + 0.92, z - 0.27, z + 0.27,
                     skip=("-y",), hull=posts)


def build_end_pillars():
    for side in (1, -1):
        for z in (27.0, -27.0):
            cx = side * 3.6
            hero.box(stone, cx - 0.45, cx + 0.45, -0.4, 0.35, z - 0.45, z + 0.45, skip=("-y",), hull=posts)   # 基座
            hero.box(stone, cx - 0.35, cx + 0.35, 0.35, 3.28, z - 0.35, z + 0.35, skip=("-y",), hull=posts)   # 柱身
            hero.box(pale, cx - 0.43, cx + 0.43, 3.28, 3.40, z - 0.43, z + 0.43, skip=("-y",), hull=posts)    # 柱帽（顶面 3.4）
            hero.box(pale, cx - 0.40, cx + 0.40, 0.35, 0.50, z - 0.40, z + 0.40, skip=("-y",), hull=posts)    # 基座上沿


build_posts()
build_end_pillars()


# ---------------- 4. 拱券楔石（凸出立面 0.055）+ 拱顶石 ----------------
def build_voussoirs():
    N = 23
    span = math.radians(72)
    for side in (1, -1):
        x0 = side * W
        for zc in (ZC, -ZC):
            for i in range(N):
                a0 = -span + 2 * span * i / N
                a1 = -span + 2 * span * (i + 1) / N
                key = i == N // 2
                ri, ro = R, R + RING + (0.16 if key else 0.0)
                xx = side * (W + (0.095 if key else 0.055))
                P = lambda r, t, x: (x, YC + r * math.cos(t), zc + r * math.sin(t))
                col = (1.0, 1.0, 1.0, 1.0) if i % 2 == 0 else (0.88, 0.88, 0.92, 1.0)   # 隔块略暗，读出楔石节奏
                uvs = [(0.1, 0.1), (0.3, 0.1), (0.3, 0.3), (0.1, 0.3)]
                pale.face([P(ri, a0, xx), P(ri, a1, xx), P(ro, a1, xx), P(ro, a0, xx)], uvs, col, (side, 0, 0))
                mid_t = (a0 + a1) / 2
                faces = [
                    ([P(ro, a0, x0), P(ro, a1, x0), P(ro, a1, xx), P(ro, a0, xx)], (0, math.cos(mid_t), math.sin(mid_t))),
                    ([P(ri, a0, x0), P(ro, a0, x0), P(ro, a0, xx), P(ri, a0, xx)], (0, math.sin(a0), -math.cos(a0))),
                    ([P(ri, a1, x0), P(ro, a1, x0), P(ro, a1, xx), P(ri, a1, xx)], (0, -math.sin(a1), math.cos(a1))),
                ]
                for pts, out in faces:
                    pale.face(pts, [(0.0, 0.0), (0.1, 0.0), (0.1, 0.05), (0.0, 0.05)], col, out)


build_voussoirs()


# ---------------- 5. 中墩分水尖 ----------------
def build_cutwaters(hull=None):
    tip, base = -0.55, 0.55
    for side in (1, -1):
        xb, xt = side * W, side * (W + 0.95)
        zb, zt = 1.15, 0.07
        faces = []
        for sz in (1, -1):   # 两个斜侧面（竖直）
            faces.append(([(xb, BED, sz * zb), (xt, BED, sz * zt), (xt, tip, sz * zt), (xb, base, sz * zb)],
                          (side * (zb - zt), 0, sz * 0.95)))
        faces.append(([(xt, BED, -zt), (xt, BED, zt), (xt, tip, zt), (xt, tip, -zt)], (side, 0, 0)))   # 尖端小面
        for pts, out in faces:
            (hull or ashlar).face(pts, color=vcol(pts[0]), out=out, tile=TILE)
        for sz in (1, -1):   # 斜顶（两片）
            pts = [(xb, base, sz * zb), (xt, tip, sz * zt), (xt, tip, 0), (xb, base, 0)]
            (hull or pale).face(pts, out=(0, 1, 0), tile=TILE)


build_cutwaters()
build_cutwaters(hull=body)

TEXTURES = {name: os.path.join(TEX, file) for name, file in (
    ("bridge_ashlar", "ashlar.webp"), ("bridge_pale", "pale.webp"),
    ("bridge_paving", "paving.webp"), ("bridge_stone", "stone.webp"))}

if PREVIEW:
    hero.preview(
        model, TEXTURES, os.path.join(HERE, "out"), (0, 1.2, 0), 28,
        ground=(90, 30, WATER, (0.0198, 0.0595, 0.1559)), shots=[
            ("south", (0, 2.6, 46), (0, 1.6, 0), 32),
            ("river", (30, 6, 27), (0, 0.6, 0), 35),
            ("river_north", (-28, 5, -25), (0, 0.6, 0), 35),
            ("side", (48, 3.2, 0), (0, 0.8, 0), 50),
            ("under", (8, -1.5, 7), (0, 0.6, 0), 24),
            ("high", (13, 22, 21), (0, 1.0, 0), 35),
        ])
else:
    hero.export(model, TEXTURES, OUT)
