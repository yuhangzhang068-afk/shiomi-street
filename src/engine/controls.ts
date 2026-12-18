// 输入接线：键盘改键、鼠标环顾、手写跑键与 nipplejs 双摇杆都在这里汇合。
import { actionForCode } from '../core/input';
import type { Action, Bindings } from '../core/input';
import type { Joysticks } from './touchJoysticks';

export interface KeyboardDeps {
  isStarted(): boolean;
  isRebinding(): boolean;
  captureRebind(code: string): void;
  bindings(): Bindings;
  isSheetOpen(): boolean;
  isPlaying(): boolean;
  onEscape(): void;
  onAction(action: Action): void;
  press(code: string): void;
  release(code: string): void;
  onBlur(): void;
}

export function bindKeyboard(deps: KeyboardDeps): void {
  addEventListener('keydown', (e) => {
    if (!deps.isStarted()) return;
    if (deps.isRebinding()) {
      e.preventDefault();
      deps.captureRebind(e.code);
      return;
    }
    if (e.code === 'Escape') {
      deps.onEscape();
      return;
    }
    if (deps.isSheetOpen()) return;
    const action = actionForCode(deps.bindings(), e.code);
    if (!e.repeat && action) {
      deps.onAction(action);
      if (action === 'interact' || action === 'pause') return;
    }
    if (deps.isPlaying() && (action || e.code.startsWith('Arrow') || e.code === 'Space')) {
      deps.press(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => deps.release(e.code));
  addEventListener('blur', () => deps.onBlur());
}

export interface PointerLookDeps {
  canvas: HTMLCanvasElement;
  isPlaying(): boolean;
  isLocked(): boolean;
  look(dx: number, dy: number): void;
  setDragging?(value: boolean): void;
}

export function bindPointerLook(deps: PointerLookDeps): void {
  const { canvas } = deps;
  document.addEventListener('mousemove', (e) => {
    if (deps.isPlaying() && deps.isLocked()) deps.look(e.movementX, e.movementY);
  });
  let px = 0;
  let py = 0;
  let lookPointer: number | null = null;
  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (!deps.isPlaying() || deps.isLocked()) return;
    dragging = true;
    deps.setDragging?.(true);
    lookPointer = e.pointerId;
    px = e.clientX;
    py = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!deps.isPlaying() || !dragging || e.pointerId !== lookPointer || deps.isLocked()) return;
    deps.look(e.clientX - px, e.clientY - py);
    px = e.clientX;
    py = e.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => {
    dragging = false;
    deps.setDragging?.(false);
    lookPointer = null;
  });
}

export interface TouchControlDeps {
  moveZone: HTMLElement;
  lookZone: HTMLElement;
  run: HTMLElement;
  /** 左右摇杆的归一化向量：x 向右为正，y 向下为正（nipplejs 约定）。 */
  setJoy(x: number, y: number): void;
  setLook(x: number, y: number): void;
  setTouchRun(value: boolean): void;
}

export interface TouchControls {
  destroy(): void;
}

/**
 * 用 nipplejs 替换手写触屏摇杆：左下移动、右下视角均由成熟库做触摸捕获。
 * 摇杆库按需动态加载（桌面端首屏不下载），跑键是无依赖的普通指针事件，立即绑定。
 */
export function bindTouchControls(deps: TouchControlDeps): TouchControls {
  let destroyed = false;
  let joysticks: Joysticks | null = null;
  void import('./touchJoysticks')
    .then((mod) => {
      if (destroyed) return;
      joysticks = mod.createTouchJoysticks({
        moveZone: deps.moveZone,
        lookZone: deps.lookZone,
        setJoy: deps.setJoy,
        setLook: deps.setLook,
      });
    })
    .catch(() => {
      // 触屏库加载失败时保持键盘/鼠标可用，不阻断游戏启动
    });
  const runDown = (e: PointerEvent): void => {
    e.preventDefault();
    deps.run.setPointerCapture(e.pointerId);
    deps.setTouchRun(true);
  };
  const runUp = (): void => deps.setTouchRun(false);
  deps.run.addEventListener('pointerdown', runDown);
  deps.run.addEventListener('pointerup', runUp);
  deps.run.addEventListener('pointercancel', runUp);
  deps.run.addEventListener('lostpointercapture', runUp);
  return {
    destroy() {
      destroyed = true;
      joysticks?.destroy();
      joysticks = null;
      deps.run.removeEventListener('pointerdown', runDown);
      deps.run.removeEventListener('pointerup', runUp);
      deps.run.removeEventListener('pointercancel', runUp);
      deps.run.removeEventListener('lostpointercapture', runUp);
    },
  };
}
