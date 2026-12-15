// 位置小地图：俯视街区条带与玩家箭头。
import type { Shop } from '../core/types';

export function drawMinimap(
  canvas: HTMLCanvasElement,
  shops: readonly Shop[],
  x: number,
  z: number,
  yaw: number
): void {
  const mini = canvas.getContext('2d');
  if (!mini) return;
  const W = 372;
  const H = 142;
  const cx = 169;
  const cy = 70;
  const sc = 5.1;
  mini.clearRect(0, 0, W, H);
  mini.fillStyle = '#354640';
  mini.fillRect(0, 0, W, H);
  for (const s of shops) {
    const xx = cx + (z - s.center) * sc;
    const ww = s.width * sc;
    const yy = s.side < 0 ? 0 : cy + 17;
    mini.fillStyle = s.enter ? '#958866' : '#718079';
    mini.fillRect(xx - ww / 2 + 2, yy, ww - 4, cy - 17);
    mini.fillStyle = s.enter ? '#c0ad80' : '#89968c';
    mini.fillRect(xx - ww / 2 + 3, s.side < 0 ? cy - 22 : cy + 17, ww - 6, 4);
  }
  mini.strokeStyle = '#cec0a071';
  mini.setLineDash([5, 8]);
  mini.beginPath();
  mini.moveTo(0, cy);
  mini.lineTo(W, cy);
  mini.stroke();
  mini.setLineDash([]);
  mini.save();
  mini.translate(cx, cy + x * 2.1);
  mini.rotate(-yaw);
  mini.fillStyle = '#ffe2a0';
  mini.shadowColor = '#332e25';
  mini.shadowBlur = 4;
  mini.beginPath();
  mini.moveTo(11, 0);
  mini.lineTo(-7, -6);
  mini.lineTo(-4, 0);
  mini.lineTo(-7, 6);
  mini.fill();
  mini.restore();
}
