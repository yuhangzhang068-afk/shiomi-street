// 把静态 HTML 里带 data-i18n / data-i18n-aria 的元素按语言刷新。
import { t } from '../core/i18n';
import type { Lang } from '../core/weather';

export function applyDomLanguage(lang: Lang): void {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.title = t(lang, 'doc.title');
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(lang, key);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria;
    if (key) {
      const label = t(lang, key);
      el.setAttribute('aria-label', label);
      el.title = label;
    }
  });
}
