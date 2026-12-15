// 街区导览与操作说明面板。
import { directoryOrder, padNumber } from '../core/navigation';
import type { Shop } from '../core/types';
import { byId } from './dom';

export type SheetKind = 'map' | 'help';

export function mapSheetHtml(shops: readonly Shop[]): string {
  const entries = directoryOrder(shops);
  return (
    '<p>从南向北约 200 米。左列为西侧，右列为东侧。标有「可入」的店铺可以直接步入。</p><div class="directory">' +
    entries
      .map((s) => '<div><small>' + padNumber(s) + '</small>' + s.name + (s.enter ? '<em>可入</em>' : '') + '</div>')
      .join('') +
    '</div>'
  );
}

export const helpSheetHtml =
  '<dl><dt>W A S D / 方向键</dt><dd>前后左右移动</dd><dt>鼠标</dt><dd>环顾街景</dd><dt>Shift + 移动</dt><dd>奔跑</dd><dt>N / M / H</dt><dd>昼夜 / 导览 / 操作</dd><dt>Esc</dt><dd>暂停漫步或关闭导览</dd></dl><p>朝敞开的店门走即可入店。触屏可用左侧摇杆移动，在画面上滑动转向。</p>';

export function sheetTitle(kind: SheetKind): string {
  return kind === 'map' ? '街区导览' : '漫步操作';
}

export function isSheetOpen(): boolean {
  return !byId('sheet').hidden;
}

export function openSheet(kind: SheetKind, shops: readonly Shop[]): void {
  const sheet = byId('sheet');
  sheet.hidden = false;
  byId('sheet-title').textContent = sheetTitle(kind);
  byId('sheet-body').innerHTML = kind === 'map' ? mapSheetHtml(shops) : helpSheetHtml;
  byId('close').focus();
}

export function closeSheet(): void {
  byId('sheet').hidden = true;
  byId('start').focus();
}
