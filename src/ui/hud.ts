// HUD 与浮层：顶栏图标、提示条、当前位置、互动提示、开始/暂停界面、加载进度与触屏控件显隐。
import { clockLabel } from '../core/daynight';
import { t } from '../core/i18n';
import type { Lang } from '../core/weather';
import { byId } from './dom';
import { iconSvg } from './icons';
import type { IconName } from './icons';

export interface Hud {
  toast(message: string): void;
  setNight(night: boolean): void;
  setAudio(on: boolean): void;
  setPlace(district: string, locationName: string): void;
  setProgress(text: string): void;
  setPlaying(on: boolean, touch: boolean, ever: boolean, lang: Lang): void;
  setLoadingText(text: string): void;
  setLoadingProgress(pct: number, lang: Lang): void;
  setPrompt(text: string | null): void;
  setSubtitles(text: string | null): void;
  hideLoading(): void;
}

export function createHud(): Hud {
  const toastEl = byId('toast');
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  function setIcon(id: string, name: IconName): void {
    byId(id).innerHTML = iconSvg(name);
  }

  return {
    toast(message: string): void {
      toastEl.textContent = message;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1600);
    },
    setNight(night: boolean): void {
      setIcon('time-icon', night ? 'moon' : 'sun');
      byId('hour').textContent = clockLabel(night);
    },
    setAudio(on: boolean): void {
      setIcon('audio', on ? 'sound' : 'mute');
      byId('audio').setAttribute('aria-pressed', String(on));
    },
    setPlace(district: string, locationName: string): void {
      byId('district').textContent = district;
      byId('location-name').textContent = locationName;
    },
    setProgress(text: string): void {
      byId('progress').textContent = text;
    },
    setPlaying(on: boolean, touch: boolean, ever: boolean, lang: Lang): void {
      byId('intro').hidden = on;
      byId('reticle').hidden = !on;
      byId('active-location').hidden = !on;
      byId('touch').hidden = !on || !touch;
      if (ever && !on) {
        const title = byId('intro').querySelector('h1');
        const lead = byId('intro').querySelector('p');
        if (title) title.textContent = t(lang, 'intro.resumeTitle');
        if (lead) lead.textContent = t(lang, 'intro.resumeLead');
        byId('start').innerHTML = t(lang, 'intro.resumeBtn') + ' <span>↗</span>';
      }
    },
    setLoadingText(text: string): void {
      byId('loading-text').textContent = text;
    },
    setLoadingProgress(pct: number, lang: Lang): void {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      byId('loading-text').textContent =
        lang === 'zh' ? t(lang, 'hud.loadingStage', { pct: clamped }) : t(lang, 'hud.loadingStage', { pct: clamped });
      byId('loading-bar').style.width = clamped + '%';
    },
    setPrompt(text: string | null): void {
      const el = byId('prompt');
      if (!text) {
        el.hidden = true;
        el.textContent = '';
      } else {
        el.hidden = false;
        el.textContent = text;
      }
    },
    setSubtitles(text: string | null): void {
      const el = byId('subtitles');
      el.hidden = !text;
      el.textContent = text ?? '';
    },
    hideLoading(): void {
      byId('loading').hidden = true;
    },
  };
}
