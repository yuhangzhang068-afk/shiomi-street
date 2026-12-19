// 读取 glTF 2.0 二进制（.glb）的结构化事实：三角面、包围盒、材质、贴图尺寸、扩展。只用 Node 内置模块。
// 供 scripts/check-hero.mjs 与资产脚本使用；不解码顶点，只读 JSON 块、accessor 的 min/max 与二进制块里的 WebP 头。
import { readFileSync } from 'node:fs';

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

export function readGlb(path) {
  const buf = readFileSync(path);
  if (buf.length < 20 || buf.readUInt32LE(0) !== GLB_MAGIC) throw new Error(`${path}: 不是 glTF 二进制（magic 不符）`);
  let json = null;
  let bin = null;
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32LE(offset);
    const type = buf.readUInt32LE(offset + 4);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (type === CHUNK_JSON) json = JSON.parse(data.toString('utf8'));
    else if (type === CHUNK_BIN) bin = data;
    offset += 8 + length;
  }
  if (!json) throw new Error(`${path}: 缺少 JSON 块`);
  if (json.asset?.version !== '2.0') throw new Error(`${path}: 不是 glTF 2.0`);
  return { json, bin, version: buf.readUInt32LE(4), bytes: buf.length };
}

/** 三角形数量：mode 4 按索引/顶点数 ÷ 3，条带（5）与扇（6）按 count − 2。 */
export function primitiveTriangles(prim, accessorCount) {
  const count = accessorCount(prim.indices !== undefined ? prim.indices : prim.attributes.POSITION);
  const mode = prim.mode ?? 4;
  if (mode === 4) return Math.floor(count / 3);
  if (mode === 5 || mode === 6) return Math.max(0, count - 2);
  return 0;
}

function trsMatrix(node) {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) return node.matrix;
  const [tx = 0, ty = 0, tz = 0] = node.translation ?? [];
  const [sx = 1, sy = 1, sz = 1] = node.scale ?? [];
  const [x = 0, y = 0, z = 0, w = 1] = node.rotation ?? [];
  const x2 = x + x,
    y2 = y + y,
    z2 = z + z;
  const xx = x * x2,
    xy = x * y2,
    xz = x * z2,
    yy = y * y2,
    yz = y * z2,
    zz = z * z2;
  const wx = w * x2,
    wy = w * y2,
    wz = w * z2;
  // glTF 的 matrix 按列主序存放
  return [
    (1 - (yy + zz)) * sx,
    (xy + wz) * sx,
    (xz - wy) * sx,
    0,
    (xy - wz) * sy,
    (1 - (xx + zz)) * sy,
    (yz + wx) * sy,
    0,
    (xz + wy) * sz,
    (yz - wx) * sz,
    (1 - (xx + yy)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

function applyPoint(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

/** WebP 文件头里取画布宽高（VP8 / VP8L / VP8X 三种）。 */
export function webpSize(bytes) {
  if (!bytes || bytes.length < 30) return null;
  const tag = bytes.toString('latin1', 12, 16);
  if (tag === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
  if (tag === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  if (tag === 'VP8L') {
    const b = bytes.readUInt32LE(21);
    return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
  }
  return null;
}

/** 汇总一个 GLB 的可核事实。bbox 为世界坐标下 8 个包围盒角点经节点变换后的并集。 */
export function measureGlb(path) {
  const { json, bin, bytes } = readGlb(path);
  const views = json.bufferViews ?? [];
  const accs = json.accessors ?? [];
  const meshes = [];
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  let vertices = 0;
  const walk = (node, parent, parentName) => {
    const world = multiply(parent, trsMatrix(node));
    const name = node.name ?? parentName ?? '';
    if (node.mesh !== undefined) {
      const mesh = json.meshes[node.mesh];
      for (const prim of mesh.primitives ?? []) {
        const tri = primitiveTriangles(prim, (i) => accs[i]?.count ?? 0);
        triangles += tri;
        const pos = prim.attributes?.POSITION;
        if (pos !== undefined) {
          vertices += accs[pos].count;
          const a = accs[pos];
          if (Array.isArray(a.min) && Array.isArray(a.max))
            for (let i = 0; i < 8; i += 1) {
              const corner = [i & 1 ? a.max[0] : a.min[0], i & 2 ? a.max[1] : a.min[1], i & 4 ? a.max[2] : a.min[2]];
              const p = applyPoint(world, corner);
              for (let k = 0; k < 3; k += 1) {
                min[k] = Math.min(min[k], p[k]);
                max[k] = Math.max(max[k], p[k]);
              }
            }
        }
        meshes.push({
          node: name,
          triangles: tri,
          vertices: pos !== undefined ? accs[pos].count : 0,
          material: prim.material !== undefined ? (json.materials[prim.material]?.name ?? '') : '',
          attributes: Object.keys(prim.attributes ?? {}),
        });
      }
    }
    for (const child of node.children ?? []) walk(json.nodes[child], world, name);
  };
  for (const scene of json.scenes ?? [])
    for (const root of scene.nodes ?? []) walk(json.nodes[root], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], '');
  const images = (json.images ?? []).map((img) => {
    const size = [0, 0];
    if (img.bufferView !== undefined && bin) {
      const view = views[img.bufferView];
      const found = webpSize(bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
      if (found) size.splice(0, 2, ...found);
    }
    return { name: img.name ?? '', mimeType: img.mimeType ?? '', width: size[0], height: size[1] };
  });
  const textureSize = (tex) => {
    const source = tex?.source !== undefined ? images[tex.source] : undefined;
    return source ? Math.max(source.width, source.height) : 0;
  };
  const materials = (json.materials ?? []).map((m) => ({
    name: m.name ?? '',
    baseColorFactor: m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1],
    hasBaseColorTexture: m.pbrMetallicRoughness?.baseColorTexture !== undefined,
    metallic: m.pbrMetallicRoughness?.metallicFactor ?? 1,
    roughness: m.pbrMetallicRoughness?.roughnessFactor ?? 1,
    hasNormalTexture: m.normalTexture !== undefined,
    hasMetalRoughTexture: m.pbrMetallicRoughness?.metallicRoughnessTexture !== undefined,
    emissiveFactor: m.emissiveFactor ?? [0, 0, 0],
    emissiveStrength: m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
    emissiveTextureSize: textureSize(m.emissiveTexture),
    baseColorTextureSize: textureSize(m.pbrMetallicRoughness?.baseColorTexture),
    unlit: m.extensions?.KHR_materials_unlit !== undefined,
    alphaMode: m.alphaMode ?? 'OPAQUE',
    doubleSided: m.doubleSided ?? false,
  }));
  const maxTexture = Math.max(0, ...images.map((i) => Math.max(i.width, i.height)));
  const finite = Number.isFinite(min[0]);
  return {
    path,
    bytes,
    generator: json.asset?.generator ?? '',
    triangles,
    vertices,
    bbox: finite ? [max[0] - min[0], max[1] - min[1], max[2] - min[2]] : [0, 0, 0],
    min: finite ? min : [0, 0, 0],
    max: finite ? max : [0, 0, 0],
    extensionsUsed: json.extensionsUsed ?? [],
    extensionsRequired: json.extensionsRequired ?? [],
    meshes,
    materials,
    images,
    maxTexture,
  };
}
