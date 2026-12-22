// F3 汐见观景台：古堡南广场东侧步上统一高程木质挑台，配低栏杆、花架、长椅、石灯笼与路标。
import * as THREE from 'three';
import { VISTA_DECK, VISTA_RAMP, vistaDeckElevation } from '../core/chunks';
import { toonMaterial } from './toonStyle';

export interface VistaDeck {
  group: THREE.Group;
  update(time: number): void;
}

function plankTexture(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a6e4c';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,226,188,0.1)' : 'rgba(54,32,26,0.14)';
    g.fillRect(0, i * 32, S, 30);
    g.fillStyle = 'rgba(42,26,24,0.45)';
    g.fillRect(0, i * 32 + 30, S, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.anisotropy = 8;
  return t;
}

function signTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3b2e33';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#e8c897';
  g.lineWidth = 4;
  g.strokeRect(6, 6, 244, 84);
  g.fillStyle = '#fff0d4';
  g.font = 'bold 34px "Noto Sans SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('观景台 ↗', 128, 49);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function box(
  g: THREE.Group,
  m: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
}

export function buildVistaDeck(): VistaDeck {
  const group = new THREE.Group();
  group.name = 'f3-vista-deck';
  const wood = toonMaterial({ name: 'vista_wood', map: plankTexture(), color: 0xffffff, role: 'wood' });
  const beam = toonMaterial({ name: 'vista_timber', color: '#6b4738', role: 'wood' });
  const stone = toonMaterial({ name: 'vista_stone', color: '#9c96ad', role: 'stone' });
  const rail = toonMaterial({ name: 'vista_rail', color: '#393d5a', role: 'paint' });
  const glow = new THREE.MeshBasicMaterial({ color: '#ffbf70', toneMapped: false });
  const Y = VISTA_DECK.y;

  // 1. 缓坡栈道（x=1.5..10.2）
  const rx0 = VISTA_RAMP.xMin + 0.5;
  const rx1 = VISTA_RAMP.xMax;
  const rz = (VISTA_RAMP.zMin + VISTA_RAMP.zMax) / 2;
  const rd = VISTA_RAMP.zMax - VISTA_RAMP.zMin + 0.4;
  for (let i = 0; i < 12; i++) {
    const x = rx0 + ((i + 0.5) / 12) * (rx1 - rx0);
    const y = vistaDeckElevation(x, rz);
    box(group, wood, (rx1 - rx0) / 12 + 0.08, 0.34, rd, x, y - 0.17, rz);
    if (i % 4 === 2) box(group, stone, 0.7, y - 7.5, rd - 0.6, x, (y + 7.5) / 2 - 0.3, rz);
  }
  // 2. 统一高程观景挑台（无错层台阶 Z-fighting，石砌墩柱入山体）
  const dw = VISTA_DECK.xMax - VISTA_DECK.xMin + 0.4;
  const dd = VISTA_DECK.zMax - VISTA_DECK.zMin + 0.4;
  const dcx = (VISTA_DECK.xMin + VISTA_DECK.xMax) / 2;
  const dcz = (VISTA_DECK.zMin + VISTA_DECK.zMax) / 2;
  box(group, wood, dw, 0.44, dd, dcx, Y - 0.22, dcz);
  box(group, stone, dw + 0.45, 0.52, dd + 0.45, dcx, Y - 0.7, dcz);
  for (const px of [12.0, 18.0, 24.4]) {
    for (const pz of [-260.4, -247.8]) box(group, stone, 1.35, 16.5, 1.35, px, Y - 9.0, pz);
  }
  // 3. 低矮观景栏杆（腰高 1.0 m，四周收口不挡视野）
  const rLine = (x1: number, z1: number, x2: number, z2: number): void => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    for (const [h, dy] of [
      [0.08, 0.96],
      [0.05, 0.48],
    ] as const) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, len), rail);
      b.position.set((x1 + x2) / 2, Y + dy, (z1 + z2) / 2);
      b.rotation.y = ang;
      group.add(b);
    }
    const posts = Math.max(2, Math.round(len / 2.6));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      box(group, rail, 0.12, 1.0, 0.12, x1 + (x2 - x1) * t, Y + 0.5, z1 + (z2 - z1) * t);
    }
  };
  rLine(10.0, -261.6, 25.8, -261.6);
  rLine(10.0, -246.4, 25.8, -246.4);
  rLine(25.8, -261.6, 25.8, -246.4);
  rLine(10.0, -261.6, 10.0, -259.4);
  rLine(10.0, -254.6, 10.0, -246.4);
  // 4. 北角木构花架、双长椅、四角石灯笼与入口指引牌
  for (const px of [11.2, 15.6])
    for (const pz of [-260.8, -257.4]) box(group, beam, 0.24, 3.15, 0.24, px, Y + 1.57, pz);
  for (let i = 0; i < 6; i++) box(group, beam, 5.2, 0.16, 0.14, 13.4, Y + 3.22, -260.8 + i * 0.68);
  for (const [bx, bz] of [
    [13.4, -259.8],
    [14.0, -248.0],
  ] as const) {
    box(group, beam, 2.2, 0.12, 0.55, bx, Y + 0.48, bz);
    box(group, rail, 0.14, 0.45, 0.48, bx - 0.8, Y + 0.22, bz);
    box(group, rail, 0.14, 0.45, 0.48, bx + 0.8, Y + 0.22, bz);
  }
  for (const [lx, lz] of [
    [10.8, -259.8],
    [10.8, -254.2],
    [25.0, -259.8],
    [25.0, -248.2],
  ] as const) {
    box(group, stone, 0.46, 0.9, 0.46, lx, Y + 0.45, lz);
    box(group, glow, 0.34, 0.38, 0.34, lx, Y + 1.08, lz);
    box(group, stone, 0.64, 0.14, 0.64, lx, Y + 1.34, lz);
  }
  box(group, beam, 0.14, 1.9, 0.14, 3.0, 15.85, -256.8);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.42, 0.08),
    new THREE.MeshBasicMaterial({ map: signTexture() })
  );
  signMesh.position.set(3.0, 16.55, -256.75);
  signMesh.rotation.y = -0.35;
  group.add(signMesh);

  return { group, update: () => {} };
}
