// 借用 nipplejs 的双摇杆实现：触摸捕获、多指、回中与无障碍触摸区全部交给库。
// 独立成模块是为了让桌面端首屏不必下载触屏库（由 controls.ts 动态 import）。
import nipplejs from 'nipplejs';

export interface JoystickDeps {
  moveZone: HTMLElement;
  lookZone: HTMLElement;
  /** 归一化向量：x 向右为正，y 向上为正（已翻转 nipplejs 的向下约定）。 */
  setJoy(x: number, y: number): void;
  setLook(x: number, y: number): void;
}

export interface Joysticks {
  destroy(): void;
}

export function createTouchJoysticks(deps: JoystickDeps): Joysticks {
  const style = { front: '#e9d8b9', back: '#253039' };
  const base = {
    mode: 'semi' as const,
    size: 104,
    threshold: 0.08,
    fadeTime: 120,
    restOpacity: 0.55,
    color: style,
  };
  const move = nipplejs.create({ ...base, zone: deps.moveZone });
  const look = nipplejs.create({ ...base, zone: deps.lookZone });
  move.on('move', (evt) => {
    deps.setJoy(evt.data.vector.x ?? 0, -(evt.data.vector.y ?? 0));
  });
  move.on('end', () => deps.setJoy(0, 0));
  look.on('move', (evt) => {
    deps.setLook(evt.data.vector.x ?? 0, -(evt.data.vector.y ?? 0));
  });
  look.on('end', () => deps.setLook(0, 0));
  return {
    destroy() {
      move.destroy();
      look.destroy();
    },
  };
}
