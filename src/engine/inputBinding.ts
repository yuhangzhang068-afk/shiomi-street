// 输入接线汇总：把指针环顾、nipplejs 双摇杆与键盘改键接到游戏回调上，保持 game.ts 在行数预算内。
import { bindKeyboard, bindPointerLook, bindTouchControls } from './controls';
import type { Action, Bindings } from '../core/input';
import { byId } from '../ui/dom';

/** 触屏设备或窄窗口都给摇杆；窄窗口里摇杆也能用鼠标拖动。 */
export const wantsTouch = (): boolean => matchMedia('(pointer:coarse)').matches || innerWidth <= 720;

export interface StreetInputDeps {
  onPromptTap(): void;
  canvas: HTMLCanvasElement;
  isStarted(): boolean;
  isRebinding(): boolean;
  captureRebind(code: string): void;
  bindings(): Bindings;
  isSheetOpen(): boolean;
  isPlaying(): boolean;
  isLocked(): boolean;
  onEscape(): void;
  onAction(action: Action): void;
  press(code: string): void;
  release(code: string): void;
  onBlur(): void;
  look(dx: number, dy: number): void;
  setJoy(x: number, y: number): void;
  setLook(x: number, y: number): void;
  setTouchRun(value: boolean): void;
}

export function bindStreetInput(deps: StreetInputDeps): void {
  bindPointerLook({
    canvas: deps.canvas,
    isPlaying: deps.isPlaying,
    isLocked: deps.isLocked,
    look: deps.look,
  });
  byId('prompt').addEventListener('click', deps.onPromptTap);
  bindTouchControls({
    moveZone: byId('move-zone'),
    lookZone: byId('look-zone'),
    run: byId('run'),
    setJoy: deps.setJoy,
    setLook: deps.setLook,
    setTouchRun: deps.setTouchRun,
  });
  bindKeyboard({
    isStarted: deps.isStarted,
    isRebinding: deps.isRebinding,
    captureRebind: deps.captureRebind,
    bindings: deps.bindings,
    isSheetOpen: deps.isSheetOpen,
    isPlaying: deps.isPlaying,
    onEscape: deps.onEscape,
    onAction: deps.onAction,
    press: deps.press,
    release: deps.release,
    onBlur: deps.onBlur,
  });
}
