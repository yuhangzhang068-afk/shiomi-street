// 程序生成材质：木纹、砖石、树叶、接触阴影，以及立面夜光着色器补丁。
import * as THREE from 'three';
import { pick, rand, range } from './random';

export const nightAmount = { value: 1 };

export type SurfaceType =
  'matte' | 'metal' | 'lit' | 'leaf' | 'canopy' | 'foliage' | 'contact' | 'wood' | 'brick' | 'tile' | 'stone';

export interface SurfaceMaterials {
  matte: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  lit: THREE.MeshBasicMaterial;
  leaf: THREE.MeshStandardMaterial;
  canopy: THREE.MeshLambertMaterial;
  foliage: THREE.MeshLambertMaterial;
  contact: THREE.MeshBasicMaterial;
  wood: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  tile: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
}

function createCanvas(width: number, height: number): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('2D canvas context unavailable');
  return { canvas, g };
}

// Draw compound leaves onto transparent cards. The branch structure remains real geometry.
function leafTexture(): THREE.CanvasTexture {
  const { canvas, g } = createCanvas(128, 128);
  function stem(ax: number, ay: number, bx: number, by: number, width: number): void {
    g.strokeStyle = '#a8aa8a';
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(bx, by);
    g.stroke();
  }
  stem(58, 125, 70, 13, 2.3);
  for (let k = 0; k < 9; k++) {
    const y = 116 - k * 10.8;
    const x = 59 + k * 1.3;
    const span = 13 + 35 * Math.sin(((k + 1) / 11) * Math.PI);
    for (const dir of [-1, 1]) {
      const ex = x + span * dir;
      const ey = y - 24;
      stem(x, y, ex, ey, 1.2);
      for (let j = 0; j < 5; j++) {
        const t = 0.15 + j * 0.19;
        const xx = x + (ex - x) * t;
        const yy = y + (ey - y) * t;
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
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

export function isBoardColor(color: string): boolean {
  return boardColors.has(color);
}

function makeGrain(): THREE.CanvasTexture {
  const { canvas, g } = createCanvas(512, 256);
  const pixels = g.createImageData(512, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const grain = Math.sin(66 * v + 2.4 * Math.sin(u * 2 + v * 6) + 1.3 * Math.sin(u * 4 - v * 2));
      const n = 224 + grain * 9 + Math.sin(v * 15 + Math.sin(u + v) * 3) * 10 + range(-8, 8);
      const i = (y * 512 + x) * 4;
      pixels.data[i] = n;
      pixels.data[i + 1] = n - 3;
      pixels.data[i + 2] = n - 7;
      pixels.data[i + 3] = 255;
    }
  g.putImageData(pixels, 0, 0);
  for (let i = 0; i < 520; i++) {
    g.strokeStyle = 'rgba(67,46,34,' + range(0.08, 0.25) + ')';
    g.lineWidth = range(0.3, 1.2);
    const x = rand() * 512;
    const y = rand() * 256;
    const sz = range(8, 99);
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + sz * 0.3, y + 0.8, x + sz * 0.7, y - 1.2, x + sz, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const grainTexture = makeGrain();

function masonry(type: 'brick' | 'tile' | 'stone'): THREE.CanvasTexture {
  const { canvas, g } = createCanvas(512, 512);
  const [w, h] = type === 'brick' ? [128, 32] : type === 'tile' ? [32, 32] : [256, 128];
  g.fillStyle = type === 'brick' ? '#bdb8ac' : '#a6a396';
  g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 512 / h; j++)
    for (let i = -1; i < 512 / w; i++) {
      const x = i * w + (type !== 'tile' && j % 2 ? w / 2 : 0);
      const y = j * h;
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
    im.data[i] = (im.data[i] ?? 0) + n;
    im.data[i + 1] = (im.data[i + 1] ?? 0) + n;
    im.data[i + 2] = (im.data[i + 2] ?? 0) + n;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const masonryTex = { brick: masonry('brick'), tile: masonry('tile'), stone: masonry('stone') };

const { canvas: contactCanvas, g: cg } = createCanvas(64, 64);
const grad = cg.createRadialGradient(32, 32, 0, 32, 32, 32);
grad.addColorStop(0, 'rgba(30,23,18,.48)');
grad.addColorStop(0.5, 'rgba(30,23,18,.30)');
grad.addColorStop(1, 'rgba(30,23,18,0)');
cg.fillStyle = grad;
cg.fillRect(0, 0, 64, 64);

export const surface: SurfaceMaterials = {
  matte: new THREE.MeshStandardMaterial({ roughness: 0.78 }),
  metal: new THREE.MeshStandardMaterial({ roughness: 0.37, metalness: 0.46 }),
  lit: new THREE.MeshBasicMaterial(),
  leaf: new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
  canopy: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }),
  foliage: new THREE.MeshLambertMaterial({ map: leafTexture(), alphaTest: 0.34, side: THREE.DoubleSide }),
  contact: new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(contactCanvas),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  }),
  wood: new THREE.MeshStandardMaterial({ roughness: 0.61 }),
  brick: new THREE.MeshStandardMaterial({ roughness: 0.81 }),
  tile: new THREE.MeshStandardMaterial({ roughness: 0.34 }),
  stone: new THREE.MeshStandardMaterial({ roughness: 0.81 }),
};

// Warm spill from shop windows and subtle variation in plaster, timber and metal.
const patched: ReadonlyArray<[THREE.MeshStandardMaterial, 'wood' | 'brick' | 'tile' | 'stone' | null]> = [
  [surface.matte, null],
  [surface.metal, null],
  [surface.leaf, null],
  [surface.wood, 'wood'],
  [surface.brick, 'brick'],
  [surface.tile, 'tile'],
  [surface.stone, 'stone'],
];

for (const [material, stone] of patched) {
  const wood = stone === 'wood';
  const hasMasonry = stone === 'brick' || stone === 'tile' || stone === 'stone';
  material.customProgramCacheKey = () => stone ?? 'facade';
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uShopNight = nightAmount;
    sh.uniforms.uGrain = { value: grainTexture };
    sh.uniforms.uMasonry = { value: hasMasonry ? masonryTex[stone] : grainTexture };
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
 ${hasMasonry ? 'vec3 face=abs(normalize(cross(dFdx(vFacade),dFdy(vFacade))));vec2 mUV=face.y>.68?vFacade.xz:vec2(face.x>face.z?vFacade.z:vFacade.x,vFacade.y);diffuseColor.rgb*=pow(texture2D(uMasonry,mUV/2.8).rgb,vec3(1.20));' : ''}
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
