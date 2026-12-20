"""山顶古堡（灯守古堡）的手绘贴图（日漫风）：石块墙、大块铺石、浅/中素石、灰泥、木板、深木门、和瓦、暖窗、灯光与暗窗。
输出 tex_web/*.webp。
运行：/opt/anaconda3/bin/python3 assets-src/hero_castle/make_tex.py（或 assets-src/rebuild.sh hero_castle）"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import paint  # noqa: E402

OUT = os.path.join(HERE, "tex_web")
os.makedirs(OUT, exist_ok=True)
# 城墙与基座：3 m 一贴图、4 层 × 3 块大石块
paint.ashlar(os.path.join(OUT, "ashlar.webp"), seed=111)
# 庭院地面：2.8 m 一贴图、12 块大铺石
paint.flagstones(os.path.join(OUT, "paving.webp"), cells=12, seed=113)
# 檐口、压顶、台阶与窗套：浅色素石
paint.mottle(os.path.join(OUT, "pale.webp"), paint.PALETTE["stone_pale"], n=512, seed=117)
# 基座、石灯与墙角：中色素石
paint.mottle(os.path.join(OUT, "stone.webp"), paint.PALETTE["stone"], n=512, seed=119)
# 上层墙面：灰泥
paint.plaster(os.path.join(OUT, "plaster.webp"), n=512, seed=127)
# 木骨架、窗棂、院门：木板
paint.wood(os.path.join(OUT, "wood.webp"), n=512, planks=5, seed=131)
# 正门：深色木门
paint.wood(os.path.join(OUT, "door.webp"), "#5C3B32", n=256, planks=4, seed=151)
# 屋顶：和瓦（蓝紫）
paint.tiles(os.path.join(OUT, "roof.webp"), cols=12, rows=8, seed=137)
# 暖窗（自发光）：柔光 / 暖橙
paint.flat(os.path.join(OUT, "window.webp"), paint.PALETTE["lamp_soft"], n=256, seed=139)
paint.flat(os.path.join(OUT, "lamp.webp"), paint.PALETTE["lamp"], n=256, seed=149)
# 暗窗：深靛蓝玻璃（材质名不带灯光关键词）
paint.flat(os.path.join(OUT, "glass.webp"), "#2E3560", n=128, seed=157)
print("textures ok", OUT)
