// Local coordinates: +Z faces the street. Static objects are instanced in street sections.
import * as T from '../vendor/three.module.min.js';
export { T };
let seed = 15081991;
export const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
export const range = (a, b) => a + (b - a) * rand();
export const pick = (a) => a[Math.floor(rand() * a.length)];
export const colliders = [],
  glowMaterials = [];
const distances = [];
const batches = new Map(),
  labelBatches = new Map(),
  pages = [],
  cache = new Map();
let frame = new T.Matrix4();
export function basis(x = 0, z = 0, yaw = 0) {
  frame.makeRotationY(yaw);
  frame.setPosition(x, 0, z);
}
const shape = {
  box: new T.BoxGeometry(),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  round: new T.CylinderGeometry(0.5, 0.5, 1, 32),
  pot: new T.CylinderGeometry(0.5, 0.37, 1, 12),
  shade: new T.CylinderGeometry(0.16, 0.5, 1, 16),
  ball: new T.SphereGeometry(0.5, 12, 8),
  leaf: new T.IcosahedronGeometry(0.5, 0),
  card: new T.PlaneGeometry(),
  wheel: new T.TorusGeometry(0.47, 0.035, 6, 28),
};
function canopySprig() {
  const pos = [],
    colors = [],
    indices = [];
  for (let i = 0; i < 35; i++) {
    const a = range(0, Math.PI * 2),
      r = Math.sqrt(rand()) * 0.49;
    const middle = new T.Vector3(Math.cos(a) * r, range(-0.24, 0.24) + 0.1 * (1 - r), Math.sin(a) * r);
    const length = range(0.1, 0.22),
      width = length * range(0.25, 0.37);
    const axis = new T.Vector3(Math.cos(a) * length, range(-0.11, 0.1), Math.sin(a) * length);
    const across = new T.Vector3(-Math.sin(a) * width, range(-0.025, 0.025), Math.cos(a) * width);
    const base = pos.length / 3,
      c = range(0.78, 1.04);
    for (const [u, v, lift, shade] of [
      [-1, 0, 0, 0.85],
      [0, -1, 0, 0.89],
      [0, 0, 0.018, 1.03],
      [0, 1, 0, 1],
      [1, 0, -0.018, 0.94],
    ]) {
      const p = middle.clone().addScaledVector(axis, u).addScaledVector(across, v);
      pos.push(p.x, p.y + lift, p.z);
      colors.push(c * shade, c * shade, c * shade * 0.94);
    }
    for (const j of [0, 2, 1, 0, 3, 2, 2, 4, 1, 2, 3, 4]) indices.push(base + j);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
shape.sprig = canopySprig();
const surface = {
  matte: new T.MeshStandardMaterial({ roughness: 0.78 }),
  metal: new T.MeshStandardMaterial({ roughness: 0.37, metalness: 0.46 }),
  lit: new T.MeshBasicMaterial(),
  leaf: new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
};
// Draw compound leaves onto transparent cards. The branch structure remains real geometry.
function leafTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  function stem(ax, ay, bx, by, width) {
    g.strokeStyle = '#a8aa8a';
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(bx, by);
    g.stroke();
  }
  stem(58, 125, 70, 13, 2.3);
  for (let k = 0; k < 9; k++) {
    let y = 116 - k * 10.8,
      x = 59 + k * 1.3,
      span = 13 + 35 * Math.sin(((k + 1) / 11) * Math.PI);
    for (const dir of [-1, 1]) {
      let ex = x + span * dir,
        ey = y - 24;
      stem(x, y, ex, ey, 1.2);
      for (let j = 0; j < 5; j++) {
        let t = 0.15 + j * 0.19,
          xx = x + (ex - x) * t,
          yy = y + (ey - y) * t;
        g.save();
        g.translate(xx, yy);
        g.rotate(dir * (0.5 + j * 0.12) + (j % 2 ? dir * 0.9 : 0));
        g.fillStyle = pick(['#d6d8bc', '#f2efc8', '#bbc5a1', '#f0e5ac']);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-9, -2, -7, -12, 0, -16);
        g.bezierCurveTo(7, -11, 7, -3, 0, 0);
        g.fill();
        g.restore();
      }
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
surface.canopy = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
surface.foliage = new T.MeshLambertMaterial({ map: leafTexture(), alphaTest: 0.34, side: T.DoubleSide });
const contactCanvas = document.createElement('canvas');
contactCanvas.width = contactCanvas.height = 64;
const cg = contactCanvas.getContext('2d'),
  grad = cg.createRadialGradient(32, 32, 0, 32, 32, 32);
grad.addColorStop(0, 'rgba(30,23,18,.48)');
grad.addColorStop(0.5, 'rgba(30,23,18,.30)');
grad.addColorStop(1, 'rgba(30,23,18,0)');
cg.fillStyle = grad;
cg.fillRect(0, 0, 64, 64);
surface.contact = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(contactCanvas),
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
});
const boardColors = new Set([
  '#ae784d',
  '#83553d',
  '#bd8a5c',
  '#af8b69',
  '#715745',
  '#a97a52',
  '#ae7d53',
  '#836b50',
  '#786b5d',
  '#d0ab80',
  '#9b8168',
  '#b99077',
]);
surface.wood = new T.MeshStandardMaterial({ roughness: 0.61 });
function makeGrain() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const pixels = g.createImageData(512, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * Math.PI * 2,
        v = (y / 256) * Math.PI * 2,
        grain = Math.sin(66 * v + 2.4 * Math.sin(u * 2 + v * 6) + 1.3 * Math.sin(u * 4 - v * 2));
      const n = 224 + grain * 9 + Math.sin(v * 15 + Math.sin(u + v) * 3) * 10 + range(-8, 8);
      let i = (y * 512 + x) * 4;
      pixels.data[i] = n;
      pixels.data[i + 1] = n - 3;
      pixels.data[i + 2] = n - 7;
      pixels.data[i + 3] = 255;
    }
  g.putImageData(pixels, 0, 0);
  for (let i = 0; i < 520; i++) {
    g.strokeStyle = 'rgba(67,46,34,' + range(0.08, 0.25) + ')';
    g.lineWidth = range(0.3, 1.2);
    const x = rand() * 512,
      y = rand() * 256,
      sz = range(8, 99);
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + sz * 0.3, y + 0.8, x + sz * 0.7, y - 1.2, x + sz, y);
    g.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const grainTexture = makeGrain();
for (const key of ['brick', 'tile', 'stone'])
  surface[key] = new T.MeshStandardMaterial({ roughness: key === 'tile' ? 0.34 : 0.81 });
function masonry(type) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const [w, h] = type === 'brick' ? [128, 32] : type === 'tile' ? [32, 32] : [256, 128];
  g.fillStyle = type === 'brick' ? '#bdb8ac' : '#a6a396';
  g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 512 / h; j++)
    for (let i = -1; i < 512 / w; i++) {
      const x = i * w + (type !== 'tile' && j % 2 ? w / 2 : 0),
        y = j * h;
      const tone = Math.floor(range(type === 'brick' ? 139 : 192, 249));
      g.fillStyle = 'rgb(' + [tone, tone - 3, tone - 6].join(',') + ')';
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(255,250,237,.28)';
      g.fillRect(x + 2, y + 2, w - 4, 1);
      g.fillStyle = 'rgba(39,38,33,.24)';
      g.fillRect(x + w - 3, y + 2, 1, h - 2);
      g.fillRect(x + 2, y + h - 3, w - 3, 1);
    }
  const im = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = range(-8, 8);
    im.data[i] += n;
    im.data[i + 1] += n;
    im.data[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const masonryTex = { brick: masonry('brick'), tile: masonry('tile'), stone: masonry('stone') };
let transform = new T.Object3D();
function instance(kind, x, y, z, w, h, d, color, type, rx = 0, ry = 0, rz = 0) {
  if (type === 'matte' && boardColors.has(color)) type = 'wood';
  transform.position.set(x, y, z);
  transform.rotation.set(rx, ry, rz);
  transform.scale.set(w, h, d);
  transform.updateMatrix();
  const m = new T.Matrix4().multiplyMatrices(frame, transform.matrix),
    zone = Math.floor(m.elements[14] / 36);
  const fine = Math.max(w, h, d) < 0.72 && type !== 'lit';
  const key = [kind, type, zone, fine].join('/');
  if (!batches.has(key)) batches.set(key, { kind, type, zone, fine, matrices: [], colors: [] });
  const b = batches.get(key);
  b.matrices.push(m);
  b.colors.push(color);
}
export const box = (x, y, z, w, h, d, c, t = 'matte', rx = 0, ry = 0, rz = 0) =>
  instance('box', x, y, z, w, h, d, c, t, rx, ry, rz);
export const cyl = (x, y, z, w, h, d, c, t = 'matte', rx = 0, ry = 0, rz = 0) =>
  instance('cyl', x, y, z, w, h, d, c, t, rx, ry, rz);
export const form = (kind, x, y, z, w, h, d, c, t = 'matte', rx = 0, ry = 0, rz = 0) =>
  instance(kind, x, y, z, w, h, d, c, t, rx, ry, rz);
export function rod(a, b, r, color, type = 'metal') {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b),
    dir = to.clone().sub(from);
  const rot = new T.Euler().setFromQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())
  );
  const p = from.lerp(to, 0.5);
  cyl(p.x, p.y, p.z, 2 * r, dir.length(), 2 * r, color, type, rot.x, rot.y, rot.z);
}
export function block(x, z, w, d) {
  const a = new T.Vector3(x - w / 2, 0, z - d / 2).applyMatrix4(frame),
    b = new T.Vector3(x + w / 2, 0, z + d / 2).applyMatrix4(frame);
  const absX = Math.abs((a.x + b.x) / 2);
  if (w < 6 && d < 3 && absX > 4.9) {
    const y = absX > 9.35 ? 0.193 : 0.111;
    instance('card', x, y, z, w + 1.05, d + 1.05, 1, '#ffffff', 'contact', -Math.PI / 2);
  }
  colliders.push([Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)]);
}
function newPage() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const p = { canvas, ctx: canvas.getContext('2d'), x: 2, y: 2, row: 0, id: pages.length };
  pages.push(p);
  return p;
}
export function graphic(key, w, h, paint) {
  if (cache.has(key)) return cache.get(key);
  let p = pages.at(-1) || newPage();
  if (p.x + w + 4 > 2048) {
    p.x = 2;
    p.y += p.row + 4;
    p.row = 0;
  }
  if (p.y + h + 4 > 2048) p = newPage();
  p.ctx.save();
  p.ctx.translate(p.x, p.y);
  p.ctx.beginPath();
  p.ctx.rect(0, 0, w, h);
  p.ctx.clip();
  paint(p.ctx, w, h);
  p.ctx.restore();
  const region = {
    p,
    u: (p.x + 0.5) / 2048,
    v: 1 - (p.y + h - 0.5) / 2048,
    U: (p.x + w - 0.5) / 2048,
    V: 1 - (p.y + 0.5) / 2048,
  };
  p.x += w + 4;
  p.row = Math.max(p.row, h);
  cache.set(key, region);
  return region;
}
export function panel(x, y, z, w, h, region, yaw = 0, tilt = 0) {
  const mat = new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, yaw, 0, 'YXZ'));
  mat.setPosition(x, y, z);
  mat.premultiply(frame);
  const zone = Math.floor(mat.elements[14] / 40),
    key = region.p.id + '/' + zone;
  if (!labelBatches.has(key)) labelBatches.set(key, { page: region.p, pos: [], uv: [] });
  const b = labelBatches.get(key);
  for (const [a, c] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
  ]) {
    const q = new T.Vector3((a - 0.5) * w, (c - 0.5) * h, 0).applyMatrix4(mat);
    b.pos.push(q.x, q.y, q.z);
    b.uv.push(a ? region.U : region.u, c ? region.V : region.v);
  }
}
const serif = 'Georgia, "Songti SC", "Noto Serif CJK SC", serif',
  sans = 'Arial, "PingFang SC", sans-serif';
export function sign(title, sub, bg, ink, style = 0) {
  const vertical = style === 3,
    w = vertical ? 140 : 640,
    h = vertical ? 512 : 170;
  return graphic([title, sub, bg, ink, style].join('|'), w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (style === 1 || vertical) {
      g.lineWidth = 2;
      g.strokeRect(7, 7, w - 14, h - 14);
    }
    if (vertical) {
      const chars = [...title];
      g.font = 'bold ' + Math.min(96, 355 / chars.length) + 'px ' + serif;
      chars.forEach((s, i) => g.fillText(s, w / 2, 48 + ((i + 0.5) * (h - 105)) / chars.length));
      g.font = 'bold 13px Arial';
      g.fillText(sub, w / 2, h - 22, w - 16);
      return;
    }
    g.font = (style === 2 ? '700 ' : '500 ') + (sub ? 79 : 91) + 'px ' + (style === 2 ? sans : serif);
    g.fillText(title, w / 2, sub ? 70 : 88, w - 45);
    if (sub) {
      g.font = '600 19px ' + sans;
      g.fillText(sub.split('').join(' '), w / 2, 128, w - 50);
    }
  });
}
export function finish(scene) {
  for (const b of batches.values()) {
    const mesh = new T.InstancedMesh(shape[b.kind], surface[b.type], b.matrices.length);
    b.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new T.Color(b.colors[i]));
    });
    mesh.castShadow = !b.fine && !['lit', 'contact', 'foliage', 'canopy'].includes(b.type);
    mesh.receiveShadow = b.type !== 'lit' && b.type !== 'contact';
    mesh.computeBoundingSphere();
    scene.add(mesh);
    if (b.kind === 'sprig') {
      const far = new T.InstancedMesh(shape.leaf, surface.leaf, Math.ceil(b.matrices.length / 3));
      let n = 0;
      for (let i = 0; i < b.matrices.length; i += 3) {
        far.setMatrixAt(n, b.matrices[i]);
        far.setColorAt(n++, new T.Color(b.colors[i]).multiplyScalar(0.75));
      }
      far.computeBoundingSphere();
      scene.add(far);
      distances.push({ mesh, far, z: b.zone * 36 + 18, range: 60 });
    } else if (b.fine) distances.push({ mesh, z: b.zone * 36 + 18, range: 78 });
  }
  for (const p of pages) {
    const tx = new T.CanvasTexture(p.canvas);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 4;
    p.mat = new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide });
    glowMaterials.push(p.mat);
  }
  for (const b of labelBatches.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
    scene.add(new T.Mesh(geo, b.page.mat));
  }
  batches.clear();
  labelBatches.clear();
  cache.clear();
}
// Warm spill from shop windows and subtle variation in plaster, timber and metal.
export function updateDetail(z) {
  for (const b of distances) {
    const nearby = Math.abs(z - b.z) < b.range;
    b.mesh.visible = nearby;
    if (b.far) b.far.visible = !nearby;
  }
}
export const nightAmount = { value: 1 };
for (const material of [
  surface.matte,
  surface.metal,
  surface.leaf,
  surface.wood,
  surface.brick,
  surface.tile,
  surface.stone,
]) {
  const wood = material === surface.wood,
    stone = Object.keys(masonryTex).find((k) => surface[k] === material);
  material.customProgramCacheKey = () => stone || (wood ? 'wood' : 'facade');
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uShopNight = nightAmount;
    sh.uniforms.uGrain = { value: grainTexture };
    sh.uniforms.uMasonry = { value: masonryTex[stone] || grainTexture };
    sh.vertexShader =
      'varying vec3 vFacade;varying vec2 vGrain;\n' +
      sh.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
 vFacade=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 stock=position*dim;
 if(dim.y>max(dim.x,dim.z))vGrain=vec2(stock.y,stock.x+stock.z);
 else if(dim.z>dim.x)vGrain=vec2(stock.z,stock.x+stock.y);
 else vGrain=vec2(stock.x,stock.y+stock.z);
 vGrain+=vec2(instanceMatrix[3].x*.73,instanceMatrix[3].z*.436);`
      );
    sh.fragmentShader =
      'varying vec3 vFacade;varying vec2 vGrain;uniform sampler2D uGrain;uniform sampler2D uMasonry;uniform float uShopNight;\n' +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float textureGrain=texture2D(uGrain,vGrain*vec2(.63,.92)).r;
 ${stone ? 'vec3 face=abs(normalize(cross(dFdx(vFacade),dFdy(vFacade))));vec2 mUV=face.y>.68?vFacade.xz:vec2(face.x>face.z?vFacade.z:vFacade.x,vFacade.y);diffuseColor.rgb*=pow(texture2D(uMasonry,mUV/2.8).rgb,vec3(1.20));' : ''}
 diffuseColor.rgb*=mix(${wood ? '0.42' : '0.90'},1.04,textureGrain);`
        )
        .replace(
          '#include <opaque_fragment>',
          `
 float store=smoothstep(6.6,9.6,abs(vFacade.x))*(1.-smoothstep(3.5,5.4,vFacade.y))*(1.-smoothstep(15.,18.,abs(vFacade.x)));
 float pockets=.32+.68*pow(.5+.5*cos(vFacade.z*1.21),3.);
 float spill=pockets*store;
 outgoingLight+=diffuseColor.rgb*vec3(.79,.44,.22)*spill*(.26+uShopNight*.79);
 #include <opaque_fragment>`
        );
  };
}
