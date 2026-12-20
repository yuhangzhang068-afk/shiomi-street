"""鸟居与石阶的手绘贴图（日漫风）：大石块挡墙、大块铺石、素石、朱漆、木、灰泥、和瓦、注连绳草色与灯窗。
输出 tex_web/*.webp。
运行：/opt/anaconda3/bin/python3 assets-src/hero_torii_steps/make_tex.py（或 assets-src/rebuild.sh hero_torii_steps）"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import paint  # noqa: E402

OUT = os.path.join(HERE, "tex_web")
os.makedirs(OUT, exist_ok=True)
# 挡墙与平台侧壁：3 m 一贴图、4 层 × 3 块大石块
paint.ashlar(os.path.join(OUT, "ashlar.webp"), seed=61)
# 石阶与平台地面：2.6 m 一贴图、12 块大铺石
paint.flagstones(os.path.join(OUT, "paving.webp"), cells=12, seed=67)
# 压顶、台阶收边与社殿台基：浅色素石
paint.mottle(os.path.join(OUT, "pale.webp"), paint.PALETTE["stone_pale"], n=512, seed=71)
# 灯笼座、鸟居础石与社殿基座：中色素石
paint.mottle(os.path.join(OUT, "stone.webp"), paint.PALETTE["stone"], n=512, seed=73)
# 鸟居与社殿立柱：朱漆
paint.lacquer(os.path.join(OUT, "vermilion.webp"), n=512, seed=79)
# 社殿墙裙、格栅与赛钱箱：木板
paint.wood(os.path.join(OUT, "wood.webp"), n=512, planks=5, seed=83)
# 社殿墙面与纸垂：灰泥
paint.plaster(os.path.join(OUT, "plaster.webp"), n=512, seed=89)
# 社殿屋顶与鸟居笠木：和瓦（蓝紫）
paint.tiles(os.path.join(OUT, "roof.webp"), cols=12, rows=8, seed=97)
# 注连绳：浅稻草色
paint.mottle(os.path.join(OUT, "straw.webp"), "#C7B07A", n=512, seed=101)
# 灯窗（自发光）：暖橙 / 柔光
paint.flat(os.path.join(OUT, "lamp.webp"), paint.PALETTE["lamp"], n=256, seed=103)
paint.flat(os.path.join(OUT, "window.webp"), paint.PALETTE["lamp_soft"], n=256, seed=107)
print("textures ok", OUT)
