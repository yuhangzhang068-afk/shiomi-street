"""汐见街 潮汐商店门面（日漫风）：青绿横向长窗楼、三色灯带、屋顶看板与店前货箱。
重建：assets-src/rebuild.sh hero_shop_ushio [preview]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "_lib"))
import shopfront as sf  # noqa: E402


def extra(fr, cfg, w, door, roof_y, shift):
    n, bay = sf.windows(fr, cfg, w, shift, 2.38, 0.9, 1.5)
    # 横向出檐带（海浪感的层层挑板）
    for k in range(cfg["floors"]):
        fr.box("cream", 0, sf.BASE + k * sf.FLOOR + 2.45, 0.03, w - 0.3, 0.14, 0.57, hull=True, bevel=0.03)
        fr.box("trim", 0, sf.BASE + k * sf.FLOOR + 0.55, -0.1, w - 0.2, 0.3, 0.2, bevel=0.03)
    # 三色灯带
    for j, mat in enumerate(("paper", "glow_dim", "accent")):
        fr.box(mat, 0, 3.52 + j * 0.1, 0.1, w, 0.092, 0.25, bevel=0)
    fr.box("metal", 0, 3.46, 0.39, w - 0.15, 0.09, 0.98, hull=True, bevel=0.02)
    # 条纹短帘
    for j in range(24):
        u = -w / 2 + 0.3 + j * (w - 0.6) / 23
        fr.box("accent" if j % 2 else "cream", u, 3.23, 0.86, (w - 0.6) / 24, 0.34, 0.035, bevel=0)
    # 屋顶看板与水塔
    for x in (-2.2, 2.2):
        fr.rod("metal", (x, roof_y + 0.2, -1.0), (x, roof_y + 1.1, -1.0), 0.07)
    fr.box("trim", 0, roof_y + 1.7, -1.0, 6.6, 1.35, 0.2, hull=True, bevel=0.04)
    fr.board_face("sign", 0, roof_y + 1.7, -0.89, 6.4, 1.0)
    fr.turned("cream", -w * 0.3, -4.2,
              [(0.0, roof_y + 0.9), (0.95, roof_y + 0.9), (0.95, roof_y + 2.3), (0.6, roof_y + 2.65),
               (0.0, roof_y + 2.75)], n=14)
    for x in (-0.6, 0.6):
        fr.rod("metal", (-w * 0.3 + x, roof_y + 0.2, -4.2), (-w * 0.3 + x, roof_y + 0.95, -4.2), 0.06)
    # 店前货箱与果蔬
    for k, (u, y) in enumerate(((w * 0.18, 0.22), (w * 0.18 + 0.78, 0.22), (w * 0.18 + 0.38, 0.66))):
        fr.box("wood", u, y, 0.55, 0.7, 0.4, 0.5, hull=True, bevel=0.02)
        for i in range(4):
            fr.turned(("paper", "leaf", "pot")[(i + k) % 3], u - 0.24 + i * 0.16, 0.55,
                      [(0.0, y + 0.18), (0.085, y + 0.24), (0.06, y + 0.31), (0.0, y + 0.33)], n=6)
    for i in range(3):
        sf.lantern(fr, door - 1.5 - i * 0.76, 2.46, 0.52)
    sf.aircon(fr, w * 0.35, sf.BASE + 0.42, 0.1)
    sf.aircon(fr, -w * 0.22, sf.BASE + 3.32, 0.1)


sf.run("shop_ushio", extra)
