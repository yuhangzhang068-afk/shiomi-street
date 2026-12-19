// 街道家具、铺装、路灯、牌楼、天际线与地面材质（含潮湿路面反射着色）。
import * as THREE from 'three';
import { basis, block, box, cyl, form, panel, pick, rand, range, rod, sign } from './kit';
import { reflection } from './surfaces';

export const groundMeshes: THREE.Mesh[] = [];
const lamp = '#495454';
const brass = '#b89568';
export const warmPoints: Array<[x: number, y: number, z: number, s: number]> = [];
export const groundMaterials: Array<{ value: number }> = [];

function tree(x: number, z: number, sz: number): void {
  const hi = 4.7 * sz;
  const bark = '#64594d';
  cyl(x, hi * 0.35, z, 0.22 * sz, hi * 0.7, 0.22 * sz, bark);
  for (let k = 0; k < 10; k++) {
    const a = k * 2.4;
    const rad = range(0.5, 1.22) * sz;
    const dx = Math.cos(a) * rad;
    const dz = Math.sin(a) * rad;
    const y = hi + range(-0.6, 0.6) * sz;
    rod([x, hi * 0.46, z], [x + dx * 0.52, hi * 0.76, z + dz * 0.52], 0.065 * sz, bark);
    rod([x + dx * 0.52, hi * 0.76, z + dz * 0.52], [x + dx, y, z + dz], 0.039 * sz, bark);
    for (let j = 0; j < 5; j++) {
      const r = range(0.87, 1.26) * sz;
      const px = x + dx + range(-0.48, 0.48) * sz;
      const py = y + range(-0.4, 0.4) * sz;
      const pz = z + dz + range(-0.48, 0.48) * sz;
      form(
        'sprig',
        px,
        py,
        pz,
        r,
        r,
        r,
        pick(['#819553', '#98a961', '#6d8451', '#a5a873', '#70864e']),
        'canopy',
        range(-0.55, 0.55),
        rand() * 6.28,
        range(-0.6, 0.6)
      );
    }
  }

  for (const s of [-1, 1]) rod([x + s * 0.47, 0.12, z - 0.12], [x + s * 0.11, 1.68, z], 0.043, '#836b50');
  box(x, 0.117, z, 1.45, 0.12, 1.45, '#515853');
  for (let i = -3; i <= 3; i++)
    for (const d of [-1, 1]) box(x + i * 0.15, 0.182, z + d * 0.47, 0.048, 0.012, 0.31, '#333d3c');
  block(x, z, 0.65, 0.65);
}

function bench(x: number, z: number, side: number): void {
  basis(x, z, (-side * Math.PI) / 2);
  for (let i = 0; i < 5; i++) box(0, 0.53, -0.25 + i * 0.12, 2.1, 0.09, 0.092, '#ae7d53');
  for (let i = 0; i < 3; i++) box(0, 0.73 + i * 0.16, -0.32, 2.1, 0.115, 0.06, '#a97a52');
  for (const k of [-0.78, 0.78]) {
    box(k, 0.29, 0, 0.09, 0.47, 0.52, lamp);
    box(k, 0.76, -0.33, 0.065, 0.67, 0.065, lamp);
  }
  block(0, 0, 2.18, 0.69);
  basis();
}

function bicycle(x: number, z: number, dir: number): void {
  basis(x, z, dir);
  const c = pick(['#526b68', '#965e47', '#858068']);
  for (const k of [-0.64, 0.64]) {
    form('wheel', k, 0.47, 0, 0.84, 0.84, 0.84, '#333d3f');
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 6;
      rod(
        [k - 0.38 * Math.cos(a), 0.47 - 0.38 * Math.sin(a), 0],
        [k + 0.38 * Math.cos(a), 0.47 + 0.38 * Math.sin(a), 0],
        0.007,
        '#90968d'
      );
    }
  }
  for (const [a, b] of [
    [
      [-0.64, 0.47],
      [0, 0.4],
    ],
    [
      [0, 0.4],
      [-0.17, 1.01],
    ],
    [
      [-0.17, 1.01],
      [-0.64, 0.47],
    ],
    [
      [-0.17, 1.01],
      [0.4, 0.98],
    ],
    [
      [0.4, 0.98],
      [0, 0.4],
    ],
    [
      [0.64, 0.47],
      [0.4, 1.19],
    ],
  ] as const)
    rod([...a, 0.01], [...b, 0.01], 0.024, c);
  box(-0.18, 1.06, 0, 0.3, 0.075, 0.16, '#554a3e');
  rod([0.4, 1.19, -0.2], [0.4, 1.19, 0.2], 0.022, lamp);
  box(0.66, 0.93, 0, 0.35, 0.27, 0.32, '#a8997b');
  block(0, 0, 1.65, 0.45);
  basis();
}

function vending(x: number, z: number, side: number): void {
  basis(x, z, (-side * Math.PI) / 2);
  box(0, 1.16, 0, 1.13, 2.09, 0.75, '#9c5147');
  box(-0.1, 1.4, 0.392, 0.82, 1.32, 0.04, '#ced3b9', 'lit');
  for (let j = 0; j < 3; j++) {
    box(-0.1, 1.05 + j * 0.31, 0.43, 0.76, 0.035, 0.06, '#797a70');
    for (let k = 0; k < 5; k++) {
      cyl(
        -0.4 + k * 0.15,
        1.17 + j * 0.31,
        0.435,
        0.092,
        0.2,
        0.09,
        pick(['#db9a64', '#9fcdca', '#e7cb85', '#83aa7a', '#dd9c91']),
        'lit'
      );
    }
  }
  box(0.43, 1.24, 0.4, 0.12, 0.29, 0.05, lamp);
  box(-0.07, 0.47, 0.401, 0.59, 0.16, 0.04, '#404746');
  panel(0, 2.06, 0.401, 0.95, 0.18, sign('SODA   CLUB', '', '#994d40', '#f7ebbd', 2));
  block(0, 0, 1.16, 0.76);
  basis();
}

function lampPost(side: number, z: number): void {
  const x = side * 5.25;
  cyl(x, 2.51, z, 0.102, 4.84, 0.102, lamp);
  cyl(x, 0.35, z, 0.21, 0.48, 0.21, lamp);
  cyl(x, 0.13, z, 0.35, 0.13, 0.35, lamp);
  rod([x, 4.67, z], [x - side * 0.36, 4.99, z], 0.045, lamp);
  rod([x - side * 0.36, 4.99, z], [x - side * 0.92, 4.99, z], 0.046, lamp);
  const lx = x - side * 0.86;
  form('shade', lx, 4.86, z, 0.59, 0.23, 0.59, lamp);
  form('ball', lx, 4.73, z, 0.38, 0.14, 0.38, '#ffe2a5', 'lit');
  warmPoints.push([lx, 4.73, z, 0.52]);
  block(x, z, 0.25, 0.25);
  // Custom printed fabric banners hanging from each standard.
  rod([x, 3.99, z], [x + side * 0.71, 3.99, z], 0.021, brass);
  const banner = sign('汐見', 'SHIOMI', side < 0 ? '#ab5948' : '#527a76', '#f0dcc1', 3);
  const bx = x + side * 0.39;
  box(bx, 3.38, z, 0.57, 1.14, 0.018, side < 0 ? '#ab5948' : '#527a76');
  panel(bx, 3.38, z + 0.014, 0.57, 1.14, banner);
  panel(bx, 3.38, z - 0.014, 0.57, 1.14, banner, Math.PI);
}

function festoon(z: number, i: number): void {
  const start = -9.1;
  const end = 9.1;
  const h = 6.5 + (i % 2) * 0.45;
  let prev: [number, number, number] | undefined;
  for (let j = 0; j <= 24; j++) {
    const t = j / 24;
    const p: [number, number, number] = [
      start + (end - start) * t,
      h - 1.07 * Math.sin(t * Math.PI),
      z + (t - 0.5) * 3.4,
    ];
    if (prev) rod(prev, p, 0.019, '#424746');
    prev = p;
    if (j % 2 === 1) {
      rod(p, [p[0], p[1] - 0.14, p[2]], 0.02, lamp);
      form('ball', p[0], p[1] - 0.22, p[2], 0.12, 0.165, 0.12, '#ffe1a4', 'lit');
      warmPoints.push([p[0], p[1] - 0.22, p[2], 0.24]);
    }
  }
}

function gateway(z: number): void {
  for (const k of [-1, 1]) {
    const x = k * 5.8;
    box(x, 3.17, z, 0.15, 6.16, 0.18, lamp);
    box(x, 0.6, z, 0.33, 1.03, 0.38, '#8d8471');
    block(x, z, 0.37, 0.38);
  }
  box(0, 6.28, z, 11.8, 0.14, 0.22, brass);
  for (let k = -2; k <= 2; k++) {
    const x = k * 1.12;
    rod([x, 6.32, z], [x, 6.77, z], 0.026, brass);
    box(x, 6.94, z, 0.94, 1.02, 0.2, '#937952');
    const st = sign(['汐', '見', '步', '行', '街'][k + 2]!, '', '#e2c491', '#644f42', 1);
    panel(x, 6.94, z + 0.11, 0.91, 0.98, st);
    panel(x, 6.94, z - 0.11, 0.91, 0.98, st, Math.PI);
  }
}

function pavers(path: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('2D canvas context unavailable');
  g.fillStyle = path ? '#807f76' : '#55595a';
  g.fillRect(0, 0, 512, 512);
  const ww = path ? 128 : 64;
  const hh = path ? 64 : 32;
  for (let j = 0; j < 512 / hh; j++)
    for (let i = -1; i < 512 / ww; i++) {
      const x = i * ww + ((j % 2) * ww) / 2;
      const y = j * hh;
      const n = Math.floor(range(-8, 8));
      const v = (path ? 153 : 103) + n;
      g.fillStyle = 'rgb(' + [v + (path ? 5 : 0), v + (path ? 3 : 2), v + (path ? -2 : 3)].join(',') + ')';
      g.fillRect(x + 1, y + 1, ww - 2, hh - 2);
      g.fillStyle = 'rgba(240,228,193,.14)';
      g.fillRect(x + 1, y + 1, ww - 2, 1);
    }
  const im = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = range(-7, 7);
    im.data[i] = (im.data[i] ?? 0) + n;
    im.data[i + 1] = (im.data[i + 1] ?? 0) + n;
    im.data[i + 2] = (im.data[i + 2] ?? 0) + n;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function flooring(scene: THREE.Scene, x: number, w: number, path: boolean): void {
  const tx = pavers(path);
  tx.repeat.set(w / (path ? 4.6 : 3.5), 213 / (path ? 4.6 : 3.5));
  const m = new THREE.MeshStandardMaterial({ map: tx, roughness: path ? 0.7 : 0.39, metalness: 0.09 });
  // Project a low-resolution mirror view over irregular patches of damp stone.
  const night = { value: 1 };
  groundMaterials.push(night);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = night;
    sh.uniforms.uReflect = reflection.tex;
    sh.uniforms.uMirror = reflection.matrix;
    sh.vertexShader =
      'varying vec3 vStreet;\n' +
      sh.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvStreet=(modelMatrix*vec4(transformed,1.)).xyz;'
      );
    sh.fragmentShader =
      'varying vec3 vStreet; uniform float uNight;uniform sampler2D uReflect;uniform mat4 uMirror;\n' +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 q=vStreet.xz;
 vec4 clip=uMirror*vec4(vStreet,1.);
 vec2 uv=clip.xy/clip.w*.5+.5;
 float pool=.5+.5*sin(q.x*2.4+.8*sin(q.y*1.42)+sin(q.x*.64+q.y*.91));
 float gr=.5+.5*sin(q.y*47.+sin(q.x*24.+q.y*13.));
 float farFade=1.-smoothstep(.015,.20,fwidth(q.y));
 uv.x+=(gr-.5)*.006*farFade;uv.y+=sin(q.x*41.+q.y*27.)*.003*farFade;
 vec3 refl=texture2D(uReflect,uv).rgb;
 float fres=pow(1.-max(0.,normalize(cameraPosition-vStreet).y),2.);
 float wet=smoothstep(.16,.84,pool)*(.48+.52*mix(.5,gr,farFade));
 outgoingLight=mix(outgoingLight,refl,(.07+.37*wet)*fres*(.38+.62*uNight));
 #include <opaque_fragment>`
      );
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, 213), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, path ? 0.106 : 0.018, 0);
  mesh.receiveShadow = true;
  scene.add(mesh);
  groundMeshes.push(mesh);
}

function skyline(): void {
  for (const side of [-1, 1])
    for (let j = 0; j < 18; j++) {
      const x = side * range(26, 48);
      const z = -126 + j * 15 + range(-4, 4);
      const w = range(9, 16);
      const h = range(16, 39);
      const dep = range(8, 14);
      basis(x, z, 0);
      box(0, h / 2, 0, w, h, dep, pick(['#808c91', '#78838a', '#8e9192', '#929390']));
      box(0, h + 0.65, 0, w * 0.45, 1.3, dep * 0.6, '#85898b');
      for (let a = 1.9; a < h - 1; a += 2.8)
        for (let b = -w / 2 + 1.5; b < w / 2 - 1; b += 2.6) {
          const color = rand() > 0.66 ? pick(['#d4b88b', '#d1c7a6', '#a4ada5']) : '#536575';
          box(b, a, dep / 2 + 0.02, 1.31, 0.95, 0.04, color, 'lit');
        }
      for (let a = 1.9; a < h - 1; a += 2.8)
        for (let b = -dep / 2 + 1.5; b < dep / 2 - 0.8; b += 2.6)
          box(-side * (w / 2 + 0.02), a, b, 0.04, 0.94, 1.4, rand() > 0.68 ? '#c8b295' : '#526574', 'lit');
    }
  basis();
  // 南端是街道尽头：挡墙 + 树 + 牌楼。北端自 V2 起继续通往石桥，只留牌楼与两侧的树，路口不能挡。
  box(0, 2.15, 109, 48, 4.3, 4, '#99988c');
  for (const z of [-109, 109])
    for (let k = -10; k <= 10; k += 3) if (z > 0 || Math.abs(k) >= 6) tree(k, z - Math.sign(z) * 2.7, 1.38);
  for (const z of [-109, 109]) gateway(z - Math.sign(z) * 7);
}

export function buildStreet(scene: THREE.Scene): void {
  basis();
  flooring(scene, 0, 9.8, false);
  for (const side of [-1, 1]) {
    flooring(scene, side * 7.9, 6.0, true);
    for (let j = -103; j <= 103; j += 1.15) box(side * 4.91, 0.065, j, 0.22, 0.12, 1.13, '#a3a295');
    for (let j = -96; j < 100; j += 8.4) {
      box(side * 4.66, 0.029, j, 0.24, 0.017, 0.67, '#414847');
      for (let n = 0; n < 7; n++) box(side * 4.66, 0.04, j - 0.26 + n * 0.084, 0.19, 0.006, 0.019, '#777c77');
    }
    for (let i = 0; i < 9; i++) {
      const z = 93 - i * 23 + (side === 1 ? -6 : 0);
      lampPost(side, z);
      if (i % 3 !== 2) tree(side * 5.85, z - 7, range(0.84, 1.12));
      if (i % 2 === 0) bench(side * 6.1, z - 3.5, side);
    }
    for (let i = 0; i < 6; i++) bicycle(side * 7.9, 84 - i * 33 + (side === 1 ? 7 : 0), side * 1.38);
    for (let i = 0; i < 3; i++) vending(side * 8.65, 68 - i * 66 + (side === 1 ? 10 : 0), side);
  }
  for (let i = 0; i < 10; i++) festoon(86 - i * 20, i);
  gateway(42);
  gateway(-62);
  skyline();
  for (let n = 0; n < 4; n++) {
    const z = 74 - n * 49;
    form('round', -0.79, 0.03, z, 0.8, 0.018, 0.8, '#585d5a');
    for (let j = -2; j <= 2; j++) box(-0.79, 0.042, z + j * 0.095, 0.49, 0.008, 0.018, '#797a70');
  }
}
