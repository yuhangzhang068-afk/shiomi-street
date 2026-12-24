"""汐见街 灯里咖啡门面（日漫风）：木构三层、条纹雨棚、和瓦檐、露天咖啡桌与红灯笼。
重建：assets-src/rebuild.sh hero_shop_akari [preview]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "_lib"))
import shopfront as sf  # noqa: E402


def extra(fr, cfg, w, door, roof_y, shift):
    n, bay = sf.windows(fr, cfg, w, shift, 2.82, 0.66, 1.78, shutters=True)
    # 木构：壁柱与楼层梁
    for k in range(n + 1):
        u = -w / 2 + 0.45 + k * bay
        fr.box("wood", u, sf.BASE + cfg["floors"] * sf.FLOOR / 2, -shift + 0.07, 0.13, cfg["floors"] * sf.FLOOR, 0.2,
               hull=True)
    for j in range(1, cfg["floors"]):
        fr.box("wood", 0, sf.BASE + j * sf.FLOOR - 0.02, -shift + 0.1, w, 0.18, 0.22, hull=True)
    # 招牌下的木格栅
    k = -w / 2 + 0.2
    while k < w / 2:
        if abs(k - 0.4) > 4.3:
            fr.box("wood", k, 4.11, 0.11, 0.11, 0.8, 0.12, bevel=0.01)
        k += 0.34
    # 条纹雨棚（向街道下斜）
    length, centre = w * 0.61, w * 0.13
    stripes = int(length / 0.4) + 1
    for j in range(stripes):
        a = centre - length / 2 + j * length / stripes
        b = a + length / stripes
        mat = "accent" if j % 2 == 0 else "cream"
        top = [(a, 3.52, 0.02), (b, 3.52, 0.02), (b, 3.16, 1.42), (a, 3.16, 1.42)]
        fr.quad(mat, [top[3], top[2], top[1], top[0]], (0, 1, 0.3))
        under = [(u, y - 0.05, f) for u, y, f in top]
        fr.quad(mat, under, (0, -1, -0.3))
        fr.box(mat, (a + b) / 2, 3.04, 1.42, b - a, 0.24, 0.04, bevel=0)
    for u in (centre - length / 2, centre + length / 2):
        fr.rod("metal", (u, 2.9, 0.02), (u, 3.13, 1.4), 0.025)
    # 屋顶和瓦檐与天窗
    for tgt in (fr.part("roof"), fr.hull):
        c = fr.p(0, 0, -0.5)
        fr.hero.roof(tgt, c[0], roof_y + 0.18, c[2], 1.35, w / 2 + 0.45, 0.95, ridge=0.0, thick=0.12, curve=0.6,
                     nu=6, nv=16, gable=False)
    fr.box("wall", w * 0.2, roof_y + 0.95, -3.6, 3.4, 1.4, 2.6, hull=True, bevel=0.05)
    fr.box("roof", w * 0.2, roof_y + 1.75, -3.6, 3.9, 0.22, 3.1, hull=True, bevel=0.04)
    sf.window(fr, w * 0.2, roof_y + 0.95, -2.27, 1.2, 0.8, True)
    for i in range(3):
        sf.lantern(fr, door - 1.5 - i * 0.76, 2.46, 0.52)
    sf.table(fr, w * 0.24, 2.02)
    sf.table(fr, w * 0.02, 2.03)
    sf.aircon(fr, w * 0.35, sf.BASE + 0.42, 0.1)
    # 窗台花箱
    for u in (-bay, 0.0, bay):
        fr.box("wood", u, sf.BASE + sf.FLOOR + 0.52, 0.02, bay * 0.6, 0.2, 0.26, hull=True)
        for k in range(5):
            x = u - bay * 0.24 + k * bay * 0.12
            fr.turned("leaf", x, 0.05, [(0.0, 8.0), (0.13, 8.08), (0.1, 8.2), (0.0, 8.27)], n=6)


sf.run("shop_akari", extra)
