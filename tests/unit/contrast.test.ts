// 无障碍对比度检查（WCAG 2.1 AA：正文 ≥4.5:1，大字号 ≥3:1）。
// 不依赖 axe-core：直接对 style.css 中实际使用的纸张底色/墨色做对比度计算，并断言色值确实存在于样式表。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const r = channel(parseInt(h.slice(0, 2), 16));
  const g = channel(parseInt(h.slice(2, 4), 16));
  const b = channel(parseInt(h.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string): number {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const css = readFileSync('style.css', 'utf8');
const PAPER = '#f4ecda';

const PAIRS: ReadonlyArray<readonly [label: string, fg: string, bg: string]> = [
  ['面板正文（纸张底）', '#343b35', PAPER],
  ['对话选项正文', '#343b35', '#eee4cf'],
  ['锁定选项正文（E3.3）', '#3f3a34', '#e8dfcb'],
  ['锁定选项提示（E3.3）', '#6b3529', '#e8dfcb'],
  ['任务面板日记条目', '#454b43', PAPER],
  ['足迹日记人名/角色', '#5c564a', PAPER],
  ['足迹日记时间戳', '#8a4c38', PAPER],
  ['导览编号', '#7a5f45', PAPER],
  ['导览营业标签', '#2f6a60', PAPER],
  ['面板眉题', '#7d5a47', PAPER],
];

describe('无障碍对比度（WCAG AA）', () => {
  it.each(PAIRS)('%s ≥ 4.5:1', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('上述色值均存在于 style.css，防止测试与样式脱节', () => {
    for (const [, fg, bg] of PAIRS) {
      expect(css).toContain(fg);
      expect(css).toContain(bg);
    }
  });

  it('锁定选项没有用 opacity 压暗（避免对比度跌破 AA）', () => {
    expect(css).not.toMatch(/\.dialogue \.choice:disabled\s*\{[^}]*opacity\s*:/);
  });
});
