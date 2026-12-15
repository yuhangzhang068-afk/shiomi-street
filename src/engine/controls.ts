// 键盘事件接线：改键捕获、Esc、动作键与移动键的按下/抬起。
import { actionForCode } from '../core/input';
import type { Action, Bindings } from '../core/input';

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
  pad: HTMLElement;
  run: HTMLElement;
  setJoy(x: number, y: number): void;
  setTouchRun(value: boolean): void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function bindTouchControls(deps: TouchControlDeps): void {
  const { pad, run } = deps;
  function stick(e: PointerEvent): void {
    const r = pad.getBoundingClientRect();
    const x = clamp((e.clientX - r.left - r.width / 2) / 34, -1, 1);
    const y = clamp((e.clientY - r.top - r.height / 2) / 34, -1, 1);
    deps.setJoy(x, y);
    const knob = pad.firstElementChild;
    if (knob instanceof HTMLElement) knob.style.transform = `translate(${x * 20}px,${y * 20}px)`;
  }
  pad.addEventListener('pointerdown', (e) => {
    pad.setPointerCapture(e.pointerId);
    stick(e);
  });
  pad.addEventListener('pointermove', (e) => {
    if (pad.hasPointerCapture(e.pointerId)) stick(e);
  });
  pad.addEventListener('lostpointercapture', () => {
    deps.setJoy(0, 0);
    const knob = pad.firstElementChild;
    if (knob instanceof HTMLElement) knob.style.transform = '';
  });
  run.addEventListener('pointerdown', (e) => {
    run.setPointerCapture(e.pointerId);
    deps.setTouchRun(true);
  });
  run.addEventListener('lostpointercapture', () => deps.setTouchRun(false));
}
