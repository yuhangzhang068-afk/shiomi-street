// 店铺立面与楼层：上层住宅、橱窗、门洞、招牌、遮阳棚与店前陈设。
import type { Shop } from '../core/types';
import { details, roofDetails } from './details';
import { heroShopId, shopPlaceholders } from './shopPlaceholders';
import { basis, block, box, captureGroup, cyl, form, graphic, panel, pick, rand, range, rod, sign } from './kit';
import { shops } from './catalog';
import { plant, stockInterior, table } from './shopInterior';
import { addGlass } from './surfaces';

const steel = '#394447';
const oak = '#ae784d';
const brass = '#c09c66';

function apartment(s: Shop, w: number, base: number): void {
  const floors = s.floors;
  const ht = 2.86;
  const shift = s.style === 'terrace' ? 0.85 : 0.22;
  const col = s.wall;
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
  const n = Math.max(3, Math.floor((w - 0.8) / spacing));
  const bay = (w - 0.9) / n;
  for (let j = 0; j < floors; j++) {
    const z = -0.04 - shift - (s.style === 'terrace' && j === floors - 1 ? 0.01 : 0);
    const y = base + j * ht + 1.44;
    if (s.style !== 'timber' || j === 0)
      box(0, y - 1.29, z + 0.04, w, 0.11, s.style === 'ribbon' ? 0.43 : 0.2, '#a79f90');
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * bay;
      const ww = bay * (s.style === 'ribbon' ? 0.91 : s.style === 'arcade' ? 0.61 : 0.68);
      const hh = s.style === 'timber' ? 1.84 : 1.5;
      box(x, y, z, ww + 0.14, hh + 0.15, 0.13, '#606561');
      const frames = graphic('flatWindow' + ((i * 7 + j * 3 + s.i) % 21), 128, 116, (g, W, H) => {
        const warm = rand() > 0.58;
        const top = warm ? pick(['#b79b74', '#e1c59a', '#ac976d']) : pick(['#4a626b', '#526468', '#45505e']);
        const bot = warm ? '#89735d' : '#3e505a';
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
        const bw = range(12, 42);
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
        for (let k = -ww / 2; k <= ww / 2; k += 0.25) box(x + k, y - 0.45, z + 0.81, 0.035, 0.72, 0.035, steel);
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
  for (let i = 0; i < 3; i++) box(w * 0.18 - 0.64 + i * 0.64, roof + 1.41, -4.1, 0.47, 0.14, 0.84, steel);
  const pipe = -w / 2 + 0.17;
  cyl(pipe, base + (ht * floors) / 2, 0.075, 0.105, ht * floors, 0.105, '#7d7971', 'metal');
}

export function buildShop(s: Shop): void {
  const w = s.width - 0.12;
  const door = s.door;
  const opening = 1.84;
  const base = 4.52;
  basis(s.side * s.front, s.center, (-s.side * Math.PI) / 2);
  stockInterior(s);
  // 三间英雄店铺：门面单独成组（英雄 GLB 到位后整组隐藏），内装与碰撞照常。
  const hero = heroShopId(s.name);
  const build = (): void => facade(s, w, door, opening, base);
  if (hero) shopPlaceholders.set(hero, captureGroup(build));
  else build();
  details(s, w);
}

function facade(s: Shop, w: number, door: number, opening: number, base: number): void {
  apartment(s, w, base);
  box(0, 4.1, -2.8, w, 0.85, 5.7, s.accent);
  box(0, 0.22, -0.08, w, 0.14, 0.34, '#9e998b');
  for (const [a, b] of [
    [-w / 2, door - opening / 2],
    [door + opening / 2, w / 2],
  ] as const) {
    const ww = b - a;
    const x = (a + b) / 2;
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
  if (timber) for (let k = -w / 2 + 0.05; k < w / 2; k += 0.24) box(k, 4.11, 0.07, 0.11, 0.82, 0.18, oak);
  const signWidth = s.style === 'ribbon' ? w * 0.72 : Math.min(7.3, w * 0.51);
  box(0.4, 4.12, 0.2, signWidth + 0.13, 1.0, 0.19, '#645448');
  panel(0.4, 4.12, 0.304, signWidth, 0.9, sign(s.name, s.en, s.accent, s.ink, s.i % 3));
  if (s.kind === 'market') {
    for (let j = 0; j < 3; j++)
      box(0, 3.52 + j * 0.1, 0.1, w, 0.092, 0.25, ['#e3b96e', '#a8d9c0', '#497e75'][j]!, 'lit');
  }
  if (s.style === 'gable' || s.style === 'terrace' || s.kind === 'cafe' || s.kind === 'tea' || s.kind === 'bread') {
    const length = w * 0.61;
    const xx = w * 0.13;
    const n = Math.ceil(length / 0.4);
    for (let j = 0; j < n; j++) {
      const c = j % 2 === 0 ? s.accent : s.kind === 'cafe' ? '#dbb58a' : '#e5cda2';
      const xxj = xx - length / 2 + ((j + 0.5) * length) / n;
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
  const vh = s.kind === 'arcade' ? 3.48 : 2.45;
  const vy = 5.43;
  box(ax, vy, 1.08, 0.29, vh + 0.11, 1.06, s.accent);
  const hanging = sign(
    s.short,
    s.en.split(' ')[0]!,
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
    sign(s.kind === 'cafe' ? 'COFFEE' : s.short, s.enter ? 'OPEN  DAILY' : 'SHIOMI', '#36463e', '#e5d3aa', 1),
    0,
    -0.12
  );
  for (const k of [-0.38, 0.38])
    for (const j of [-1, 1]) rod([bx + k, 0.09, 1.05 + j * 0.23], [bx + k, 1.47, 1.05], 0.031, oak);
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
  roofDetails(s, w, base, base + s.floors * 2.86);
  if (s.enter) {
    panel(door + 0.65, 2.02, 0.125, 0.32, 0.21, sign('OPEN', '', '#94774b', '#fff3cf', 2));
  }
}

export function buildShops(): void {
  shops.forEach(buildShop);
  basis();
}
