"""三间英雄店铺门面的共享建模与贴图清单。

立面坐标 (u, y, f)：u 沿立面（面向店铺时向右为正）、y 向上、f 朝街道为正，原点 = 店铺 anchor。
尺寸与 src/world/shopFacade.ts 的占位门面一致：门洞、橱窗立柱、招牌位、店前桌椅花盆与看板的位置不变，
碰撞与内装仍由运行时提供。
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

# ---------------- 店铺参数（与 src/world/catalog.ts 一致） ----------------
SHOPS = {
    "shop_akari": dict(side=-1, width=16, floors=3, accent="#8A5138", ink="#FFF0CB", wall="#C9A58C",
                       trim="#6E4534", name="灯里咖啡", en="AKARI COFFEE", short="咖啡", number="01",
                       awning=("#A8503C", "#F0D6AE"), lanterns=True, tables=True),
    "shop_sen": dict(side=-1, width=21, floors=4, accent="#2F5670", ink="#FFE6AA", wall="#B9B4C4",
                     trim="#4A4F78", name="千页书房", en="SEN BOOKS", short="本屋", number="05",
                     awning=None, lanterns=False, tables=False),
    "shop_ushio": dict(side=1, width=18, floors=3, accent="#1F7173", ink="#FFF0BE", wall="#D3D8D2",
                       trim="#2F5A62", name="潮汐商店", en="USHIO MART", short="商店", number="02",
                       awning=None, lanterns=True, tables=False),
}

BASE = 4.52
FLOOR = 2.86
OPENING = 1.84


# ---------------- 贴图 ----------------
def make_textures(asset, out):
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
    import paint

    cfg = SHOPS[asset]
    os.makedirs(out, exist_ok=True)
    p = lambda name: os.path.join(out, name + ".webp")
    for name, color, seed in (("wall", cfg["wall"], 31), ("accent", cfg["accent"], 37), ("trim", cfg["trim"], 41),
                              ("stone", "#B9B4C8", 43), ("metal", "#4A5263", 47), ("leaf", "#4F7A55", 53),
                              ("pot", "#A8735A", 59), ("cream", "#EEDFBE", 61)):
        paint.mottle(p(name), color, n=256, seed=seed)
    paint.wood(p("wood"), n=256, planks=4, seed=67)
    paint.tiles(p("roof"), n=256, cols=8, rows=5, seed=71)
    paint.flat(p("glow_dim"), paint.PALETTE["lamp_soft"], n=64, seed=73)
    paint.flat(p("paper"), paint.PALETTE["lamp"], n=64, seed=79)
    # 暗窗：映着暮色天光的蓝紫玻璃
    g = np.linspace(0, 1, 128)[:, None, None]
    glass = paint.rgb("#8C7FB0") * (1 - g) + paint.rgb("#2E3A68") * g
    paint.save(np.repeat(glass, 128, axis=1), p("glass"))

    font_dir = os.path.join(HERE, "..", "..", "node_modules", "@fontsource")
    zh = os.path.join(font_dir, "zcool-xiaowei", "files", "zcool-xiaowei-chinese-simplified-400-normal.woff")
    la = os.path.join(font_dir, "noto-sans-sc", "files", "noto-sans-sc-latin-700-normal.woff")

    def text(draw, xy, value, path, size):
        draw.text(xy, value, font=ImageFont.truetype(path, size), fill=cfg["ink"], anchor="mm")

    def plate(size):
        img = Image.new("RGB", size, cfg["accent"])
        d = ImageDraw.Draw(img)
        d.rectangle((14, 14, size[0] - 15, size[1] - 15), outline=cfg["ink"], width=5)
        return img, d

    img, d = plate((1024, 160))
    text(d, (512, 66), cfg["name"], zh, 92)
    text(d, (512, 132), cfg["en"], la, 24)
    img.save(p("sign"), "WEBP", quality=90)
    img, d = plate((192, 480))
    for i, ch in enumerate(cfg["short"]):
        text(d, (96, 140 + i * 170), ch, zh, 128)
    img.save(p("hanging"), "WEBP", quality=90)
    img, d = plate((256, 352))
    text(d, (128, 110), cfg["short"], zh, 88)
    text(d, (128, 220), "OPEN", la, 46)
    text(d, (128, 280), "SHIOMI  " + cfg["number"], la, 22)
    img.save(p("board"), "WEBP", quality=90)


MATERIALS = ("wall", "accent", "trim", "stone", "metal", "leaf", "pot", "cream", "wood", "roof", "glow_dim", "paper",
             "glass", "sign", "hanging", "board")


# ---------------- 几何 ----------------
class Front:
    """把立面坐标换成 glTF 局部坐标后交给 hero 库。"""

    def __init__(self, hero, model, side):
        self.hero = hero
        self.model = model
        self.side = side
        self.hull = model.outline("front", 0.028)

    def p(self, u, y, f):
        return (-self.side * f, y, self.side * u)

    def part(self, mat, bevel=0.0):
        return self.model.part(mat, bevel)

    def box(self, mat, u, y, f, w, h, d, hull=False, bevel=0.012, tile=2.4, skip=""):
        a = self.p(u - w / 2, y - h / 2, f - d / 2)
        b = self.p(u + w / 2, y + h / 2, f + d / 2)
        self.hero.box(self.part(mat, bevel), min(a[0], b[0]), max(a[0], b[0]), a[1], b[1], min(a[2], b[2]),
                      max(a[2], b[2]), tile=tile, hull=self.hull if hull else None, skip=skip)

    def quad(self, mat, pts, normal, uvs=((0, 0), (1, 0), (1, 1), (0, 1))):
        """pts 为立面坐标四点（左下、右下、右上、左上），整张贴图铺满。"""
        n = self.p(*normal)
        self.part(mat).face([self.p(*q) for q in pts], list(uvs), None, n)

    def board_face(self, mat, u, y, f, w, h):
        a, b, c, d = (u - w / 2, y - h / 2, f), (u + w / 2, y - h / 2, f), (u + w / 2, y + h / 2, f), (u - w / 2, y + h / 2, f)
        self.quad(mat, [a, b, c, d], (0, 0, 1))

    def rod(self, mat, p0, p1, r, n=6):
        self.hero.prism(self.part(mat), self.p(*p0), self.p(*p1), r, r, n)

    def turned(self, mat, u, f, profile, n=10):
        c = self.p(u, 0, f)
        self.hero.revolve(self.part(mat), profile, cx=c[0], cz=c[2], n=n)


def window(fr, u, y, f, w, h, lit, shutters=False):
    fr.box("trim", u, y, f - 0.02, w + 0.16, h + 0.16, 0.12)
    fr.board_face("glow_dim" if lit else "glass", u, y, f + 0.045, w, h)
    fr.box("cream", u, y, f + 0.06, 0.05, h, 0.03, bevel=0)
    fr.box("cream", u, y - h * 0.18, f + 0.06, w, 0.04, 0.03, bevel=0)
    fr.box("stone", u, y - h / 2 - 0.1, f + 0.1, w + 0.34, 0.1, 0.32)
    if shutters:
        for k in (-1, 1):
            fr.box("wood", u + k * (w / 2 + 0.22), y, f + 0.03, 0.26, h, 0.07)


def plant(fr, u, f, size):
    fr.turned("pot", u, f, [(0.0, 0.0), (0.2 * size, 0.0), (0.3 * size, 0.46 * size), (0.33 * size, 0.52 * size),
                             (0.0, 0.5 * size)])
    for k, (dx, dy, r) in enumerate(((0, 0.86, 0.3), (-0.17, 0.72, 0.21), (0.19, 0.74, 0.2), (0.05, 1.08, 0.19))):
        fr.turned("leaf", u + dx * size, f + (0.06 if k % 2 else -0.05) * size,
                  [(0.0, (dy - r) * size), (r * size, (dy - r * 0.35) * size), (r * 0.8 * size, (dy + r * 0.45) * size),
                   (0.0, (dy + r) * size)], n=8)


def lantern(fr, u, y, f):
    fr.rod("metal", (u, y + 0.34, f), (u, y + 0.62, f), 0.013)
    fr.turned("paper", u, f, [(0.11, y - 0.36), (0.24, y - 0.2), (0.27, y), (0.24, y + 0.2), (0.11, y + 0.36)], n=12)
    for yy, r in ((y - 0.39, 0.13), (y + 0.34, 0.13)):
        fr.turned("metal", u, f, [(0.0, yy), (r, yy), (r, yy + 0.07), (0.0, yy + 0.07)], n=12)


def table(fr, u, f):
    """台面顶高 0.955，与运行时摆在桌上的杯碟对齐。"""
    fr.turned("wood", u, f, [(0.0, 0.87), (0.62, 0.87), (0.62, 0.955), (0.0, 0.955)], n=18)
    fr.turned("metal", u, f, [(0.0, 0.0), (0.32, 0.0), (0.32, 0.07), (0.05, 0.11), (0.045, 0.87)], n=12)
    fr.turned("cream", u + 0.23, f, [(0.0, 0.955), (0.05, 0.955), (0.07, 1.11), (0.0, 1.11)], n=10)


def common(fr, cfg):
    """三间店共有的底层与上层骨架；各店脚本在此基础上加自己的屋顶与陈设。"""
    w = cfg["width"] - 0.12
    door = -cfg["width"] * 0.23
    floors = cfg["floors"]
    roof_y = BASE + floors * FLOOR
    # 底层顶板（兼内装天花）、门槛
    fr.box("accent", 0, 4.1, -2.8, w, 0.85, 5.7, hull=True, bevel=0.03)
    fr.box("stone", 0, 0.22, -0.08, w, 0.14, 0.34)
    for a, b in ((-w / 2, door - OPENING / 2), (door + OPENING / 2, w / 2)):
        ww, x = b - a, (a + b) / 2
        fr.box("accent", x, 0.49, -0.06, ww, 0.52, 0.28, hull=True)
        count = math.ceil(ww / 2.2)
        for j in range(count + 1):
            fr.box("metal", a + j * ww / count, 1.88, -0.04, 0.09, 3.1, 0.18)
        for j in range(count):
            u = a + (j + 0.5) * ww / count
            fr.box("wood", u, 0.49, 0.095, ww / count - 0.3, 0.36, 0.04, bevel=0.01)
        fr.box("metal", x, 2.96, -0.035, ww, 0.07, 0.16)
        fr.box("metal", x, 3.51, -0.03, ww, 0.13, 0.2)
    for e in (-1, 1):
        fr.box("accent", e * (w / 2 - 0.15), 1.99, 0.04, 0.33, 3.78, 0.5, hull=True, bevel=0.03)
        fr.box("stone", e * (w / 2 - 0.15), 0.2, 0.08, 0.45, 0.4, 0.62, hull=True, bevel=0.03)
        fr.box("wood", door + e * OPENING / 2, 1.82, 0.08, 0.14, 3.55, 0.21, hull=True)
    fr.box("glow_dim", door, 3.3, -0.02, OPENING - 0.2, 0.26, 0.04, bevel=0)
    # 招牌
    sw = min(7.3, w * 0.51)
    fr.box("trim", 0.4, 4.12, 0.2, sw + 0.13, 1.0, 0.19, hull=True, bevel=0.025)
    fr.board_face("sign", 0.4, 4.12, 0.304, sw, 0.9)
    for u in (0.4 - sw * 0.32, 0.4 + sw * 0.32):
        fr.rod("metal", (u, 4.66, 0.05), (u, 4.78, 0.55), 0.022)
        fr.turned("paper", u, 0.57, [(0.0, 4.68), (0.09, 4.69), (0.05, 4.8), (0.0, 4.81)], n=8)
    # 竖招牌（两面）
    ax = w * 0.35
    fr.rod("metal", (ax, 6.3, 0), (ax, 6.3, 1.37), 0.052)
    fr.rod("metal", (ax, 4.7, 0), (ax, 4.7, 1.37), 0.045)
    fr.box("trim", ax, 5.43, 1.08, 0.29, 2.56, 1.06, hull=True, bevel=0.03)
    for k in (1, -1):
        u = ax + k * 0.152
        lo, hi = 5.43 - 1.22, 5.43 + 1.22
        f0, f1 = (1.57, 0.59) if k > 0 else (0.59, 1.57)
        fr.quad("hanging", [(u, lo, f0), (u, lo, f1), (u, hi, f1), (u, hi, f0)], (k, 0, 0))
    # 楼体
    shift = 0.22
    fr.box("wall", 0, BASE + floors * FLOOR / 2, -3.45 - shift, w - 0.18, floors * FLOOR, 6.8, hull=True,
           bevel=0.05, tile=3.2)
    fr.box("trim", 0, roof_y + 0.12, -3.4, w + 0.12, 0.28, 7.2, hull=True, bevel=0.04)
    for k in range(floors):
        fr.box("stone", 0, BASE + k * FLOOR + 0.15, -0.16, w, 0.11, 0.24)
    # 门牌、OPEN、立式看板
    fr.box("metal", -w * 0.45, 2.2, 0.1, 0.78, 0.93, 0.08)
    fr.board_face("board", -w * 0.45, 2.2, 0.145, 0.66, 0.85)
    bx = door + 1.58
    for k in (-0.38, 0.38):
        for j in (-1, 1):
            fr.rod("wood", (bx + k, 0.02, 1.02 + j * 0.23), (bx + k, 1.47, 1.02), 0.031)
    fr.box("wood", bx, 0.83, 1.02, 0.85, 1.2, 0.07, hull=True, bevel=0.015)
    fr.board_face("board", bx, 0.83, 1.062, 0.73, 1.04)
    plant(fr, door - 1.53, 0.56, 0.95)
    return w, door, roof_y, shift


def windows(fr, cfg, w, shift, spacing, ww_ratio, hh, shutters=False, skip=()):
    n = max(3, int((w - 0.8) / spacing))
    bay = (w - 0.9) / n
    for j in range(cfg["floors"]):
        y = BASE + j * FLOOR + 1.5
        for i in range(n):
            if (i, j) in skip:
                continue
            u = (i - (n - 1) / 2) * bay
            window(fr, u, y, -shift - 0.04, bay * ww_ratio, hh, (i * 7 + j * 3) % 5 < 2, shutters)
    return n, bay


def aircon(fr, u, y, f):
    fr.box("cream", u, y, f, 0.92, 0.52, 0.32, bevel=0.025)
    for r, mat in ((0.2, "metal"), (0.07, "cream")):
        c = (u - 0.18, y, f + 0.17 + (0.2 - r) * 0.05)
        fr.hero.prism(fr.part(mat), fr.p(*c), fr.p(c[0], c[1], c[2] + 0.02), r, r, 12)
    fr.rod("metal", (u + 0.37, y - 0.21, f), (u + 0.37, y - 0.6, f), 0.027)


# ---------------- 入口 ----------------
def run(asset, extra):
    """各店建模脚本调用：preview → 渲染 6 角度；缺省导出 GLB。extra(fr, cfg, w, door, roof_y, shift)。"""
    src = os.path.join(HERE, "..", "hero_" + asset)
    tex = os.path.join(src, "tex_web")
    import hero

    cfg = SHOPS[asset]
    model = hero.Model("hero_" + asset)
    fr = Front(hero, model, cfg["side"])
    w, door, roof_y, shift = common(fr, cfg)
    extra(fr, cfg, w, door, roof_y, shift)
    textures = {name: os.path.join(tex, name + ".webp") for name in MATERIALS}
    if "preview" in sys.argv:
        yaw = -cfg["side"] * 90
        c = (0, 5.5, 0)
        shots = [
            ("front", hero.orbit(c, 27, yaw, 8), c, 40),
            ("left", hero.orbit(c, 25, yaw - 38, 14), c, 40),
            ("right", hero.orbit(c, 25, yaw + 38, 14), c, 40),
            ("side", hero.orbit(c, 25, yaw + 80, 12), c, 40),
            ("high", hero.orbit(c, 26, yaw + 20, 42), c, 40),
            ("close", hero.orbit((0, 2.4, 0), 11, yaw - 16, 7), (0, 2.6, 0), 40),
        ]
        hero.preview(model, textures, os.path.join(src, "out"), c, 12, shots=shots,
                     ground=(40, 40, -0.01, (0.12, 0.11, 0.16)))
    else:
        out = os.environ.get("HERO_OUT", os.path.join(src, "out", "hero_" + asset + ".glb"))
        hero.export(model, textures, out)
