// HUD 与浮层：顶栏图标、提示条、当前位置、开始/暂停界面与触屏控件显隐。
import { clockLabel } from '../core/daynight';
import { byId } from './dom';
import { iconSvg } from './icons';
import type { IconName } from './icons';

export interface Hud {
  toast(message: string): void;
  setNight(night: boolean): void;
  setAudio(on: boolean): void;
  setPlace(district: string, locationName: string): void;
  setProgress(text: string): void;
  setPlaying(on: boolean, touch: boolean, ever: boolean): void;
  setLoadingText(text: string): void;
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
    setPlaying(on: boolean, touch: boolean, ever: boolean): void {
      byId('intro').hidden = on;
      byId('reticle').hidden = !on;
      byId('active-location').hidden = !on;
      byId('touch').hidden = !on || !touch;
      if (ever && !on) {
        const title = byId('intro').querySelector('h1');
        const lead = byId('intro').querySelector('p');
        if (title) title.textContent = '漫步小憩';
        if (lead) lead.textContent = '街灯还亮着，随时继续出发。';
        byId('start').innerHTML = '继续漫步 <span>↗</span>';
      }
    },
    setLoadingText(text: string): void {
      byId('loading').textContent = text;
    },
    hideLoading(): void {
      byId('loading').hidden = true;
    },
  };
}
