import { basis, box, cyl, form, rod, block, graphic, panel, sign, range, pick, rand } from './kit.js';
import { details } from './details.js';
import { addGlass } from './surfaces.js';
import { shops } from './catalog.js';
const steel = '#394447',
  oak = '#ae784d',
  brass = '#c09c66',
  cream = '#eddaa8';
const packets = ['#ba5c36', '#efe0aa', '#f1b34b', '#668b7a', '#4a798c', '#b74e47', '#e2c9a4'];
const bookColors = ['#78514b', '#6a9290', '#46596c', '#d6bfa1', '#b97c52', '#65725b', '#b69b83'];
export function plant(x, z, size = 1, flowers = false, y = 0) {
  form(
    'pot',
    x,
    y + 0.25 * size,
    z,
    0.64 * size,
    0.5 * size,
    0.64 * size,
    pick(['#a47556', '#847565', '#5d6b66'])
  );
  cyl(x, y + 0.49 * size, z, 0.55 * size, 0.035, 0.55 * size, '#4d4231');
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4,
      r = range(0.08, 0.33) * size,
      dx = Math.cos(angle) * r,
      dz = Math.sin(angle) * r,
      top = y + range(0.85, 1.3) * size;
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
function stool(x, z, y = 0.55) {
  cyl(x, y, z, 0.48, 0.09, 0.48, oak);
  for (const dx of [-0.14, 0.14])
    for (const dz of [-0.14, 0.14])
      rod([x + dx * 1.35, 0.04, z + dz * 1.35], [x + dx, y, z + dz], 0.025, steel);
}
function table(x, z) {
  form('round', x, 0.91, z, 1.24, 0.09, 1.24, oak);
  cyl(x, 0.46, z, 0.09, 0.88, 0.09, steel);
  cyl(x, 0.07, z, 0.64, 0.09, 0.64, steel);
  cyl(x + 0.23, 1.03, z, 0.14, 0.17, 0.14, '#eee1be');
  cyl(x + 0.23, 1.12, z, 0.11, 0.006, 0.11, '#5c3e2c');
  form('pot', x - 0.22, 1.06, z + 0.12, 0.16, 0.2, 0.16, '#a48262');
  for (let j = 0; j < 6; j++) {
    let a = j * 2.4;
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
function productShelf(x, z, width, kind, rows = 4) {
  box(x, 1.2, z - 0.21, width, 2.4, 0.08, '#715745');
  for (let j = 0; j < rows; j++) {
    const y = 0.32 + j * 0.54;
    box(x, y, z, width, 0.075, 0.52, oak);
    let step = kind === 'books' ? 0.17 : 0.29;
    for (let k = -width / 2 + 0.16; k < width / 2 - 0.1; k += step) {
      const h = range(0.24, 0.43),
        color = pick(kind === 'books' ? bookColors : packets);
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
function poster(x, y, z, theme, i, w = 0.86, h = 1.24) {
  const colors = [
    ['#ecd0a5', '#b25b40', '#2d5663'],
    ['#c4d6c4', '#426a66', '#ce734e'],
    ['#efbb91', '#334d60', '#b05243'],
    ['#cfc5ab', '#625979', '#c57f54'],
  ][i % 4];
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
function stockInterior(s) {
  const { width: w, kind, door } = s,
    deep = s.enter ? 5.7 : 2.75,
    back = -deep + 0.21;
  const wall = pick(['#c49c76', '#bb9874', '#c6aa89']);
  box(0, 2, -deep, w, 4, 0.18, wall);
  box(0, 0.105, -deep / 2, w, 0.15, deep, '#af8b69');
  box(0, 3.8, -deep / 2, w, 0.22, deep, '#9b8168');
  for (const side of [-1, 1]) {
    box(side * (w / 2 - 0.13), 2, -deep / 2, 0.22, 4, deep, wall);
    block(side * (w / 2 - 0.13), -deep / 2, 0.22, deep);
  }
  block(0, -deep, w, 0.2);
  for (let k = -w / 2 + 0.28; k < w / 2; k += 0.68)
    box(k, 0.187, -deep / 2, 0.015, 0.005, deep, '#897358');
  for (let k = -w * 0.34; k < w * 0.5; k += w * 0.32) {
    cyl(k, 3.45, -deep * 0.51, 0.025, 0.64, 0.025, steel);
    form('shade', k, 3.09, -deep * 0.51, 0.8, 0.36, 0.8, '#665449');
    cyl(k, 2.9, -deep * 0.51, 0.67, 0.035, 0.67, '#ffdf9b', 'lit');
  }
  const x = w * 0.17;
  if (
    kind === 'cafe' ||
    kind === 'noodle' ||
    kind === 'bar' ||
    kind === 'bread' ||
    kind === 'tea' ||
    kind === 'soda'
  ) {
    box(x, 0.71, back + 1.09, w * 0.47, 1.05, 0.85, '#83553d');
    box(x, 1.26, back + 1.09, w * 0.49, 0.12, 1.03, '#d0ab80');
    block(x, back + 1.09, w * 0.49, 1);
    for (let k = x - w * 0.23; k < x + w * 0.23; k += 0.23)
      box(k, 0.71, back + 1.53, 0.044, 0.94, 0.028, '#bd8a5c');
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
      table(door - 1.8, -2.25);
      table(w * 0.31, -1.65);
      productShelf(-w * 0.36, back, 2.3, 'cafe', 3);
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
        let a = k - 0.85 + j * 0.32,
          c = pick(bookColors);
        rod([a, 2.29, -1.5], [a, 2.07, -1.5], 0.014, brass);
        form('pot', a, 1.6, -1.5, 0.3, 0.96, 0.55, c);
        box(a, 1.89, -1.29, 0.28, 0.28, 0.33, c, 'matte', -0.45);
      }
    }
  } else if (kind === 'arcade') {
    for (let k = -w * 0.38; k < w * 0.4; k += 1.43) {
      box(k, 0.75, -1.5, 0.95, 1.3, 0.85, '#393e52');
      box(k, 1.66, -1.64, 0.94, 0.85, 0.62, '#564e69');
      panel(k, 1.69, -1.32, 0.74, 0.56, sign('▶', 'INSERT COIN', '#293858', '#a9e3c4', 2));
    }
  } else if (kind === 'record') {
    for (let k = -w * 0.37; k < w * 0.39; k += 1.6) {
      box(k, 0.8, -1.27, 1.4, 0.78, 0.85, oak);
      for (let j = 0; j < 3; j++) poster(k - 0.45 + j * 0.45, 1.32, -1.1, 'LP', j, 0.4, 0.4);
    }
  } else {
    for (let k = -w * 0.32; k < w * 0.35; k += 3.5) productShelf(k, back + 0.2, 2.65, kind, 3);
  }
  for (let j = 0; j < 2; j++)
    poster(-w * 0.39 + j, 2.35, back + 0.07, s.short, (s.i + j) % 4, 0.82, 1.1);
}
function apartment(s, w, base) {
  const floors = s.floors,
    ht = 2.86,
    shift = s.style === 'terrace' ? 0.85 : 0.22,
    col = s.wall;
  box(
    0,
    base + (floors * ht) / 2,
    -3.45 - shift,
    w - 0.18,
    floors * ht,
    6.8,
    col,
    s.style === 'timber' || s.style === 'gable'
      ? 'brick'
      : s.style === 'tile' || s.style === 'ribbon'
        ? 'tile'
        : 'stone'
  );
  const spacing = s.style === 'ribbon' ? 2.38 : s.style === 'lattice' ? 3.1 : 2.82;
  const n = Math.max(3, Math.floor((w - 0.8) / spacing)),
    bay = (w - 0.9) / n;
  for (let j = 0; j < floors; j++) {
    const z = -0.04 - shift - (s.style === 'terrace' && j === floors - 1 ? 0.01 : 0),
      y = base + j * ht + 1.44;
    if (s.style !== 'timber' || j === 0)
      box(0, y - 1.29, z + 0.04, w, 0.11, s.style === 'ribbon' ? 0.43 : 0.2, '#a79f90');
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * bay,
        ww = bay * (s.style === 'ribbon' ? 0.91 : s.style === 'arcade' ? 0.61 : 0.68),
        hh = s.style === 'timber' ? 1.84 : 1.5;
      box(x, y, z, ww + 0.14, hh + 0.15, 0.13, '#606561');
      const frames = graphic('flatWindow' + ((i * 7 + j * 3 + s.i) % 21), 128, 116, (g, W, H) => {
        const warm = rand() > 0.58,
          top = warm ? pick(['#b79b74', '#e1c59a', '#ac976d']) : pick(['#4a626b', '#526468', '#45505e']),
          bot = warm ? '#89735d' : '#3e505a';
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, top);
        grad.addColorStop(1, bot);
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);
        if (warm) {
          g.fillStyle = '#f3dab0';
          g.fillRect(18, 8, 55, 3);
        }
        g.fillStyle = warm ? '#8b816e' : '#64747a';
        let bw = range(12, 42);
        g.fillRect(0, 0, bw, H);
        for (let p = 0; p < bw; p += 5) {
          g.fillStyle = 'rgba(32,35,37,.2)';
          g.fillRect(p, 0, 2, H);
        }
        if (rand() > 0.5) {
          g.fillStyle = 'rgba(39,45,48,.35)';
          g.fillRect(0, 0, W, 35);
          for (let q = 2; q < 35; q += 5) g.fillRect(0, q, W, 1);
        }
        g.fillStyle = '#414b50';
        g.fillRect(64, 0, 4, H);
        g.fillRect(0, 89, W, 3);
      });
      panel(x, y, z + 0.076, ww, hh, frames);
      box(x, y - hh / 2 - 0.08, z + 0.12, ww + 0.28, 0.1, 0.36, '#ada797');
      if ((s.style === 'terrace' || s.style === 'tile' || s.style === 'gable') && (i + j) % 3 === 0) {
        box(x, y - 0.84, z + 0.41, ww + 0.42, 0.15, 0.88, col);
        for (let k = -ww / 2; k <= ww / 2; k += 0.25)
          box(x + k, y - 0.45, z + 0.81, 0.035, 0.72, 0.035, steel);
        box(x, y - 0.08, z + 0.81, ww + 0.38, 0.055, 0.06, steel);
        if (j % 2 === 0) plant(x + 0.2, z + 0.32, 0.48, false, y - 0.77);
      }
    }
    if (s.style === 'lattice' || s.style === 'timber')
      for (let k = -w * 0.49; k < w * 0.5; k += bay) box(k, y, z + 0.16, 0.11, ht, 0.27, '#786b5d');
  }
  const roof = base + ht * floors;
  box(0, roof + 0.12, -3.4, w + 0.12, 0.28, 7.2, '#8e8b80');
  box(w * 0.18, roof + 0.75, -4.2, w * 0.33, 1.25, 2.5, '#939590');
  for (let i = 0; i < 3; i++)
    box(w * 0.18 - 0.64 + i * 0.64, roof + 1.41, -4.1, 0.47, 0.14, 0.84, steel);
  const pipe = -w / 2 + 0.17;
  cyl(pipe, base + (ht * floors) / 2, 0.075, 0.105, ht * floors, 0.105, '#7d7971', 'metal');
}
export function buildShop(s) {
  const w = s.width - 0.12,
    door = s.door,
    opening = 1.84,
    base = 4.52;
  basis(s.side * s.front, s.center, (-s.side * Math.PI) / 2);
  stockInterior(s);
  apartment(s, w, base);
  box(0, 4.1, -2.8, w, 0.85, 5.7, s.accent);
  box(0, 0.22, -0.08, w, 0.14, 0.34, '#9e998b');
  for (const [a, b] of [
    [-w / 2, door - opening / 2],
    [door + opening / 2, w / 2],
  ]) {
    const ww = b - a,
      x = (a + b) / 2;
    addGlass(s.side * (s.front + 0.075), s.center + s.side * x, 2.13, ww, 2.73, s.side);
    box(x, 0.49, -0.06, ww, 0.52, 0.28, s.style === 'timber' ? oak : s.accent);
    const count = Math.ceil(ww / 2.2);
    for (let j = 0; j <= count; j++) box(a + (j * ww) / count, 1.88, -0.04, 0.088, 3.1, 0.18, steel);
    box(x, 2.96, -0.035, ww, 0.07, 0.16, steel);
    box(x, 3.51, -0.03, ww, 0.13, 0.2, steel);
    block(x, 0, ww, 0.3);
  }
  if (!s.enter) {
    addGlass(s.side * (s.front + 0.055), s.center + s.side * door, 1.64, opening, 2.85, s.side);
    box(door, 0.3, -0.06, opening, 0.14, 0.13, steel);
    block(door, 0, opening, 0.2);
    box(door, 1.54, -0.07, 0.07, 2.88, 0.13, steel);
    box(door + 0.18, 1.28, 0.08, 0.033, 0.41, 0.05, brass);
  }
  for (const e of [-1, 1]) {
    box(e * (w / 2 - 0.15), 1.99, 0.04, 0.33, 3.78, 0.5, s.accent);
    box(door + (e * opening) / 2, 1.82, 0.08, 0.14, 3.55, 0.21, oak);
  }
  const timber = s.style === 'timber' || s.style === 'lattice';
  if (timber)
    for (let k = -w / 2 + 0.05; k < w / 2; k += 0.24) box(k, 4.11, 0.07, 0.11, 0.82, 0.18, oak);
  let signWidth = s.style === 'ribbon' ? w * 0.72 : Math.min(7.3, w * 0.51);
  box(0.4, 4.12, 0.2, signWidth + 0.13, 1.0, 0.19, '#645448');
  panel(0.4, 4.12, 0.304, signWidth, 0.9, sign(s.name, s.en, s.accent, s.ink, s.i % 3));
  if (s.kind === 'market') {
    for (let j = 0; j < 3; j++)
      box(0, 3.52 + j * 0.1, 0.1, w, 0.092, 0.25, ['#e3b96e', '#a8d9c0', '#497e75'][j], 'lit');
  }
  if (
    s.style === 'gable' ||
    s.style === 'terrace' ||
    s.kind === 'cafe' ||
    s.kind === 'tea' ||
    s.kind === 'bread'
  ) {
    const length = w * 0.61,
      xx = w * 0.13,
      n = Math.ceil(length / 0.4);
    for (let j = 0; j < n; j++) {
      const c = j % 2 === 0 ? s.accent : s.kind === 'cafe' ? '#dbb58a' : '#e5cda2';
      let xxj = xx - length / 2 + ((j + 0.5) * length) / n;
      box(xxj, 3.32, 0.68, length / n + 0.002, 0.065, 1.48, c, 'matte', 0.18);
      box(xxj, 3.09, 1.4, length / n, 0.24, 0.05, c);
    }
  } else {
    box(0, 3.46, 0.39, w - 0.15, 0.12, 0.98, steel);
    box(0, 3.385, 0.79, w * 0.91, 0.023, 0.06, '#ffda9b', 'lit');
  }
  const ax = w * 0.35;
  rod([ax, 6.3, 0], [ax, 6.3, 1.37], 0.052, steel);
  rod([ax, 4.7, 0], [ax, 4.7, 1.37], 0.045, steel);
  const vh = s.kind === 'arcade' ? 3.48 : 2.45,
    vy = 5.43;
  box(ax, vy, 1.08, 0.29, vh + 0.11, 1.06, s.accent);
  const hanging = sign(
    s.short,
    s.en.split(' ')[0],
    s.i % 3 === 0 ? '#f3c79b' : s.accent,
    s.i % 3 === 0 ? '#733e36' : s.ink,
    3
  );
  panel(ax + 0.152, vy, 1.08, 0.98, vh, hanging, Math.PI / 2);
  panel(ax - 0.152, vy, 1.08, 0.98, vh, hanging, -Math.PI / 2);
  if (s.i % 3 === 0 || s.kind === 'noodle') {
    for (let i = 0; i < 3; i++) {
      const x = door - 1.5 - i * 0.76;
      cyl(x, 2.89, 0.52, 0.026, 0.35, 0.026, steel);
      form('ball', x, 2.46, 0.52, 0.51, 0.72, 0.51, s.kind === 'market' ? '#e7c590' : '#e99659', 'lit');
      for (let k = -2; k <= 2; k++)
        cyl(
          x,
          2.46 + k * 0.117,
          0.52,
          0.51 * Math.sqrt(1 - (k * 0.32) ** 2),
          0.018,
          0.51 * Math.sqrt(1 - (k * 0.32) ** 2),
          '#b2704d'
        );
      cyl(x, 2.12, 0.52, 0.23, 0.09, 0.23, steel);
    }
  }
  if (s.kind === 'flower') {
    for (let n = 0; n < 6; n++) {
      plant(w * 0.03 + n * 0.84, 0.9, range(0.75, 1.1), true);
      block(w * 0.03 + n * 0.84, 0.9, 0.55, 0.55);
    }
  } else {
    plant(door - 1.53, 0.56, range(0.65, 1), false);
    block(door - 1.53, 0.56, 0.54, 0.54);
  }
  if (s.kind === 'cafe') {
    table(w * 0.24, 2.02);
    table(w * 0.02, 2.03);
  }
  const bx = door + 1.58;
  box(bx, 0.83, 1.02, 0.85, 1.23, 0.065, oak, 'matte', -0.12);
  panel(
    bx,
    0.83,
    1.067,
    0.73,
    1.04,
    sign(
      s.kind === 'cafe' ? 'COFFEE' : s.short,
      s.enter ? 'OPEN  DAILY' : 'SHIOMI',
      '#36463e',
      '#e5d3aa',
      1
    ),
    0,
    -0.12
  );
  for (let k of [-0.38, 0.38])
    for (let j of [-1, 1]) rod([bx + k, 0.09, 1.05 + j * 0.23], [bx + k, 1.47, 1.05], 0.031, oak);
  block(bx, 1.04, 0.86, 0.42);
  box(-w * 0.45, 2.2, 0.1, 0.78, 0.93, 0.08, '#52605d');
  panel(
    -w * 0.45,
    2.2,
    0.15,
    0.73,
    0.87,
    sign(String(s.i * 2 + (s.side < 0 ? 1 : 2)).padStart(2, '0'), 'SHIOMI', '#3f5759', '#f2dec4', 1)
  );
  details(s, w, base);
  if (s.enter) {
    panel(door + 0.65, 2.02, 0.125, 0.32, 0.21, sign('OPEN', '', '#94774b', '#fff3cf', 2));
  }
}
export function buildShops() {
  shops.forEach(buildShop);
  basis();
}
