"""汐见街 千页书房门面（日漫风）：四层青瓦书楼、书脊饰带、阳台与瓦顶。
重建：assets-src/rebuild.sh hero_shop_sen [preview]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "_lib"))
import shopfront as sf  # noqa: E402


def extra(fr, cfg, w, door, roof_y, shift):
    n, bay = sf.windows(fr, cfg, w, shift, 2.82, 0.62, 1.6)
    # 阳台
    for j in range(cfg["floors"]):
        for i in range(n):
            if (i + j) % 3:
                continue
            u = (i - (n - 1) / 2) * bay
            y = sf.BASE + j * sf.FLOOR + 0.62
            ww = bay * 0.62 + 0.42
            fr.box("stone", u, y, 0.14, ww, 0.14, 0.86, hull=True)
            k = -ww / 2 + 0.06
            while k <= ww / 2 - 0.05:
                fr.box("metal", u + k, y + 0.4, 0.53, 0.035, 0.68, 0.035, bevel=0)
                k += 0.24
            fr.box("metal", u, y + 0.76, 0.53, ww, 0.06, 0.07)
    # 竖向壁柱
    for k in range(n + 1):
        fr.box("trim", -w / 2 + 0.45 + k * bay, sf.BASE + cfg["floors"] * sf.FLOOR / 2, -shift + 0.04, 0.2,
               cfg["floors"] * sf.FLOOR, 0.14, hull=True)
    # 雨棚：深色平檐 + 书脊饰带
    fr.box("metal", 0, 3.46, 0.39, w - 0.15, 0.12, 0.98, hull=True, bevel=0.02)
    fr.box("glow_dim", 0, 3.385, 0.79, w * 0.91, 0.023, 0.06, bevel=0)
    colors = ("accent", "cream", "wood", "leaf", "pot", "trim")
    u, i = -w / 2 + 0.35, 0
    while u < w / 2 - 0.35:
        bw = 0.12 + (i * 5 % 4) * 0.035
        h = 0.34 + (i * 7 % 5) * 0.04
        if abs(u - 0.4) > 3.9:
            fr.box(colors[i % len(colors)], u, 3.78 + h / 2 - 0.05, 0.09, bw, h, 0.1, bevel=0.008)
        u += bw + 0.02
        i += 1
    # 灯箱书架橱窗旁的矮书车
    for k, c in enumerate(("accent", "pot", "leaf")):
        fr.box("wood", w * 0.2 + k * 0.02, 0.42 + k * 0.3, 0.62, 1.5, 0.06, 0.5)
        for b in range(9):
            fr.box(colors[(b + k) % len(colors)], w * 0.2 - 0.62 + b * 0.155, 0.57 + k * 0.3, 0.62, 0.11,
                   0.2 + (b % 3) * 0.02, 0.34, bevel=0.006)
    for x in (-0.72, 0.72):
        fr.box("wood", w * 0.2 + x, 0.56, 0.62, 0.07, 1.0, 0.52, hull=True)
    # 瓦顶与屋顶书楼阁
    for tgt in (fr.part("roof"), fr.hull):
        c = fr.p(0, 0, -0.55)
        fr.hero.roof(tgt, c[0], roof_y + 0.18, c[2], 1.4, w / 2 + 0.5, 1.0, ridge=0.0, thick=0.12, curve=0.6,
                     nu=6, nv=18)
    fr.box("wall", -w * 0.2, roof_y + 1.15, -3.6, 4.6, 1.8, 3.0, hull=True, bevel=0.05)
    for tgt in (fr.part("roof"), fr.hull):
        c = fr.p(-w * 0.2, 0, -3.6)
        fr.hero.roof(tgt, c[0], roof_y + 2.0, c[2], 2.0, 2.9, 1.1, ridge=0.0, thick=0.12, curve=0.5, lift=0.18,
                     nu=8, nv=10)
    for k in (-1, 1):
        sf.window(fr, -w * 0.2 + k * 1.1, roof_y + 1.15, -2.07, 1.1, 0.9, True)
    sf.aircon(fr, w * 0.35, sf.BASE + 0.42, 0.1)
    sf.aircon(fr, -w * 0.22, sf.BASE + 3.32, 0.1)


sf.run("shop_sen", extra)
