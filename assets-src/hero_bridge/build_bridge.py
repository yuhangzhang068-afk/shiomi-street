"""汐见街 hero_bridge：石拱桥（双拱“眼镜桥”）。blender -b -P build_bridge.py -- [preview]
坐标约定（glTF/世界）：x 东，y 上，z 南；局部原点 = (0, 0, -128)，即 局部 zL = 世界 z + 128。
桥面顶高度必须与游戏的 pathElevation 完全一致：y_top(zL) = 2.4 * sin(pi * (28 - zL) / 56)。
"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "tex_web")
OUT = os.environ.get("BRIDGE_OUT", os.path.join(HERE, "out", "hero_bridge.glb"))
PREVIEW = "preview" in sys.argv
random.seed(7)

# ---------------- 参数（米）----------------
L = 28.0              # 半长（世界 z -156 … -100）
ARCH = 2.4            # 桥面拱高
W = 3.10              # 桥体立面半宽
DECK_HW = 2.74        # 可走桥面半宽（路面 5.48 + 压顶）
PAVE = 0.12           # 铺面厚度
PARAPET = 0.68        # 栏墙高（桥面以上）
BED = -3.4            # 河床
WATER = -2.8
PIER_HT = 1.05        # 中墩半厚
ABUT = 13.17          # 桥台内侧 |z|
ZC = (ABUT + PIER_HT) / 2.0          # 拱心 |z| = 7.11
CROWN = 1.30          # 拱内弧顶 y
# 内弧半径：在河床高度处弦长 = 2*(ABUT - PIER_HT)/... 由 BED 处半弦 (ABUT-PIER_HT)/2 反推
HALF = (ABUT - PIER_HT) / 2.0
dy = CROWN - BED
R = (HALF * HALF + dy * dy) / (2.0 * dy)
YC = CROWN - R
RING = 0.62
TILE = 3.0


def y_top(z):
    return ARCH * math.sin(math.pi * (L - z) / (2 * L))


def conv(p):  # 世界 (x,y,zL) -> Blender (x,-zL,y)
    return (p[0], -p[2], p[1])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


class Mesh:
    def __init__(self, name):
        self.name = name
        self.faces = []  # (pts, uvs)

    def face(self, pts, uvs, out=None):
        """pts 为世界坐标点列；out 为期望的外法线方向，若点序给出的法线与之相反则翻转。"""
        if out is not None and len(pts) >= 3:
            n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))
            if dot(n, out) < 0:
                pts = pts[::-1]
                uvs = uvs[::-1]
        self.faces.append((pts, uvs))

    def tris(self):
        return sum(len(p) - 2 for p, _ in self.faces)


M = {k: Mesh(k) for k in ("ashlar", "stone", "light", "paving")}


def uvw(x, y, z, axis):
    """三向投影：axis 为主法线轴。"""
    if axis == "x":
        return (z / TILE, y / TILE)
    if axis == "y":
        return (x / TILE, z / TILE)
    return (x / TILE, y / TILE)


def box(mesh, x0, x1, y0, y1, z0, z1, skip=()):
    """轴对齐盒子（世界坐标）。skip 里可写 '-y' 等跳过某面。"""
    P = lambda x, y, z: (x, y, z)
    faces = {
        "+x": ([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], (1, 0, 0), "x"),
        "-x": ([P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0)], (-1, 0, 0), "x"),
        "+y": ([P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0)], (0, 1, 0), "y"),
        "-y": ([P(x0, y0, z1), P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1)], (0, -1, 0), "y"),
        "+z": ([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], (0, 0, 1), "z"),
        "-z": ([P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], (0, 0, -1), "z"),
    }
    for k, (pts, n, ax) in faces.items():
        if k in skip:
            continue
        mesh.face(pts, [uvw(*p, ax) for p in pts], n)


# ---------------- 1. 桥体两侧立面（带两个圆拱洞）----------------
def arch_y(z, zc):
    d = R * R - (z - zc) ** 2
    return YC + math.sqrt(max(d, 0.0))


ARCH_HALF_ANGLE = math.asin(math.sqrt(R * R - (BED - YC) ** 2) / R)  # 内弧在河床处的半角


def wall_region(zs, bottom, top_fn, side):
    """在 z 列表上按 bottom(z)/top_fn(z) 建一段立面（x = side*W）。"""
    x = side * W
    for i in range(len(zs) - 1):
        za, zb = zs[i], zs[i + 1]
        if abs(zb - za) < 1e-4:
            continue
        pa, pb = bottom(za), bottom(zb)
        ta, tb = top_fn(za), top_fn(zb)
        pts = [(x, pa, za), (x, pb, zb), (x, tb, zb), (x, ta, za)]
        M["ashlar"].face(pts, [uvw(*p, "x") for p in pts], (side, 0, 0))


def grid(a, b, step):
    n = max(1, int(round(abs(b - a) / step)))
    return [a + (b - a) * i / n for i in range(n + 1)]


def build_walls():
    top = lambda z: y_top(z) + PARAPET            # 立面一直升到栏墙顶
    for side in (1, -1):
        # 南岸 causeway（z>14.1）、桥台、北岸
        wall_region(grid(L, 14.1, 0.5), lambda z: -0.5, top, side)
        wall_region([14.1, ABUT], lambda z: BED, top, side)
        wall_region([-ABUT, -14.1], lambda z: BED, top, side)
        wall_region(grid(-14.1, -L, 0.5), lambda z: -0.5, top, side)
        wall_region([PIER_HT, -PIER_HT], lambda z: BED, top, side)
        # 两个圆拱
        for sg in (1, -1):
            zc = sg * ZC
            th = [(-ARCH_HALF_ANGLE + 2 * ARCH_HALF_ANGLE * i / 64) for i in range(65)]
            zs = [zc + R * math.sin(t) for t in th]
            if sg < 0:
                zs = zs[::-1]
            wall_region(zs, lambda z, zc=zc: arch_y(z, zc), top, side)


def build_barrels():
    for sg in (1, -1):
        zc = sg * ZC
        N = 64
        for i in range(N):
            t0 = -ARCH_HALF_ANGLE + 2 * ARCH_HALF_ANGLE * i / N
            t1 = -ARCH_HALF_ANGLE + 2 * ARCH_HALF_ANGLE * (i + 1) / N
            p = lambda t, x: (x, YC + R * math.cos(t), zc + R * math.sin(t))
            pts = [p(t0, -W), p(t0, W), p(t1, W), p(t1, -W)]
            mid = ((pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2, (pts[0][2] + pts[2][2]) / 2)
            out = (0, YC - mid[1], zc - mid[2])      # 朝向圆心（洞内）
            uvs = [((q[0]) / TILE, R * tt / TILE) for q, tt in zip(pts, (t0, t0, t1, t1))]
            M["ashlar"].face(pts, uvs, out)


# ---------------- 2. 桥面铺装、栏墙、压顶、腰线 ----------------
def build_deck():
    zs = grid(L, -L, 1.0)
    for i in range(len(zs) - 1):
        za, zb = zs[i], zs[i + 1]
        ya, yb = y_top(za), y_top(zb)
        pts = [(-DECK_HW, ya, za), (DECK_HW, ya, za), (DECK_HW, yb, zb), (-DECK_HW, yb, zb)]
        uvs = [(p[0] / TILE, p[2] / TILE) for p in pts]
        M["paving"].face(pts, uvs, (0, 1, 0))


def strip_x(mesh, zs, xa, xb, ya_fn, yb_fn, normal, axis_uv):
    """沿 z 的带：两条纵边 (xa, ya_fn(z)) 与 (xb, yb_fn(z))，法线方向 normal。"""
    for i in range(len(zs) - 1):
        za, zb = zs[i], zs[i + 1]
        pts = [(xa, ya_fn(za), za), (xa, ya_fn(zb), zb), (xb, yb_fn(zb), zb), (xb, yb_fn(za), za)]
        mesh.face(pts, [uvw(*p, axis_uv) for p in pts], normal)


def build_parapet():
    zs = grid(L, -L, 1.0)
    for side in (1, -1):
        s = side
        # 栏墙内立面（面向桥面）
        x_in = s * DECK_HW
        for i in range(len(zs) - 1):
            za, zb = zs[i], zs[i + 1]
            pts = [(x_in, y_top(za), za), (x_in, y_top(zb), zb), (x_in, y_top(zb) + PARAPET, zb), (x_in, y_top(za) + PARAPET, za)]
            M["ashlar"].face(pts, [uvw(*p, "x") for p in pts], (-s, 0, 0))
        # 压顶：内立面、顶面、外立面（比立面外凸 0.06）
        c_in, c_out = s * 2.68, s * 3.16
        h0, h1 = PARAPET, PARAPET + 0.12
        for i in range(len(zs) - 1):
            za, zb = zs[i], zs[i + 1]
            ya, yb = y_top(za), y_top(zb)
            # 顶面
            pts = [(c_in, yb + h1, zb), (c_in, ya + h1, za), (c_out, ya + h1, za), (c_out, yb + h1, zb)]
            M["light"].face(pts, [uvw(*p, "y") for p in pts], (0, 1, 0))
            # 内侧立面
            pts = [(c_in, ya + h0, za), (c_in, yb + h0, zb), (c_in, yb + h1, zb), (c_in, ya + h1, za)]
            M["light"].face(pts, [uvw(*p, "x") for p in pts], (-s, 0, 0))
            # 外侧立面
            pts = [(c_out, ya + h0, za), (c_out, yb + h0, zb), (c_out, yb + h1, zb), (c_out, ya + h1, za)]
            M["light"].face(pts, [uvw(*p, "x") for p in pts], (s, 0, 0))
            # 压顶外挑的下表面（只做外侧，从下面看得见）
            pts = [(W, yb + h0, zb), (W, ya + h0, za), (c_out, ya + h0, za), (c_out, yb + h0, zb)] if s > 0 else [(-W, yb + h0, zb), (-W, ya + h0, za), (c_out, ya + h0, za), (c_out, yb + h0, zb)]
            M["light"].face(pts, [uvw(*p, "y") for p in pts], (0, -1, 0))
        # 腰线（string course）：沿桥立面外凸 0.07，高 0.33
        xs0, xs1 = s * W, s * (W + 0.07)
        for i in range(len(zs) - 1):
            za, zb = zs[i], zs[i + 1]
            ya, yb = y_top(za) - 0.45, y_top(zb) - 0.45
            ha, hb = ya + 0.33, yb + 0.33
            pts = [(xs1, ya, za), (xs1, yb, zb), (xs1, hb, zb), (xs1, ha, za)]
            M["light"].face(pts, [uvw(*p, "x") for p in pts], (s, 0, 0))
            pts = [(xs0, ha, za), (xs0, hb, zb), (xs1, hb, zb), (xs1, ha, za)]
            M["light"].face(pts, [uvw(*p, "y") for p in pts], (0, 1, 0))
            pts = [(xs0, ya, za), (xs0, yb, zb), (xs1, yb, zb), (xs1, ya, za)]
            M["light"].face(pts, [uvw(*p, "y") for p in pts], (0, -1, 0))


def build_posts():
    # 与占位桥一致：每 4 m 一根，x=±2.90，z=26…-26；顶面平，抬高 0.92，上面放运行时灯笼
    for side in (1, -1):
        for k in range(14):
            z = 26.0 - 4.0 * k
            cx = side * 2.90
            yb = y_top(z) - 0.2
            box(M["stone"], cx - 0.23, cx + 0.23, yb, y_top(z) + 0.86, z - 0.23, z + 0.23, skip=("-y",))
            box(M["light"], cx - 0.27, cx + 0.27, y_top(z) + 0.86, y_top(z) + 0.92, z - 0.27, z + 0.27, skip=("-y",))


def build_end_pillars():
    for side in (1, -1):
        for z in (27.0, -27.0):
            cx = side * 3.6
            box(M["stone"], cx - 0.45, cx + 0.45, -0.4, 0.35, z - 0.45, z + 0.45, skip=("-y",))        # 基座
            box(M["stone"], cx - 0.35, cx + 0.35, 0.35, 3.28, z - 0.35, z + 0.35, skip=("-y",))        # 柱身
            box(M["light"], cx - 0.43, cx + 0.43, 3.28, 3.40, z - 0.43, z + 0.43, skip=("-y",))        # 柱帽（顶面 3.4）
            box(M["light"], cx - 0.40, cx + 0.40, 0.35, 0.50, z - 0.40, z + 0.40, skip=("-y",))        # 基座上沿


# ---------------- 3. 拱圈楔石（凸出立面 0.055）+ 拱顶石 ----------------
def build_voussoirs():
    N = 23
    span = math.radians(72)
    for side in (1, -1):
        x0, x1 = side * W, side * (W + 0.055)
        for sg in (1, -1):
            zc = sg * ZC
            for i in range(N):
                a0 = -span + 2 * span * i / N
                a1 = -span + 2 * span * (i + 1) / N
                key = (i == N // 2)
                ri, ro = R - 0.0, R + RING + (0.16 if key else 0.0)
                xx = side * (W + (0.095 if key else 0.055))
                P = lambda r, t, x: (x, YC + r * math.cos(t), zc + r * math.sin(t))
                u0, v0 = random.random(), random.random()
                # 前面
                pts = [P(ri, a0, xx), P(ri, a1, xx), P(ro, a1, xx), P(ro, a0, xx)]
                uvs = [(u0 + 0.0, v0), (u0 + 0.22, v0), (u0 + 0.22, v0 + 0.2), (u0, v0 + 0.2)]
                M["light"].face(pts, uvs, (side, 0, 0))
                # 外弧面、两条径向边
                for (pa, pb, ou) in (
                    ([P(ro, a0, x0), P(ro, a1, x0), P(ro, a1, xx), P(ro, a0, xx)], None, "r"),
                    ([P(ri, a0, x0), P(ro, a0, x0), P(ro, a0, xx), P(ri, a0, xx)], None, "a0"),
                    ([P(ri, a1, x0), P(ro, a1, x0), P(ro, a1, xx), P(ri, a1, xx)], None, "a1"),
                ):
                    mid_t = (a0 + a1) / 2
                    if ou == "r":
                        out = (0, math.cos(mid_t), math.sin(mid_t))
                    elif ou == "a0":
                        out = (0, math.sin(a0), -math.cos(a0))
                    else:
                        out = (0, -math.sin(a1), math.cos(a1))
                    M["light"].face(pa, [(0.0, 0.0), (0.1, 0.0), (0.1, 0.05), (0.0, 0.05)], out)


# ---------------- 4. 中墩分水尖 ----------------
def build_cutwaters():
    h_top_tip, h_top_base = -0.55, 0.55
    for side in (1, -1):
        xb, xt = side * W, side * (W + 0.95)
        zb, zt = 1.15, 0.07
        # 两个斜侧面（竖直）
        for sz in (1, -1):
            pts = [(xb, BED, sz * zb), (xt, BED, sz * zt), (xt, h_top_tip, sz * zt), (xb, h_top_base, sz * zb)]
            out = (side * (zb - zt), 0, sz * 0.95)
            M["ashlar"].face(pts, [uvw(*p, "x" if False else "z") for p in pts], out)
        # 尖端小面
        pts = [(xt, BED, -zt), (xt, BED, zt), (xt, h_top_tip, zt), (xt, h_top_tip, -zt)]
        M["ashlar"].face(pts, [uvw(*p, "x") for p in pts], (side, 0, 0))
        # 斜顶（两片）
        for sz in (1, -1):
            pts = [(xb, h_top_base, sz * zb), (xt, h_top_tip, sz * zt), (xt, h_top_tip, 0), (xb, h_top_base, 0)]
            M["light"].face(pts, [uvw(*p, "y") for p in pts], (0, 1, 0))


# ---------------- 5. 导出 ----------------
def face_is_barrel(pts):
    # 桥洞内弧面：法线几乎垂直于 x 轴（即点的 x 不同而 y/z 跨度大）；用“前后两点 x 相差 2W”识别
    xs = [p[0] for p in pts]
    return abs(max(xs) - min(xs) - 2 * W) < 1e-6


def make_material(name, bc_file, mr_key, n_key):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    def img(fn, nc):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(TEX, fn), check_existing=True)
        n.image.colorspace_settings.name = "Non-Color" if nc else "sRGB"
        return n

    bc = img(bc_file, False)
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    nt.links.new(bc.outputs["Color"], mix.inputs[6])
    nt.links.new(vc.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    mr = img(f"{mr_key}_mr.webp", True)
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(mr.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
    nn = img(f"{n_key}_n.webp", True)
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(nn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def vcol(p, name):
    """顶点色（线性空间乘数）：水线以下渐暗发绿；拱洞内 AO；路面轻微做旧。"""
    y = p[1]
    f = 1.0
    r, g, b = 1.0, 1.0, 1.0
    if y < -0.6:
        k = min(1.0, (-0.6 - y) / 2.6)
        f = 1.0 - 0.55 * k
        r, g, b = 1.0 - 0.10 * k, 1.0, 1.0 - 0.18 * k
    if name == "barrel":
        f *= 0.72
    if name == "paving":
        f *= 0.94 + 0.10 * min(1.0, abs(p[0]) / DECK_HW)
    return (r * f, g * f, b * f, 1.0)


def to_object(mesh_def, mat):
    if not mesh_def.faces:
        return None
    me = bpy.data.meshes.new(mesh_def.name)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    cl = bm.loops.layers.float_color.new("Col")
    for pts, uvs in mesh_def.faces:
        vs = [bm.verts.new(conv(p)) for p in pts]
        try:
            f = bm.faces.new(vs)
        except ValueError:
            continue
        kind = mesh_def.name
        if kind == "ashlar" and face_is_barrel(pts):
            kind = "barrel"
        for lp, uv, p in zip(f.loops, uvs, pts):
            lp[uvl].uv = uv
            lp[cl] = vcol(p, kind)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(mesh_def.name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    build_walls()
    build_barrels()
    build_deck()
    build_parapet()
    build_posts()
    build_end_pillars()
    build_voussoirs()
    build_cutwaters()
    mats = {
        "ashlar": make_material("bridge_ashlar", "ashlar_bc_w.webp", "ashlar", "ashlar"),
        "stone": make_material("bridge_stone", "stone_bc_w.webp", "stone", "stone"),
        "light": make_material("bridge_stone_light", "stone_bc_l.webp", "stone", "stone"),
        "paving": make_material("bridge_paving", "paving_bc_w.webp", "paving", "paving"),
    }
    objs = []
    tri = 0
    for k, m in M.items():
        o = to_object(m, mats[k])
        if o:
            objs.append(o)
            tri += m.tris()
    print("BRIDGE_TRIS", tri, "R", round(R, 3), "ZC", ZC, "half_angle_deg", round(math.degrees(ARCH_HALF_ANGLE), 2))
    # 包围盒（世界/glTF 坐标）
    xs = [conv_back(v.co)[0] for o in objs for v in o.data.vertices]
    ys = [conv_back(v.co)[1] for o in objs for v in o.data.vertices]
    zs = [conv_back(v.co)[2] for o in objs for v in o.data.vertices]
    print("BBOX_GLTF", round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3), "ymin", round(min(ys), 3), "ymax", round(max(ys), 3))
    if PREVIEW:
        setup_preview()
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    kw = dict(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
              export_image_format="WEBP", export_texcoords=True, export_normals=True)
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError as e:
        print("EXPORT_KW_RETRY", e)
        kw.pop("export_image_format")
        bpy.ops.export_scene.gltf(**kw)
    print("EXPORTED", OUT, os.path.getsize(OUT))


def conv_back(co):  # Blender -> glTF
    return (co[0], co[2], -co[1])


def setup_preview():
    # 仅预览用：水面、两岸、天空光、相机
    import mathutils
    def plane(name, size, loc, color, rough=0.5, alpha=1.0, metal=0.0):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
        o = bpy.context.object
        o.name = name
        o.scale = (size[0], size[1], 1)
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*color, 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        o.data.materials.append(m)
        return o
    # Blender 坐标：x 东，y = -zL，z 上
    plane("water", (170, 26.7), (0, 0, WATER), (0.05, 0.16, 0.2), 0.08, metal=0.5)
    plane("grassS", (170, 14), (0, -(14.05 + 7.0), -0.02), (0.30, 0.36, 0.25), 1.0)
    plane("grassN", (170, 14), (0, (14.05 + 7.0), -0.02), (0.30, 0.36, 0.25), 1.0)
    # 河岸墙
    for sg in (1, -1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -sg * 13.7, -1.3))
        o = bpy.context.object
        o.scale = (170, 0.7, 3.4)
    scene = bpy.context.scene
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.62, 0.74, 0.9, 1)
    bg.inputs["Strength"].default_value = 1.1
    scene.world = w
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.2
    so = bpy.data.objects.new("sun", sun)
    bpy.context.collection.objects.link(so)
    so.rotation_euler = (math.radians(52), 0, math.radians(-35))
    def cam(name, loc, target, lens=28):
        c = bpy.data.cameras.new(name)
        c.lens = lens
        co = bpy.data.objects.new(name, c)
        bpy.context.collection.objects.link(co)
        co.location = loc
        d = mathutils.Vector(target) - mathutils.Vector(loc)
        co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return co
    shots = {
        "side": cam("side", (38, 20, 4.5), (0, 0, 0.2), 30),         # 河侧斜看（东南）
        "walk": cam("walk", (0, -29.5, 1.7), (0, 10, 2.6), 32),    # 走上桥的视角（南端向北）
        "under": cam("under", (6, -2.5, -2.0), (0, 0, 0.6), 24),   # 贴水面看拱洞
        "top": cam("top", (0, -3, 26), (0, 0, 0), 35),
    }
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items] else "Standard"
    for k, co in shots.items():
        scene.camera = co
        scene.render.filepath = os.path.join(HERE, "out", f"prev_{k}.png")
        bpy.ops.render.render(write_still=True)
    print("PREVIEW_DONE")


if __name__ == "__main__":
    main()
