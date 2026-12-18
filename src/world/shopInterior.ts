// 店铺室内陈设：家具、货架、海报与各类业态的陈列。
import type { Shop } from '../core/types';
import { block, box, cyl, form, graphic, panel, pick, range, rand, rod, sign } from './kit';

const steel = '#394447';
const oak = '#ae784d';
const brass = '#c09c66';
const cream = '#eddaa8';
const packets = ['#ba5c36', '#efe0aa', '#f1b34b', '#668b7a', '#4a798c', '#b74e47', '#e2c9a4'];
export const bookColors = ['#78514b', '#6a9290', '#46596c', '#d6bfa1', '#b97c52', '#65725b', '#b69b83'];

export function plant(x: number, z: number, size = 1, flowers = false, y = 0): void {
  form('pot', x, y + 0.25 * size, z, 0.64 * size, 0.5 * size, 0.64 * size, pick(['#a47556', '#847565', '#5d6b66']));
  cyl(x, y + 0.49 * size, z, 0.55 * size, 0.035, 0.55 * size, '#4d4231');
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    const r = range(0.08, 0.33) * size;
    const dx = Math.cos(angle) * r;
    const dz = Math.sin(angle) * r;
    const top = y + range(0.85, 1.3) * size;
    rod([x, y + 0.45 * size, z], [x + dx, top, z + dz], 0.013 * size, '#556347');
    form(
      'leaf',
      x + dx,
      top - 0.08 * size,
      z + dz,
      0.24 * size,
      0.49 * size,
      0.18 * size,
      pick(['#48614a', '#668052', '#82925e']),
      'leaf',
      dz,
      angle,
      -dx
    );
    if (flowers)
      for (let j = 0; j < 3; j++)
        form(
          'ball',
          x + dx + 0.06 * j,
          top + 0.035 * j,
          z + dz,
          0.14 * size,
          0.12 * size,
          0.14 * size,
          pick(['#e7ac97', '#e0be68', '#d5a3bb', '#e5d5b6'])
        );
  }
}

function stool(x: number, z: number, y = 0.55): void {
  cyl(x, y, z, 0.48, 0.09, 0.48, oak);
  for (const dx of [-0.14, 0.14])
    for (const dz of [-0.14, 0.14]) rod([x + dx * 1.35, 0.04, z + dz * 1.35], [x + dx, y, z + dz], 0.025, steel);
}

export function table(x: number, z: number): void {
  form('round', x, 0.91, z, 1.24, 0.09, 1.24, oak);
  cyl(x, 0.46, z, 0.09, 0.88, 0.09, steel);
  cyl(x, 0.07, z, 0.64, 0.09, 0.64, steel);
  cyl(x + 0.23, 1.03, z, 0.14, 0.17, 0.14, '#eee1be');
  cyl(x + 0.23, 1.12, z, 0.11, 0.006, 0.11, '#5c3e2c');
  form('pot', x - 0.22, 1.06, z + 0.12, 0.16, 0.2, 0.16, '#a48262');
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4;
    rod(
      [x - 0.22, 1.15, z + 0.12],
      [x - 0.22 + Math.cos(a) * 0.09, 1.36 + j * 0.013, z + 0.12 + Math.sin(a) * 0.08],
      0.005,
      '#586a47'
    );
    form(
      'card',
      x - 0.22 + Math.cos(a) * 0.07,
      1.31 + j * 0.012,
      z + 0.12 + Math.sin(a) * 0.06,
      0.17,
      0.27,
      1,
      '#889957',
      'foliage',
      0.42,
      a,
      0.38
    );
  }
  stool(x - 0.89, z + 0.05);
  stool(x + 0.78, z - 0.3);
  block(x, z, 2.3, 1.05);
}

function productShelf(x: number, z: number, width: number, kind: string, rows = 4): void {
  box(x, 1.2, z - 0.21, width, 2.4, 0.08, '#715745');
  for (let j = 0; j < rows; j++) {
    const y = 0.32 + j * 0.54;
    box(x, y, z, width, 0.075, 0.52, oak);
    const step = kind === 'books' ? 0.17 : 0.29;
    for (let k = -width / 2 + 0.16; k < width / 2 - 0.1; k += step) {
      const h = range(0.24, 0.43);
      const color = pick(kind === 'books' ? bookColors : packets);
      if (kind === 'books') {
        box(x + k, y + h / 2 + 0.05, z + 0.08, range(0.12, 0.16), h, 0.27, color);
        if (rand() > 0.54) box(x + k, y + 0.15, z + 0.224, 0.072, 0.023, 0.005, cream);
      } else if (kind === 'market' || kind === 'tea' || kind === 'soda') {
        cyl(x + k, y + 0.19, z + 0.03, 0.14, 0.31, 0.14, color);
        cyl(x + k, y + 0.36, z + 0.03, 0.09, 0.045, 0.09, cream);
        box(x + k, y + 0.2, z + 0.103, 0.08, 0.08, 0.008, cream);
      } else if (kind === 'ceramic' || kind === 'cafe') {
        form('pot', x + k, y + 0.15, z, 0.22, 0.22, 0.22, pick([cream, '#788c81', '#ac795e']));
      } else box(x + k, y + h / 2 + 0.05, z, 0.19, h, 0.25, color);
    }
  }
  block(x, z, width, 0.55);
}

function poster(x: number, y: number, z: number, theme: string, i: number, w = 0.86, h = 1.24): void {
  const colors = [
    ['#ecd0a5', '#b25b40', '#2d5663'],
    ['#c4d6c4', '#426a66', '#ce734e'],
    ['#efbb91', '#334d60', '#b05243'],
    ['#cfc5ab', '#625979', '#c57f54'],
  ][i % 4]!;
  const tex = graphic('poster' + theme + i, 192, 270, (g, W, H) => {
    g.fillStyle = colors[0];
    g.fillRect(0, 0, W, H);
    g.fillStyle = colors[1];
    g.font = 'bold 13px Arial';
    g.fillText('SHIOMI   /   EDITIONS', 12, 22);
    g.fillRect(12, 31, 168, 2);
    g.beginPath();
    g.arc(107, 103, 50, 0, 7);
    g.fill();
    g.fillStyle = colors[2];
    for (let k = 0; k < 8; k++) {
      g.beginPath();
      g.moveTo(12, 159 + k * 5);
      g.bezierCurveTo(60, 82 + k * 5, 110, 204 + k * 5, 181, 122 + k * 5);
      g.lineTo(181, 128 + k * 5);
      g.bezierCurveTo(110, 210 + k * 5, 60, 88 + k * 5, 12, 165 + k * 5);
      g.fill();
    }
    g.font = 'bold 32px Georgia';
    g.fillText(theme, 12, 235, 169);
    g.font = '10px Arial';
    g.fillText('LOCAL COLLECTION   •   VOL. 0' + (i + 1), 12, 253);
  });
  box(x, y, z, w + 0.055, h + 0.055, 0.06, brass);
  panel(x, y, z + 0.034, w, h, tex);
}

export function stockInterior(s: Shop): void {
  const { width: w, kind, door } = s;
  const deep = s.enter ? 5.7 : 2.75;
  const back = -deep + 0.21;
  const wall = pick(['#c49c76', '#bb9874', '#c6aa89']);
  box(0, 2, -deep, w, 4, 0.18, wall);
  box(0, 0.105, -deep / 2, w, 0.15, deep, '#af8b69');
  box(0, 3.8, -deep / 2, w, 0.22, deep, '#9b8168');
  for (const side of [-1, 1]) {
    box(side * (w / 2 - 0.13), 2, -deep / 2, 0.22, 4, deep, wall);
    block(side * (w / 2 - 0.13), -deep / 2, 0.22, deep);
  }
  block(0, -deep, w, 0.2);
  for (let k = -w / 2 + 0.28; k < w / 2; k += 0.68) box(k, 0.187, -deep / 2, 0.015, 0.005, deep, '#897358');
  for (let k = -w * 0.34; k < w * 0.5; k += w * 0.32) {
    cyl(k, 3.45, -deep * 0.51, 0.025, 0.64, 0.025, steel);
    form('shade', k, 3.09, -deep * 0.51, 0.8, 0.36, 0.8, '#665449');
    cyl(k, 2.9, -deep * 0.51, 0.67, 0.035, 0.67, '#ffdf9b', 'lit');
  }
  const x = w * 0.17;
  if (kind === 'cafe' || kind === 'noodle' || kind === 'bar' || kind === 'bread' || kind === 'tea' || kind === 'soda') {
    box(x, 0.71, back + 1.09, w * 0.47, 1.05, 0.85, '#83553d');
    box(x, 1.26, back + 1.09, w * 0.49, 0.12, 1.03, '#d0ab80');
    block(x, back + 1.09, w * 0.49, 1);
    for (let k = x - w * 0.23; k < x + w * 0.23; k += 0.23) box(k, 0.71, back + 1.53, 0.044, 0.94, 0.028, '#bd8a5c');
    panel(
      x,
      2.55,
      back + 0.03,
      w * 0.37,
      0.89,
      sign(s.en, 'ESPRESSO    /    POUR OVER    /    SPECIALS', '#3c453a', '#e4c99c', 1)
    );
    box(x + 0.7, 1.56, back + 1.14, 0.8, 0.47, 0.54, '#8b9790', 'metal');
    cyl(x - 0.15, 1.66, back + 1.14, 0.29, 0.7, 0.29, '#66594e');
    for (let i = 0; i < 5; i++) cyl(x - 1.7 + i * 0.26, 1.43, back + 1.21, 0.14, 0.19, 0.14, cream);
    if (s.enter) {
      if (kind === 'cafe') {
        table(door - 1.8, -2.25);
        table(w * 0.31, -1.65);
        productShelf(-w * 0.36, back, 2.3, 'cafe', 3);
      } else {
        table(door - 1.8, -2.25);
        productShelf(-w * 0.36, back, 2.3, kind, 3);
      }
    } else {
      stool(-1, -0.86);
      stool(0.2, -0.86);
      stool(1.4, -0.86);
    }
  } else if (kind === 'books' || kind === 'market') {
    for (let k = -w / 2 + 1.7; k < w / 2 - 1; k += 3.1) productShelf(k, back + 0.12, 2.9, kind);
    productShelf(x, -2.49, w * 0.31, kind, 3);
    box(-w * 0.35, 0.72, -3.5, 2.25, 1.1, 0.88, oak);
    block(-w * 0.35, -3.5, 2.25, 0.88);
    box(-w * 0.35, 1.49, -3.51, 0.53, 0.34, 0.16, steel);
  } else if (kind === 'flower') {
    for (let k = 0; k < 13; k++)
      plant(-w * 0.4 + (k % 7) * 1.55, back + 0.66 + Math.floor(k / 7) * 1.32, range(0.8, 1.45), true);
    box(w * 0.26, 0.68, -2.56, 3, 1, 0.85, oak);
    block(w * 0.26, -2.56, 3, 0.85);
    plant(w * 0.25, -2.56, 0.65, true, 1.19);
  } else if (kind === 'wear') {
    for (let k = -w * 0.34; k < w * 0.4; k += 3.4) {
      rod([k - 1, 2.29, -1.5], [k + 1, 2.29, -1.5], 0.028, brass);
      for (let j = 0; j < 6; j++) {
        const a = k - 0.85 + j * 0.32;
        const c = pick(bookColors);
        rod([a, 2.29, -1.5], [a, 2.07, -1.5], 0.014, brass);
        form('pot', a, 1.6, -1.5, 0.3, 0.96, 0.55, c);
        box(a, 1.89, -1.29, 0.28, 0.28, 0.33, c, 'matte', -0.45);
      }
    }
  } else if (kind === 'arcade') {
    for (let k = -w * 0.38; k < w * 0.4; k += 1.43) {
      if (s.enter && Math.abs(k - door) < 1.15) continue;
      box(k, 0.75, -1.5, 0.95, 1.3, 0.85, '#393e52');
      box(k, 1.66, -1.64, 0.94, 0.85, 0.62, '#564e69');
      panel(k, 1.69, -1.32, 0.74, 0.56, sign('▶', 'INSERT COIN', '#293858', '#a9e3c4', 2));
      block(k, -1.5, 0.98, 0.9);
    }
    if (s.enter) for (let k = -w * 0.32; k < w * 0.35; k += 3.5) productShelf(k, back + 0.2, 2.65, kind, 3);
  } else if (kind === 'record') {
    for (let k = -w * 0.37; k < w * 0.39; k += 1.6) {
      if (s.enter && Math.abs(k - door) < 1.25) continue;
      box(k, 0.8, -1.27, 1.4, 0.78, 0.85, oak);
      for (let j = 0; j < 3; j++) poster(k - 0.45 + j * 0.45, 1.32, -1.1, 'LP', j, 0.4, 0.4);
      block(k, -1.27, 1.42, 0.88);
    }
    if (s.enter) for (let k = -w * 0.32; k < w * 0.35; k += 3.5) productShelf(k, back + 0.2, 2.65, kind, 3);
  } else {
    for (let k = -w * 0.32; k < w * 0.35; k += 3.5) productShelf(k, back + 0.2, 2.65, kind, 3);
  }
  for (let j = 0; j < 2; j++) poster(-w * 0.39 + j, 2.35, back + 0.07, s.short, (s.i + j) % 4, 0.82, 1.1);
}
