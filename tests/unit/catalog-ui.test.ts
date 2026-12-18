// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { shops } from '../../src/world/catalog';
import { iconSvg } from '../../src/ui/icons';
import { closeSheet, helpSheetHtml, isSheetOpen, mapSheetHtml, openSheet, sheetTitle } from '../../src/ui/sheets';
import { byId } from '../../src/ui/dom';

describe('world.catalog', () => {
  it('22 家店，两侧各 11 家，4 家可入', () => {
    expect(shops).toHaveLength(22);
    expect(shops.filter((s) => s.side === -1)).toHaveLength(11);
    expect(shops.filter((s) => s.side === 1)).toHaveLength(11);
    expect(shops.filter((s) => s.enter).map((s) => s.name)).toEqual([
      '灯里咖啡',
      '青禾花室',
      '千页书房',
      '波子汽水',
      '余白器物',
      '八比特',
      '南岸唱片',
      '潮汐商店',
      '露台冰室',
      '木野工房',
      '回声乐器',
    ]);
    expect(shops.filter((s) => s.enter).length).toBeGreaterThanOrEqual(8);
  });

  it('店铺沿街排列，宽度为正且门面坐标确定', () => {
    for (const s of shops) {
      expect(s.width).toBeGreaterThan(0);
      expect(s.front).toBeGreaterThanOrEqual(9.2);
      expect(s.center).toBeGreaterThan(-100);
      expect(s.center).toBeLessThan(100);
    }
    expect(shops[0]).toMatchObject({ name: '灯里咖啡', center: 92, side: -1, front: 9.2 });
    expect(shops[11]).toMatchObject({ name: '潮汐商店', center: 91, side: 1 });
  });
});

describe('ui.sheets', () => {
  it('导览包含全部 22 家店与门牌号', () => {
    const html = mapSheetHtml(shops);
    expect(html.match(/<div><small>/g)).toHaveLength(22);
    for (const s of shops) expect(html).toContain(s.name);
    expect(html).toContain('<small>01</small>灯里咖啡<em>可入</em>');
    expect(html).toContain('<small>22</small>月灯酒场');
    expect(html).toContain('shop-state');
    expect(mapSheetHtml(shops, { lang: 'en', night: false, weather: 'clear' })).toContain('AKARI COFFEE');
  });

  it('操作说明包含全部按键', () => {
    const html = helpSheetHtml('zh');
    for (const key of ['W A S D', 'Shift', 'N / M / H', 'Esc']) expect(html).toContain(key);
    expect(helpSheetHtml('en')).toContain('Move forward');
  });

  it('面板标题', () => {
    expect(sheetTitle('map')).toBe('街区导览');
    expect(sheetTitle('help')).toBe('漫步操作');
  });
});

describe('ui.sheets 面板开关', () => {
  it('openSheet 显示面板并填写内容与标题，closeSheet 隐藏并把焦点还给开始按钮', () => {
    document.body.innerHTML =
      '<button id="start">开始漫步</button><div id="sheet" hidden><h2 id="sheet-title"></h2><div id="sheet-body"></div><button id="close">x</button></div>';
    expect(isSheetOpen()).toBe(false);
    openSheet('map', shops);
    expect(isSheetOpen()).toBe(true);
    expect(byId('sheet-title').textContent).toBe('街区导览');
    expect(byId('sheet-body').innerHTML).toContain('灯里咖啡');
    expect(document.activeElement).toBe(byId('close'));
    closeSheet();
    expect(isSheetOpen()).toBe(false);
    expect(document.activeElement).toBe(byId('start'));
    openSheet('help', shops);
    expect(byId('sheet-title').textContent).toBe('漫步操作');
    expect(byId('sheet-body').innerHTML).toContain('Shift');
  });

  it('byId 找不到元素时抛出明确的错误', () => {
    document.body.innerHTML = '';
    expect(() => byId('missing')).toThrow('Missing element #missing');
  });
});

describe('ui.icons', () => {
  it('每个图标都是完整的内联 SVG', () => {
    for (const name of ['sound', 'mute', 'moon', 'sun', 'map', 'help', 'gear'] as const) {
      const svg = iconSvg(name);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
    }
    expect(iconSvg('sound')).not.toBe(iconSvg('mute'));
  });
});
