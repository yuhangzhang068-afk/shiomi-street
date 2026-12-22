// F3 起伏地形与噪声分区混合材质（草地 / 石板岩坡 / 泥土），替代整块平绿矩形。
import * as THREE from 'three';
import { clamp, hillsideCenterX, pathElevation, smoothstep, VISTA_DECK } from '../core/chunks';
import { toonMaterial } from './toonStyle';

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function vnoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number): number {
  return (
    0.54 * vnoise(x, z) + 0.3 * vnoise(x * 2.03 + 11.4, z * 2.03 - 7.1) + 0.16 * vnoise(x * 4.1 - 3.2, z * 4.1 + 5.7)
  );
}

/** 噪声混合色：按坡度、离路距离与多八度噪声在草地/泥土/石板岩坡之间柔和过渡。 */
export function terrainColor(
  x: number,
  y: number,
  z: number,
  distFromPath: number,
  slope: number
): [number, number, number] {
  const n = fbm(x * 0.085, z * 0.085);
  const n2 = fbm(x * 0.24 + 19, z * 0.24 - 13);
  // 草地：偏橄榄/暖苔/冷松三档混合（拉开色差，避免远看发平）
  const gr = 0.2 + n * 0.24 + n2 * 0.08;
  const gg = 0.34 + n * 0.26 + n2 * 0.06;
  const gb = 0.17 + (1 - n) * 0.12 + n2 * 0.05;
  // 泥土：路肩与缓坡
  const dr = 0.44 + n2 * 0.11;
  const dg = 0.34 + n2 * 0.08;
  const db = 0.23 + n2 * 0.06;
  // 石板/岩坡：陡坡、河岸与高处露岩
  const sr = 0.43 + n * 0.12;
  const sg = 0.42 + n * 0.12;
  const sb = 0.5 + n * 0.14;
  const dirtW = clamp(
    Math.max(1 - smoothstep(clamp((distFromPath - 1.5) / 6.5, 0, 1)), (n2 - 0.52) * 1.9) * 0.82,
    0,
    0.9
  );
  const stoneW = clamp(Math.max((slope - 0.35) * 2.2, (y < -0.7 ? 0.55 : 0) + (n - 0.58) * 1.6), 0, 0.92);
  let r = gr + (dr - gr) * dirtW;
  let g = gg + (dg - gg) * dirtW;
  let b = gb + (db - gb) * dirtW;
  r = r + (sr - r) * stoneW;
  g = g + (sg - g) * stoneW;
  b = b + (sb - b) * stoneW;
  return [r, g, b];
}

/** 256px 无缝手绘地面细节贴图（草簇、碎石、泥斑笔触），供地形与山脊共用。 */
export function makeGroundDetailTex(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e5e4e2';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = hash2(i, 1.3) * S;
    const y = hash2(i, 7.9) * S;
    const r = 4 + hash2(i, 3.7) * 16;
    const tone = hash2(i, 5.1);
    g.fillStyle = tone > 0.5 ? `rgba(255,252,238,${0.08 + tone * 0.1})` : `rgba(88,92,110,${0.08 + (1 - tone) * 0.11})`;
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue;
        g.beginPath();
        g.ellipse(x + ox, y + oy, r, r * (0.45 + hash2(i, 9.2) * 0.4), hash2(i, 4.4) * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
  }
  for (let i = 0; i < 520; i++) {
    const x = hash2(i + 900, 2.1) * S;
    const y = hash2(i + 900, 6.4) * S;
    const len = 3 + hash2(i + 900, 8.3) * 8;
    const a = -1.2 + hash2(i + 900, 3.9) * 0.8;
    g.strokeStyle =
      i % 3 === 0 ? 'rgba(65,78,60,0.22)' : i % 3 === 1 ? 'rgba(235,230,200,0.2)' : 'rgba(110,95,82,0.18)';
    g.lineWidth = 1.2 + hash2(i + 900, 1.9);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 8;
  return tex;
}

function pathCenterX(z: number): number {
  if (z <= -212 && z >= -260) return hillsideCenterX(z);
  return 0;
}

function valleyHeight(x: number, z: number): { y: number; dist: number } {
  const n = fbm(x * 0.032 + 3.1, z * 0.032 - 1.7);
  const nFine = fbm(x * 0.09 - 4.2, z * 0.09 + 2.8);
  // 东侧海岸线缓缓沉入海湾（x > 16），留出观景台远眺海面。
  const coastDrop = smoothstep(clamp((x - 18) / 26, 0, 1));
  const riverMask = 1 - smoothstep(clamp((Math.abs(z + 128) - 11.5) / 5.5, 0, 1));
  const cx = pathCenterX(z);
  const dist = Math.abs(x - cx);

  let base = -0.25 + (n - 0.4) * 5.8 + (nFine - 0.5) * 1.4;
  // 西侧与北侧自然隆起成丘陵背山
  if (x < -14) base += smoothstep(clamp((-14 - x) / 65, 0, 1)) * (14 + n * 16);
  if (z < -160) {
    const northRise = smoothstep(clamp((-160 - z) / 100, 0, 1));
    const ridgePeak = Math.max(0, 1 - Math.abs(x - cx) / 58);
    base = Math.max(
      base,
      pathElevation(0, Math.max(-292, z)) * (0.35 + 0.65 * ridgePeak) - 1.8 + (n - 0.45) * 7.5 * northRise
    );
  }
  // 街道两侧留平并压低，不穿过商业街或立面
  if (z > -104) {
    const keepOut = 1 - smoothstep(clamp((Math.abs(x) - 21) / 10, 0, 1));
    base = base * (1 - keepOut) + -1.2 * keepOut;
  }
  // 河床下凹至水面 -2.8 以下
  base = base * (1 - riverMask) + (-3.9 + nFine * 0.4) * riverMask;
  // 东侧海岸斜落入海
  base = base * (1 - coastDrop) + -4.6 * coastDrop;

  // 主路径走廊与桥头、古堡下压低于路面至少 0.24 m，避免任何 Z-fighting
  const onVista = x > 0 && x < VISTA_DECK.xMax + 2 && z < -244 && z > -264;
  if (z <= -98 && z >= -296 && dist < 10.5 && !onVista) {
    const floor = pathElevation(0, z) - (z > -156 && z < -100 ? 3.5 : 0.36);
    const k = 1 - smoothstep(clamp((dist - 4.4) / 6.1, 0, 1));
    base = Math.min(base, floor) * k + base * (1 - k);
  }
  // 观景台基座下保持低于木台 0.9 m
  if (onVista) {
    base = Math.min(base, 14.2 - smoothstep(clamp((x - 16) / 12, 0, 1)) * 10);
  }
  // 古堡两侧平台下方压平收口
  if (z < -260 && z > -294 && Math.abs(x) < 12) {
    base = Math.min(base, 11.4);
  }
  return { y: base, dist };
}

/** 连续起伏地形网格（桥两岸、神社两翼、山坡与海岸丘陵），与路径零刺穿。 */
export function buildValleyTerrain(detailTex: THREE.CanvasTexture): THREE.Mesh {
  const xMin = -128;
  const xMax = 46;
  const zMin = -324;
  const zMax = -98;
  const step = 4;
  const cols = Math.round((xMax - xMin) / step) + 1;
  const rows = Math.round((zMax - zMin) / step) + 1;
  const verts = cols * rows;
  const positions = new Float32Array(verts * 3);
  const uvs = new Float32Array(verts * 2);
  const colors = new Float32Array(verts * 3);
  const heights = new Float32Array(verts);
  const dists = new Float32Array(verts);

  for (let r = 0; r < rows; r++) {
    const z = zMin + r * step;
    for (let c = 0; c < cols; c++) {
      const x = xMin + c * step;
      const idx = r * cols + c;
      const h = valleyHeight(x, z);
      heights[idx] = h.y;
      dists[idx] = h.dist;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = h.y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = x / 7.5;
      uvs[idx * 2 + 1] = z / 7.5;
    }
  }
  for (let r = 0; r < rows; r++) {
    const z = zMin + r * step;
    for (let c = 0; c < cols; c++) {
      const x = xMin + c * step;
      const idx = r * cols + c;
      const hl = heights[r * cols + Math.max(0, c - 1)]!;
      const hr = heights[r * cols + Math.min(cols - 1, c + 1)]!;
      const hu = heights[Math.max(0, r - 1) * cols + c]!;
      const hd = heights[Math.min(rows - 1, r + 1) * cols + c]!;
      const slope = Math.hypot((hr - hl) / (2 * step), (hd - hu) / (2 * step));
      const [cr, cg, cb] = terrainColor(x, heights[idx]!, z, dists[idx]!, slope);
      colors[idx * 3] = cr;
      colors[idx * 3 + 1] = cg;
      colors[idx * 3 + 2] = cb;
    }
  }
  const indices: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = toonMaterial({
    name: 'valley_ground',
    color: 0xffffff,
    map: detailTex,
    vertexColors: true,
    role: 'leaf',
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'f3-valley-terrain';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
