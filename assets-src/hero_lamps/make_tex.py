"""石灯笼（日漫风）的手绘贴图：中/浅素石、木框、和瓦与暖光灯室。
输出 tex_web/*.webp。
运行：/opt/anaconda3/bin/python3 assets-src/hero_lamps/make_tex.py（或 assets-src/rebuild.sh hero_lamps）"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import paint  # noqa: E402

OUT = os.path.join(HERE, "tex_web")
os.makedirs(OUT, exist_ok=True)
# 石座、柱与灯室框：中色素石
paint.mottle(os.path.join(OUT, "stone.webp"), paint.PALETTE["stone"], n=256, seed=211)
# 中台、压顶与宝珠：浅色素石
paint.mottle(os.path.join(OUT, "pale.webp"), paint.PALETTE["stone_pale"], n=256, seed=213)
# 灯室木框：木板
paint.wood(os.path.join(OUT, "wood.webp"), n=256, planks=3, seed=217)
# 小瓦屋顶：和瓦（蓝紫）
paint.tiles(os.path.join(OUT, "roof.webp"), cols=6, rows=4, seed=219)
# 灯室暖光（自发光）：暖橙
paint.flat(os.path.join(OUT, "glow.webp"), paint.PALETTE["lamp"], n=128, seed=223)
print("textures ok", OUT)
