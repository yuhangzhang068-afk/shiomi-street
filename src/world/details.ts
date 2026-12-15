// 立面细节：屋顶造型、空调外机、咖啡店陈设与店前装饰。
import type { Shop } from '../core/types';
import { box, cyl, form, graphic, panel, pick, rod, sign } from './kit';

export const fixtures: Array<[x: number, y: number, z: number]> = [];

const dark = '#414a49';
const oak = '#ae784d';
const brass = '#be9967';

function menu(): ReturnType<typeof graphic> {
  return graphic('handpainted-menu', 360, 396, (g, w, h) => {
    g.fillStyle = '#35423c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c7b694';
    g.lineWidth = 2;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.textAlign = 'center';
    g.fillStyle = '#f1dabb';
    g.font = 'italic 41px Georgia';
    g.fillText('Coffee Menu', w / 2, 67);
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(176, 115, 46, 9, 0, 0, 7);
    g.moveTo(130, 115);
    g.bezierCurveTo(130, 171, 218, 176, 222, 115);
    g.moveTo(224, 121);
    g.bezierCurveTo(256, 111, 255, 153, 218, 147);
    g.moveTo(115, 166);
    g.quadraticCurveTo(178, 188, 245, 164);
    g.stroke();
    for (const [i, item] of ['Espresso', 'Long Black', 'Caffè Latte', 'Hand Drip'].entries()) {
      const y = 217 + i * 38;
      g.fillStyle = '#e6d1b3';
      g.font = '23px Georgia';
      g.textAlign = 'left';
      g.fillText(item, 33, y);
      g.textAlign = 'right';
      g.fillText(['18', '22', '26', '32'][i]!, 325, y);
    }
    g.font = '12px Arial';
    g.textAlign = 'center';
    g.fillText('FRESHLY ROASTED  •  SHIOMI', 180, 373);
  });
}

function aircon(x: number, y: number, z: number): void {
  box(x, y, z, 0.92, 0.52, 0.32, '#a8aaa0');
  box(x, y + 0.3, z, 0.98, 0.065, 0.4, '#9b9c93');
  const fan = graphic('aircon-fan', 144, 80, (g) => {
    g.fillStyle = '#b2b3a6';
    g.fillRect(0, 0, 144, 80);
    g.fillStyle = '#626d6a';
    g.beginPath();
    g.arc(42, 41, 31, 0, 7);
    g.fill();
    g.strokeStyle = '#a7aa9c';
    g.lineWidth = 2;
    for (let j = 3; j < 31; j += 4) {
      g.beginPath();
      g.arc(42, 41, j, 0, 7);
      g.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.beginPath();
      g.moveTo(42, 41);
      g.lineTo(42 + Math.cos(a) * 31, 41 + Math.sin(a) * 31);
      g.stroke();
    }
    for (let k = 0; k < 8; k++) {
      g.fillStyle = '#858e86';
      g.fillRect(95, 25 + k * 4, 32, 2);
    }
    g.fillStyle = '#63827e';
    g.fillRect(95, 9, 27, 6);
  });
  panel(x, y, z + 0.164, 0.88, 0.48, fan);
  rod([x + 0.37, y - 0.21, z], [x + 0.37, y - 0.55, z], 0.027, '#aca696');
}

function roofDetails(s: Shop, w: number, base: number, roof: number): void {
  if (s.style === 'gable') {
    for (const k of [-1, 1]) {
      box(0, roof + 0.66, -3.4 + k * 1.96, w + 0.66, 0.19, 4.19, '#59636a', 'metal', k * 0.29);
      for (let j = -w * 0.51; j < w * 0.53; j += 0.62)
        box(j, roof + 0.76, -3.4 + k * 1.96, 0.034, 0.07, 4.2, '#777773', 'metal', k * 0.29);
    }
    box(0, roof + 1.32, -3.4, w + 0.7, 0.15, 0.23, dark);
  } else if (s.style === 'curve') {
    const x = -w * 0.32;
    for (const h of [base + 0.19, roof - 0.35, roof + 0.06]) {
      form('round', x, h, 0.09, 3.1, 0.18, 1.24, '#beb8a2');
      box(x + 2.4, h, 0.04, 4.8, 0.18, 1.32, '#beb8a2');
    }
    for (let j = -1; j <= 1; j++) box(x + j * 0.23, (base + roof) / 2, 0.2, 0.085, roof - base, 0.35, brass);
  } else if (s.style === 'terrace') {
    for (const k of [-1, 1]) box(k * w * 0.35, roof + 1.04, -1.6, 0.14, 1.95, 0.14, dark);
    for (let j = -w * 0.39; j < w * 0.39; j += 0.4) box(j, roof + 2.03, -2, 0.12, 0.12, 2.6, oak);
    box(0, roof + 1.91, -1.1, w * 0.82, 0.13, 0.12, oak);
  } else if (s.style === 'ribbon') {
    for (let k = 0; k < s.floors; k++) box(0, base + k * 2.86 + 2.39, 0.03, w - 0.3, 0.14, 0.57, '#c7c6b4', 'metal');
  } else if (s.style === 'timber') {
    for (let k = 0; k < 2; k++) {
      const x = -w * 0.32 + k * w * 0.64;
      for (let j = -3; j <= 3; j++) box(x + j * 0.17, base + 2.6, 0.15, 0.075, 4.94, 0.2, '#83553d');
    }
  } else if (s.style === 'arcade') {
    for (let k = -w * 0.36; k <= w * 0.38; k += w * 0.24) {
      const r = 1.1;
      for (let j = 0; j < 17; j++) {
        const t = (j * Math.PI) / 16;
        box(k + Math.cos(t) * r, 2.64 + Math.sin(t) * r, 0.28, 0.25, 0.2, 0.37, '#c4b098', 'matte', 0, 0, t);
      }
      for (const side of [-1, 1]) box(k + side * r, 1.44, 0.28, 0.21, 2.47, 0.36, '#c9b69e');
    }
  }
  if (s.i % 3 !== 1) {
    aircon(w * 0.35, base + 0.42, 0.28);
    if (s.floors > 2) aircon(-w * 0.22, base + 3.32, 0.28);
  }
  // Copings and individual facade joints break down the structural mass.
  for (let k = 0; k < s.floors; k++) box(0, base + k * 2.86 + 0.14, -0.05, w - 0.12, 0.038, 0.13, '#827d74');
}

function cafe(s: Shop, w: number): void {
  const x = w * 0.17;
  const back = -5.49;
  box(x - 0.55, 1.51, back + 1.36, 1.34, 0.43, 0.47, '#687b77', 'metal');
  box(x - 0.55, 1.78, back + 1.36, 1.4, 0.1, 0.54, '#b1aaa0', 'metal');
  for (let i = 0; i < 3; i++) {
    const dx = x - 1 + i * 0.42;
    cyl(dx, 1.52, back + 1.61, 0.112, 0.09, 0.112, '#394444', 'metal', Math.PI / 2);
    rod([dx, 1.48, back + 1.61], [dx + 0.12, 1.47, back + 1.77], 0.022, dark);
    cyl(dx, 1.37, back + 1.7, 0.12, 0.14, 0.12, '#e5ddc8');
  }
  cyl(x + 0.5, 1.52, back + 1.36, 0.28, 0.45, 0.28, '#59625c');
  form('pot', x + 0.5, 1.88, back + 1.36, 0.37, 0.34, 0.37, '#6c5442');
  for (let j = 0; j < 2; j++) {
    const y = 1.8 + j * 0.54;
    box(-2.1, y, back + 0.15, 3.45, 0.075, 0.46, oak);
    for (let i = 0; i < 7; i++) {
      const xx = -3.4 + i * 0.43;
      form('pot', xx, y + 0.21, back + 0.18, 0.27, 0.34, 0.21, pick(['#a88660', '#9c7459', '#b69870']));
      box(xx, y + 0.21, back + 0.29, 0.14, 0.1, 0.012, '#d9c49c');
    }
  }
  const menuArt = menu();
  panel(-0.08, 2.52, back + 0.14, 1.14, 1.25, menuArt);
  for (let j = 0; j < 3; j++) {
    const xx = w * 0.15 + (j - 1) * 1.35;
    rod([xx, 3.67, -4.3], [xx, 3.14, -4.3], 0.02, dark);
    form('shade', xx, 3.04, -4.3, 0.43, 0.22, 0.43, '#996d48', 'metal');
    cyl(xx, 2.92, -4.3, 0.37, 0.025, 0.37, '#ffdd9b', 'lit');
  }
  // Side wall wainscoting.
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.26);
    box(x, 0.79, -2.7, 0.07, 1.18, 5.25, '#ae784d');
    box(x - side * 0.04, 1.39, -2.7, 0.1, 0.065, 5.3, brass);
    for (let k = -5; k < -0.3; k += 0.38) box(x - side * 0.05, 0.8, k, 0.043, 1.03, 0.034, '#83553d');
  }
  panel(s.door + 1.58, 0.82, 1.083, 0.72, 1.02, menuArt, 0, -0.12);
  // Steel footrest, saucers, curved handles, napkin tins.
  for (const [tx, tz] of [
    [s.door - 1.8, -2.25],
    [w * 0.31, -1.65],
    [w * 0.24, 2.02],
    [w * 0.02, 2.03],
  ] as const) {
    cyl(tx + 0.23, 0.978, tz, 0.245, 0.026, 0.245, '#e4d4b4');
    form('wheel', tx + 0.31, 1.055, tz, 0.115, 0.115, 0.115, '#e4d4b4');
    box(tx + 0.15, 0.978, tz - 0.24, 0.22, 0.024, 0.13, '#c5ad8b');
  }
}

export function details(s: Shop, w: number, base: number): void {
  roofDetails(s, w, base, base + s.floors * 2.86);
  if (s.kind === 'cafe') cafe(s, w);
  const depth = s.enter ? 5.7 : 2.75;
  for (let k = -s.width * 0.34; k < s.width * 0.5; k += s.width * 0.32)
    fixtures.push([s.side * (s.front + depth * 0.51), 2.85, s.center + s.side * k]);
  if (s.kind === 'noodle' || s.kind === 'bar') {
    const tex = sign(s.short, '', '#9d4b3d', '#fff0c9', 0);
    for (let i = 0; i < 5; i++) {
      const x = s.door - 1.17 + i * 0.56;
      box(x, 2.73, 0.22, 0.54, 0.83, 0.047, '#954a3e');
      if (i === 2) panel(x, 2.75, 0.249, 0.53, 0.42, tex);
    }
  } else if (s.kind === 'cinema') {
    for (let i = 0; i < 32; i++)
      form('ball', -w * 0.38 + (i * w * 0.76) / 31, 3.58, 0.86, 0.085, 0.085, 0.085, '#ffdda4', 'lit');
  } else if (s.kind === 'bread') {
    for (let k = 0; k < 8; k++) {
      const x = -w * 0.36 + k * 0.65;
      form('ball', x, 1.15, -0.68, 0.48, 0.3, 0.3, '#c28c53', 'matte', 0, 0.2 * k);
      box(x, 1.02, -0.7, 0.57, 0.06, 0.4, oak);
    }
  }
  if (s.kind === 'market') {
    const brand = sign('潮 汐', 'USHIO MART', '#2f7169', '#fff1bf', 2);
    box(w * 0.33, 2.17, 0.07, 0.69, 0.43, 0.05, '#2f7169');
    panel(w * 0.33, 2.17, 0.102, 0.66, 0.4, brand);
  }
}
