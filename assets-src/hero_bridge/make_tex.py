"""汐见桥的手绘贴图（日漫风）：墙面大石块、桥面大块铺石、压顶与栏柱的素石。输出 tex_web/*.webp（1024，无缝）。
运行：/opt/anaconda3/bin/python3 assets-src/hero_bridge/make_tex.py（或 assets-src/rebuild.sh hero_bridge）"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_lib"))
import paint  # noqa: E402

OUT = os.path.join(HERE, "tex_web")
os.makedirs(OUT, exist_ok=True)
# 墙面：3 m 一贴图、4 层 × 3 块 → 每块约 1.0 × 0.75 m（大而少）
paint.ashlar(os.path.join(OUT, "ashlar.webp"), seed=3)
# 桥面：3 m 一贴图、10 块 → 每块约 0.9 m
paint.flagstones(os.path.join(OUT, "paving.webp"), seed=5)
# 压顶、腰线、拱券石：浅色素石
paint.mottle(os.path.join(OUT, "pale.webp"), paint.PALETTE["stone_pale"], seed=43)
# 栏柱与端柱：与墙面同色系的素石
paint.mottle(os.path.join(OUT, "stone.webp"), paint.PALETTE["stone"], seed=47)
print("textures ok", OUT)
