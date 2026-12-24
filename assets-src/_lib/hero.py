"""汐见街 hero 资产共享建模库（日漫风：形体简化、倒角明显、描边外壳、只带 baseColor 贴图与自发光）。

坐标：所有函数收 glTF/世界坐标（x 东、y 上、z 南，单位米，局部 = 世界 − anchor）；进 Blender 时换算 (x, −z, y)。
流程：Part 收集面片 → 焊接 → 倒角 → Blender 对象；Outline 收集粗面片 → 焊接 → 沿平滑法线外扩 → 描边外壳；
      最后导出 GLB（卡通预览用同一套材质另渲）。
用法（各资产脚本开头）：
    sys.path.insert(0, os.path.join(HERE, '..', '_lib')); import hero
"""
import bpy, bmesh, math, os, re, sys
from mathutils import Vector

HUMANOID_NAME = re.compile(r"npc|character|humanoid|person|streetfolk|walker|pedestrian", re.I)
SHARP_ANGLE = math.radians(38)
BEVEL_ANGLE = math.radians(50)
HULL_EPS = 1e-4


# ---------------- 向量 ----------------
def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def norm(a):
    l = math.sqrt(dot(a, a)) or 1.0
    return (a[0] / l, a[1] / l, a[2] / l)


def conv(p):  # 世界 (x,y,z) -> Blender (x,−z,y)
    return (p[0], -p[2], p[1])


def back(co):  # Blender -> glTF
    return (co[0], co[2], -co[1])


def face_normal(pts):
    return cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))


def uvw(p, axis, tile):
    """三向投影：axis 为主法线轴，tile = 每贴图多少米。"""
    if axis == "x":
        return (p[2] / tile, p[1] / tile)
    if axis == "y":
        return (p[0] / tile, p[2] / tile)
    return (p[0] / tile, p[1] / tile)


def grid_pts(a, b, step):
    n = max(1, int(round(abs(b - a) / step)))
    return [a + (b - a) * i / n for i in range(n + 1)]


# ---------------- 收集器 ----------------
class Part:
    """一个材质桶。faces = [(pts, uvs, rgba)]；bevel > 0 时焊接后对锐边倒角。"""

    def __init__(self, mat, bevel=0.0):
        self.mat = mat
        self.bevel = bevel
        self.faces = []

    def face(self, pts, uvs=None, color=None, out=None, tile=3.0):
        """pts 为世界坐标点列；out 为期望外法线方向，点序相反时自动翻转；uvs 缺省按三向投影。"""
        if out is not None and len(pts) >= 3:
            if dot(face_normal(pts), out) < 0:
                pts = pts[::-1]
                if uvs is not None:
                    uvs = uvs[::-1]
        if uvs is None:
            n = face_normal(pts)
            ax = max(range(3), key=lambda i: abs(n[i]))
            axis = "xyz"[ax]
            uvs = [uvw(p, axis, tile) for p in pts]
        self.faces.append((pts, uvs, color or (1.0, 1.0, 1.0, 1.0)))

    def tris(self):
        return sum(len(p) - 2 for p, _, _ in self.faces)


class Outline:
    """描边外壳用的粗面片（只收闭合体，焊接后按平滑法线外扩 width 米）。"""

    def __init__(self, name, width):
        self.name = name
        self.width = width
        self.faces = []

    def face(self, pts, uvs=None, color=None, out=None, tile=3.0):
        if out is not None and len(pts) >= 3 and dot(face_normal(pts), out) < 0:
            pts = pts[::-1]
        self.faces.append(pts)

    def tris(self):
        return sum(len(p) - 2 for p in self.faces)


class Model:
    def __init__(self, name, anchor=(0, 0, 0)):
        self.name = name
        self.anchor = anchor
        self.parts = {}
        self.outlines = {}

    def part(self, mat, bevel=0.0):
        return self.parts.setdefault(mat, Part(mat, bevel))

    def outline(self, name="main", width=0.03):
        return self.outlines.setdefault(name, Outline(name, width))

    def bbox(self):
        pts = [p for part in self.parts.values() for f in part.faces for p in f[0]]
        if not pts:
            return (0, 0, 0), (0, 0, 0), (0, 0, 0)
        lo = tuple(min(p[i] for p in pts) for i in range(3))
        hi = tuple(max(p[i] for p in pts) for i in range(3))
        return tuple(hi[i] - lo[i] for i in range(3)), lo, hi

    def tris(self):
        return sum(p.tris() for p in self.parts.values())

    def hull_tris(self):
        return sum(o.tris() for o in self.outlines.values())


# ---------------- 形体 ----------------
def box(t, x0, x1, y0, y1, z0, z1, skip="", color=None, hull=None, tile=3.0, tilt=0.0):
    """轴对齐盒子。skip 里可写 '-y' 等跳过某面；hull 给 Outline 时同时登记外壳面；
    tilt 为沿 z 的坡度（y 随 z 线性变化），用于让分段构件贴住弯曲的桥面。"""
    zc = (z0 + z1) / 2
    P = lambda x, y, z: (x, y + tilt * (z - zc), z)
    faces = {
        "+x": ([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], (1, 0, 0)),
        "-x": ([P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0)], (-1, 0, 0)),
        "+y": ([P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0)], (0, 1, 0)),
        "-y": ([P(x0, y0, z1), P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1)], (0, -1, 0)),
        "+z": ([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], (0, 0, 1)),
        "-z": ([P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], (0, 0, -1)),
    }
    for key, (pts, n) in faces.items():
        if key in skip:
            continue
        t.face(pts, color=color, out=n, tile=tile)
        if hull is not None:
            hull.face(pts, out=n)


def prism(t, p0, p1, r0, r1, n, phase=0.0, color=None, cap0=True, cap1=True, hull=None, hull_n=None, tile=3.0):
    """从 p0（底心，半径 r0）到 p1（顶心，半径 r1）的 n 棱台；n 大即为圆柱。"""
    axis = norm(sub(p1, p0))
    ref = (0.0, 0.0, 1.0) if abs(axis[2]) < 0.9 else (1.0, 0.0, 0.0)
    u = norm(cross(axis, ref))
    v = cross(axis, u)
    length = math.sqrt(dot(sub(p1, p0), sub(p1, p0)))
    circ = 2 * math.pi * max(r0, r1)

    def ring(c, r, k, count):
        a = phase + 2 * math.pi * k / count
        return (c[0] + (u[0] * math.cos(a) + v[0] * math.sin(a)) * r,
                c[1] + (u[1] * math.cos(a) + v[1] * math.sin(a)) * r,
                c[2] + (u[2] * math.cos(a) + v[2] * math.sin(a)) * r)

    def sides(count, target):
        for k in range(count):
            a0 = phase + 2 * math.pi * k / count
            a1 = phase + 2 * math.pi * (k + 1) / count
            mid = (a0 + a1) / 2
            out = (u[0] * math.cos(mid) + v[0] * math.sin(mid),
                   u[1] * math.cos(mid) + v[1] * math.sin(mid),
                   u[2] * math.cos(mid) + v[2] * math.sin(mid))
            pts = [ring(p0, r0, k, count), ring(p0, r0, k + 1, count), ring(p1, r1, k + 1, count), ring(p1, r1, k, count)]
            if target is t:
                w = circ / count / tile
                uvs = [(k * w, 0), ((k + 1) * w, 0), ((k + 1) * w, length / tile), (k * w, length / tile)]
                t.face(pts, uvs, color, out)
            else:
                target.face(pts, out=out)

    sides(n, t)
    if hull is not None:
        sides(hull_n or n, hull)
    if cap0 and r0 > 0:
        pts = [ring(p0, r0, k, n) for k in range(n)][::-1]
        t.face(pts, color=color, out=tuple(-a for a in axis))
        if hull is not None:
            hull.face(pts)
    if cap1 and r1 > 0:
        pts = [ring(p1, r1, k, n) for k in range(n)]
        t.face(pts, color=color, out=axis)
        if hull is not None:
            hull.face(pts)


def revolve(t, profile, cx=0.0, cz=0.0, n=12, color=None, phase=0.0, tile=1.0, hull=None, hull_n=None):
    """绕 (cx, cz) 处的竖直轴旋转轮廓 profile=[(r, y), ...]（相邻两点为一段；r=0 为尖点）。"""
    def sides(count, target):
        for (ra, ya), (rb, yb) in zip(profile, profile[1:]):
            if ra <= 0 and rb <= 0:
                continue
            for k in range(count):
                a0 = phase + 2 * math.pi * k / count
                a1 = phase + 2 * math.pi * (k + 1) / count
                mid = (a0 + a1) / 2
                P = lambda r, y, a: (cx + r * math.cos(a), y, cz + r * math.sin(a))
                pts = [P(ra, ya, a0), P(ra, ya, a1), P(rb, yb, a1), P(rb, yb, a0)]
                out = (math.cos(mid), 0, math.sin(mid))
                if target is t:
                    w = 2 * math.pi * max(ra, rb) / count / tile
                    uvs = [(k * w, ya / tile), ((k + 1) * w, ya / tile), ((k + 1) * w, yb / tile), (k * w, yb / tile)]
                    t.face(pts, uvs, color, out)
                else:
                    target.face(pts, out=out)
    sides(n, t)
    if hull is not None:
        sides(hull_n or max(6, n // 2), hull)


def grid(t, rows, color=None, flip=False, tile=3.0, uv=None, hull=None):
    """规则点阵 rows[i][j] 成四边形；法线按 (行方向 × 列方向) 定向，flip 取反；UV 按弧长 / tile。"""
    for i in range(len(rows) - 1):
        for j in range(len(rows[i]) - 1):
            pts = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
            n = face_normal(pts)
            if flip:
                n = tuple(-a for a in n)
            if hull is not None:
                hull.face(pts, out=n)
            su, sv = uv or (1.0, 1.0)
            du = math.sqrt(dot(sub(pts[1], pts[0]), sub(pts[1], pts[0]))) * su
            dv = math.sqrt(dot(sub(pts[3], pts[0]), sub(pts[3], pts[0]))) * sv
            uvs = [(0, 0), (du / tile, 0), (du / tile, dv / tile), (0, dv / tile)]
            t.face(pts, uvs, color, out=n)


def strip_x(t, zs, xa, xb, ya_fn, yb_fn, normal, color=None, hull=None, tile=3.0):
    """沿 z 的带：两条纵边 (xa, ya_fn(z)) 与 (xb, yb_fn(z))，法线方向 normal。"""
    for za, zb in zip(zs, zs[1:]):
        if abs(zb - za) < 1e-6:
            continue
        pts = [(xa, ya_fn(za), za), (xa, ya_fn(zb), zb), (xb, yb_fn(zb), zb), (xb, yb_fn(za), za)]
        t.face(pts, color=color, out=normal, tile=tile)
        if hull is not None:
            hull.face(pts, out=normal)


def roof(t, cx, y0, cz, a, b, h, ridge=0.0, thick=0.18, curve=0.55, lift=0.0, nu=12, nv=8,
         tile=1.0, color=None, gable=False):
    """和式坡屋顶：平面半宽 a（x）、半深 b（z），檐口高 y0，脊高 h，脊长 ridge（沿 x；0 = 四坡攒尖，2a = 悬山两坡）。
    曲线：curve 越小檐口越平、屋脊越陡（凹曲面）；lift 为檐角上翘量；gable 时两端竖直。返回 (上面, 底面, 檐口立面)。"""
    rx = min(ridge / 2, a)
    reach = max(1e-6, a - rx)

    def height(x, z):
        dx, dz = abs(x - cx), abs(z - cz)
        s = 1.0 - max(max(0.0, dx - rx) / reach, dz / b)
        s = max(0.0, s)
        y = h * (curve * s + (1 - curve) * s * s)
        if lift > 0 and not gable:
            cx_ = max(0.0, (dx / a - 0.55) / 0.45)
            cz_ = max(0.0, (dz / b - 0.55) / 0.45)
            y += lift * cx_ * cx_ * cz_ * cz_
        elif lift > 0:
            cx_ = max(0.0, (dx / a - 0.55) / 0.45)
            y += lift * cx_ * cx_
        return y

    def surface(drop):
        rows = []
        for j in range(nv + 1):
            z = cz - b + 2 * b * j / nv
            rows.append([(cx - a + 2 * a * i / nu, y0 + height(cx - a + 2 * a * i / nu, z) - drop, z)
                         for i in range(nu + 1)])
        return rows

    grid(t, surface(0.0), color=color, flip=True, tile=tile, uv=(1.0, 1.0))        # 上面朝上
    grid(t, surface(thick), color=color, flip=False, tile=tile)                     # 底面（仰视可见）
    # 檐口立面：沿四条边把上下两层连起来
    top, bot = surface(0.0), surface(thick)
    for i in range(nu):
        for (j, out) in ((0, (0, 0, -1)), (nv, (0, 0, 1))):
            t.face([top[j][i], top[j][i + 1], bot[j][i + 1], bot[j][i]], color=color, out=out, tile=tile)
    for j in range(nv):
        for (i, out) in ((0, (-1, 0, 0)), (nu, (1, 0, 0))):
            t.face([top[j][i], bot[j][i], bot[j + 1][i], top[j + 1][i]], color=color, out=out, tile=tile)
    return height


# ---------------- Blender 对象 ----------------
def _bm_from(faces, with_data=True):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap") if with_data else None
    cl = bm.loops.layers.float_color.new("Col") if with_data else None
    for f in faces:
        pts, uvs, col = (f if with_data else (f, None, None))
        vs = [bm.verts.new(conv(p)) for p in pts]
        try:
            face = bm.faces.new(vs)
        except ValueError:
            continue
        face.smooth = True
        if with_data:
            for lp, uv, _ in zip(face.loops, uvs, pts):
                lp[uvl].uv = uv
                lp[cl] = col
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=HULL_EPS)
    return bm


def _bevel(bm, width):
    if width <= 0:
        return
    bm.edges.ensure_lookup_table()
    edges = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(math.pi) > BEVEL_ANGLE]
    if edges:
        bmesh.ops.bevel(bm, geom=edges, offset=width, offset_type="OFFSET", segments=1, profile=0.5,
                        affect="EDGES", clamp_overlap=True, loop_slide=True)


def _mark_sharp(bm):
    for e in bm.edges:
        e.smooth = not (e.is_manifold and e.calc_face_angle(math.pi) > SHARP_ANGLE)


def _object(name, bm, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    idx = me.color_attributes.find("Col")   # 把 Col 设为活动/渲染颜色属性，glTF 才会导出 COLOR_0
    if idx >= 0:
        me.color_attributes.active_color_index = idx
        me.color_attributes.render_color_index = idx
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if HUMANOID_NAME.search(name):
        print("HUMANOID_NAME_WARNING", name)
    return ob


def _outline_bm(faces, width, flip=False):
    bm = _bm_from(faces, with_data=False)
    bm.normal_update()
    for v in bm.verts:
        if v.normal.length > 1e-6:
            v.co = v.co + v.normal * width
    if flip:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm


# ---------------- 材质 ----------------
def _principled(name, texture=None, color=(0.8, 0.8, 0.8), emission=None, strength=0.0, cull=True):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = cull
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.9
    bsdf.inputs["Metallic"].default_value = 0.0
    if texture:
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(texture, check_existing=True)
        nt.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def _toon(name, texture=None, color=(0.8, 0.8, 0.8), emission=None, strength=0.0, tints=None, cull=True,
          flip_faces=False):
    """EEVEE 卡通预览：漫反射 → Shader to RGB → 三阶常量色带 → 乘基色（贴图 × 顶点色 × 颜色）→ 自发光。"""
    shadow, mid, light, outline = tints
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = cull
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    base = None
    if texture:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(texture, check_existing=True)
        base = tex.outputs["Color"]
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    if base is None:
        base = vc.outputs["Color"]
    else:
        m = nt.nodes.new("ShaderNodeMix")
        m.data_type = "RGBA"
        m.blend_type = "MULTIPLY"
        m.inputs[0].default_value = 1.0
        nt.links.new(base, m.inputs[6])
        nt.links.new(vc.outputs["Color"], m.inputs[7])
        base = m.outputs[2]
    if flip_faces:  # 描边外壳：整面纯色
        em.inputs["Color"].default_value = (*outline, 1.0)
        return mat
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    e0, e1 = ramp.color_ramp.elements[0], ramp.color_ramp.elements[1]
    e0.position, e1.position = 0.0, 0.34
    e0.color = (*shadow, 1.0)
    e1.color = (*mid, 1.0)
    e2 = ramp.color_ramp.elements.new(0.67)
    e2.color = (*light, 1.0)
    nt.links.new(diff.outputs["BSDF"], s2r.inputs["Shader"])
    nt.links.new(s2r.outputs["Color"], ramp.inputs["Fac"])
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs[0].default_value = 1.0
    nt.links.new(ramp.outputs["Color"], mul.inputs[6])
    tint = nt.nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.blend_type = "MULTIPLY"
    tint.inputs[0].default_value = 1.0
    nt.links.new(base, tint.inputs[6])
    tint.inputs[7].default_value = (*color, 1.0)
    nt.links.new(tint.outputs[2], mul.inputs[7])
    lit = mul.outputs[2]
    if emission is not None:
        add = nt.nodes.new("ShaderNodeMix")
        add.data_type = "RGBA"
        add.blend_type = "ADD"
        add.inputs[0].default_value = 1.0
        nt.links.new(lit, add.inputs[6])
        add.inputs[7].default_value = tuple(min(1.0, c * strength) for c in emission) + (1.0,)
        lit = add.outputs[2]
    nt.links.new(lit, em.inputs["Color"])
    return mat


TINTS = ((0.19, 0.19, 0.36), (0.41, 0.40, 0.53), (0.91, 0.85, 0.79), (0.011, 0.006, 0.061))


def build_objects(model, textures, preview=False):
    """textures: {材质名: 贴图路径或 None}；材质名含 glow/lamp/window/paper/lantern 的按自发光处理。
    返回 (主网格对象列表, 外壳对象列表)。"""
    mats = {}
    for name, part in model.parts.items():
        if name not in mats:
            emis, strength = (part_emission(name) if is_light(name) else (None, 0.0))
            tex = textures.get(name)
            fn = _toon if preview else _principled
            kw = {"tints": TINTS} if preview else {}
            mats[name] = fn(name, texture=tex, emission=emis, strength=strength, **kw)
    objs = []
    for name, part in model.parts.items():
        bm = _bm_from(part.faces)
        _bevel(bm, part.bevel)
        _mark_sharp(bm)
        bm.normal_update()
        objs.append(_object(name, bm, mats[name]))
    hulls = []
    for name, o in model.outlines.items():
        oname = "outline_" + name
        mat = (_toon(oname, tints=TINTS, flip_faces=True) if preview
               else _principled(oname, color=TINTS[3]))
        hulls.append(_object(oname, _outline_bm(o.faces, o.width, flip=preview), mat))
    return objs, hulls


LIGHT_NAME = re.compile(r"glow|lamp|window|paper|lantern|emissive", re.I)


def is_light(name):
    return bool(LIGHT_NAME.search(name))


def part_emission(name):
    """灯光材质的暖橙自发光：glow_soft → 柔光，其余暖橙。"""
    if "dim" in name:  # 整面亮窗：压到与邻店窗光相近
        return (1.0, 0.6, 0.22), 1.0
    if "soft" in name:
        return (1.0, 0.62, 0.16), 1.6
    return (1.0, 0.42, 0.08), 2.2


# ---------------- 导出与预览 ----------------
def export(model, textures, out_path, extra=()):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    objs, hulls = build_objects(model, textures, preview=False)
    bbox, lo, hi = model.bbox()
    # 倒角后的真实三角面（n 边形按 n−2 计，与导出器三角化一致）
    mesh_tris = lambda ob: sum(len(p.vertices) - 2 for p in ob.data.polygons)
    tri, htri = sum(mesh_tris(o) for o in objs), sum(mesh_tris(o) for o in hulls)
    print("HERO_STATS", model.name, "tris", tri, "outline_tris", htri, "ratio", round(htri / max(1, tri), 3),
          "total", tri + htri, "bbox", [round(v, 3) for v in bbox], "ymin", round(lo[1], 3), "ymax", round(hi[1], 3))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs + hulls + list(extra):
        o.select_set(True)
    kw = dict(filepath=out_path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
              export_image_format="WEBP", export_image_quality=88, export_texcoords=True, export_normals=True,
              export_vertex_color="ACTIVE", export_materials="EXPORT")
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError as e:
        print("EXPORT_KW_RETRY", e)
        for k in ("export_vertex_color",):
            kw.pop(k, None)
        bpy.ops.export_scene.gltf(**kw)
    print("EXPORTED", out_path, os.path.getsize(out_path))
    return {"tris": tri, "outline_tris": htri, "bbox": bbox, "ymin": lo[1], "ymax": hi[1]}


def _camera(name, loc, target, lens=35):
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    co = bpy.data.objects.new(name, cam)
    bpy.context.collection.objects.link(co)
    co.location = conv(loc)
    d = Vector(conv(target)) - Vector(conv(loc))
    co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return co


def orbit(center, radius, yaw_deg, elev_deg):
    """以 center（世界坐标）为心，yaw 从正南顺时针、elev 为仰角，算相机位置（世界坐标）。"""
    a, e = math.radians(yaw_deg), math.radians(elev_deg)
    return (center[0] + radius * math.cos(e) * math.sin(a), center[1] + radius * math.sin(e),
            center[2] + radius * math.cos(e) * math.cos(a))


def preview(model, textures, out_dir, center, radius, shots=None, ground=None, size=(960, 540), prefix="prev"):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    objs, hulls = build_objects(model, textures, preview=True)
    for o in hulls:
        o.visible_shadow = False          # 外壳不投影（与运行时 castShadow=false 一致）
    scene = bpy.context.scene
    if ground:
        w, d, y, col = ground
        bpy.ops.mesh.primitive_plane_add(size=1, location=conv((center[0], y, center[2])))
        g = bpy.context.object
        g.scale = (w, d, 1)
        m = bpy.data.materials.new("ground")
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*col, 1)
        b.inputs["Roughness"].default_value = 1.0
        g.data.materials.append(m)
    w = bpy.data.worlds.new("sky")
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.42
    ramp.color_ramp.elements[0].color = (0.949, 0.635, 0.353, 1)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (0.227, 0.180, 0.420, 1)
    mid = ramp.color_ramp.elements.new(0.56)
    mid.color = (0.769, 0.353, 0.541, 1)
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1.0
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    scene.world = w
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.0
    so = bpy.data.objects.new("sun", sun)
    bpy.context.collection.objects.link(so)
    so.rotation_euler = Vector(conv(norm((-12, 62, 16)))).to_track_quat("Z", "Y").to_euler()
    shots = shots or [
        ("front_left", orbit(center, radius * 2.1, -34, 16), center, 40),
        ("front_right", orbit(center, radius * 2.1, 34, 16), center, 40),
        ("side", orbit(center, radius * 2.0, 90, 10), center, 40),
        ("back", orbit(center, radius * 2.1, 150, 22), center, 40),
        ("high", orbit(center, radius * 1.9, 24, 46), center, 40),
        ("close", orbit(center, radius * 1.05, -18, 8), center, 50),
    ]
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.eevee.taa_render_samples = 16
    try:
        scene.view_settings.view_transform = "Standard"
    except TypeError:
        pass
    os.makedirs(out_dir, exist_ok=True)
    for name, loc, target, lens in shots:
        scene.camera = _camera("cam_" + name, loc, target, lens)
        scene.render.filepath = os.path.join(out_dir, f"{prefix}_{name}.png")
        bpy.ops.render.render(write_still=True)
    print("PREVIEW_DONE", out_dir)
