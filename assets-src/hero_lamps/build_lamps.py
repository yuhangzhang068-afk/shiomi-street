"""汐见街 hero_lamps（日漫风）：石灯笼单体（石座 + 八棱石柱 + 中台 + 木框暖光灯室 + 四坡和瓦小顶 + 宝珠）。
原点 = 底面中心（y=0）；总高约 2.44 m。运行时按实例位置克隆摆放（桥头、神社灯座、山坡小径）。
重建：assets-src/rebuild.sh hero_lamps [preview]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import hero  # noqa: E402

OUT = os.environ.get("HERO_OUT", os.path.join(HERE, "out", "hero_lamps.glb"))
PREVIEW = "preview" in sys.argv
TEX = os.path.join(HERE, "tex_web")

model = hero.Model("hero_lamps", anchor=(0, 0, 0))
stone = model.part("toro_stone", bevel=0.014)
pale = model.part("toro_pale", bevel=0.012)
wood = model.part("toro_wood", bevel=0.01)
roof = model.part("toro_roof", bevel=0.008)
glow = model.part("toro_glow", bevel=0.0)
hull = model.outline("lamp", 0.022)

# 1. 石座：两层方台（底层宽、上层收）
hero.box(stone, -0.42, 0.42, 0.0, 0.15, -0.42, 0.42, skip=("-y",), tile=1.2, hull=hull)
hero.box(pale, -0.33, 0.33, 0.15, 0.27, -0.33, 0.33, skip=("-y",), tile=1.2, hull=hull)
# 2. 八棱石柱 + 上下箍
hero.prism(stone, (0, 0.27, 0), (0, 1.22, 0), 0.175, 0.14, 8, phase=math.pi / 8, tile=1.2)
hero.prism(pale, (0, 0.48, 0), (0, 0.58, 0), 0.205, 0.205, 8, phase=math.pi / 8, tile=1.2)
hero.prism(pale, (0, 1.08, 0), (0, 1.17, 0), 0.185, 0.185, 8, phase=math.pi / 8, tile=1.2)
# 3. 中台
hero.box(pale, -0.31, 0.31, 1.22, 1.34, -0.31, 0.31, skip=("-y",), tile=1.2, hull=hull)
hero.box(stone, -0.26, 0.26, 1.34, 1.4, -0.26, 0.26, skip=("-y",), tile=1.2)
# 4. 灯室：暖光芯 + 木框四柱 + 上下框（下框有挑檐）
hero.box(glow, -0.145, 0.145, 1.43, 1.79, -0.145, 0.145)
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * 0.16, sz * 0.16
        hero.box(wood, x - 0.03, x + 0.03, 1.4, 1.82, z - 0.03, z + 0.03, skip=("-y",))
hero.box(wood, -0.215, 0.215, 1.4, 1.445, -0.215, 0.215, skip=("-y",), tile=1.2)
hero.box(wood, -0.215, 0.215, 1.785, 1.83, -0.215, 0.215, skip=("-y",), tile=1.2)
# 5. 四坡和瓦小顶（檐角微翘）
for tgt in (roof, hull):
    hero.roof(tgt, 0.0, 1.83, 0.0, 0.62, 0.62, 0.38, ridge=0.0, thick=0.08, curve=0.5, lift=0.05,
              nu=8, nv=4, tile=1.4)
# 6. 宝珠
hero.prism(pale, (0, 2.21, 0), (0, 2.3, 0), 0.085, 0.065, 8, tile=1.0)
hero.prism(pale, (0, 2.3, 0), (0, 2.44, 0), 0.07, 0.015, 8, tile=1.0)

TEXTURES = {name: os.path.join(TEX, file) for name, file in (
    ("toro_stone", "stone.webp"), ("toro_pale", "pale.webp"), ("toro_wood", "wood.webp"),
    ("toro_roof", "roof.webp"), ("toro_glow", "glow.webp"))}

if PREVIEW:
    hero.preview(
        model, TEXTURES, os.path.join(HERE, "out"), (0, 1.2, 0), 4.6,
        ground=(10, 10, -0.005, (0.075, 0.13, 0.075)), shots=[
            ("front", (0, 1.8, 5.2), (0, 1.2, 0), 40),
            ("three_quarter", (3.4, 2.1, 3.8), (0, 1.15, 0), 40),
            ("close_fire", (1.5, 1.8, 2.1), (0, 1.55, 0), 44),
            ("high", (-2.9, 4.4, 3.4), (0, 1.3, 0), 40),
        ])
else:
    hero.export(model, TEXTURES, OUT)
